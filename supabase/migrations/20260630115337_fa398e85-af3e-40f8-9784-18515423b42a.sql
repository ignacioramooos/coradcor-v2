
-- Trigger-only functions: not callable from the API
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.create_profile_from_signup_metadata() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.update_updated_at_column() FROM PUBLIC, anon, authenticated;

-- Internal RLS helper: invoked by security-definer policies only
REVOKE EXECUTE ON FUNCTION public.is_moderator(uuid) FROM PUBLIC, anon, authenticated;

-- Client RPCs: signed-in users only / signup-time anon allowed
REVOKE EXECUTE ON FUNCTION public.accept_chat_request(uuid) FROM PUBLIC, anon;
GRANT  EXECUTE ON FUNCTION public.accept_chat_request(uuid) TO authenticated;

REVOKE EXECUTE ON FUNCTION public.check_username_available(text) FROM PUBLIC;
GRANT  EXECUTE ON FUNCTION public.check_username_available(text) TO anon, authenticated;
