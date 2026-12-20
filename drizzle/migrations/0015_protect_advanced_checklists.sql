CREATE FUNCTION public.protect_advanced_checklists() RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$
DECLARE c jsonb; n jsonb;
BEGIN
 FOR c IN SELECT value FROM jsonb_array_elements(COALESCE(OLD.checklists->'classes','[]'::jsonb)) LOOP
  IF c->>'advancedAt' IS NOT NULL THEN
   SELECT value INTO n FROM jsonb_array_elements(COALESCE(NEW.checklists->'classes','[]'::jsonb)) WHERE value->>'classId'=c->>'classId';
   IF n IS NULL OR n->'items' IS DISTINCT FROM c->'items' OR n->'advancedAt' IS DISTINCT FROM c->'advancedAt' THEN RAISE EXCEPTION 'CHECKLIST_LOCKED'; END IF;
  END IF;
 END LOOP;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.protect_advanced_checklists() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER protect_advanced_checklists BEFORE UPDATE OF checklists ON public.shifts FOR EACH ROW EXECUTE FUNCTION public.protect_advanced_checklists();