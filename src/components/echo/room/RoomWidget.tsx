import { lazy, Suspense, useState } from "react";

const StickyNoteWidget = lazy(() => import("./widgets/StickyNoteWidget"));
const MoodReflectionWidget = lazy(() => import("./widgets/MoodReflectionWidget"));
const CounterWidget = lazy(() => import("./widgets/CounterWidget"));
const QuickJournalWidget = lazy(() => import("./widgets/QuickJournalWidget"));
const EmotionalWeatherWidget = lazy(() => import("./widgets/EmotionalWeatherWidget"));
const TodayIAmWidget = lazy(() => import("./widgets/TodayIAmWidget"));
const MemoryShelfWidget = lazy(() => import("./widgets/MemoryShelfWidget"));
const OneThingHelpedWidget = lazy(() => import("./widgets/OneThingHelpedWidget"));
const BreatheWidget = lazy(() => import("./widgets/BreatheWidget"));
const QuoteWidget = lazy(() => import("./widgets/QuoteWidget"));
const GroundingWidget = lazy(() => import("./widgets/GroundingWidget"));
const SomaticBodyMapWidget = lazy(() => import("./widgets/SomaticBodyMapWidget"));
const AmbientSoundWidget = lazy(() => import("./widgets/AmbientSoundWidget"));
const MicroRitualWidget = lazy(() => import("./widgets/MicroRitualWidget"));

interface RoomWidgetProps {
  id: string;
  type: string;
  config: Record<string, any>;
  onRemove?: () => void;
}

const widgetMap: Record<
  string,
  React.ComponentType<{ widgetId: string; config: Record<string, any>; onRemove?: () => void }>
> = {
  sticky_note: StickyNoteWidget,
  mood_reflection: MoodReflectionWidget,
  counter: CounterWidget,
  journal_quick: QuickJournalWidget,
  emotional_weather: EmotionalWeatherWidget,
  today_i_am: TodayIAmWidget,
  memory_shelf: MemoryShelfWidget,
  one_thing_helped: OneThingHelpedWidget,
  breathe: BreatheWidget,
  quote: QuoteWidget,
  grounding: GroundingWidget,
  somatic_map: SomaticBodyMapWidget,
  ambient_sound: AmbientSoundWidget,
  daily_ritual: MicroRitualWidget,
};

const SELF_REMOVABLE = new Set(["sticky_note", "quote"]);

const RoomWidget = ({ id, type, config, onRemove }: RoomWidgetProps) => {
  const widgetKind = typeof config?.widget_kind === "string" ? config.widget_kind : null;
  const resolvedType = widgetKind && widgetMap[widgetKind] ? widgetKind : type;
  const Component = widgetMap[resolvedType];
  const [confirmRemove, setConfirmRemove] = useState(false);

  if (!Component) {
    return (
      <div className="h-full flex items-center justify-center p-3">
        <p className="font-body text-[11px] text-muted-foreground">Unknown widget</p>
      </div>
    );
  }

  const showWrapperRemove = !!onRemove && !SELF_REMOVABLE.has(resolvedType);

  return (
    <div
      className="group h-full relative"
      onMouseLeave={() => {
        setConfirmRemove(false);
      }}
    >
      {showWrapperRemove && !confirmRemove && (
        <div className="absolute top-2 right-2.5 z-20">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setConfirmRemove(true);
            }}
            onMouseDown={(e) => e.stopPropagation()}
            className="rounded-full bg-background/85 px-2.5 py-0.5 font-body text-[9px] text-muted-foreground opacity-75 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 focus:opacity-100 focus-visible:opacity-100 hover:text-foreground transition-[opacity,color] duration-150"
          >
            remove
          </button>
        </div>
      )}

      {showWrapperRemove && confirmRemove && (
        <div
          className="absolute inset-0 bg-background/95 backdrop-blur-sm flex flex-col items-center justify-center p-4 z-30 echo-scale-in"
          onMouseDown={(e) => e.stopPropagation()}
        >
          <p className="font-body text-[11px] text-foreground text-center mb-3">
            Remove this widget?
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => onRemove?.()}
              className="rounded-full bg-primary text-primary-foreground px-3 py-1 font-body text-[10px] echo-fade"
            >
              yes, remove
            </button>
            <button
              type="button"
              onClick={() => setConfirmRemove(false)}
              className="rounded-full border border-border/70 px-3 py-1 font-body text-[10px] text-muted-foreground hover:text-foreground echo-fade"
            >
              cancel
            </button>
          </div>
        </div>
      )}

      <Suspense
        fallback={
          <div className="h-full flex items-center justify-center">
            <div className="h-4 w-4 rounded-full border-2 border-muted border-t-foreground animate-spin opacity-60" />
          </div>
        }
      >
        <Component widgetId={id} config={config} onRemove={onRemove} />
      </Suspense>
    </div>
  );
};

export { RoomWidget };
