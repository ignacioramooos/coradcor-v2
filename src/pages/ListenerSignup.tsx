import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { formatSignupError } from "@/lib/auth-errors";
import { requestEmailSignup } from "@/lib/email-signup";
import Step1BasicInfo from "@/components/echo/signup/Step1BasicInfo";
import Step2Profile from "@/components/echo/signup/Step2Profile";
import Step3Topics from "@/components/echo/signup/Step3Topics";
import Step4Languages from "@/components/echo/signup/Step4Languages";
import Step5Verification from "@/components/echo/signup/Step5Verification";

const TOTAL_STEPS = 5;

const stepTitles = (t: (k: string) => string) => [
  t("signup.step1.title"),
  t("signup.step2.title"),
  t("signup.step3.title"),
  t("signup.step4.title"),
  t("signup.step5.title"),
];

const ListenerSignup = () => {
  const { t } = useTranslation();
  const [step, setStep] = useState(1);
  const [data, setData] = useState<Record<string, any>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [resent, setResent] = useState(false);

  const titles = stepTitles(t);

  // Force Supabase auth on mount
  useEffect(() => {
    const confirmSupabaseIsActive = async () => {
      const session = await supabase.auth.getSession();
      console.log('[ListenerSignup] Supabase session check:', session.data.session ? 'authenticated' : 'not authenticated');
    };
    confirmSupabaseIsActive();
  }, []);

  const handleSubmit = async () => {
    setLoading(true);
    setError("");

    try {
      await requestEmailSignup({
        email: data.email,
        password: data.password,
        role: "listener",
        captchaToken: data.captchaToken ?? null,
        metadata: {
          first_name: data.firstName,
          last_name: data.lastName,
          country: data.country,
          gender: data.gender,
          username: data.username,
          bio: data.bio,
          selected_avatar: data.selectedAvatar,
          topics_comfortable: data.comfortable || [],
          topics_avoid: data.avoid || [],
          topics_lived_experience: data.lived || [],
          languages: data.languages || [],
        },
      });
    } catch (authErr) {
      setError(formatSignupError(authErr instanceof Error ? authErr : { message: "Could not create your account." }));
      setData((prev) => ({ ...prev, captchaToken: null }));
      setLoading(false);
      return;
    }
    setLoading(false);
    setDone(true);
  };

  if (done) {
    return (
      <Shell>
        <div className="echo-scale-in flex flex-col gap-3 py-4 text-center">
          <h1 className="font-display italic text-[32px] leading-tight text-foreground">Check your email</h1>
          <p className="font-body text-[13px] text-muted-foreground leading-relaxed">
            We sent a confirmation link to <strong className="text-foreground">{data.email}</strong>. Click it to activate your Listener account and begin your 9-stage Active Listening Formation.
          </p>
          <p className="font-body text-[11px] text-muted-foreground mt-1">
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
                    email: data.email,
                    password: data.password,
                    role: "listener",
                    captchaToken: data.captchaToken ?? null,
                    resend: true,
                    metadata: {
                      first_name: data.firstName,
                      last_name: data.lastName,
                      country: data.country,
                      gender: data.gender,
                      username: data.username,
                      bio: data.bio,
                      selected_avatar: data.selectedAvatar,
                      topics_comfortable: data.comfortable || [],
                      topics_avoid: data.avoid || [],
                      topics_lived_experience: data.lived || [],
                      languages: data.languages || [],
                    },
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
            <p className="font-body text-[11px] text-primary">
              Confirmation email resent.
            </p>
          )}
          {error && (
            <p role="alert" className="font-body text-[11px] text-destructive">
              ⚠ {error}
            </p>
          )}
          <div className="mt-3 pt-4 border-t border-border/50">
            <Link
              to="/login"
              className="font-body text-[12px] text-foreground underline underline-offset-2 hover:text-primary echo-fade"
            >
              Return to Sign In →
            </Link>
          </div>
        </div>
      </Shell>
    );
  }

  return (
    <Shell>
      {/* Editorial Step Funnel Header */}
      <div className="mb-5">
        <div className="flex items-center justify-between gap-2 mb-2">
          <p className="font-body text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
            {t("signup.step", { current: step, total: TOTAL_STEPS })}
          </p>
          <span className="font-body text-[11px] text-foreground font-medium">
            {titles[step - 1]}
          </span>
        </div>

        {/* Segmented progress bar */}
        <div className="grid grid-cols-5 gap-1.5 mb-2.5" role="progressbar" aria-valuenow={step} aria-valuemin={1} aria-valuemax={TOTAL_STEPS}>
          {titles.map((title, i) => {
            const stepNum = i + 1;
            const isPast = stepNum < step;
            const isCurrent = stepNum === step;
            return (
              <button
                key={title}
                type="button"
                disabled={!isPast}
                onClick={() => { if (isPast) setStep(stepNum); }}
                title={title}
                aria-label={`Step ${stepNum}: ${title}`}
                className={`h-1.5 rounded-full transition-colors ${
                  isCurrent
                    ? "bg-primary"
                    : isPast
                    ? "bg-primary/50 hover:bg-primary/70 cursor-pointer"
                    : "bg-secondary cursor-default"
                }`}
              />
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          {titles.map((title, i) => {
            const stepNum = i + 1;
            const isPast = stepNum < step;
            const isCurrent = stepNum === step;
            return (
              <span
                key={title}
                className={`font-body text-[10px] ${
                  isCurrent
                    ? "text-foreground font-medium"
                    : isPast
                    ? "text-primary/90"
                    : "text-muted-foreground"
                }`}
              >
                {stepNum <= step ? "●" : "○"} {title}
              </span>
            );
          })}
        </div>
      </div>

      {step === 1 && <Step1BasicInfo data={data} onChange={setData} onNext={() => setStep(2)} />}
      {step === 2 && <Step2Profile data={data} onChange={setData} onNext={() => setStep(3)} onBack={() => setStep(1)} />}
      {step === 3 && <Step3Topics data={data} onChange={setData} onNext={() => setStep(4)} onBack={() => setStep(2)} />}
      {step === 4 && <Step4Languages data={data} onChange={setData} onNext={() => setStep(5)} onBack={() => setStep(3)} />}
      {step === 5 && <Step5Verification data={data} onChange={setData} onSubmit={handleSubmit} onBack={() => setStep(4)} loading={loading} error={error} />}

      <div className="mt-5 pt-4 border-t border-border/50 flex flex-wrap items-center justify-between gap-2 font-body text-[11px] text-muted-foreground">
        <span>
          Already have an account?{" "}
          <Link to="/login" className="text-foreground underline underline-offset-2 hover:text-primary echo-fade">
            Sign in
          </Link>
        </span>
        <Link to="/signup/seeker" className="text-muted-foreground underline-offset-2 hover:text-foreground hover:underline echo-fade">
          Looking for support? →
        </Link>
      </div>
    </Shell>
  );
};

const Shell = ({ children }: { children: React.ReactNode }) => (
  <div className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
    <div
      className="echo-paper w-full rounded-[18px] border border-border/70 echo-card-shadow"
      style={{ maxWidth: 520 }}
    >
      <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-border/60">
        <Link to="/" className="font-display italic text-[24px] text-foreground select-none no-underline echo-fade">
          <span className="mr-0.5">●</span> Cor ad Cor
        </Link>
        <Link
          to="/"
          className="font-body text-[11px] uppercase tracking-[0.22em] text-muted-foreground hover:text-foreground no-underline echo-fade"
        >
          ← Home
        </Link>
      </div>
      <div className="px-6 py-6 sm:px-7 sm:py-7">{children}</div>
    </div>
  </div>
);

export default ListenerSignup;
