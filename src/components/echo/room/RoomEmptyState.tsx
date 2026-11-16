export type RoomPresetId = "calm" | "focused" | "expressive" | "steady";

interface RoomPresetMeta {
  id: RoomPresetId;
  label: string;
  desc: string;
  widgetCount: number;
}

const ROOM_PRESETS: RoomPresetMeta[] = [
  {
    id: "calm",
    label: "Calm",
    desc: "Mood reflection, emotional weather, and a sticky note.",
    widgetCount: 3,
  },
  {
    id: "focused",
    label: "Focused",
    desc: "Counter, quick journal, and one thing that helped.",
    widgetCount: 3,
  },
  {
    id: "expressive",
    label: "Expressive",
    desc: "Today I Am, mood reflection, memory shelf, and quick journal.",
    widgetCount: 4,
  },
  {
    id: "steady",
    label: "Steady",
    desc: "Breathe, mood reflection, and emotional weather.",
    widgetCount: 3,
  },
];

interface RoomEmptyStateProps {
  onSelectPreset: (preset: RoomPresetId) => void;
}

const RoomEmptyState = ({ onSelectPreset }: RoomEmptyStateProps) => {
  return (
    <div className="flex flex-col items-center justify-center w-full py-10 px-4 sm:px-6">
      <h1 className="font-display italic text-[34px] sm:text-[42px] text-foreground text-center leading-tight">
        This is your room.
      </h1>
      <p className="font-display italic text-[20px] sm:text-[24px] text-muted-foreground text-center mt-1">
        Add what you need.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 mt-9 w-full max-w-[880px]">
        {ROOM_PRESETS.map((p, idx) => (
          <button
            key={p.id}
            type="button"
            onClick={() => onSelectPreset(p.id)}
            style={{ animationDelay: `${idx * 45}ms` }}
            className="echo-paper echo-rise rounded-2xl border border-border/80 p-5 text-left hover:border-primary/45 hover:bg-card hover:shadow-md transition-[border-color,background-color,box-shadow] duration-200 group flex flex-col justify-between"
          >
            <div>
              <div className="flex items-baseline justify-between gap-2">
                <p className="font-display italic text-[22px] leading-tight text-foreground">
                  {p.label}
                </p>
                <span className="font-body text-[10px] text-muted-foreground shrink-0">
                  {p.widgetCount} widgets
                </span>
              </div>
              <p className="font-body text-[12px] text-muted-foreground mt-2 leading-relaxed">
                {p.desc}
              </p>
            </div>
            <p className="font-body text-[11px] text-primary mt-4 opacity-75 group-hover:opacity-100 transition-opacity duration-150">
              Use this preset →
            </p>
          </button>
        ))}
      </div>
    </div>
  );
};

export { RoomEmptyState };
