-- Fix thank_you_wall security, RLS InitPlan performance, duplicate permissive policies,
-- email queue RPC privileges, unindexed foreign keys, and schema drift:
-- 1. Revoke direct anon access on referral_codes and referrals, drop the broad
--    anon SELECT policy on referral_codes, drop public.resolve_referral_code(TEXT),
--    move get_thank_you_wall() and claim_referral(TEXT) SECURITY DEFINER bodies
--    into schema `private`, and back thank_you_wall with private.get_thank_you_wall()
--    that masks user_id into a salted hash `id` and only returns rows with >= 5 referrals.
-- 2. Lock down email queue RPCs (enqueue_email, read_email_batch, delete_email, move_to_dlq)
--    with fixed search_path = public, pgmq and service_role-only execution.
-- 3. Reconcile seeker_profiles, listener_profiles, formation_progress,
--    breathing_sessions, journal_entries, advisor_feedback, messages flagging,
--    dashboard_widgets ('grounding' type), and enum values used by the frontend.
-- 4. Fix all remaining 0003_auth_rls_initplan, 0006_multiple_permissive_policies,
--    and 0001_unindexed_foreign_keys warnings across public tables.

CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC;
GRANT USAGE ON SCHEMA private TO anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION private.is_moderator(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.listener_profiles
    WHERE user_id = _user_id
      AND role IN ('moderator', 'admin')
  )
$$;

