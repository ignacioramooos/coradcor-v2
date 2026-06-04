ALTER TABLE public.sessions
  ADD COLUMN IF NOT EXISTS timer_end_at timestamptz,
  ADD COLUMN IF NOT EXISTS extensions_used integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS extend_votes text[] NOT NULL DEFAULT '{}';

ALTER TABLE public.chat_requests
  ADD COLUMN IF NOT EXISTS opening_message text,
  ADD COLUMN IF NOT EXISTS topics text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS requested_language text;

UPDATE public.chat_requests
   SET opening_message = COALESCE(opening_message, NULLIF(topic, ''))
 WHERE opening_message IS NULL;

CREATE OR REPLACE FUNCTION public.accept_chat_request(request_id UUID)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  listener UUID := auth.uid();
  request_row public.chat_requests%ROWTYPE;
  new_session_id UUID;
  session_topics TEXT[];
  initial_message TEXT;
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

  session_topics := COALESCE(NULLIF(request_row.topics, ARRAY[]::TEXT[]), ARRAY[request_row.title]);
  initial_message := NULLIF(BTRIM(COALESCE(request_row.opening_message, request_row.topic)), '');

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

GRANT EXECUTE ON FUNCTION public.accept_chat_request(UUID) TO authenticated;
