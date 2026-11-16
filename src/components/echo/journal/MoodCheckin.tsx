import { ChevronDown } from "lucide-react";
import { MOOD_OPTIONS } from "./journalData";

interface MoodCheckinProps {
  label: string;
  value: string | null;
  onChange: (mood: string) => void;
}

const MoodCheckin = ({ label, value, onChange }: MoodCheckinProps) => (
  <div className="flex flex-wrap items-center gap-3">
    <p className="font-display italic text-[16px] text-foreground whitespace-nowrap">
      {label}
    </p>
    <div className="relative inline-flex items-center">
      <select
        value={value || ""}
        onChange={(e) => onChange(e.target.value)}
        aria-label={label}
        className="font-body text-[12px] text-foreground bg-background/70 border border-border/70 rounded-full focus:outline-none focus:border-primary/60 py-1 pl-3.5 pr-8 appearance-none cursor-pointer min-w-[132px] transition-colors"
      >
        <option value="" disabled>
          choose mood
        </option>
        {MOOD_OPTIONS.map((m) => (
          <option key={m} value={m}>
            {m}
          </option>
        ))}
      </select>
      <ChevronDown
        size={13}
        strokeWidth={1.6}
        aria-hidden="true"
        className="pointer-events-none absolute right-2.5 text-muted-foreground"
      />
    </div>
  </div>
);

export { MoodCheckin };