REVOKE ALL ON FUNCTION private.is_moderator(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.is_moderator(uuid) TO authenticated, service_role;

-- Lock down email queue RPC wrappers (0011, 0028, 0029)
ALTER FUNCTION public.enqueue_email(text, jsonb) SET search_path = public, pgmq;
ALTER FUNCTION public.read_email_batch(text, integer, integer) SET search_path = public, pgmq;
ALTER FUNCTION public.delete_email(text, bigint) SET search_path = public, pgmq;
ALTER FUNCTION public.move_to_dlq(text, text, bigint, jsonb) SET search_path = public, pgmq;

REVOKE ALL ON FUNCTION public.enqueue_email(text, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.enqueue_email(text, jsonb) TO service_role;

REVOKE ALL ON FUNCTION public.read_email_batch(text, integer, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.read_email_batch(text, integer, integer) TO service_role;

REVOKE ALL ON FUNCTION public.delete_email(text, bigint) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.delete_email(text, bigint) TO service_role;

REVOKE ALL ON FUNCTION public.move_to_dlq(text, text, bigint, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.move_to_dlq(text, text, bigint, jsonb) TO service_role;

-- Referrals & Thank You Wall security (eliminate 0028 / 0029 warnings)
DROP POLICY IF EXISTS "Public read for wall aggregation" ON public.referral_codes;

REVOKE ALL ON public.referrals FROM PUBLIC, anon;
REVOKE ALL ON public.referral_codes FROM PUBLIC, anon;

DROP FUNCTION IF EXISTS public.resolve_referral_code(TEXT);

CREATE OR REPLACE FUNCTION private.claim_referral(_code TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _referrer UUID;
  _me UUID := auth.uid();
BEGIN
  IF _me IS NULL THEN
    RETURN FALSE;
  END IF;

  SELECT user_id INTO _referrer FROM public.referral_codes WHERE code = _code;
  IF _referrer IS NULL OR _referrer = _me THEN
    RETURN FALSE;
  END IF;

  INSERT INTO public.referrals (referrer_user_id, referred_user_id, code)
  VALUES (_referrer, _me, _code)
  ON CONFLICT (referred_user_id) DO NOTHING;

  RETURN TRUE;
END;
$$;

REVOKE ALL ON FUNCTION private.claim_referral(TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.claim_referral(TEXT) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.claim_referral(_code TEXT)
RETURNS BOOLEAN
LANGUAGE sql
SECURITY INVOKER
SET search_path = ''
AS $$
  SELECT private.claim_referral(_code)
$$;

REVOKE ALL ON FUNCTION public.claim_referral(TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.claim_referral(TEXT) TO authenticated;

-- Use (select auth.uid()) InitPlan caching on referral_codes and referrals policies
DROP POLICY IF EXISTS "Users manage their own referral code" ON public.referral_codes;
CREATE POLICY "Users manage their own referral code"
  ON public.referral_codes FOR ALL
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users see referrals they made" ON public.referrals;
CREATE POLICY "Users see referrals they made"
  ON public.referrals FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = referrer_user_id OR (select auth.uid()) = referred_user_id);

CREATE INDEX IF NOT EXISTS referrals_referrer_created_idx
  ON public.referrals (referrer_user_id, created_at);

-- Replace thank_you_wall view & function so raw auth.users.id is never exposed
-- and no public SECURITY DEFINER function triggers 0028/0029
DROP VIEW IF EXISTS public.thank_you_wall;
DROP FUNCTION IF EXISTS public.get_thank_you_wall();

CREATE OR REPLACE FUNCTION private.get_thank_you_wall()
RETURNS TABLE (
  id UUID,
  display_name TEXT,
  referral_count BIGINT,
  first_referral_at TIMESTAMPTZ,
  latest_referral_at TIMESTAMPTZ
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    md5(rc.user_id::text || ':cac_thank_you_wall')::uuid AS id,
    COALESCE(NULLIF(btrim(rc.display_name), ''), 'Anonymous friend') AS display_name,
    COUNT(r.id) AS referral_count,
    MIN(r.created_at) AS first_referral_at,
    MAX(r.created_at) AS latest_referral_at
  FROM public.referral_codes rc
  JOIN public.referrals r ON r.referrer_user_id = rc.user_id
  GROUP BY rc.user_id, rc.display_name
  HAVING COUNT(r.id) >= 5
$$;

REVOKE ALL ON FUNCTION private.get_thank_you_wall() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.get_thank_you_wall() TO anon, authenticated, service_role;

CREATE OR REPLACE VIEW public.thank_you_wall
WITH (security_invoker = true)
AS
SELECT
  id,
  display_name,
  referral_count,
  first_referral_at,
  latest_referral_at
FROM private.get_thank_you_wall();

REVOKE ALL ON public.thank_you_wall FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.thank_you_wall TO anon, authenticated, service_role;

-- Reconcile appearance columns on seeker_profiles and listener_profiles
ALTER TABLE public.seeker_profiles
  ADD COLUMN IF NOT EXISTS theme TEXT DEFAULT 'light',
  ADD COLUMN IF NOT EXISTS chat_bg_url TEXT,
  ADD COLUMN IF NOT EXISTS chat_bg_intensity INTEGER DEFAULT 20,
  ADD COLUMN IF NOT EXISTS preferred_language TEXT DEFAULT 'en';

ALTER TABLE public.listener_profiles
  ADD COLUMN IF NOT EXISTS avatar_url TEXT,
  ADD COLUMN IF NOT EXISTS theme TEXT DEFAULT 'light',
  ADD COLUMN IF NOT EXISTS chat_bg_url TEXT,
  ADD COLUMN IF NOT EXISTS chat_bg_intensity INTEGER DEFAULT 20,
  ADD COLUMN IF NOT EXISTS preferred_language TEXT DEFAULT 'en';

-- Reconcile formation_progress, breathing_sessions, advisor_feedback, and journal_entries columns
ALTER TABLE public.formation_progress
  ADD COLUMN IF NOT EXISTS quiz_answers JSONB DEFAULT '{}'::jsonb;

ALTER TABLE public.breathing_sessions
  ADD COLUMN IF NOT EXISTS pattern TEXT,
  ADD COLUMN IF NOT EXISTS mood_after TEXT;

ALTER TABLE public.advisor_feedback
  ADD COLUMN IF NOT EXISTS suggestion_text TEXT;

ALTER TABLE public.journal_entries
  ADD COLUMN IF NOT EXISTS shared_fragment TEXT,
  ADD COLUMN IF NOT EXISTS listener_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS read_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS journal_entries_listener_id_idx
  ON public.journal_entries (listener_id)
  WHERE listener_id IS NOT NULL;

DROP POLICY IF EXISTS "user_owns_entries" ON public.journal_entries;
DROP POLICY IF EXISTS "Listeners can view entries shared with them" ON public.journal_entries;
DROP POLICY IF EXISTS "Listeners can mark shared entries as read" ON public.journal_entries;
DROP POLICY IF EXISTS "journal_entries_select_own" ON public.journal_entries;
DROP POLICY IF EXISTS "Assigned listeners can view shared journal entries" ON public.journal_entries;
DROP POLICY IF EXISTS "journal_entries_select_own_or_assigned" ON public.journal_entries;
CREATE POLICY "journal_entries_select_own_or_assigned"
  ON public.journal_entries FOR SELECT
  TO authenticated
  USING (
    user_id = (select auth.uid())
    OR (
      listener_id = (select auth.uid())
      AND visibility::text <> 'private'
    )
  );

DROP POLICY IF EXISTS "journal_entries_insert_own" ON public.journal_entries;
CREATE POLICY "journal_entries_insert_own"
  ON public.journal_entries FOR INSERT
  TO authenticated
  WITH CHECK (user_id = (select auth.uid()));

DROP POLICY IF EXISTS "journal_entries_update_own" ON public.journal_entries;
DROP POLICY IF EXISTS "Assigned listeners can mark shared journal entries read" ON public.journal_entries;
DROP POLICY IF EXISTS "journal_entries_update_own_or_assigned" ON public.journal_entries;
CREATE POLICY "journal_entries_update_own_or_assigned"
  ON public.journal_entries FOR UPDATE
  TO authenticated
  USING (
    user_id = (select auth.uid())
    OR (
      listener_id = (select auth.uid())
      AND visibility::text <> 'private'
    )
  )
  WITH CHECK (
    user_id = (select auth.uid())
    OR (
      listener_id = (select auth.uid())
      AND visibility::text <> 'private'
    )
  );

DROP POLICY IF EXISTS "journal_entries_delete_own" ON public.journal_entries;
CREATE POLICY "journal_entries_delete_own"
  ON public.journal_entries FOR DELETE
  TO authenticated
  USING (user_id = (select auth.uid()));

-- Allow session participants to flag messages (column-restricted to flagged)
REVOKE UPDATE ON public.messages FROM authenticated;
GRANT UPDATE (flagged) ON public.messages TO authenticated;

DROP POLICY IF EXISTS "Session participants can flag messages" ON public.messages;
CREATE POLICY "Session participants can flag messages"
  ON public.messages FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.sessions s
      WHERE s.id = messages.session_id
        AND (
          s.seeker_id = (select auth.uid())
          OR s.listener_id = (select auth.uid())
        )
    )
  )
  WITH CHECK (
    flagged = true
    AND EXISTS (
      SELECT 1
      FROM public.sessions s
      WHERE s.id = messages.session_id
        AND (
          s.seeker_id = (select auth.uid())
          OR s.listener_id = (select auth.uid())
        )
    )
  );

-- Update prevent_listener_role_change trigger function to use private.is_moderator
CREATE OR REPLACE FUNCTION public.prevent_listener_role_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF NEW.role IS DISTINCT FROM OLD.role
     AND NOT private.is_moderator((select auth.uid())) THEN
    RAISE EXCEPTION 'Role changes are not permitted';
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.prevent_listener_role_change() FROM PUBLIC, anon, authenticated;

-- Update evaluations policies to use private.is_moderator((select auth.uid()))
DROP POLICY IF EXISTS "Moderators can insert evaluations" ON public.evaluations;
DROP POLICY IF EXISTS "Moderators can view evaluations" ON public.evaluations;
DROP POLICY IF EXISTS "Moderators can read evaluations" ON public.evaluations;

CREATE POLICY "Moderators can insert evaluations"
  ON public.evaluations FOR INSERT
  TO authenticated
  WITH CHECK (
    private.is_moderator((select auth.uid()))
    AND (select auth.uid()) = moderator_id
  );

CREATE POLICY "Moderators can view evaluations"
  ON public.evaluations FOR SELECT
  TO authenticated
  USING (private.is_moderator((select auth.uid())));

-- Moderator & owner RLS on listener_profiles and formation_progress
DROP POLICY IF EXISTS "Users can view own profile" ON public.listener_profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON public.listener_profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.listener_profiles;
DROP POLICY IF EXISTS "Listeners can view own profile" ON public.listener_profiles;
DROP POLICY IF EXISTS "Listeners can insert own profile" ON public.listener_profiles;
DROP POLICY IF EXISTS "Listeners can update own profile" ON public.listener_profiles;
DROP POLICY IF EXISTS "Listeners can delete own profile" ON public.listener_profiles;
DROP POLICY IF EXISTS "Listeners cannot delete profiles" ON public.listener_profiles;
DROP POLICY IF EXISTS "Moderators can view listener profiles" ON public.listener_profiles;
DROP POLICY IF EXISTS "Moderators can view all profiles" ON public.listener_profiles;

CREATE POLICY "Listeners can view own profile"
  ON public.listener_profiles FOR SELECT
  TO authenticated
  USING (
    (select auth.uid()) = user_id
    OR private.is_moderator((select auth.uid()))
  );

CREATE POLICY "Listeners can insert own profile"
  ON public.listener_profiles FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Listeners can update own profile"
  ON public.listener_profiles FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Listeners can delete own profile"
  ON public.listener_profiles FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users see own formation" ON public.formation_progress;
DROP POLICY IF EXISTS "Moderators can view all formation progress" ON public.formation_progress;
DROP POLICY IF EXISTS "Users can view own formation progress" ON public.formation_progress;
DROP POLICY IF EXISTS "Users can insert own formation progress" ON public.formation_progress;
DROP POLICY IF EXISTS "Users can update own formation progress" ON public.formation_progress;

CREATE POLICY "Users can view own formation progress"
  ON public.formation_progress FOR SELECT
  TO authenticated
  USING (
    (select auth.uid()) = user_id
    OR private.is_moderator((select auth.uid()))
  );

CREATE POLICY "Users can insert own formation progress"
  ON public.formation_progress FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Users can update own formation progress"
  ON public.formation_progress FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

-- Update profiles policies (if table exists) and drop public.is_moderator(UUID)
DO $$
DECLARE
  owner_column text;
BEGIN
  IF to_regclass('public.profiles') IS NOT NULL THEN
    SELECT CASE
             WHEN EXISTS (
               SELECT 1 FROM information_schema.columns
               WHERE table_schema = 'public'
                 AND table_name = 'profiles'
                 AND column_name = 'user_id'
             )
             THEN 'user_id'
             ELSE 'id'
           END
      INTO owner_column;

    EXECUTE 'DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles';
    EXECUTE 'DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles';
    EXECUTE 'DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles';
    EXECUTE 'DROP POLICY IF EXISTS "Users cannot delete profiles" ON public.profiles';
    EXECUTE 'DROP POLICY IF EXISTS "Moderators can view all profiles" ON public.profiles';

    EXECUTE format(
      'CREATE POLICY "Users can view own profile" ON public.profiles FOR SELECT TO authenticated USING ((select auth.uid()) = %I OR private.is_moderator((select auth.uid())))',
      owner_column
    );
    EXECUTE format(
      'CREATE POLICY "Users can insert own profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = %I)',
      owner_column
    );
    EXECUTE format(
      'CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE TO authenticated USING ((select auth.uid()) = %I) WITH CHECK ((select auth.uid()) = %I)',
      owner_column,
      owner_column
    );
  END IF;
END $$;

DROP FUNCTION IF EXISTS public.is_moderator(UUID);

-- Replace auth.role() = 'service_role' with TO service_role on email tables (0003_auth_rls_initplan)
DROP POLICY IF EXISTS "Service role can read send log" ON public.email_send_log;
DROP POLICY IF EXISTS "Service role can insert send log" ON public.email_send_log;
DROP POLICY IF EXISTS "Service role can update send log" ON public.email_send_log;

CREATE POLICY "Service role can read send log"
  ON public.email_send_log FOR SELECT
  TO service_role
  USING (true);

CREATE POLICY "Service role can insert send log"
  ON public.email_send_log FOR INSERT
  TO service_role
  WITH CHECK (true);

CREATE POLICY "Service role can update send log"
  ON public.email_send_log FOR UPDATE
  TO service_role
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "Service role can manage send state" ON public.email_send_state;
CREATE POLICY "Service role can manage send state"
  ON public.email_send_state FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "Service role can read tokens" ON public.email_unsubscribe_tokens;
DROP POLICY IF EXISTS "Service role can insert tokens" ON public.email_unsubscribe_tokens;
DROP POLICY IF EXISTS "Service role can mark tokens as used" ON public.email_unsubscribe_tokens;

CREATE POLICY "Service role can read tokens"
  ON public.email_unsubscribe_tokens FOR SELECT
  TO service_role
  USING (true);

CREATE POLICY "Service role can insert tokens"
  ON public.email_unsubscribe_tokens FOR INSERT
  TO service_role
  WITH CHECK (true);

CREATE POLICY "Service role can mark tokens as used"
  ON public.email_unsubscribe_tokens FOR UPDATE
  TO service_role
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "Service role can read suppressed emails" ON public.suppressed_emails;
DROP POLICY IF EXISTS "Service role can insert suppressed emails" ON public.suppressed_emails;

CREATE POLICY "Service role can read suppressed emails"
  ON public.suppressed_emails FOR SELECT
  TO service_role
  USING (true);

CREATE POLICY "Service role can insert suppressed emails"
  ON public.suppressed_emails FOR INSERT
  TO service_role
  WITH CHECK (true);

-- Consolidate aura_sessions policies (0003 & 0006)
DROP POLICY IF EXISTS "Seekers see own aura sessions" ON public.aura_sessions;
DROP POLICY IF EXISTS "Users can view own aura sessions" ON public.aura_sessions;
DROP POLICY IF EXISTS "Users can insert own aura sessions" ON public.aura_sessions;
DROP POLICY IF EXISTS "Users can update own aura sessions" ON public.aura_sessions;

CREATE POLICY "Users can view own aura sessions"
  ON public.aura_sessions FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = seeker_id);

CREATE POLICY "Users can insert own aura sessions"
  ON public.aura_sessions FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = seeker_id);

CREATE POLICY "Users can update own aura sessions"
  ON public.aura_sessions FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = seeker_id)
  WITH CHECK ((select auth.uid()) = seeker_id);

-- Consolidate chat_requests policies (0003 & 0006)
DROP POLICY IF EXISTS "Listeners can view pending and own chat requests" ON public.chat_requests;
DROP POLICY IF EXISTS "Seekers can view own chat requests" ON public.chat_requests;
DROP POLICY IF EXISTS "Users can view relevant chat requests" ON public.chat_requests;
DROP POLICY IF EXISTS "Seekers can create own chat requests" ON public.chat_requests;
DROP POLICY IF EXISTS "Seekers can cancel own pending chat requests" ON public.chat_requests;

CREATE POLICY "Users can view relevant chat requests"
  ON public.chat_requests FOR SELECT
  TO authenticated
  USING (
    (select auth.uid()) = seeker_id
    OR (select auth.uid()) = listener_id
    OR (
      status = 'pending'
      AND EXISTS (
        SELECT 1
        FROM public.listener_profiles
        WHERE user_id = (select auth.uid())
      )
    )
  );

CREATE POLICY "Seekers can create own chat requests"
  ON public.chat_requests FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = seeker_id);

CREATE POLICY "Seekers can cancel own pending chat requests"
  ON public.chat_requests FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = seeker_id AND status = 'pending')
  WITH CHECK ((select auth.uid()) = seeker_id AND status = 'cancelled');

