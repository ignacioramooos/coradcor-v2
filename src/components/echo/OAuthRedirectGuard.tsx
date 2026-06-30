import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";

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
    if (location.pathname === "/auth/callback") return;

    const search = new URLSearchParams(location.search);
    const hash = new URLSearchParams(location.hash.replace(/^#/, ""));

    const hasCode = search.has("code") && search.has("state");
    const hasImplicitTokens = hash.has("access_token") && hash.has("refresh_token");
    const hasRecovery = hash.get("type") === "recovery" || search.get("type") === "recovery";
    const hasOAuthError = search.has("error") || hash.has("error");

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
