import { useState, useRef } from "react";
import { useTranslation } from "react-i18next";
import { Upload } from "lucide-react";
import { defaultAvatars } from "./avatars";

interface Props {
  data: Record<string, any>;
  onChange: (d: Record<string, any>) => void;
  onNext: () => void;
  onBack: () => void;
}

const Step2Profile = ({ data, onChange, onNext, onBack }: Props) => {
  const { t } = useTranslation();
  const fileRef = useRef<HTMLInputElement>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(data.avatarPreview || null);
  const set = (key: string, val: any) => onChange({ ...data, [key]: val });
  const bio: string = data.bio || "";

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    // Store file for later upload after auth
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    onChange({ ...data, avatarFile: file, selectedAvatar: null, avatarPreview: url });
  };

  const hasAvatar = !!previewUrl || (data.selectedAvatar !== undefined && data.selectedAvatar !== null);
  const canContinue = hasAvatar && bio.trim().length > 0;

  return (
    <div className="flex flex-col gap-3">
      <h1 className="font-display italic text-[32px] leading-tight text-foreground">{t("signup.step2.heading")}</h1>

      <div className="flex flex-col gap-2">
        <span className="font-body text-[11px] uppercase tracking-[0.2em] text-muted-foreground">{t("signup.step2.avatarLabel")}</span>

        {/* Upload */}
        <input ref={fileRef} type="file" accept="image/*" onChange={handleFile} className="hidden" />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="flex items-center gap-1.5 rounded-full border border-border bg-card px-3.5 py-1.5 font-body text-[12px] text-foreground hover:border-primary/50 echo-fade w-fit"
        >
          <Upload size={14} strokeWidth={1.5} />
          {t("signup.step2.avatarUpload")}
        </button>

        {previewUrl && (data.selectedAvatar === null || data.selectedAvatar === undefined) && (
          <div className="w-12 h-12 rounded-full border border-primary/40 overflow-hidden">
            <img src={previewUrl} alt="Avatar preview" className="w-full h-full object-cover" />
          </div>
        )}

        {/* Default avatars */}
        <span className="font-body text-[11px] text-muted-foreground mt-0.5">{t("signup.step2.avatarDefault")}</span>
        <div className="grid grid-cols-6 gap-2">
          {defaultAvatars.map((Av, i) => (
            <button
              key={i}
              type="button"
              aria-label={`Select default avatar ${i + 1}`}
              aria-pressed={data.selectedAvatar === i}
              onClick={() => {
                setPreviewUrl(null);
                onChange({ ...data, selectedAvatar: i, avatarUrl: null, avatarFile: null, avatarPreview: null });
              }}
              className={`w-full aspect-square rounded-xl border p-1 echo-fade ${
                data.selectedAvatar === i
                  ? "border-primary bg-primary/10 ring-1 ring-primary/30"
                  : "border-border bg-card/60 hover:border-foreground/50"
              }`}
            >
              <Av />
            </button>
          ))}
        </div>
      </div>

      {/* Bio */}
      <div className="flex flex-col gap-1.5">
        <label className="font-body text-[11px] uppercase tracking-[0.2em] text-muted-foreground">{t("signup.step2.bioLabel")}</label>
        <textarea
          value={bio}
          onChange={e => { if (e.target.value.length <= 300) set("bio", e.target.value); }}
          placeholder={t("signup.step2.bioPlaceholder")}
          rows={4}
          className="w-full rounded-[10px] border border-input bg-card px-3 py-2.5 font-body text-[14px] text-foreground placeholder:text-muted-foreground outline-none resize-none transition-colors focus:border-ring focus:ring-2 focus:ring-ring/20"
        />
        <div className="flex items-center justify-between gap-2">
          <span className="font-body text-[11px] text-muted-foreground">
            {!canContinue ? "Choose an avatar and add a short bio to continue." : "Visible to Seekers during matching."}
          </span>
          <span className="font-body text-[11px] text-muted-foreground shrink-0">
            {t("signup.step2.bioCounter", { count: bio.length })}
          </span>
        </div>
      </div>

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

export default Step2Profile;