-- Optimize breathing_sessions, counters, memory_shelf, mood_logs, session_ratings, simulation_sessions (0003 & 0006)
DROP POLICY IF EXISTS "user_owns_breathing_sessions" ON public.breathing_sessions;
CREATE POLICY "user_owns_breathing_sessions"
  ON public.breathing_sessions FOR ALL
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "user_owns_counters" ON public.counters;
DROP POLICY IF EXISTS "counters_select_own" ON public.counters;
DROP POLICY IF EXISTS "counters_insert_own" ON public.counters;
DROP POLICY IF EXISTS "counters_update_own" ON public.counters;
DROP POLICY IF EXISTS "counters_delete_own" ON public.counters;

CREATE POLICY "counters_select_own"
  ON public.counters FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE POLICY "counters_insert_own"
  ON public.counters FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "counters_update_own"
  ON public.counters FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "counters_delete_own"
  ON public.counters FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "user_owns_shelf" ON public.memory_shelf;
DROP POLICY IF EXISTS "memory_shelf_select_own" ON public.memory_shelf;
DROP POLICY IF EXISTS "memory_shelf_insert_own" ON public.memory_shelf;
DROP POLICY IF EXISTS "memory_shelf_update_own" ON public.memory_shelf;
DROP POLICY IF EXISTS "memory_shelf_delete_own" ON public.memory_shelf;

