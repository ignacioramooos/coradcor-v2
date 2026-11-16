import { useState, useRef, useEffect } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import HCaptcha from "@hcaptcha/react-hcaptcha";

interface Props {
  data: Record<string, any>;
  onChange: (d: Record<string, any>) => void;
  onSubmit: () => void;
  onBack: () => void;
  loading: boolean;
  error: string;
}

const HCAPTCHA_SITE_KEY = "b522d150-2c12-4678-bbc6-82bee8fce844";

const Step5Verification = ({ data, onChange, onSubmit, onBack, loading, error }: Props) => {
  const { t } = useTranslation();
  const captchaRef = useRef<HCaptcha>(null);
  const [captchaLoaded, setCaptchaLoaded] = useState(false);
  const [captchaFailed, setCaptchaFailed] = useState(false);
  const set = (key: string, val: any) => onChange({ ...data, [key]: val });

  useEffect(() => {
    if (error) {
      captchaRef.current?.resetCaptcha();
    }
  }, [error]);

  const canSubmit = data.captchaToken && data.checkSafety && data.checkPeerSupport && data.checkTerms && !loading;

  return (
    <div className="flex flex-col gap-3">
      <h1 className="font-display italic text-[32px] leading-tight text-foreground">{t("signup.step5.heading")}</h1>

      <div className="flex flex-col gap-1.5">
        <span className="font-body text-[11px] uppercase tracking-[0.2em] text-muted-foreground">{t("signup.step5.captchaLabel")}</span>
        <HCaptcha
          ref={captchaRef}
          sitekey={HCAPTCHA_SITE_KEY}
          onVerify={token => { set("captchaToken", token); setCaptchaFailed(false); }}
          onExpire={() => set("captchaToken", null)}
          onLoad={() => setCaptchaLoaded(true)}
          onError={() => {
            set("captchaToken", null);
            setCaptchaFailed(true);
          }}
          theme="light"
        />
        {!captchaLoaded && !captchaFailed && (
          <p className="font-body text-[11px] text-muted-foreground">Loading verification…</p>
        )}
        {captchaFailed && (
          <p className="font-body text-[11px] text-destructive">⚠ Captcha unavailable. Please refresh and try again.</p>
        )}
      </div>

      <label className="flex items-start gap-2 cursor-pointer">
        <input type="checkbox" checked={!!data.checkSafety} onChange={e => set("checkSafety", e.target.checked)} className="mt-[3px] accent-primary" />
        <span className="font-body text-[11px] text-foreground leading-relaxed">{t("signup.step5.checkSafety")}</span>
      </label>

      <label className="flex items-start gap-2 cursor-pointer">
        <input type="checkbox" checked={!!data.checkPeerSupport} onChange={e => set("checkPeerSupport", e.target.checked)} className="mt-[3px] accent-primary" />
        <span className="font-body text-[11px] text-foreground leading-relaxed">{t("signup.step5.checkPeerSupport")}</span>
      </label>

      <label className="flex items-start gap-2 cursor-pointer">
        <input type="checkbox" checked={!!data.checkTerms} onChange={e => set("checkTerms", e.target.checked)} className="mt-[3px] accent-primary" />
        <span className="font-body text-[11px] text-foreground leading-relaxed">
          I agree to Cor ad Cor's{" "}
          <Link to="/terms" className="underline underline-offset-2 hover:text-primary">Terms of Service</Link>{" "}
          and{" "}
          <Link to="/privacy" className="underline underline-offset-2 hover:text-primary">Privacy Policy</Link>.
        </span>
      </label>

      <div className="rounded-xl border border-border/70 bg-background/60 p-3 mt-1">
        <p className="font-body text-[11px] text-muted-foreground leading-relaxed">
          <strong className="text-foreground">Next step:</strong> After verifying your email, you'll unlock the 9-stage Active Listening Formation (~60 min, saved automatically) to earn your Listener certificate.
        </p>
      </div>

      {error && <p role="alert" className="font-body text-[11px] text-destructive">⚠ {error}</p>}

      <div className="flex gap-2.5 mt-2">
        <button
          type="button"
          onClick={onBack}
          className="flex-1 rounded-full border border-border bg-card text-foreground font-body text-[13px] tracking-[0.04em] py-2.5 echo-fade"
        >
          {t("signup.back")}
        </button>
        <button
          type="button"
          onClick={onSubmit}
          disabled={!canSubmit}
          className={`flex-1 rounded-full border border-primary bg-primary text-primary-foreground font-body text-[13px] tracking-[0.04em] py-2.5 echo-fade ${!canSubmit ? "opacity-40 cursor-not-allowed" : ""}`}
        >
          {loading ? t("signup.step5.submitting") : t("signup.step5.submit")}
        </button>
      </div>
    </div>
  );
};

export default Step5Verification;

