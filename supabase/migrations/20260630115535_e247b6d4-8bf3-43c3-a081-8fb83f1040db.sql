
-- 1) listener_profiles: add INSERT/UPDATE/DELETE for owner + role-escalation guard
CREATE POLICY "Listeners can insert own profile"
  ON public.listener_profiles FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Listeners can update own profile"
  ON public.listener_profiles FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Listeners can delete own profile"
  ON public.listener_profiles FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.prevent_listener_role_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.role IS DISTINCT FROM OLD.role
     AND NOT public.is_moderator(auth.uid()) THEN
    RAISE EXCEPTION 'Role changes are not permitted';
  END IF;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.prevent_listener_role_change() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS prevent_listener_role_change ON public.listener_profiles;
CREATE TRIGGER prevent_listener_role_change
  BEFORE UPDATE ON public.listener_profiles
  FOR EACH ROW EXECUTE FUNCTION public.prevent_listener_role_change();

-- 2) evaluations: allow moderators/admins to read
CREATE POLICY "Moderators can read evaluations"
  ON public.evaluations FOR SELECT TO authenticated
  USING (public.is_moderator(auth.uid()));

-- 3) sessions: remove the broad "waiting" exposure
DROP POLICY IF EXISTS "Listeners can view waiting and own sessions" ON public.sessions;

CREATE POLICY "Listeners can view their sessions"
  ON public.sessions FOR SELECT TO authenticated
  USING (auth.uid() = listener_id);
