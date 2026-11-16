import { useState } from "react";
import { useTranslation } from "react-i18next";
import { allTopics } from "@/data/topics";

interface Props {
  data: Record<string, any>;
  onChange: (d: Record<string, any>) => void;
  onNext: () => void;
  onBack: () => void;
}

type Section = "comfortable" | "avoid" | "lived";

const Step3Topics = ({ data, onChange, onNext, onBack }: Props) => {
  const { t } = useTranslation();
  const [search, setSearch] = useState("");

  const filtered = allTopics.filter(tp => tp.toLowerCase().includes(search.toLowerCase()));

  const toggle = (section: Section, topic: string) => {
    const arr: string[] = data[section] || [];
    const next = arr.includes(topic) ? arr.filter(t => t !== topic) : [...arr, topic];
    onChange({ ...data, [section]: next });
  };

  const sections: { key: Section; label: string }[] = [
    { key: "comfortable", label: t("signup.step3.comfortable") },
    { key: "avoid", label: t("signup.step3.avoid") },
    { key: "lived", label: t("signup.step3.lived") },
  ];

  const canContinue = (data.comfortable?.length || 0) > 0;

  return (
    <div className="flex flex-col gap-3">
      <h1 className="font-display italic text-[32px] leading-tight text-foreground">{t("signup.step3.heading")}</h1>

      <input
        value={search}
        onChange={e => setSearch(e.target.value)}
        placeholder={t("signup.step3.searchPlaceholder")}
        className="w-full rounded-[10px] border border-input bg-card px-3 py-2 font-body text-[14px] text-foreground placeholder:text-muted-foreground outline-none transition-colors focus:border-ring focus:ring-2 focus:ring-ring/20"
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 max-h-[360px] overflow-y-auto pr-1">
        {sections.map(sec => {
          const selectedCount = (data[sec.key] || []).length;
          return (
            <div key={sec.key} className="flex flex-col gap-1">
              <div className="sticky top-0 bg-card/95 backdrop-blur py-1 flex items-baseline justify-between gap-2 border-b border-border/40 mb-1">
                <span className="font-body text-[10px] uppercase tracking-[0.18em] text-muted-foreground font-medium">
                  {sec.label}
                </span>
                {selectedCount > 0 && (
                  <span className="font-body text-[10px] text-primary shrink-0">
                    {selectedCount}
                  </span>
                )}
              </div>
              {filtered.map(topic => {
                const checked = (data[sec.key] || []).includes(topic);
                return (
                  <label key={topic} className="flex items-center gap-1.5 cursor-pointer py-1 px-1.5 rounded-md hover:bg-card/80 transition-colors">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggle(sec.key, topic)}
                      className="accent-primary"
                    />
                    <span className="font-body text-[12px] text-foreground">{topic}</span>
                  </label>
                );
              })}
            </div>
          );
        })}
      </div>

      {!canContinue && (
        <p className="font-body text-[11px] text-muted-foreground">
          Select at least one topic you're comfortable supporting to continue.
        </p>
      )}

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

export default Step3Topics;

