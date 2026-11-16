import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { captureRefFromUrl } from "@/lib/referral";

/**
 * If Supabase's OAuth redirect lands somewhere other than /auth/callback
 * (e.g. because the redirect URL wasn't allow-listed and Supabase fell back
 * to the Site URL), forward to /auth/callback preserving the OAuth params so
 * the standard exchange + role-routing still runs.
 */
const OAuthRedirectGuard = () => {
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    captureRefFromUrl();

    if (location.pathname === "/auth/callback" || location.pathname === "/reset-password") {
      return;
    }

    const search = new URLSearchParams(location.search);
    const hash = new URLSearchParams(location.hash.replace(/^#/, ""));

    const hasCode = search.has("code");
    const hasImplicitTokens = hash.has("access_token") && hash.has("refresh_token");
    const hasRecovery = hash.get("type") === "recovery" || search.get("type") === "recovery";
    // /login?error=oauth_failed is the destination of AuthCallback when sign-in fails;
    // only forward to /auth/callback when provider callback parameters are present
    // or when the error landed on a non-login route (e.g. Site URL "/").
    const hasOAuthError =
      hash.has("error") ||
      search.has("error_description") ||
      search.has("error_code") ||
      (location.pathname !== "/login" && search.has("error"));

    if (hasCode || hasImplicitTokens || hasRecovery || hasOAuthError) {
      navigate(
        { pathname: "/auth/callback", search: location.search, hash: location.hash },
        { replace: true }
      );
    }
  }, [location.pathname, location.search, location.hash, navigate]);

  return null;
};

export default OAuthRedirectGuard;

