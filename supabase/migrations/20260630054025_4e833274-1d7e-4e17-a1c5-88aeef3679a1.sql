
-- 1. messages: drop loose insert policy
DROP POLICY IF EXISTS "Session participants can send messages" ON public.messages;

-- 2. sessions: restrict waiting-queue view to authenticated users
DROP POLICY IF EXISTS "Listeners can view waiting and own sessions" ON public.sessions;
CREATE POLICY "Listeners can view waiting and own sessions"
  ON public.sessions FOR SELECT
  TO authenticated
  USING ((status = 'waiting') OR (auth.uid() = listener_id));

-- 3. profiles: prevent role self-escalation via column-level privilege revoke
REVOKE UPDATE (role) ON public.profiles FROM anon, authenticated, public;

-- Recreate update policy scoped to authenticated, keep auth.uid() = id, add WITH CHECK so id can't change
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

-- 4. Storage: avatars bucket
DROP POLICY IF EXISTS "Users can upload their avatar" ON storage.objects;
CREATE POLICY "Users can upload their avatar"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'avatars' AND (auth.uid())::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can update their own avatar"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (bucket_id = 'avatars' AND (auth.uid())::text = (storage.foldername(name))[1])
  WITH CHECK (bucket_id = 'avatars' AND (auth.uid())::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can delete their own avatar"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'avatars' AND (auth.uid())::text = (storage.foldername(name))[1]);

-- 5. Security definer functions: revoke from public/anon/authenticated where not needed.
-- Trigger-only functions: revoke from everyone, triggers run as table owner regardless.
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.create_profile_from_signup_metadata() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.update_updated_at_column() FROM PUBLIC, anon, authenticated;

-- Internal helper: only callable from other definer functions / policies
REVOKE EXECUTE ON FUNCTION public.is_moderator(uuid) FROM PUBLIC, anon, authenticated;

-- accept_chat_request must be callable by signed-in listeners only
REVOKE EXECUTE ON FUNCTION public.accept_chat_request(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.accept_chat_request(uuid) TO authenticated;

-- check_username_available is needed pre-signup (anon) and post-signup; keep anon access
REVOKE EXECUTE ON FUNCTION public.check_username_available(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.check_username_available(text) TO anon, authenticated;

-- 6. Pin search_path on handle_new_user (mutable search_path warning)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
begin
  insert into public.profiles (id)
  values (new.id);
  return new;
end;
$function$;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