CREATE POLICY "memory_shelf_select_own"
  ON public.memory_shelf FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE POLICY "memory_shelf_insert_own"
  ON public.memory_shelf FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "memory_shelf_update_own"
  ON public.memory_shelf FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "memory_shelf_delete_own"
  ON public.memory_shelf FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "user_owns_moods" ON public.mood_logs;
DROP POLICY IF EXISTS "mood_logs_select_own" ON public.mood_logs;
DROP POLICY IF EXISTS "mood_logs_insert_own" ON public.mood_logs;
DROP POLICY IF EXISTS "mood_logs_update_own" ON public.mood_logs;
DROP POLICY IF EXISTS "mood_logs_delete_own" ON public.mood_logs;

CREATE POLICY "mood_logs_select_own"
  ON public.mood_logs FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE POLICY "mood_logs_insert_own"
  ON public.mood_logs FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "mood_logs_update_own"
  ON public.mood_logs FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "mood_logs_delete_own"
  ON public.mood_logs FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can insert own ratings" ON public.session_ratings;
DROP POLICY IF EXISTS "Users can view own ratings" ON public.session_ratings;

CREATE POLICY "Users can insert own ratings"
  ON public.session_ratings FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Users can view own ratings"
  ON public.session_ratings FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

DO $$
DECLARE
  pol record;
