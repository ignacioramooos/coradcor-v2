-- Harden bottle_letters RLS so seekers cannot read or claim other seekers' open letters,
-- and only certified peer listeners (listener_profiles + formation_progress completed) can claim/answer.

ALTER POLICY "listener_select_open_or_claimed_letters" ON public.bottle_letters
  USING (
    (select auth.uid()) = listener_id
    OR (
      status = 'open'
      AND EXISTS (
        SELECT 1
        FROM public.listener_profiles lp
        WHERE lp.user_id = (select auth.uid())
      )
    )
  );

ALTER POLICY "listener_update_letters" ON public.bottle_letters
  USING (
    (select auth.uid()) = listener_id
    OR (
      status = 'open'
      AND (select auth.uid()) <> seeker_id
      AND EXISTS (
        SELECT 1
        FROM public.listener_profiles lp
        JOIN public.formation_progress fp ON fp.user_id = lp.user_id
        WHERE lp.user_id = (select auth.uid())
          AND (fp.bot_passed = true OR fp.badge_earned_at IS NOT NULL)
      )
    )
    OR (select auth.uid()) = seeker_id
  )
  WITH CHECK (
    (
      (select auth.uid()) = listener_id
      AND (select auth.uid()) <> seeker_id
      AND EXISTS (
        SELECT 1
        FROM public.listener_profiles lp
        JOIN public.formation_progress fp ON fp.user_id = lp.user_id
        WHERE lp.user_id = (select auth.uid())
          AND (fp.bot_passed = true OR fp.badge_earned_at IS NOT NULL)
      )
    )
    OR ((select auth.uid()) = seeker_id AND status = 'archived')
  );
