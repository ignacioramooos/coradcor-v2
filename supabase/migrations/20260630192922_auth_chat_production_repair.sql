-- Repair auth-adjacent profile creation, chat policies, and advisor-reported
-- RLS drift after the June 30 auth/chat hardening work.

CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC;
GRANT USAGE ON SCHEMA private TO authenticated;
GRANT USAGE ON SCHEMA private TO service_role;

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

REVOKE ALL ON FUNCTION private.is_moderator(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.is_moderator(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION private.is_moderator(uuid) TO service_role;

CREATE TABLE IF NOT EXISTS public.username_registry (
  username text PRIMARY KEY,
  owner_table text NOT NULL,
  user_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.username_registry ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can check usernames" ON public.username_registry;
CREATE POLICY "Anyone can check usernames"
  ON public.username_registry FOR SELECT
  TO anon, authenticated
  USING (true);

GRANT SELECT ON public.username_registry TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.username_registry TO service_role;

CREATE OR REPLACE FUNCTION private.sync_username_registry()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  old_username text;
  new_username text;
  existing_owner public.username_registry%ROWTYPE;
BEGIN
  IF TG_OP IN ('UPDATE', 'DELETE') THEN
    old_username := lower(nullif(btrim(OLD.username), ''));
  END IF;

  IF TG_OP IN ('INSERT', 'UPDATE') THEN
    new_username := lower(nullif(btrim(NEW.username), ''));
    NEW.username := new_username;
  END IF;

  IF TG_OP = 'UPDATE' AND old_username IS NOT DISTINCT FROM new_username THEN
    RETURN NEW;
  END IF;

  IF old_username IS NOT NULL THEN
    DELETE FROM public.username_registry
     WHERE username = old_username
       AND owner_table = TG_TABLE_NAME
       AND user_id = OLD.user_id;
  END IF;

  IF TG_OP IN ('INSERT', 'UPDATE') AND new_username IS NOT NULL THEN
    SELECT *
      INTO existing_owner
      FROM public.username_registry
     WHERE username = new_username;

    IF FOUND
       AND (existing_owner.owner_table <> TG_TABLE_NAME OR existing_owner.user_id <> NEW.user_id) THEN
      RAISE EXCEPTION 'Username is already taken' USING ERRCODE = '23505';
    END IF;

    INSERT INTO public.username_registry (username, owner_table, user_id)
    VALUES (new_username, TG_TABLE_NAME, NEW.user_id)
    ON CONFLICT (username) DO UPDATE
      SET owner_table = EXCLUDED.owner_table,
          user_id = EXCLUDED.user_id;

    RETURN NEW;
  END IF;

  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION private.sync_username_registry() FROM PUBLIC;

INSERT INTO public.username_registry (username, owner_table, user_id)
SELECT lower(btrim(username)), 'listener_profiles', user_id
  FROM public.listener_profiles
 WHERE nullif(btrim(username), '') IS NOT NULL
ON CONFLICT (username) DO NOTHING;

INSERT INTO public.username_registry (username, owner_table, user_id)
SELECT lower(btrim(username)), 'seeker_profiles', user_id
  FROM public.seeker_profiles
 WHERE nullif(btrim(username), '') IS NOT NULL
ON CONFLICT (username) DO NOTHING;

DROP TRIGGER IF EXISTS sync_listener_profile_username ON public.listener_profiles;
CREATE TRIGGER sync_listener_profile_username
  BEFORE INSERT OR UPDATE OR DELETE ON public.listener_profiles
  FOR EACH ROW
  EXECUTE FUNCTION private.sync_username_registry();

DROP TRIGGER IF EXISTS sync_seeker_profile_username ON public.seeker_profiles;
CREATE TRIGGER sync_seeker_profile_username
  BEFORE INSERT OR UPDATE OR DELETE ON public.seeker_profiles
  FOR EACH ROW
  EXECUTE FUNCTION private.sync_username_registry();
CREATE OR REPLACE FUNCTION public.check_username_available(desired_username text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $$
  SELECT NOT EXISTS (
    SELECT 1
      FROM public.username_registry
     WHERE username = lower(nullif(btrim(desired_username), ''))
  )
$$;

REVOKE ALL ON FUNCTION public.check_username_available(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.check_username_available(text) TO anon, authenticated;

CREATE OR REPLACE FUNCTION private.accept_chat_request(request_id uuid)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  listener uuid := auth.uid();
  request_row public.chat_requests%ROWTYPE;
  new_session_id uuid;
  session_topics text[];
  initial_message text;
BEGIN
  IF listener IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.listener_profiles WHERE user_id = listener) THEN
    RAISE EXCEPTION 'Only listeners can accept chat requests';
  END IF;

  SELECT *
    INTO request_row
    FROM public.chat_requests
   WHERE id = request_id
     AND status = 'pending'
   FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Chat request is no longer available';
  END IF;

  session_topics := COALESCE(NULLIF(request_row.topics, ARRAY[]::text[]), ARRAY[request_row.title]);
  initial_message := NULLIF(btrim(COALESCE(request_row.opening_message, request_row.topic)), '');

  INSERT INTO public.sessions (
    seeker_id,
    listener_id,
    status,
    topic_snippet,
    topics,
    requested_language,
    created_at
  )
  VALUES (
    request_row.seeker_id,
    listener,
    'active',
    request_row.title,
    session_topics,
    request_row.requested_language,
    now()
  )
  RETURNING id INTO new_session_id;

  IF initial_message IS NOT NULL THEN
    INSERT INTO public.messages (session_id, sender_id, content)
    VALUES (new_session_id, request_row.seeker_id, initial_message);
  END IF;

  UPDATE public.chat_requests
     SET status = 'active',
         listener_id = listener,
         session_id = new_session_id,
         updated_at = now()
   WHERE id = request_id;

  RETURN new_session_id;
END;
$$;

REVOKE ALL ON FUNCTION private.accept_chat_request(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.accept_chat_request(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION private.accept_chat_request(uuid) TO service_role;

CREATE OR REPLACE FUNCTION public.accept_chat_request(request_id uuid)
RETURNS uuid
LANGUAGE sql
SECURITY INVOKER
SET search_path = ''
AS $$
  SELECT private.accept_chat_request(request_id)
$$;

REVOKE ALL ON FUNCTION public.accept_chat_request(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.accept_chat_request(uuid) TO authenticated;

DROP POLICY IF EXISTS "Session participants can view messages" ON public.messages;
DROP POLICY IF EXISTS "Session participants see messages" ON public.messages;
DROP POLICY IF EXISTS "Moderators can view all messages" ON public.messages;
DROP POLICY IF EXISTS "Moderators can read all messages" ON public.messages;

CREATE POLICY "Session participants can view messages"
  ON public.messages FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
        FROM public.sessions s
       WHERE s.id = session_id
         AND (
           s.seeker_id = (select auth.uid())
           OR s.listener_id = (select auth.uid())
           OR private.is_moderator((select auth.uid()))
         )
    )
  );

DROP POLICY IF EXISTS "Session participants can send messages" ON public.messages;
DROP POLICY IF EXISTS "Session participants can insert messages" ON public.messages;

CREATE POLICY "Session participants can insert messages"
  ON public.messages FOR INSERT
  TO authenticated
  WITH CHECK (
    (select auth.uid()) = sender_id
    AND EXISTS (
      SELECT 1
        FROM public.sessions s
       WHERE s.id = session_id
         AND s.status = 'active'
         AND (s.seeker_id = (select auth.uid()) OR s.listener_id = (select auth.uid()))
    )
  );

DROP POLICY IF EXISTS "Seekers can view own sessions" ON public.sessions;
DROP POLICY IF EXISTS "Listeners can view waiting and own sessions" ON public.sessions;
DROP POLICY IF EXISTS "Listeners can view their sessions" ON public.sessions;
DROP POLICY IF EXISTS "Users see their own sessions" ON public.sessions;
DROP POLICY IF EXISTS "Moderators can view all sessions" ON public.sessions;
DROP POLICY IF EXISTS "Moderators can read all sessions" ON public.sessions;

CREATE POLICY "Users can view relevant sessions"
  ON public.sessions FOR SELECT
  TO authenticated
  USING (
    seeker_id = (select auth.uid())
    OR listener_id = (select auth.uid())
    OR (
      status = 'waiting'
      AND EXISTS (
        SELECT 1
          FROM public.listener_profiles lp
         WHERE lp.user_id = (select auth.uid())
      )
    )
    OR private.is_moderator((select auth.uid()))
  );

DROP POLICY IF EXISTS "Participants can update sessions" ON public.sessions;
DROP POLICY IF EXISTS "Listeners can update sessions" ON public.sessions;

CREATE POLICY "Session participants can update sessions"
  ON public.sessions FOR UPDATE
  TO authenticated
  USING (seeker_id = (select auth.uid()) OR listener_id = (select auth.uid()))
  WITH CHECK (seeker_id = (select auth.uid()) OR listener_id = (select auth.uid()));

DO $$
BEGIN
  IF to_regclass('public.activity_log') IS NOT NULL THEN
    EXECUTE 'ALTER TABLE public.activity_log ENABLE ROW LEVEL SECURITY';
    EXECUTE 'DROP POLICY IF EXISTS "Users can insert own activity log" ON public.activity_log';
    EXECUTE 'DROP POLICY IF EXISTS "Users can view own activity log" ON public.activity_log';
    EXECUTE 'DROP POLICY IF EXISTS "Users cannot update activity log" ON public.activity_log';
    EXECUTE 'DROP POLICY IF EXISTS "Users cannot delete activity log" ON public.activity_log';
    EXECUTE 'CREATE POLICY "Users can insert own activity log" ON public.activity_log FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id)';
    EXECUTE 'CREATE POLICY "Users can view own activity log" ON public.activity_log FOR SELECT TO authenticated USING ((select auth.uid()) = user_id OR private.is_moderator((select auth.uid())))';
    EXECUTE 'CREATE POLICY "Users cannot update activity log" ON public.activity_log FOR UPDATE TO authenticated USING (false) WITH CHECK (false)';
    EXECUTE 'CREATE POLICY "Users cannot delete activity log" ON public.activity_log FOR DELETE TO authenticated USING (false)';
    EXECUTE 'CREATE INDEX IF NOT EXISTS activity_log_user_id_idx ON public.activity_log (user_id)';
  END IF;

  IF to_regclass('public.advisor_feedback') IS NOT NULL THEN
    EXECUTE 'ALTER TABLE public.advisor_feedback ENABLE ROW LEVEL SECURITY';
    EXECUTE 'DROP POLICY IF EXISTS "Listeners can manage own advisor feedback" ON public.advisor_feedback';
    EXECUTE 'DROP POLICY IF EXISTS "Listeners can view own advisor feedback" ON public.advisor_feedback';
    EXECUTE 'DROP POLICY IF EXISTS "Listeners can insert own advisor feedback" ON public.advisor_feedback';
    EXECUTE 'DROP POLICY IF EXISTS "Listeners can update own advisor feedback" ON public.advisor_feedback';
    EXECUTE 'DROP POLICY IF EXISTS "Listeners cannot delete advisor feedback" ON public.advisor_feedback';
    EXECUTE 'DROP POLICY IF EXISTS "Moderators can view advisor feedback" ON public.advisor_feedback';
    EXECUTE 'CREATE POLICY "Listeners can view own advisor feedback" ON public.advisor_feedback FOR SELECT TO authenticated USING (listener_id = (select auth.uid()) OR EXISTS (SELECT 1 FROM public.sessions s WHERE s.id = session_id AND s.listener_id = (select auth.uid())) OR private.is_moderator((select auth.uid())))';
    EXECUTE 'CREATE POLICY "Listeners can insert own advisor feedback" ON public.advisor_feedback FOR INSERT TO authenticated WITH CHECK (listener_id = (select auth.uid()) OR EXISTS (SELECT 1 FROM public.sessions s WHERE s.id = session_id AND s.listener_id = (select auth.uid())))';
    EXECUTE 'CREATE POLICY "Listeners can update own advisor feedback" ON public.advisor_feedback FOR UPDATE TO authenticated USING (listener_id = (select auth.uid()) OR EXISTS (SELECT 1 FROM public.sessions s WHERE s.id = session_id AND s.listener_id = (select auth.uid()))) WITH CHECK (listener_id = (select auth.uid()) OR EXISTS (SELECT 1 FROM public.sessions s WHERE s.id = session_id AND s.listener_id = (select auth.uid())))';
    EXECUTE 'CREATE POLICY "Listeners cannot delete advisor feedback" ON public.advisor_feedback FOR DELETE TO authenticated USING (false)';
    EXECUTE 'CREATE INDEX IF NOT EXISTS advisor_feedback_listener_id_idx ON public.advisor_feedback (listener_id)';
    EXECUTE 'CREATE INDEX IF NOT EXISTS advisor_feedback_session_id_idx ON public.advisor_feedback (session_id)';
  END IF;

  IF to_regclass('public.call_sessions') IS NOT NULL THEN
    EXECUTE 'ALTER TABLE public.call_sessions ENABLE ROW LEVEL SECURITY';
    EXECUTE 'DROP POLICY IF EXISTS "Session participants can manage call sessions" ON public.call_sessions';
    EXECUTE 'DROP POLICY IF EXISTS "Session participants can view call sessions" ON public.call_sessions';
    EXECUTE 'DROP POLICY IF EXISTS "Session participants can insert call sessions" ON public.call_sessions';
    EXECUTE 'DROP POLICY IF EXISTS "Session participants can update call sessions" ON public.call_sessions';
    EXECUTE 'DROP POLICY IF EXISTS "Session participants cannot delete call sessions" ON public.call_sessions';
    EXECUTE 'DROP POLICY IF EXISTS "Moderators can view call sessions" ON public.call_sessions';
    EXECUTE 'CREATE POLICY "Session participants can view call sessions" ON public.call_sessions FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.sessions s WHERE s.id = session_id AND (s.seeker_id = (select auth.uid()) OR s.listener_id = (select auth.uid()))) OR private.is_moderator((select auth.uid())))';
    EXECUTE 'CREATE POLICY "Session participants can insert call sessions" ON public.call_sessions FOR INSERT TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM public.sessions s WHERE s.id = session_id AND (s.seeker_id = (select auth.uid()) OR s.listener_id = (select auth.uid()))))';
    EXECUTE 'CREATE POLICY "Session participants can update call sessions" ON public.call_sessions FOR UPDATE TO authenticated USING (EXISTS (SELECT 1 FROM public.sessions s WHERE s.id = session_id AND (s.seeker_id = (select auth.uid()) OR s.listener_id = (select auth.uid())))) WITH CHECK (EXISTS (SELECT 1 FROM public.sessions s WHERE s.id = session_id AND (s.seeker_id = (select auth.uid()) OR s.listener_id = (select auth.uid()))))';
    EXECUTE 'CREATE POLICY "Session participants cannot delete call sessions" ON public.call_sessions FOR DELETE TO authenticated USING (false)';
    EXECUTE 'CREATE INDEX IF NOT EXISTS call_sessions_session_id_idx ON public.call_sessions (session_id)';
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS chat_requests_seeker_id_idx ON public.chat_requests (seeker_id);
CREATE INDEX IF NOT EXISTS chat_requests_listener_id_idx ON public.chat_requests (listener_id);
CREATE INDEX IF NOT EXISTS chat_requests_session_id_idx ON public.chat_requests (session_id);
CREATE INDEX IF NOT EXISTS messages_session_id_idx ON public.messages (session_id);
CREATE INDEX IF NOT EXISTS messages_sender_id_idx ON public.messages (sender_id);
CREATE INDEX IF NOT EXISTS sessions_seeker_id_idx ON public.sessions (seeker_id);
CREATE INDEX IF NOT EXISTS sessions_listener_id_idx ON public.sessions (listener_id);