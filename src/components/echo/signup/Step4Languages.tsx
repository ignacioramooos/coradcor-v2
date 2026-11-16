import { useTranslation } from "react-i18next";
import { supportedLanguages } from "@/data/topics";

interface Props {
  data: Record<string, any>;
  onChange: (d: Record<string, any>) => void;
  onNext: () => void;
  onBack: () => void;
}

const Step4Languages = ({ data, onChange, onNext, onBack }: Props) => {
  const { t } = useTranslation();
  const selected: string[] = data.languages || [];

  const toggle = (lang: string) => {
    const next = selected.includes(lang) ? selected.filter(l => l !== lang) : [...selected, lang];
    onChange({ ...data, languages: next });
  };

  const canContinue = selected.length > 0;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between gap-2">
        <h1 className="font-display italic text-[32px] leading-tight text-foreground">{t("signup.step4.heading")}</h1>
        {selected.length > 0 && (
          <span className="font-body text-[11px] text-primary shrink-0">
            {selected.length} selected
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
        {supportedLanguages.map(lang => {
          const active = selected.includes(lang);
          return (
            <button
              key={lang}
              type="button"
              aria-pressed={active}
              onClick={() => toggle(lang)}
              className={`rounded-full border px-3 py-1.5 font-body text-[12px] echo-fade text-center ${
                active
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card/70 text-foreground hover:border-primary/50"
              }`}
            >
              {lang}
            </button>
          );
        })}
      </div>

      <p className="font-body text-[11px] text-muted-foreground mt-1">{t("signup.step4.missingLanguage")}</p>

      <div className="flex gap-2.5 mt-1">
        <button
          type="button"
          onClick={onBack}
          className="flex-1 rounded-full border border-border bg-card text-foreground font-body text-[13px] tracking-[0.04em] py-2.5 echo-fade"
        >
          {t("signup.back")}
        </button>
        <button
          type="button"
          onClick={onNext}
          disabled={!canContinue}
          className={`flex-1 rounded-full border border-primary bg-primary text-primary-foreground font-body text-[13px] tracking-[0.04em] py-2.5 echo-fade ${!canContinue ? "opacity-40 cursor-not-allowed" : ""}`}
        >
          {t("signup.next")}
        </button>
      </div>
    </div>
  );
};

export default Step4Languages;

