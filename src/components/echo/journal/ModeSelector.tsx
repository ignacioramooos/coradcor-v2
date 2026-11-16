import { JOURNAL_MODES, type JournalMode } from "./journalData";

interface ModeSelectorProps {
  active: JournalMode;
  onChange: (mode: JournalMode) => void;
}

const ModeSelector = ({ active, onChange }: ModeSelectorProps) => {
  return (
    <div className="flex gap-1 overflow-x-auto border-b border-border/60 scrollbar-hide">
      {JOURNAL_MODES.map((m) => (
        <button
          key={m.id}
          type="button"
          onClick={() => onChange(m.id)}
          className={`font-body text-[12px] px-3.5 py-2.5 whitespace-nowrap transition-colors duration-150 border-b-2 -mb-px ${
            active === m.id
              ? "border-primary text-foreground font-medium"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          {m.label}
        </button>
      ))}
    </div>
  );
};

export { ModeSelector };
