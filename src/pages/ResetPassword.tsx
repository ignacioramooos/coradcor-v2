import { useState, useEffect } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Eye, EyeOff } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { AuthShell } from "@/components/echo/AuthShell";
import { EchoButton } from "@/components/echo/EchoButton";
import { EchoInput } from "@/components/echo/EchoInput";
import { formatResetError } from "@/lib/auth-errors";
import { requestPasswordResetEmail } from "@/lib/reset-email";

const ResetPassword = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [isRecovery, setIsRecovery] = useState(searchParams.get("recovery") === "1");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [updated, setUpdated] = useState(false);

  useEffect(() => {
    // Recovery via Supabase event (works when detectSessionInUrl handles it)
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") setIsRecovery(true);
    });

    // If arriving with ?recovery=1, confirm a session is present
    if (searchParams.get("recovery") === "1") {
      supabase.auth.getSession().then(({ data }) => {
        if (data.session) setIsRecovery(true);
      });
    }

    return () => subscription.unsubscribe();
  }, [searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      await requestPasswordResetEmail(email);
    } catch (resetError) {
      setError(formatResetError(resetError instanceof Error ? resetError : { message: "Could not send reset email." }));
      setLoading(false);
      return;
    }
    setSent(true);
    setLoading(false);
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    if (newPassword.length < 8) {
      setError("Password must be at least 8 characters.");
      setLoading(false);
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("Passwords don’t match.");
      setLoading(false);
      return;
    }

    const { error: updateError } = await supabase.auth.updateUser({
      password: newPassword,
    });

    if (updateError) {
      setError(formatResetError(updateError));
      setLoading(false);
      return;
    }

    setUpdated(true);
    setLoading(false);
  };

  useEffect(() => {
    if (!updated) return;
    const timer = setTimeout(() => navigate("/login", { replace: true }), 1500);
    return () => clearTimeout(timer);
  }, [updated, navigate]);

  // Recovery mode: set new password
  if (isRecovery) {
    return (
      <AuthShell>
        <h1 className="font-display text-[32px] italic leading-tight text-foreground">
          {t("auth.setNewPassword") || "Set New Password"}
        </h1>
        <p className="mt-1 font-body text-[12px] text-muted-foreground">
          Choose a new password of at least 8 characters.
        </p>

        {updated ? (
          <div className="mt-5 flex flex-col gap-3">
            <p className="font-body text-[13px] text-foreground">
              {t("auth.passwordUpdated") || "Your password has been updated."}
            </p>
            <EchoButton
              type="button"
              variant="solid"
              size="lg"
              className="mt-1"
              onClick={() => navigate("/dashboard")}
            >
              {t("auth.goToDashboard") || "Go to Dashboard"}
            </EchoButton>
          </div>
        ) : (
          <form onSubmit={handleUpdatePassword} className="mt-5 flex flex-col gap-3">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="recovery-new-password"
                className="font-body text-[11px] uppercase tracking-[0.2em] text-muted-foreground"
              >
                {t("auth.newPassword") || "New Password"}
              </label>
              <div className="relative">
                <input
                  id="recovery-new-password"
                  type={showNewPassword ? "text" : "password"}
                  placeholder="••••••••"
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                  className="w-full rounded-[10px] border border-input bg-card px-3 py-2.5 pr-10 font-body text-[14px] text-foreground placeholder:text-muted-foreground outline-none transition-colors focus:border-ring focus:ring-2 focus:ring-ring/20"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground hover:text-foreground echo-fade"
                  aria-pressed={showNewPassword}
                  aria-label={showNewPassword ? "Hide password" : "Show password"}
                >
                  {showNewPassword ? (
                    <EyeOff size={16} strokeWidth={1.5} />
                  ) : (
                    <Eye size={16} strokeWidth={1.5} />
                  )}
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="recovery-confirm-password"
                className="font-body text-[11px] uppercase tracking-[0.2em] text-muted-foreground"
              >
                Confirm Password
              </label>
              <div className="relative">
                <input
                  id="recovery-confirm-password"
                  type={showConfirmPassword ? "text" : "password"}
                  placeholder="••••••••"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  className="w-full rounded-[10px] border border-input bg-card px-3 py-2.5 pr-10 font-body text-[14px] text-foreground placeholder:text-muted-foreground outline-none transition-colors focus:border-ring focus:ring-2 focus:ring-ring/20"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground hover:text-foreground echo-fade"
                  aria-pressed={showConfirmPassword}
                  aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                >
                  {showConfirmPassword ? (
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
              {loading ? (t("auth.updating") || "Updating...") : (t("auth.updatePassword") || "Update Password")}
            </EchoButton>
          </form>
        )}
      </AuthShell>
    );
  }

  // Default: request reset email
  return (
    <AuthShell>
      <h1 className="font-display text-[32px] italic leading-tight text-foreground">
        {t("auth.resetPassword")}
      </h1>
      <p className="mt-1 font-body text-[12px] text-muted-foreground">
        {t("auth.resetDesc")}
      </p>

      {sent ? (
        <div className="mt-5 flex flex-col gap-3">
          <p className="font-body text-[13px] text-foreground">
            {t("auth.resetSent")}
          </p>
          <p className="font-body text-[11px] text-muted-foreground mt-1">
            <Link to="/login" className="text-foreground underline underline-offset-2 hover:text-primary echo-fade">
              {t("auth.backToLogin")}
            </Link>
          </p>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-3">
          <EchoInput
            label={t("auth.email")}
            type="email"
            placeholder="you@email.com"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />

          {error && (
            <p role="alert" className="font-body text-[11px] text-destructive">⚠ {error}</p>
          )}

          <EchoButton type="submit" variant="solid" size="lg" disabled={loading} className="mt-1">
            {loading ? t("auth.sending") : t("auth.sendReset")}
          </EchoButton>

          <div className="mt-2 flex flex-col items-center border-t border-border/40 pt-4">
            <Link
              to="/login"
              className="font-body text-[11px] text-muted-foreground underline-offset-2 hover:text-foreground hover:underline echo-fade"
            >
              {t("auth.backToLogin")}
            </Link>
          </div>
        </form>
      )}
    </AuthShell>
  );
};

export default ResetPassword;
