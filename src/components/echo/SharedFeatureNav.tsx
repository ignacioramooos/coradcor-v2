import { Link } from "react-router-dom";
import { BookText, Library, Activity, Wind, Sparkles, Heart } from "lucide-react";

/** Shared feature navigation links — shown on both Seeker and Listener dashboards */
const SharedFeatureNav = () => (
  <div className="flex flex-col gap-3">
    <Link
      to="/dashboard/room"
      className="group rounded-xl border border-primary/30 bg-primary text-primary-foreground px-4 py-3 transition-colors duration-150 hover:bg-primary/90 block"
    >
      <p className="font-body text-[11px] uppercase tracking-wider opacity-80">Your room</p>
      <p className="font-display text-[18px] leading-tight mt-0.5">Open the Room →</p>
      <p className="font-body text-[11px] leading-relaxed mt-1 opacity-80">
        Write, reflect, track, and hold what matters.
      </p>
    </Link>

    <div className="grid grid-cols-2 gap-2">
      {[
        { to: "/dashboard/journal", label: "Journal", icon: BookText },
        { to: "/dashboard/shelf", label: "Memory shelf", icon: Library },
        { to: "/dashboard/patterns", label: "Patterns", icon: Activity },
        { to: "/dashboard/breathe", label: "Breathe", icon: Wind },
        { to: "/aura", label: "Aura", icon: Sparkles },
        { to: "/invite", label: "Invite friends", icon: Heart },
      ].map(({ to, label, icon: Icon }) => (
        <Link
          key={to}
          to={to}
          className="flex items-center gap-2 rounded-xl border border-border bg-background/60 px-3 py-2.5 font-body text-[12px] text-foreground hover:bg-muted/60 transition-colors duration-150"
        >
          <Icon className="h-3.5 w-3.5 text-muted-foreground" />
          <span>{label}</span>
        </Link>
      ))}
    </div>
  </div>
);

export default SharedFeatureNav;