BEGIN
  IF to_regclass('public.simulation_sessions') IS NOT NULL THEN
    FOR pol IN
      SELECT policyname
      FROM pg_policies
      WHERE schemaname = 'public'
        AND tablename = 'simulation_sessions'
    LOOP
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.simulation_sessions', pol.policyname);
    END LOOP;

    EXECUTE 'CREATE POLICY "Users can view own simulation sessions" ON public.simulation_sessions FOR SELECT TO authenticated USING ((select auth.uid()) = user_id)';
    EXECUTE 'CREATE POLICY "Users can insert own simulation sessions" ON public.simulation_sessions FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id)';
    EXECUTE 'CREATE POLICY "Users can update own simulation sessions" ON public.simulation_sessions FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id)';
  END IF;
END $$;

-- Allow 'grounding' widget type and optimize dashboard_widgets RLS policy
DO $$
DECLARE
  _conname text;
BEGIN
  SELECT c.conname INTO _conname
  FROM pg_constraint c
  JOIN pg_class cl ON cl.oid = c.conrelid
  JOIN pg_namespace n ON n.oid = cl.relnamespace
  WHERE n.nspname = 'public'
    AND cl.relname = 'dashboard_widgets'
    AND c.contype = 'c'
    AND pg_get_constraintdef(c.oid) ILIKE '%type%';
  IF _conname IS NOT NULL THEN
    EXECUTE format('ALTER TABLE public.dashboard_widgets DROP CONSTRAINT %I', _conname);
  END IF;
