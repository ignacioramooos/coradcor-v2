CREATE OR REPLACE FUNCTION public.is_platform_member(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT _user_id IS NOT NULL AND (
    EXISTS (SELECT 1 FROM public.seeker_profiles WHERE user_id = _user_id)
    OR EXISTS (SELECT 1 FROM public.listener_profiles WHERE user_id = _user_id)
  )
$$;
REVOKE EXECUTE ON FUNCTION public.is_platform_member(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_platform_member(uuid) TO authenticated;

DROP POLICY IF EXISTS "comments readable by members" ON public.philosophy_comments;
CREATE POLICY "comments readable by members" ON public.philosophy_comments
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.is_platform_member(auth.uid()));

DROP POLICY IF EXISTS "posts readable by members" ON public.philosophy_posts;
CREATE POLICY "posts readable by members" ON public.philosophy_posts
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.is_platform_member(auth.uid()));

DROP POLICY IF EXISTS "philo docs read by members" ON storage.objects;
CREATE POLICY "philo docs read by members" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'philosophy-docs' AND (owner_id = (select auth.uid()::text) OR public.is_platform_member(auth.uid())));

DROP POLICY IF EXISTS "Avatars readable by members" ON storage.objects;
CREATE POLICY "Avatars readable by members" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'avatars' AND (owner_id = (select auth.uid()::text) OR public.is_platform_member(auth.uid())));