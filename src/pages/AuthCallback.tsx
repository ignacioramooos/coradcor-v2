import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { resolveUserRole, dashboardForRole } from "@/lib/resolve-role";
import { createProfileForRole } from "@/lib/profiles";
import { getOAuthErrorFromUrl, OAUTH_INTENT_ROLE_KEY } from "@/lib/oauth";
import { claimReferralIfPending } from "@/lib/referral";

const AuthCallback = () => {
  const navigate = useNavigate();
  const [status, setStatus] = useState("Signing you in...");

  useEffect(() => {
    let cancelled = false;

    const routeUser = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (cancelled) return;

      if (!user) {
        navigate("/login?error=oauth_failed", { replace: true });
        return;
      }

      // If they arrived via an invite link, attribute it now.
      await claimReferralIfPending();

      // Recovery emails ship users here with type=recovery in the hash/query.
      const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ""));
      const searchParams = new URLSearchParams(window.location.search);
      const type = hashParams.get("type") ?? searchParams.get("type");
      if (type === "recovery") {
        navigate("/reset-password?recovery=1", { replace: true });
        return;
      }

      const existingRole = await resolveUserRole(user.id);
      if (cancelled) return;

      if (existingRole === "listener" || existingRole === "seeker") {
        window.localStorage.removeItem(OAUTH_INTENT_ROLE_KEY);
        navigate(dashboardForRole(existingRole), { replace: true });
        return;
      }

      // No profile yet. Use signup metadata if present, otherwise let the
      // user pick a role (Google OAuth path).
      const meta = (user.user_metadata || {}) as Record<string, unknown>;
      const metaRole = typeof meta.role === "string" ? meta.role : null;
      const intentRole = window.localStorage.getItem(OAUTH_INTENT_ROLE_KEY);
      const roleToCreate =
        metaRole === "listener" || metaRole === "seeker"
          ? metaRole
          : intentRole === "listener" || intentRole === "seeker"
            ? intentRole
            : null;
      setStatus("Setting up your profile...");

      if (roleToCreate === "listener" || roleToCreate === "seeker") {
        try {
          await createProfileForRole(user, roleToCreate, meta);
          window.localStorage.removeItem(OAUTH_INTENT_ROLE_KEY);
        } catch (err) {
          console.error("Profile creation error:", err);
          navigate("/login?error=profile_setup", { replace: true });
          return;
        }
        navigate(roleToCreate === "listener" ? "/dashboard/listener" : "/dashboard/seeker", { replace: true });
        return;
      }

      window.localStorage.removeItem(OAUTH_INTENT_ROLE_KEY);
      navigate("/onboarding", { replace: true });
    };

    const run = async () => {
      // 1. If Supabase already auto-exchanged via detectSessionInUrl, we
      //    already have a session — route immediately.
      const { data: sessionData } = await supabase.auth.getSession();
      if (sessionData.session) {
        await routeUser();
        return;
      }

      // 2. Otherwise, try a manual PKCE exchange (covers cases where the auto
      //    detector didn't pick up the params, or implicit-flow tokens).
      const url = new URL(window.location.href);
      const code = url.searchParams.get("code");
      const oauthError = getOAuthErrorFromUrl(url.href);

      if (oauthError) {
        console.error("OAuth provider error:", oauthError);
        navigate(`/login?error=${encodeURIComponent(oauthError)}`, { replace: true });
        return;
      }

      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (error) {
          console.error("Code exchange error:", error);
          navigate("/login?error=oauth_failed", { replace: true });
          return;
        }
        await routeUser();
        return;
      }

      const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ""));
      const accessToken = hashParams.get("access_token");
      const refreshToken = hashParams.get("refresh_token");
      if (accessToken && refreshToken) {
        const { error } = await supabase.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken,
        });
        if (error) {
          console.error("setSession error:", error);
          navigate("/login?error=oauth_failed", { replace: true });
          return;
        }
        await routeUser();
        return;
      }

      // 3. Last resort: wait briefly for onAuthStateChange to fire.
      const { data: sub } = supabase.auth.onAuthStateChange((event) => {
        if (event === "SIGNED_IN" || event === "INITIAL_SESSION") {
          sub.subscription.unsubscribe();
          routeUser();
        }
      });

      setTimeout(() => {
        sub.subscription.unsubscribe();
        if (!cancelled) navigate("/login?error=oauth_failed", { replace: true });
      }, 4000);
    };

    run();

    return () => {
      cancelled = true;
    };
  }, [navigate]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <p className="font-body text-[13px] text-foreground">{status}</p>
    </div>
  );
};

export default AuthCallback;
