import { useState, useRef, useEffect } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Eye, EyeOff } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { formatSignupError } from "@/lib/auth-errors";
import { requestEmailSignup } from "@/lib/email-signup";
import { AuthShell } from "@/components/echo/AuthShell";
import { EchoButton } from "@/components/echo/EchoButton";
import { EchoInput } from "@/components/echo/EchoInput";
import HCaptcha from "@hcaptcha/react-hcaptcha";
import GoogleSignInButton from "@/components/echo/GoogleSignInButton";

const HCAPTCHA_SITE_KEY = "b522d150-2c12-4678-bbc6-82bee8fce844";

const SeekerSignup = () => {
  const { t } = useTranslation();
  const captchaRef = useRef<HCaptcha>(null);
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [crisisConfirm, setCrisisConfirm] = useState(false);
  const [termsAgreed, setTermsAgreed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [resent, setResent] = useState(false);
  const [captchaLoaded, setCaptchaLoaded] = useState(false);
  const [captchaFailed, setCaptchaFailed] = useState(false);

  // Force Supabase auth on mount
  useEffect(() => {
    const confirmSupabaseIsActive = async () => {
      const session = await supabase.auth.getSession();
      console.log("[SeekerSignup] Supabase session check:", session.data.session ? "authenticated" : "not authenticated");
    };
    confirmSupabaseIsActive();
  }, []);

  const canSubmit = username.trim() && email && password.length >= 6 && captchaToken && crisisConfirm && termsAgreed && !loading;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    setLoading(true);
    setError("");

    // Check username uniqueness
    const { data: available, error: rpcError } = await supabase.rpc("check_username_available", {
      desired_username: username.trim(),
    });
    if (rpcError) {
      setError("Could not verify username availability. Please try again.");
      setLoading(false);
      return;
    }
    if (!available) {
      setError("Username is already taken.");
      setLoading(false);
      return;
    }

    try {
      await requestEmailSignup({
        email,
        password,
        role: "seeker",
        captchaToken,
        metadata: {
          username: username.trim(),
        },
      });
    } catch (signUpError) {
      setError(formatSignupError(signUpError instanceof Error ? signUpError : { message: "Could not create your account." }));
      setLoading(false);
      captchaRef.current?.resetCaptcha();
      setCaptchaToken(null);
      return;
    }
    setLoading(false);
    setDone(true);
  };

  if (done) {
    return (
      <AuthShell>
        <div className="echo-scale-in text-center py-6">
          <h1 className="font-display italic text-[32px] leading-tight text-foreground">Check your email</h1>
          <p className="font-body text-[13px] text-muted-foreground mt-2 leading-relaxed">
            We sent a confirmation link to <strong className="text-foreground">{email}</strong>. Click it to activate your account and enter your private space.
          </p>
          <p className="font-body text-[11px] text-muted-foreground mt-3">
            Didn't receive it? Check your spam folder or{" "}
            <button
              type="button"
              disabled={loading}
              onClick={async () => {
                setError("");
                setResent(false);
                setLoading(true);
                try {
                  await requestEmailSignup({
                    email,
                    password,
                    role: "seeker",
                    captchaToken,
                    resend: true,
                    metadata: { username: username.trim() },
                  });
                  setResent(true);
                } catch (resendError) {
                  setError(formatSignupError(resendError instanceof Error ? resendError : { message: "Could not resend confirmation email." }));
                } finally {
                  setLoading(false);
                }
              }}
              className="text-foreground underline echo-fade disabled:opacity-50"
            >
              {loading ? "sending…" : "resend the email"}
            </button>
          </p>
          {resent && !error && (
            <p className="font-body text-[11px] text-primary mt-2">
              Confirmation email resent.
            </p>
          )}
          {error && (
            <p role="alert" className="font-body text-[11px] text-destructive mt-2">
              ⚠ {error}
            </p>
          )}
          <div className="mt-5 pt-4 border-t border-border/50">
            <Link
              to="/login"
              className="font-body text-[12px] text-foreground underline underline-offset-2 hover:text-primary echo-fade"
            >
              Return to Sign In →
            </Link>
          </div>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell>
      <form onSubmit={handleSubmit}>
        <h1 className="font-display italic text-[34px] leading-tight text-foreground">Find support</h1>
        <p className="font-body text-[12px] text-muted-foreground mt-1 leading-relaxed">
          Create a private, anonymous Seeker account to write freely or connect with trained Listeners.
        </p>

        <div className="mt-5 flex flex-col gap-3">
          <EchoInput
            label="Username"
            type="text"
            placeholder="@yourname"
            autoComplete="username"
            value={username}
            onChange={(e) => setUsername(e.target.value.replace(/[^a-zA-Z0-9_]/g, ""))}
            required
          />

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
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={6}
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
            {password.length > 0 && password.length < 6 && (
              <span className="font-body text-[11px] text-muted-foreground">
                Minimum 6 characters required.
              </span>
            )}
          </div>

          <div className="mt-1">
            <span className="font-body text-[11px] uppercase tracking-[0.2em] text-muted-foreground block mb-1.5">Verify you're human</span>
            <HCaptcha
              ref={captchaRef}
              sitekey={HCAPTCHA_SITE_KEY}
              theme="light"
              onVerify={(token) => { setCaptchaToken(token); setCaptchaFailed(false); }}
              onExpire={() => setCaptchaToken(null)}
              onLoad={() => setCaptchaLoaded(true)}
              onError={() => {
                setCaptchaToken(null);
                setCaptchaFailed(true);
                setError("Captcha failed to load. Please refresh the page. If the issue persists, try disabling ad blockers.");
              }}
            />
            {!captchaLoaded && !captchaFailed && (
              <p className="font-body text-[11px] text-muted-foreground">Loading verification…</p>
            )}
            {captchaFailed && (
              <p className="font-body text-[11px] text-destructive">⚠ Captcha unavailable. Please refresh and try again.</p>
            )}
          </div>

          <label className="flex items-start gap-2 cursor-pointer mt-1">
            <input
              type="checkbox"
              checked={crisisConfirm}
              onChange={(e) => setCrisisConfirm(e.target.checked)}
              className="mt-[3px] accent-primary"
            />
            <span className="font-body text-[11px] text-foreground leading-relaxed">
              I confirm I am not in immediate danger or experiencing suicidal thoughts.
              If you are in crisis, please call emergency services or a crisis line immediately.
            </span>
          </label>

          <label className="flex items-start gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={termsAgreed}
              onChange={(e) => setTermsAgreed(e.target.checked)}
              className="mt-[3px] accent-primary"
            />
            <span className="font-body text-[11px] text-foreground leading-relaxed">
              I agree to Cor ad Cor's{" "}
              <Link to="/terms" className="underline underline-offset-2 hover:text-primary">Terms of Service</Link>{" "}
              and{" "}
              <Link to="/privacy" className="underline underline-offset-2 hover:text-primary">Privacy Policy</Link>.
            </span>
          </label>

          {error && (
            <p role="alert" className="font-body text-[11px] text-destructive">⚠ {error}</p>
          )}

          <EchoButton
            type="submit"
            variant="solid"
            size="lg"
            disabled={!canSubmit}
            className="mt-1"
          >
            {loading ? "Creating account..." : "Create Seeker Account"}
          </EchoButton>

          <div className="flex items-center gap-3 my-2">
            <div className="flex-1 border-t border-border/60" />
            <span className="font-body text-[10px] text-muted-foreground uppercase tracking-[0.24em]">or</span>
            <div className="flex-1 border-t border-border/60" />
          </div>

          <GoogleSignInButton label="Sign up with Google" intentRole="seeker" />

          <div className="mt-2 flex flex-col items-center gap-1 border-t border-border/40 pt-3">
            <p className="font-body text-[11px] text-muted-foreground text-center">
              Already have an account?{" "}
              <Link to="/login" className="text-foreground underline underline-offset-2 hover:text-primary echo-fade">
                Sign in
              </Link>
            </p>
            <p className="font-body text-[11px] text-muted-foreground text-center">
              Want to volunteer as a Listener?{" "}
              <Link to="/signup/listener" className="text-foreground underline underline-offset-2 hover:text-primary echo-fade">
                Become a Listener
              </Link>
            </p>
          </div>
        </div>
      </form>
    </AuthShell>
  );
};

export default SeekerSignup;
