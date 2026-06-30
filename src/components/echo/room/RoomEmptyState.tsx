interface RoomEmptyStateProps {
  onSelectPreset: (preset: "calm" | "focused" | "expressive" | "steady") => void;
}

const presets = [
  {
    id: "calm" as const,
    label: "Calm",
    desc: "Mood reflection, emotional weather, and a sticky note.",
  },
  {
    id: "focused" as const,
    label: "Focused",
    desc: "Counter, quick journal, and one thing that helped.",
  },
  {
    id: "expressive" as const,
    label: "Expressive",
    desc: "Today I Am, mood reflection, memory shelf, and quick journal.",
  },
  {
    id: "steady" as const,
    label: "Steady",
    desc: "Breathe, mood reflection, and emotional weather.",
  },
];

const RoomEmptyState = ({ onSelectPreset }: RoomEmptyStateProps) => {
  return (
    <div className="flex flex-col items-center justify-center h-full px-6">
      <p className="font-display italic text-[34px] sm:text-[40px] text-foreground text-center leading-tight">
        This is your room.
      </p>
      <p className="font-display italic text-[20px] sm:text-[24px] text-muted-foreground text-center mt-1">
        Add what you need.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mt-10 w-full max-w-[840px]">
        {presets.map((p) => (
          <button
            key={p.id}
            onClick={() => onSelectPreset(p.id)}
            className="rounded-2xl border border-border bg-card/60 p-5 text-left hover:border-primary/40 hover:bg-card hover:shadow-md transition-all duration-200 group"
          >
            <p className="font-display text-[20px] leading-tight text-foreground">{p.label}</p>
            <p className="font-body text-[12px] text-muted-foreground mt-2 leading-relaxed">
              {p.desc}
            </p>
            <p className="font-body text-[11px] text-primary mt-3 opacity-0 group-hover:opacity-100 transition-opacity">
              Use this preset →
            </p>
          </button>
        ))}
      </div>
    </div>
  );
};

export { RoomEmptyState };
