import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";

interface Props {
  label?: string;
  intentRole?: "seeker" | "listener";
}

const OAUTH_INTENT_ROLE_KEY = "coradcor.oauth.intentRole";

const GoogleSignInButton = ({ label = "Continue with Google", intentRole }: Props) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleGoogleLogin = async () => {
    setLoading(true);
    setError("");

    try {
      if (intentRole) {
        window.localStorage.setItem(OAUTH_INTENT_ROLE_KEY, intentRole);
      } else {
        window.localStorage.removeItem(OAUTH_INTENT_ROLE_KEY);
      }

      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
          queryParams: { access_type: "offline", prompt: "select_account" },
        },
      });

      if (oauthError) {
        setError(oauthError.message || "Google sign-in failed. Please try again.");
        setLoading(false);
      }
      // On success the browser is redirected to Google; nothing else to do.
    } catch {
      setError("Google sign-in failed. Please try again.");
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col gap-1">
      <button
        type="button"
        onClick={handleGoogleLogin}
        disabled={loading}
        className="w-full rounded-[10px] border border-border bg-card px-4 py-2.5 font-body text-[13px] text-foreground echo-fade hover:bg-muted disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {loading ? "Connecting..." : label}
      </button>
      {error && (
        <p className="font-body text-[11px] text-destructive">⚠ {error}</p>
      )}
    </div>
  );
};

export default GoogleSignInButton;
