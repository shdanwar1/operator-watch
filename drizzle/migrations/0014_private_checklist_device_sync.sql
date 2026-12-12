CREATE TABLE public.checklist_sync_channels (
 shift_id uuid PRIMARY KEY REFERENCES public.shifts(id) ON DELETE CASCADE,
 topic text NOT NULL UNIQUE DEFAULT ('checklist:' || replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '')),
 expires_at timestamptz NOT NULL DEFAULT (now() + interval '24 hours')
);
REVOKE ALL ON public.checklist_sync_channels FROM anon, authenticated;
GRANT ALL ON public.checklist_sync_channels TO service_role;
ALTER TABLE public.checklist_sync_channels ENABLE ROW LEVEL SECURITY;

CREATE FUNCTION public.get_checklist_sync_topic(p_shift_id uuid, p_operator text) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_topic text;
BEGIN
 IF NOT EXISTS (SELECT 1 FROM public.shifts s JOIN public.operators o ON lower(o.username) = lower(s.operator_name)
 WHERE s.id = p_shift_id AND lower(s.operator_name) = lower(p_operator) AND s.check_out_at IS NULL AND o.is_active AND NOT o.is_admin) THEN
 RAISE EXCEPTION 'FORBIDDEN';
 END IF;
 INSERT INTO public.checklist_sync_channels (shift_id) VALUES (p_shift_id)
 ON CONFLICT (shift_id) DO UPDATE SET
 topic = CASE WHEN checklist_sync_channels.expires_at <= now() THEN 'checklist:' || replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '') ELSE checklist_sync_channels.topic END,
 expires_at = now() + interval '24 hours'
 RETURNING topic INTO v_topic;
 RETURN v_topic;
END $$;
REVOKE ALL ON FUNCTION public.get_checklist_sync_topic(uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_checklist_sync_topic(uuid, text) TO service_role;

CREATE FUNCTION public.can_receive_checklist_sync(p_topic text) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
 SELECT EXISTS (SELECT 1 FROM public.checklist_sync_channels c
 JOIN public.shifts s ON s.id = c.shift_id
 JOIN public.operators o ON lower(o.username) = lower(s.operator_name)
 WHERE c.topic = p_topic AND c.expires_at > now() AND s.check_out_at IS NULL AND o.is_active AND NOT o.is_admin)
$$;
REVOKE ALL ON FUNCTION public.can_receive_checklist_sync(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.can_receive_checklist_sync(text) TO anon, authenticated, service_role;
CREATE POLICY "Receive capability-scoped checklist notifications" ON realtime.messages FOR SELECT TO anon, authenticated
USING (extension = 'broadcast' AND public.can_receive_checklist_sync((SELECT realtime.topic())));

CREATE FUNCTION public.notify_checklist_sync() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE v_topic text;
BEGIN
 IF NEW.checklists IS NOT DISTINCT FROM OLD.checklists THEN RETURN NEW; END IF;
 SELECT topic INTO v_topic FROM public.checklist_sync_channels WHERE shift_id = NEW.id AND expires_at > now();
 IF v_topic IS NOT NULL THEN
  BEGIN
   PERFORM realtime.send('{}'::jsonb, 'changed', v_topic, true);
  EXCEPTION WHEN OTHERS THEN
   RAISE WARNING 'Checklist notification unavailable';
  END;
 END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.notify_checklist_sync() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.notify_checklist_sync() TO service_role;
CREATE TRIGGER checklist_sync_changed AFTER UPDATE OF checklists ON public.shifts FOR EACH ROW EXECUTE FUNCTION public.notify_checklist_sync();