END $$;

ALTER TABLE public.dashboard_widgets
  ADD CONSTRAINT dashboard_widgets_type_check CHECK (
    type = ANY (
      ARRAY[
        'sticky_note'::text,
        'mood_reflection'::text,
        'counter'::text,
        'journal_quick'::text,
        'emotional_weather'::text,
        'today_i_am'::text,
        'memory_shelf'::text,
        'one_thing_helped'::text,
        'breathe'::text,
        'quote'::text,
        'grounding'::text
      ]
    )
  );

DROP POLICY IF EXISTS "user_owns_widgets" ON public.dashboard_widgets;
CREATE POLICY "user_owns_widgets"
  ON public.dashboard_widgets FOR ALL
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

-- Add missing foreign key indexes (0001_unindexed_foreign_keys)
CREATE INDEX IF NOT EXISTS aura_sessions_seeker_id_idx ON public.aura_sessions (seeker_id);
CREATE INDEX IF NOT EXISTS breathing_sessions_user_id_idx ON public.breathing_sessions (user_id);
CREATE INDEX IF NOT EXISTS evaluations_moderator_id_idx ON public.evaluations (moderator_id);
CREATE INDEX IF NOT EXISTS evaluations_session_id_idx ON public.evaluations (session_id);
CREATE INDEX IF NOT EXISTS memory_shelf_source_entry_id_idx ON public.memory_shelf (source_entry_id);
CREATE INDEX IF NOT EXISTS session_ratings_user_id_idx ON public.session_ratings (user_id);
CREATE INDEX IF NOT EXISTS simulation_sessions_user_id_idx ON public.simulation_sessions (user_id);

-- Extend enums idempotently for UI compatibility
ALTER TYPE public.counter_type ADD VALUE IF NOT EXISTS 'since';
ALTER TYPE public.counter_type ADD VALUE IF NOT EXISTS 'times';

ALTER TYPE public.emotional_weather ADD VALUE IF NOT EXISTS 'clear';
ALTER TYPE public.emotional_weather ADD VALUE IF NOT EXISTS 'heavy';
ALTER TYPE public.emotional_weather ADD VALUE IF NOT EXISTS 'warming_up';

ALTER TYPE public.journal_visibility ADD VALUE IF NOT EXISTS 'shared_full';
ALTER TYPE public.journal_visibility ADD VALUE IF NOT EXISTS 'shared_summary';
ALTER TYPE public.journal_visibility ADD VALUE IF NOT EXISTS 'shared_sentence';
