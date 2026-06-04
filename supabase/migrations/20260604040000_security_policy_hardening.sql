-- Security hardening pass for RLS, Realtime authorization, storage ownership,
-- role immutability, and exposed SECURITY DEFINER functions.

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

CREATE OR REPLACE FUNCTION public.is_moderator(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $$
  SELECT private.is_moderator(_user_id)
$$;

REVOKE ALL ON FUNCTION public.is_moderator(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_moderator(uuid) TO service_role;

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

CREATE OR REPLACE FUNCTION private.prevent_self_role_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  owner_column text := TG_ARGV[0];
  owner_id uuid;
  old_role text;
  new_role text;
BEGIN
  owner_id := (to_jsonb(OLD) ->> owner_column)::uuid;
  old_role := to_jsonb(OLD) ->> 'role';
  new_role := to_jsonb(NEW) ->> 'role';

  IF old_role IS DISTINCT FROM new_role AND auth.uid() = owner_id THEN
    RAISE EXCEPTION 'Users cannot change their own role';
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION private.prevent_self_role_change() FROM PUBLIC;

DROP TRIGGER IF EXISTS prevent_listener_profiles_self_role_change ON public.listener_profiles;
CREATE TRIGGER prevent_listener_profiles_self_role_change
  BEFORE UPDATE ON public.listener_profiles
  FOR EACH ROW
  EXECUTE FUNCTION private.prevent_self_role_change('user_id');

DROP POLICY IF EXISTS "Listeners can view waiting and own sessions" ON public.sessions;
CREATE POLICY "Listeners can view waiting and own sessions"
  ON public.sessions FOR SELECT
  TO authenticated
  USING (
    (
      status = 'waiting'
      AND EXISTS (
        SELECT 1
          FROM public.listener_profiles
         WHERE user_id = auth.uid()
      )
    )
    OR auth.uid() = listener_id
  );

DROP POLICY IF EXISTS "Session participants can send messages" ON public.messages;
DROP POLICY IF EXISTS "Session participants can insert messages" ON public.messages;
CREATE POLICY "Session participants can insert messages"
  ON public.messages FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = sender_id
    AND EXISTS (
      SELECT 1
        FROM public.sessions s
       WHERE s.id = session_id
         AND s.status = 'active'
         AND (s.seeker_id = auth.uid() OR s.listener_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "Moderators can view all sessions" ON public.sessions;
CREATE POLICY "Moderators can view all sessions"
  ON public.sessions FOR SELECT
  TO authenticated
  USING (private.is_moderator(auth.uid()));

DROP POLICY IF EXISTS "Moderators can view all messages" ON public.messages;
CREATE POLICY "Moderators can view all messages"
  ON public.messages FOR SELECT
  TO authenticated
  USING (private.is_moderator(auth.uid()));

DROP POLICY IF EXISTS "Moderators can insert evaluations" ON public.evaluations;
CREATE POLICY "Moderators can insert evaluations"
  ON public.evaluations FOR INSERT
  TO authenticated
  WITH CHECK (private.is_moderator(auth.uid()) AND auth.uid() = moderator_id);

DROP POLICY IF EXISTS "Moderators can view evaluations" ON public.evaluations;
CREATE POLICY "Moderators can view evaluations"
  ON public.evaluations FOR SELECT
  TO authenticated
  USING (private.is_moderator(auth.uid()));

DROP POLICY IF EXISTS "Users can view own profile" ON public.listener_profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON public.listener_profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.listener_profiles;
DROP POLICY IF EXISTS "Listeners can view own profile" ON public.listener_profiles;
DROP POLICY IF EXISTS "Listeners can insert own profile" ON public.listener_profiles;
DROP POLICY IF EXISTS "Listeners can update own profile" ON public.listener_profiles;
DROP POLICY IF EXISTS "Listeners cannot delete profiles" ON public.listener_profiles;
DROP POLICY IF EXISTS "Moderators can view listener profiles" ON public.listener_profiles;

CREATE POLICY "Listeners can view own profile"
  ON public.listener_profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Listeners can insert own profile"
  ON public.listener_profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id AND role = 'listener');

CREATE POLICY "Listeners can update own profile"
  ON public.listener_profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id AND role IN ('listener', 'moderator', 'admin'));

CREATE POLICY "Listeners cannot delete profiles"
  ON public.listener_profiles FOR DELETE
  TO authenticated
  USING (false);

CREATE POLICY "Moderators can view listener profiles"
  ON public.listener_profiles FOR SELECT
  TO authenticated
  USING (private.is_moderator(auth.uid()));

DROP POLICY IF EXISTS "Seekers can view own profile" ON public.seeker_profiles;
DROP POLICY IF EXISTS "Seekers can insert own profile" ON public.seeker_profiles;
DROP POLICY IF EXISTS "Seekers can update own profile" ON public.seeker_profiles;
DROP POLICY IF EXISTS "Seekers cannot delete profiles" ON public.seeker_profiles;

CREATE POLICY "Seekers can view own profile"
  ON public.seeker_profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Seekers can insert own profile"
  ON public.seeker_profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Seekers can update own profile"
  ON public.seeker_profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Seekers cannot delete profiles"
  ON public.seeker_profiles FOR DELETE
  TO authenticated
  USING (false);

DROP POLICY IF EXISTS "Moderators can view all formation progress" ON public.formation_progress;
CREATE POLICY "Moderators can view all formation progress"
  ON public.formation_progress FOR SELECT
  TO authenticated
  USING (private.is_moderator(auth.uid()));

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
      'CREATE POLICY "Users can view own profile" ON public.profiles FOR SELECT TO authenticated USING (auth.uid() = %I)',
      owner_column
    );
    EXECUTE format(
      'CREATE POLICY "Users can insert own profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = %I AND COALESCE(role, ''seeker'') IN (''seeker'', ''listener''))',
      owner_column
    );
    EXECUTE format(
      'CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = %I) WITH CHECK (auth.uid() = %I AND COALESCE(role, ''seeker'') IN (''seeker'', ''listener'', ''moderator'', ''admin''))',
      owner_column,
      owner_column
    );
    EXECUTE 'CREATE POLICY "Users cannot delete profiles" ON public.profiles FOR DELETE TO authenticated USING (false)';
    EXECUTE 'CREATE POLICY "Moderators can view all profiles" ON public.profiles FOR SELECT TO authenticated USING (private.is_moderator(auth.uid()))';

    EXECUTE 'DROP TRIGGER IF EXISTS prevent_profiles_self_role_change ON public.profiles';
    EXECUTE format(
      'CREATE TRIGGER prevent_profiles_self_role_change BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION private.prevent_self_role_change(%L)',
      owner_column
    );
  END IF;
END $$;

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

GRANT SELECT ON public.username_registry TO anon, authenticated;
REVOKE ALL ON FUNCTION public.check_username_available(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.check_username_available(text) TO anon, authenticated;

DROP POLICY IF EXISTS "Authenticated users can upload avatars" ON storage.objects;
DROP POLICY IF EXISTS "Users can upload own avatars" ON storage.objects;
DROP POLICY IF EXISTS "Users can update own avatars" ON storage.objects;
DROP POLICY IF EXISTS "Users can delete own avatars" ON storage.objects;

CREATE POLICY "Users can upload own avatars"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Users can update own avatars"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  )
  WITH CHECK (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Users can delete own avatars"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'avatars'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

ALTER TABLE realtime.messages ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON realtime.messages TO authenticated;

DROP POLICY IF EXISTS "Authenticated users can subscribe to authorized realtime topics" ON realtime.messages;
CREATE POLICY "Authenticated users can subscribe to authorized realtime topics"
  ON realtime.messages FOR SELECT
  TO authenticated
  USING (
    (
      realtime.topic() = 'waiting-sessions'
      AND EXISTS (
        SELECT 1
          FROM public.listener_profiles lp
         WHERE lp.user_id = auth.uid()
      )
    )
    OR EXISTS (
      SELECT 1
        FROM public.sessions s
       WHERE s.id = (substring(realtime.topic() from '^messages:([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})$'))::uuid
         AND (s.seeker_id = auth.uid() OR s.listener_id = auth.uid() OR private.is_moderator(auth.uid()))
    )
    OR EXISTS (
      SELECT 1
        FROM public.sessions s
       WHERE s.id = (substring(realtime.topic() from '^session:([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})$'))::uuid
         AND (s.seeker_id = auth.uid() OR s.listener_id = auth.uid() OR private.is_moderator(auth.uid()))
    )
    OR EXISTS (
      SELECT 1
        FROM public.chat_requests cr
       WHERE cr.id = (substring(realtime.topic() from '^chat-request:([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})$'))::uuid
         AND (cr.seeker_id = auth.uid() OR cr.listener_id = auth.uid())
    )
  );

DO $$
BEGIN
  IF to_regclass('public.activity_log') IS NOT NULL THEN
    EXECUTE 'ALTER TABLE public.activity_log ENABLE ROW LEVEL SECURITY';
    EXECUTE 'DROP POLICY IF EXISTS "Users can insert own activity log" ON public.activity_log';
    EXECUTE 'DROP POLICY IF EXISTS "Users can view own activity log" ON public.activity_log';
    EXECUTE 'DROP POLICY IF EXISTS "Moderators can view activity log" ON public.activity_log';
    EXECUTE 'DROP POLICY IF EXISTS "Users cannot update activity log" ON public.activity_log';
    EXECUTE 'DROP POLICY IF EXISTS "Users cannot delete activity log" ON public.activity_log';
    EXECUTE 'CREATE POLICY "Users can insert own activity log" ON public.activity_log FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id)';
    EXECUTE 'CREATE POLICY "Users can view own activity log" ON public.activity_log FOR SELECT TO authenticated USING (auth.uid() = user_id)';
    EXECUTE 'CREATE POLICY "Moderators can view activity log" ON public.activity_log FOR SELECT TO authenticated USING (private.is_moderator(auth.uid()))';
    EXECUTE 'CREATE POLICY "Users cannot update activity log" ON public.activity_log FOR UPDATE TO authenticated USING (false) WITH CHECK (false)';
    EXECUTE 'CREATE POLICY "Users cannot delete activity log" ON public.activity_log FOR DELETE TO authenticated USING (false)';
  END IF;

  IF to_regclass('public.advisor_feedback') IS NOT NULL THEN
    EXECUTE 'ALTER TABLE public.advisor_feedback ENABLE ROW LEVEL SECURITY';
    EXECUTE 'DROP POLICY IF EXISTS "Listeners can manage own advisor feedback" ON public.advisor_feedback';
    EXECUTE 'DROP POLICY IF EXISTS "Listeners can view own advisor feedback" ON public.advisor_feedback';
    EXECUTE 'DROP POLICY IF EXISTS "Listeners can insert own advisor feedback" ON public.advisor_feedback';
    EXECUTE 'DROP POLICY IF EXISTS "Listeners can update own advisor feedback" ON public.advisor_feedback';
    EXECUTE 'DROP POLICY IF EXISTS "Listeners cannot delete advisor feedback" ON public.advisor_feedback';
    EXECUTE 'DROP POLICY IF EXISTS "Moderators can view advisor feedback" ON public.advisor_feedback';
    EXECUTE 'CREATE POLICY "Listeners can view own advisor feedback" ON public.advisor_feedback FOR SELECT TO authenticated USING (listener_id = auth.uid() OR EXISTS (SELECT 1 FROM public.sessions s WHERE s.id = session_id AND s.listener_id = auth.uid()))';
    EXECUTE 'CREATE POLICY "Listeners can insert own advisor feedback" ON public.advisor_feedback FOR INSERT TO authenticated WITH CHECK (listener_id = auth.uid() OR EXISTS (SELECT 1 FROM public.sessions s WHERE s.id = session_id AND s.listener_id = auth.uid()))';
    EXECUTE 'CREATE POLICY "Listeners can update own advisor feedback" ON public.advisor_feedback FOR UPDATE TO authenticated USING (listener_id = auth.uid() OR EXISTS (SELECT 1 FROM public.sessions s WHERE s.id = session_id AND s.listener_id = auth.uid())) WITH CHECK (listener_id = auth.uid() OR EXISTS (SELECT 1 FROM public.sessions s WHERE s.id = session_id AND s.listener_id = auth.uid()))';
    EXECUTE 'CREATE POLICY "Listeners cannot delete advisor feedback" ON public.advisor_feedback FOR DELETE TO authenticated USING (false)';
    EXECUTE 'CREATE POLICY "Moderators can view advisor feedback" ON public.advisor_feedback FOR SELECT TO authenticated USING (private.is_moderator(auth.uid()))';
  END IF;

  IF to_regclass('public.call_sessions') IS NOT NULL THEN
    EXECUTE 'ALTER TABLE public.call_sessions ENABLE ROW LEVEL SECURITY';
    EXECUTE 'DROP POLICY IF EXISTS "Session participants can manage call sessions" ON public.call_sessions';
    EXECUTE 'DROP POLICY IF EXISTS "Session participants can view call sessions" ON public.call_sessions';
    EXECUTE 'DROP POLICY IF EXISTS "Session participants can insert call sessions" ON public.call_sessions';
    EXECUTE 'DROP POLICY IF EXISTS "Session participants can update call sessions" ON public.call_sessions';
    EXECUTE 'DROP POLICY IF EXISTS "Session participants cannot delete call sessions" ON public.call_sessions';
    EXECUTE 'DROP POLICY IF EXISTS "Moderators can view call sessions" ON public.call_sessions';
    EXECUTE 'CREATE POLICY "Session participants can view call sessions" ON public.call_sessions FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.sessions s WHERE s.id = session_id AND (s.seeker_id = auth.uid() OR s.listener_id = auth.uid())))';
    EXECUTE 'CREATE POLICY "Session participants can insert call sessions" ON public.call_sessions FOR INSERT TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM public.sessions s WHERE s.id = session_id AND (s.seeker_id = auth.uid() OR s.listener_id = auth.uid())))';
    EXECUTE 'CREATE POLICY "Session participants can update call sessions" ON public.call_sessions FOR UPDATE TO authenticated USING (EXISTS (SELECT 1 FROM public.sessions s WHERE s.id = session_id AND (s.seeker_id = auth.uid() OR s.listener_id = auth.uid()))) WITH CHECK (EXISTS (SELECT 1 FROM public.sessions s WHERE s.id = session_id AND (s.seeker_id = auth.uid() OR s.listener_id = auth.uid())))';
    EXECUTE 'CREATE POLICY "Session participants cannot delete call sessions" ON public.call_sessions FOR DELETE TO authenticated USING (false)';
    EXECUTE 'CREATE POLICY "Moderators can view call sessions" ON public.call_sessions FOR SELECT TO authenticated USING (private.is_moderator(auth.uid()))';
  END IF;
END $$;

ALTER FUNCTION public.update_updated_at_column() SET search_path = '';
ALTER FUNCTION public.enqueue_email(text, jsonb) SET search_path = '';
ALTER FUNCTION public.read_email_batch(text, int, int) SET search_path = '';
ALTER FUNCTION public.delete_email(text, bigint) SET search_path = '';
ALTER FUNCTION public.move_to_dlq(text, text, bigint, jsonb) SET search_path = '';

REVOKE ALL ON FUNCTION public.check_mutually_exclusive_profiles() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.create_profile_from_signup_metadata() FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.enqueue_email(text, jsonb) FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.read_email_batch(text, int, int) FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.delete_email(text, bigint) FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.move_to_dlq(text, text, bigint, jsonb) FROM anon, authenticated;
