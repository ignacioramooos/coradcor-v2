import { useCallback, useEffect, useRef, useState } from "react";
import { Check, Moon, Sun } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

type RitualPeriod = "morning" | "evening";

interface MicroRitualWidgetProps {
  widgetId?: string;
  config?: Record<string, any>;
  onRemove?: () => void;
}

const RITUAL_CONFIG: Record<
  RitualPeriod,
  {
    label: string;
    prompt: string;
    chips: readonly string[];
    placeholder: string;
  }
> = {
  morning: {
    label: "Morning · 1 min",
    prompt: "One intention for my nervous system today.",
    chips: [
      "Unclench my jaw when I switch tasks",
      "Breathe slowly before answering hard messages",
      "Allow myself small breaks without guilt",
    ],
    placeholder: "Today I want to move gently toward...",
  },
  evening: {
    label: "Evening · 1 min",
    prompt: "One burden I leave behind before sleeping.",
    chips: [
      "What I couldn't finish today waits safely",
      "Someone else's tension is not mine to carry overnight",
      "Tomorrow's worries belong to tomorrow",
    ],
    placeholder: "Before resting, I set down...",
  },
};

function defaultPeriodByClock(): RitualPeriod {
  const hour = new Date().getHours();
  return hour >= 17 || hour < 5 ? "evening" : "morning";
}

const LOCAL_RITUAL_KEY = "cac_daily_micro_ritual_v1";

