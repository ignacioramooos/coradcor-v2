import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Eye, EyeOff } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { AuthShell } from "@/components/echo/AuthShell";
import { EchoButton } from "@/components/echo/EchoButton";
import { EchoInput } from "@/components/echo/EchoInput";
import { resolveUserRole, dashboardForRole } from "@/lib/resolve-role";
import { formatAuthRedirectError, formatLoginError } from "@/lib/auth-errors";
import { createProfileForRole } from "@/lib/profiles";
import GoogleSignInButton from "@/components/echo/GoogleSignInButton";

const Login = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(() => {
    const errorParam = new URLSearchParams(window.location.search).get("error");
    return formatAuthRedirectError(errorParam);
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    const { data, error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (signInError) {
      setError(formatLoginError(signInError));
      setLoading(false);
      return;
    }

    const userId = data.user?.id;
    if (!userId) {
      setError("Authentication failed.");
      setLoading(false);
      return;
    }

    const role = await resolveUserRole(userId);

    if (role === "listener" || role === "seeker") {
      navigate(dashboardForRole(role));
      return;
    }

    // No profile — try creating one from metadata
    const meta = data.user?.user_metadata || {};
    if (meta.role === "seeker") {
      await createProfileForRole(data.user, "seeker", meta);
      navigate("/dashboard/seeker");
      return;
    }
    if (meta.role === "listener") {
      await createProfileForRole(data.user, "listener", meta);
      navigate("/dashboard/listener");
      return;
    }

    navigate("/onboarding", { replace: true });
  };

  return (
    <AuthShell>
      <form onSubmit={handleSubmit}>
        <h1 className="font-display text-[32px] italic leading-tight text-foreground">
          {t("auth.welcomeBack")}
        </h1>
        <p className="mt-1 font-body text-[12px] text-muted-foreground">
          Step back into the room.
        </p>

        <div className="mt-5 flex flex-col gap-3">
          <EchoInput
            label={t("auth.email")}
            type="email"
            placeholder="you@email.com"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          <div className="flex flex-col gap-1.5">
            <label className="font-body text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
              {t("auth.password")}
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                placeholder="••••••••"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full rounded-[10px] border border-input bg-card px-3 py-2.5 pr-10 font-body text-[14px] text-foreground placeholder:text-muted-foreground outline-none transition-colors focus:border-ring focus:ring-2 focus:ring-ring/20"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground hover:text-foreground echo-fade"
                aria-pressed={showPassword}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? (
                  <EyeOff size={16} strokeWidth={1.5} />
                ) : (
                  <Eye size={16} strokeWidth={1.5} />
                )}
              </button>
            </div>
          </div>

          {error && (
            <p role="alert" className="font-body text-[11px] text-destructive">⚠ {error}</p>
          )}

          <EchoButton type="submit" variant="solid" size="lg" disabled={loading} className="mt-1">
            {loading ? t("auth.loggingIn") : t("auth.loginButton")}
          </EchoButton>

          <div className="flex items-center gap-3 my-2">
            <div className="flex-1 border-t border-border/60" />
            <span className="font-body text-[10px] text-muted-foreground uppercase tracking-[0.24em]">or</span>
            <div className="flex-1 border-t border-border/60" />
          </div>

          <GoogleSignInButton />

          <div className="mt-3 flex flex-col items-center gap-1.5 border-t border-border/40 pt-4">
            <p className="font-body text-[11px] text-muted-foreground">
              Need support?{" "}
              <Link to="/signup/seeker" className="text-foreground underline underline-offset-2 hover:text-primary echo-fade">
                Create Seeker account
              </Link>
            </p>
            <p className="font-body text-[11px] text-muted-foreground">
              Want to listen?{" "}
              <Link to="/signup/listener" className="text-foreground underline underline-offset-2 hover:text-primary echo-fade">
                Become a Listener
              </Link>
            </p>
            <Link
              to="/reset-password"
              className="mt-1 font-body text-[11px] text-muted-foreground underline-offset-2 hover:text-foreground hover:underline echo-fade"
            >
              {t("auth.forgotPassword")}
            </Link>
          </div>
        </div>
      </form>
    </AuthShell>
  );
};

export default Login;
