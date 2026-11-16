import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Eye, EyeOff, Check, X, Loader2, ChevronDown } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { countries } from "@/data/countries";

interface Props {
  data: Record<string, any>;
  onChange: (d: Record<string, any>) => void;
  onNext: () => void;
}

const Step1BasicInfo = ({ data, onChange, onNext }: Props) => {
  const { t } = useTranslation();
  const [showPw, setShowPw] = useState(false);
  const [usernameStatus, setUsernameStatus] = useState<"idle" | "checking" | "available" | "taken">("idle");

  const set = (key: string, val: any) => onChange({ ...data, [key]: val });

  // Real-time username check
  useEffect(() => {
    const u = data.username?.trim();
    if (!u || u.length < 3) { setUsernameStatus("idle"); return; }
    setUsernameStatus("checking");
    const timer = setTimeout(async () => {
      const { data: available, error } = await supabase.rpc("check_username_available", { desired_username: u });
      if (error) {
        setUsernameStatus("available");
        return;
      }
      setUsernameStatus(available ? "available" : "taken");
    }, 500);
    return () => clearTimeout(timer);
  }, [data.username]);

  const canContinue =
    data.firstName?.trim() && data.lastName?.trim() && data.country &&
    data.gender?.trim() && data.username?.trim() && usernameStatus === "available" &&
    data.email?.trim() && data.password?.length >= 6 && data.ageGate;

  return (
    <div className="flex flex-col gap-3">
      <h1 className="font-display italic text-[32px] leading-tight text-foreground">{t("signup.step1.heading")}</h1>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Field label={t("signup.step1.firstName")} autoComplete="given-name" value={data.firstName || ""} onChange={v => set("firstName", v)} />
        <Field label={t("signup.step1.lastName")} autoComplete="family-name" value={data.lastName || ""} onChange={v => set("lastName", v)} />
      </div>

      {/* Country */}
      <div className="flex flex-col gap-1.5">
        <label className="font-body text-[11px] uppercase tracking-[0.2em] text-muted-foreground">{t("signup.step1.country")}</label>
        <div className="relative">
          <select
            value={data.country || ""}
            onChange={e => set("country", e.target.value)}
            className="w-full appearance-none rounded-[10px] border border-input bg-card px-3 py-2.5 pr-9 font-body text-[14px] text-foreground outline-none transition-colors focus:border-ring focus:ring-2 focus:ring-ring/20"
          >
            <option value="">{t("signup.step1.countryPlaceholder")}</option>
            {countries.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
          <ChevronDown
            size={15}
            strokeWidth={1.5}
            aria-hidden="true"
            className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
          />
        </div>
      </div>

      <Field label={t("signup.step1.gender")} placeholder={t("signup.step1.genderPlaceholder")} value={data.gender || ""} onChange={v => set("gender", v)} />

      {/* Username */}
      <div className="flex flex-col gap-1.5">
        <label className="font-body text-[11px] uppercase tracking-[0.2em] text-muted-foreground">{t("signup.step1.username")}</label>
        <div className="relative">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 font-body text-[14px] text-muted-foreground">@</span>
          <input
            value={data.username || ""}
            autoComplete="username"
            onChange={e => set("username", e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ""))}
            placeholder={t("signup.step1.usernamePlaceholder")}
            className="w-full rounded-[10px] border border-input bg-card pl-7 pr-8 py-2.5 font-body text-[14px] text-foreground placeholder:text-muted-foreground outline-none transition-colors focus:border-ring focus:ring-2 focus:ring-ring/20"
          />
          <span className="absolute right-2.5 top-1/2 -translate-y-1/2">
            {usernameStatus === "checking" && <Loader2 size={14} className="animate-spin text-muted-foreground" />}
            {usernameStatus === "available" && <Check size={14} className="text-primary" />}
            {usernameStatus === "taken" && <X size={14} className="text-destructive" />}
          </span>
        </div>
        {data.username && data.username.trim().length > 0 && data.username.trim().length < 3 && (
          <span className="font-body text-[11px] text-muted-foreground">At least 3 characters required.</span>
        )}
        {usernameStatus === "taken" && <span className="font-body text-[11px] text-destructive">{t("signup.step1.usernameTaken")}</span>}
      </div>

      <Field label={t("signup.step1.email")} type="email" autoComplete="email" placeholder={t("signup.step1.emailPlaceholder")} value={data.email || ""} onChange={v => set("email", v)} />

      {/* Password */}
      <div className="flex flex-col gap-1.5">
        <label className="font-body text-[11px] uppercase tracking-[0.2em] text-muted-foreground">{t("signup.step1.password")}</label>
        <div className="relative">
          <input
            type={showPw ? "text" : "password"}
            autoComplete="new-password"
            value={data.password || ""}
            onChange={e => set("password", e.target.value)}
            placeholder={t("signup.step1.passwordPlaceholder")}
            minLength={6}
            className="w-full rounded-[10px] border border-input bg-card px-3 py-2.5 pr-10 font-body text-[14px] text-foreground placeholder:text-muted-foreground outline-none transition-colors focus:border-ring focus:ring-2 focus:ring-ring/20"
          />
          <button
            type="button"
            onClick={() => setShowPw(!showPw)}
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground hover:text-foreground echo-fade"
            aria-pressed={showPw}
            aria-label={showPw ? "Hide password" : "Show password"}
          >
            {showPw ? <EyeOff size={16} strokeWidth={1.5} /> : <Eye size={16} strokeWidth={1.5} />}
          </button>
        </div>
        {data.password && data.password.length > 0 && data.password.length < 6 && (
          <span className="font-body text-[11px] text-muted-foreground">Minimum 6 characters required.</span>
        )}
      </div>

      {/* Age gate */}
      <label className="flex items-start gap-2 cursor-pointer mt-1">
        <input type="checkbox" checked={!!data.ageGate} onChange={e => set("ageGate", e.target.checked)} className="mt-[3px] accent-primary" />
        <span className="font-body text-[11px] text-foreground leading-relaxed">{t("signup.step1.ageGate")}</span>
      </label>
      {data.ageGate === false && (
        <p className="font-body text-[11px] text-muted-foreground rounded-lg border border-border/70 bg-card/60 p-2">{t("signup.step1.ageGateWarning")}</p>
      )}

      <button
        type="button"
        onClick={onNext}
        disabled={!canContinue}
        className={`mt-2 w-full rounded-full border border-primary bg-primary text-primary-foreground font-body text-[13px] tracking-[0.04em] py-3 echo-fade ${!canContinue ? "opacity-40 cursor-not-allowed" : ""}`}
      >
        {t("signup.next")}
      </button>
    </div>
  );
};

const Field = ({
  label,
  value,
  onChange,
  type = "text",
  placeholder = "",
  autoComplete,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  placeholder?: string;
  autoComplete?: string;
}) => (
  <div className="flex flex-col gap-1.5">
    <label className="font-body text-[11px] uppercase tracking-[0.2em] text-muted-foreground">{label}</label>
    <input
      type={type}
      value={value}
      autoComplete={autoComplete}
      onChange={e => onChange(e.target.value)}
      placeholder={placeholder}
      className="w-full rounded-[10px] border border-input bg-card px-3 py-2.5 font-body text-[14px] text-foreground placeholder:text-muted-foreground outline-none transition-colors focus:border-ring focus:ring-2 focus:ring-ring/20"
    />
  </div>
);

export default Step1BasicInfo;

