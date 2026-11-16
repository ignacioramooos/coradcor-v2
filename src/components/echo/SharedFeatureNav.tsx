import type { CSSProperties } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { BookText, Library, Activity, Wind, Sparkles, Heart, Mail, Landmark } from "lucide-react";

const FEATURE_LINKS = [
  { to: "/dashboard/letters", label: "letters", icon: Mail },
  { to: "/dashboard/journal", label: "journal", icon: BookText },
  { to: "/dashboard/shelf", label: "shelf", icon: Library },
  { to: "/dashboard/patterns", label: "patterns", icon: Activity },
  { to: "/dashboard/breathe", label: "breathe", icon: Wind },
  { to: "/aura", label: "aura", icon: Sparkles },
  { to: "/philosophy", label: "philosophy", icon: Landmark },
  { to: "/invite", label: "invite", icon: Heart },
] as const;

/** Shared feature navigation links — shown on both Seeker and Listener dashboards */
const SharedFeatureNav = () => {
  const { t } = useTranslation();
  return (
  <div className="flex flex-col gap-3">
    <Link
      to="/dashboard/room"
      style={{ "--stagger": "0ms" } as CSSProperties}
      className="group echo-rise echo-fade rounded-xl border border-primary/35 bg-primary text-primary-foreground px-4 py-3.5 hover:bg-primary/95 block focus-visible:ring-2 focus-visible:ring-ring/40"
    >
      <p className="font-body text-[11px] uppercase tracking-wider opacity-80">{t("site.features.room")}</p>
      <p className="font-display italic text-[20px] leading-tight mt-0.5 flex items-center justify-between">
        <span>{t("site.features.openRoom")}</span>
        <span aria-hidden="true" className="font-body text-[14px] not-italic opacity-85 group-hover:opacity-100">
          →
        </span>
      </p>
      <p className="font-body text-[11px] leading-relaxed mt-1 opacity-85">
        {t("site.features.roomSub")}
      </p>
    </Link>

    <div className="grid grid-cols-2 gap-2">
      {FEATURE_LINKS.map(({ to, label, icon: Icon }, idx) => (
        <Link
          key={to}
          to={to}
          style={{ "--stagger": `${(idx + 1) * 35}ms` } as CSSProperties}
          className="group echo-rise echo-fade flex items-center gap-2 rounded-xl border border-border bg-background/70 px-3 py-2.5 font-body text-[12px] text-foreground hover:border-primary/35 hover:bg-muted/70 focus-visible:border-primary/60"
        >
          <Icon className="h-3.5 w-3.5 shrink-0 text-muted-foreground group-hover:text-primary transition-colors duration-150" />
          <span className="truncate">{t(`site.features.${label}`)}</span>
        </Link>
      ))}
    </div>
  </div>
  );
};

export default SharedFeatureNav;
