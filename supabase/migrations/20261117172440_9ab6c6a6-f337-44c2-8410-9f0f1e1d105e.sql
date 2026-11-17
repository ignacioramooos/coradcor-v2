CREATE OR REPLACE FUNCTION private.check_username_available(desired_username text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO '' AS $$
  SELECT NOT EXISTS (SELECT 1 FROM public.username_registry WHERE username = lower(nullif(btrim(desired_username), '')))
$$;
REVOKE EXECUTE ON FUNCTION private.check_username_available(text) FROM PUBLIC;
GRANT USAGE ON SCHEMA private TO anon, authenticated;
GRANT EXECUTE ON FUNCTION private.check_username_available(text) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.check_username_available(desired_username text)
RETURNS boolean LANGUAGE sql STABLE SECURITY INVOKER SET search_path TO '' AS $$
  SELECT private.check_username_available(desired_username)
$$;
GRANT EXECUTE ON FUNCTION public.check_username_available(text) TO anon, authenticated;