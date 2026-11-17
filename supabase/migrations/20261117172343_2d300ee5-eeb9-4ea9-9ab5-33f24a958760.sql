-- 1. Listener role cannot be self-assigned on insert
CREATE OR REPLACE FUNCTION public.prevent_listener_role_change()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF auth.uid() IS NULL OR public.is_moderator(auth.uid()) THEN
    RETURN NEW; -- server/system context or moderator
  END IF;
  IF TG_OP = 'INSERT' THEN
    NEW.role := 'listener';
  ELSIF NEW.role IS DISTINCT FROM OLD.role THEN
    RAISE EXCEPTION 'Role changes are not permitted';
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS prevent_listener_role_change ON public.listener_profiles;
CREATE TRIGGER prevent_listener_role_change BEFORE INSERT OR UPDATE ON public.listener_profiles
FOR EACH ROW EXECUTE FUNCTION public.prevent_listener_role_change();

-- 2. Certification fields only writable by the server
CREATE OR REPLACE FUNCTION public.protect_formation_certification()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF auth.uid() IS NULL THEN RETURN NEW; END IF; -- service role / system
  IF TG_OP = 'INSERT' THEN
    NEW.bot_passed := false;
    NEW.badge_earned_at := NULL;
  ELSE
    NEW.bot_passed := OLD.bot_passed;
    NEW.badge_earned_at := OLD.badge_earned_at;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.protect_formation_certification() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER protect_formation_certification BEFORE INSERT OR UPDATE ON public.formation_progress
FOR EACH ROW EXECUTE FUNCTION public.protect_formation_certification();

-- 3. Email queue functions: server only, pinned search_path
ALTER FUNCTION public.enqueue_email(text, jsonb) SET search_path = '';
ALTER FUNCTION public.delete_email(text, bigint) SET search_path = '';
ALTER FUNCTION public.read_email_batch(text, integer, integer) SET search_path = '';
ALTER FUNCTION public.move_to_dlq(text, text, bigint, jsonb) SET search_path = '';
REVOKE EXECUTE ON FUNCTION public.enqueue_email(text, jsonb) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.delete_email(text, bigint) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.read_email_batch(text, integer, integer) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.move_to_dlq(text, text, bigint, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.enqueue_email(text, jsonb) TO service_role;
GRANT EXECUTE ON FUNCTION public.delete_email(text, bigint) TO service_role;
GRANT EXECUTE ON FUNCTION public.read_email_batch(text, integer, integer) TO service_role;
GRANT EXECUTE ON FUNCTION public.move_to_dlq(text, text, bigint, jsonb) TO service_role;

-- 4. Philosophy forum readable by signed-in members only
DROP POLICY IF EXISTS "posts readable by all" ON public.philosophy_posts;
CREATE POLICY "posts readable by members" ON public.philosophy_posts FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);
DROP POLICY IF EXISTS "comments readable" ON public.philosophy_comments;
CREATE POLICY "comments readable by members" ON public.philosophy_comments FOR SELECT TO authenticated USING (auth.uid() IS NOT NULL);
REVOKE SELECT ON public.philosophy_posts FROM anon;
REVOKE SELECT ON public.philosophy_comments FROM anon;
CREATE INDEX IF NOT EXISTS philosophy_comments_post_id_idx ON public.philosophy_comments(post_id);

-- 5. Username registry: no direct reads; availability check via boolean-only function
DROP POLICY IF EXISTS "Anyone can check usernames" ON public.username_registry;
CREATE OR REPLACE FUNCTION public.check_username_available(desired_username text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO '' AS $$
  SELECT NOT EXISTS (SELECT 1 FROM public.username_registry WHERE username = lower(nullif(btrim(desired_username), '')))
$$;
GRANT EXECUTE ON FUNCTION public.check_username_available(text) TO anon, authenticated;

-- 6. Storage reads tied to signed-in users
DROP POLICY IF EXISTS "philo docs read" ON storage.objects;
CREATE POLICY "philo docs read by members" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'philosophy-docs' AND auth.uid() IS NOT NULL);
DROP POLICY IF EXISTS "Avatars are public" ON storage.objects;
CREATE POLICY "Avatars readable by members" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'avatars' AND auth.uid() IS NOT NULL);