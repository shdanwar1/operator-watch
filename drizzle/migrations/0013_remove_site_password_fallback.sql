CREATE OR REPLACE FUNCTION public.verify_site_password(p_pw text)
RETURNS boolean LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path TO 'public', 'extensions'
AS $$
DECLARE h text;
BEGIN
  SELECT value->>'hash' INTO h FROM public.app_settings WHERE key = 'site_password';
  IF h IS NULL OR p_pw IS NULL THEN
    RETURN false;
  END IF;
  RETURN h = crypt(p_pw, h);
END;
$$;