const MicroRitualWidget = ({ widgetId, config }: MicroRitualWidgetProps) => {
  const [period, setPeriod] = useState<RitualPeriod>(() => {
    if (config?.period === "morning" || config?.period === "evening") {
      return config.period;
    }
    return defaultPeriodByClock();
  });

  const [intentions, setIntentions] = useState<{ morning: string; evening: string }>(() => {
    const fallback = {
      morning: typeof config?.morningText === "string" ? config.morningText : "",
      evening: typeof config?.eveningText === "string" ? config.eveningText : "",
    };
    try {
      const saved = window.localStorage.getItem(LOCAL_RITUAL_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          morning: fallback.morning || parsed.morning || "",
          evening: fallback.evening || parsed.evening || "",
        };
      }
    } catch {
      // ignore
    }
    return fallback;
  });

  const [timerSeconds, setTimerSeconds] = useState<number | null>(null);
  const [completedPeriods, setCompletedPeriods] = useState<{ morning: boolean; evening: boolean }>({
    morning: Boolean(config?.morningDone),
    evening: Boolean(config?.eveningDone),
  });
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const timerRunning = timerSeconds !== null && timerSeconds > 0;

  useEffect(() => {
    if (!timerRunning) return;
    const tmr = setInterval(() => {
      setTimerSeconds((prev) => {
        if (prev === null || prev <= 1) return 0;
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(tmr);
  }, [timerRunning]);

  useEffect(() => {
    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, []);

  const persistRemote = useCallback(
    async (
      nextPeriod: RitualPeriod,
      nextIntentions: { morning: string; evening: string },
      nextDone: { morning: boolean; evening: boolean }
    ) => {
      if (!widgetId) return;
      const { error } = await supabase
        .from("dashboard_widgets")
        .update({
          config: {
            ...(config ?? {}),
            period: nextPeriod,
            morningText: nextIntentions.morning,
            eveningText: nextIntentions.evening,
            morningDone: nextDone.morning,
            eveningDone: nextDone.evening,
          },
        })
        .eq("id", widgetId);
      if (error) {
        console.error("Failed to save micro-ritual:", error);
      }
    },
    [widgetId, config]
  );

  const saveLocalAndPersist = useCallback(
    (
      nextPeriod: RitualPeriod,
      nextIntentions: { morning: string; evening: string },
      nextDone: { morning: boolean; evening: boolean },
      debounceMs = 0
    ) => {
      try {
        window.localStorage.setItem(LOCAL_RITUAL_KEY, JSON.stringify(nextIntentions));
      } catch {
        // ignore
      }
      if (!widgetId) return;
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
      if (debounceMs > 0) {
        saveTimerRef.current = setTimeout(() => {
          void persistRemote(nextPeriod, nextIntentions, nextDone);
        }, debounceMs);
      } else {
        void persistRemote(nextPeriod, nextIntentions, nextDone);
      }
    },
    [widgetId, persistRemote]
  );

  const activeMeta = RITUAL_CONFIG[period];
  const currentText = intentions[period];
  const isDone = completedPeriods[period];

  const handleTextChange = (val: string, immediate = false) => {
    const nextIntentions = { ...intentions, [period]: val };
    setIntentions(nextIntentions);
    saveLocalAndPersist(period, nextIntentions, completedPeriods, immediate ? 0 : 600);
  };

  const handleToggleDone = () => {
    const nextDone = { ...completedPeriods, [period]: !completedPeriods[period] };
    setCompletedPeriods(nextDone);
    saveLocalAndPersist(period, intentions, nextDone, 0);
  };

  return (
    <div className="echo-paper h-full w-full overflow-y-auto rounded-[calc(var(--radius)+6px)] border border-border p-4 flex flex-col justify-between gap-2.5">
      <div className="flex items-start justify-between gap-2 pr-12">
        <div>
          <h3 className="font-display italic text-[19px] leading-tight text-foreground">
            Daily Micro-Ritual
          </h3>
          <p className="font-body text-[10px] text-muted-foreground mt-0.5">
            {activeMeta.label} · Nervous System Anchor
          </p>
        </div>
      </div>

      {/* Morning / Evening Toggle */}
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onMouseDown={(e) => e.stopPropagation()}
          onClick={() => setPeriod("morning")}
          aria-pressed={period === "morning"}
          className={cn(
            "inline-flex items-center gap-1 rounded-full border px-3 py-1 font-body text-[10px] echo-fade",
            period === "morning"
              ? "border-primary bg-primary text-primary-foreground"
              : "border-border bg-background/70 text-muted-foreground hover:text-foreground"
          )}
        >
          <Sun className="h-3 w-3" aria-hidden="true" />
          <span>Morning</span>
        </button>
        <button
          type="button"
          onMouseDown={(e) => e.stopPropagation()}
          onClick={() => setPeriod("evening")}
          aria-pressed={period === "evening"}
          className={cn(
            "inline-flex items-center gap-1 rounded-full border px-3 py-1 font-body text-[10px] echo-fade",
            period === "evening"
              ? "border-primary bg-primary text-primary-foreground"
              : "border-border bg-background/70 text-muted-foreground hover:text-foreground"
          )}
        >
          <Moon className="h-3 w-3" aria-hidden="true" />
          <span>Evening</span>
        </button>
      </div>

      <p className="font-display italic text-[15px] leading-snug text-foreground">
        “{activeMeta.prompt}”
      </p>

      <div className="flex flex-wrap gap-1">
        {activeMeta.chips.map((chip) => (
          <button
            key={chip}
            type="button"
            onMouseDown={(e) => e.stopPropagation()}
            onClick={() => handleTextChange(chip, true)}
            className="rounded-full border border-border/70 bg-background/70 px-2.5 py-0.5 font-body text-[9.5px] text-muted-foreground hover:text-foreground echo-fade text-left"
          >
            {chip}
          </button>
        ))}
      </div>

      <input
        type="text"
        value={currentText}
        onMouseDown={(e) => e.stopPropagation()}
        onChange={(e) => handleTextChange(e.target.value)}
        onBlur={() => saveLocalAndPersist(period, intentions, completedPeriods, 0)}
        aria-label={activeMeta.prompt}
        placeholder={activeMeta.placeholder}
        maxLength={140}
        className="w-full rounded-lg border border-border/80 bg-background/80 px-2.5 py-1.5 font-body text-[11px] text-foreground placeholder:text-muted-foreground/80 outline-none focus:border-primary/60"
      />

      <div className="flex items-center justify-between gap-2 pt-1 border-t border-border/60">
        <button
          type="button"
          onMouseDown={(e) => e.stopPropagation()}
          onClick={() => setTimerSeconds(timerSeconds && timerSeconds > 0 ? null : 60)}
          className="font-body text-[10px] text-primary hover:underline tabular-nums"
        >
          {timerSeconds === null
            ? "Start 1-min pause"
            : timerSeconds === 0
              ? "1 minute complete ✓"
              : `Pause ${timerSeconds}s`}
        </button>

        <button
          type="button"
          onMouseDown={(e) => e.stopPropagation()}
          onClick={handleToggleDone}
          className={cn(
            "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-body text-[10px] echo-fade",
            isDone
              ? "border-primary bg-primary text-primary-foreground"
              : "border-border bg-background/70 text-foreground hover:border-primary/40"
          )}
        >
          <Check className="h-3 w-3" aria-hidden="true" />
          <span>{isDone ? "Settled" : "Mark set"}</span>
        </button>
      </div>
    </div>
  );
};

export default MicroRitualWidget;
export { MicroRitualWidget };
