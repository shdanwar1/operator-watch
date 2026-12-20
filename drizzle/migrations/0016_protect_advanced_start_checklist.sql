CREATE OR REPLACE FUNCTION public.protect_advanced_checklists() RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$
DECLARE c jsonb; n jsonb;
BEGIN
 IF OLD.checklists->'start'->>'advancedAt' IS NOT NULL AND
 (NEW.checklists->'start'->'items' IS DISTINCT FROM OLD.checklists->'start'->'items' OR
 NEW.checklists->'start'->'advancedAt' IS DISTINCT FROM OLD.checklists->'start'->'advancedAt') THEN
 RAISE EXCEPTION 'CHECKLIST_LOCKED';
 END IF;
 FOR c IN SELECT value FROM jsonb_array_elements(COALESCE(OLD.checklists->'classes','[]'::jsonb)) LOOP
  IF c->>'advancedAt' IS NOT NULL THEN
   SELECT value INTO n FROM jsonb_array_elements(COALESCE(NEW.checklists->'classes','[]'::jsonb)) WHERE value->>'classId'=c->>'classId';
   IF n IS NULL OR n->'items' IS DISTINCT FROM c->'items' OR n->'advancedAt' IS DISTINCT FROM c->'advancedAt' THEN RAISE EXCEPTION 'CHECKLIST_LOCKED'; END IF;
  END IF;
 END LOOP;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.protect_advanced_checklists() FROM PUBLIC, anon, authenticated;
UPDATE public.shifts SET checklists = jsonb_set(checklists, '{start,advancedAt}', to_jsonb(CURRENT_TIMESTAMP::text))
WHERE checklists->'start'->>'advancedAt' IS NULL
AND jsonb_typeof(checklists->'start'->'items') = 'array'
AND jsonb_array_length(checklists->'start'->'items') > 0
AND NOT EXISTS (SELECT 1 FROM jsonb_array_elements(checklists->'start'->'items') AS i WHERE i->>'completed' IS DISTINCT FROM 'true');