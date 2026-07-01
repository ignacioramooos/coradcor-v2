ALTER TABLE realtime.messages ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON realtime.messages TO authenticated;

DROP POLICY IF EXISTS "Authenticated users can subscribe to authorized realtime topics" ON realtime.messages;
CREATE POLICY "Authenticated users can subscribe to authorized realtime topics"
  ON realtime.messages FOR SELECT
  TO authenticated
  USING (
    (
      realtime.topic() IN ('waiting-sessions', 'realtime:waiting-sessions', 'listener-dashboard-queue', 'realtime:listener-dashboard-queue')
      AND EXISTS (
        SELECT 1
          FROM public.listener_profiles lp
         WHERE lp.user_id = (select auth.uid())
      )
    )
    OR EXISTS (
      SELECT 1
        FROM public.sessions s
       WHERE s.id = (
         substring(realtime.topic() from '^(?:realtime:)?messages:([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})$')
       )::uuid
         AND (
           s.seeker_id = (select auth.uid())
           OR s.listener_id = (select auth.uid())
           OR private.is_moderator((select auth.uid()))
         )
    )
    OR EXISTS (
      SELECT 1
        FROM public.sessions s
       WHERE s.id = (
         substring(realtime.topic() from '^(?:realtime:)?session:([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})$')
       )::uuid
         AND (
           s.seeker_id = (select auth.uid())
           OR s.listener_id = (select auth.uid())
           OR private.is_moderator((select auth.uid()))
         )
    )
    OR EXISTS (
      SELECT 1
        FROM public.chat_requests cr
       WHERE cr.id = (
         substring(realtime.topic() from '^(?:realtime:)?chat-request:([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})$')
       )::uuid
         AND (cr.seeker_id = (select auth.uid()) OR cr.listener_id = (select auth.uid()))
    )
  );
