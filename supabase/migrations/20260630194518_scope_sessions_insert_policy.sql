-- Keep direct session creation authenticated-only; anonymous users cannot own sessions.
DROP POLICY IF EXISTS "Seekers can create sessions" ON public.sessions;

CREATE POLICY "Seekers can create sessions"
  ON public.sessions FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = seeker_id);