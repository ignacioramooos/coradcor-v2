import { useState } from "react";
import { Check, Compass, RotateCcw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

interface GroundingWidgetProps {
  widgetId: string;
  config: Record<string, any>;
  onRemove?: () => void;
}

interface GroundingStep {
  count: number;
  sense: string;
  prompt: string;
  placeholder: string;
}

const GROUNDING_STEPS: readonly GroundingStep[] = [
  {
    count: 5,
    sense: "See",
    prompt: "Name 5 things you can see",
    placeholder: "A warm lamp, a shadow, a cup...",
  },
  {
    count: 4,
    sense: "Touch",
    prompt: "Notice 4 things you can touch",
    placeholder: "The chair beneath you, cool air...",
  },
  {
    count: 3,
    sense: "Hear",
    prompt: "Listen for 3 sounds around you",
    placeholder: "Distant traffic, breathing, a clock...",
  },
  {
    count: 2,
    sense: "Smell",
    prompt: "Notice 2 scents in the air",
    placeholder: "Coffee, rain, clean paper...",
  },
  {
    count: 1,
    sense: "Hold",
    prompt: "Hold 1 kind truth for yourself",
    placeholder: "I am doing the best I can right now.",
  },
];

function buildInitialChecked(rawChecked: unknown): boolean[][] {
  return GROUNDING_STEPS.map((step, stepIdx) => {
    const row = Array.isArray(rawChecked) ? rawChecked[stepIdx] : undefined;
    return Array.from({ length: step.count }, (_, pillIdx) =>
      Array.isArray(row) ? Boolean(row[pillIdx]) : false
    );
  });
}

function buildInitialNotes(rawNotes: unknown): string[] {
  return GROUNDING_STEPS.map((_, stepIdx) => {
    const val = Array.isArray(rawNotes) ? rawNotes[stepIdx] : "";
    return typeof val === "string" ? val : "";
  });
}

function buildInitialStepIndex(rawStep: unknown): number {
  if (typeof rawStep === "number" && Number.isInteger(rawStep)) {
    return Math.min(Math.max(rawStep, 0), GROUNDING_STEPS.length);
  }
  return 0;
}

const GroundingWidget = ({ widgetId, config }: GroundingWidgetProps) => {
  const [stepIndex, setStepIndex] = useState<number>(() =>
    buildInitialStepIndex(config?.stepIndex)
  );
  const [checked, setChecked] = useState<boolean[][]>(() =>
    buildInitialChecked(config?.checked)
  );
  const [notes, setNotes] = useState<string[]>(() =>
    buildInitialNotes(config?.notes)
  );

  const persistProgress = async (
    nextStepIndex: number,
    nextChecked: boolean[][],
    nextNotes: string[]
  ) => {
    const nextConfig = {
      ...(config ?? {}),
      stepIndex: nextStepIndex,
      checked: nextChecked,
      notes: nextNotes,
    };
    const { error } = await supabase
      .from("dashboard_widgets")
      .update({ config: nextConfig })
      .eq("id", widgetId);
    if (error) {
      console.error("Failed to save grounding progress:", error);
    }
  };

  const isCompleted = stepIndex >= GROUNDING_STEPS.length;
  const currentStep = isCompleted ? null : GROUNDING_STEPS[stepIndex];
  const currentChecked = isCompleted ? [] : checked[stepIndex];
  const acknowledgedInStep = currentChecked.filter(Boolean).length;
  const totalChecked = checked.reduce(
    (sum, row) => sum + row.filter(Boolean).length,
    0
  );

  const handleTogglePill = (pillIdx: number) => {
    if (isCompleted) return;
    const nextChecked = checked.map((row, sIdx) =>
      sIdx === stepIndex ? row.map((v, i) => (i === pillIdx ? !v : v)) : row
    );
    setChecked(nextChecked);
    void persistProgress(stepIndex, nextChecked, notes);
  };

  const handleStepChange = (nextStep: number) => {
    const clamped = Math.min(Math.max(nextStep, 0), GROUNDING_STEPS.length);
    setStepIndex(clamped);
    void persistProgress(clamped, checked, notes);
  };

  const handleReset = () => {
    const emptyChecked = GROUNDING_STEPS.map((step) =>
      Array.from({ length: step.count }, () => false)
    );
    const emptyNotes = GROUNDING_STEPS.map(() => "");
    setStepIndex(0);
    setChecked(emptyChecked);
    setNotes(emptyNotes);
    void persistProgress(0, emptyChecked, emptyNotes);
  };

  return (
    <div className="echo-paper h-full w-full overflow-y-auto rounded-[calc(var(--radius)+6px)] border border-border p-4 flex flex-col justify-between gap-3">
      {/* Header */}
      <div className="flex items-start justify-between gap-2 pr-12">
        <div>
          <div className="flex items-center gap-1.5">
            <Compass className="h-3.5 w-3.5 text-primary shrink-0" aria-hidden="true" />
            <h3 className="font-display italic text-[19px] leading-tight text-foreground">
              5-4-3-2-1 Grounding
            </h3>
          </div>
          <p className="font-body text-[10px] text-muted-foreground mt-0.5">
            {isCompleted
              ? "Complete"
              : `Step ${stepIndex + 1} of ${GROUNDING_STEPS.length} · ${currentStep?.sense}`}
          </p>
        </div>
      </div>

      {/* Step selector dots */}
      <div className="flex items-center gap-1.5" aria-label="Grounding steps">
        {GROUNDING_STEPS.map((step, idx) => {
          const stepDone = checked[idx].every(Boolean);
          const active = !isCompleted && idx === stepIndex;
          return (
            <button
              key={step.sense}
              type="button"
              onMouseDown={(e) => e.stopPropagation()}
              onClick={() => handleStepChange(idx)}
              aria-label={`Step ${idx + 1}: ${step.prompt}`}
              aria-current={active ? "step" : undefined}
              className={cn(
                "h-1.5 flex-1 rounded-full transition-colors duration-150",
                active
                  ? "bg-primary"
                  : stepDone
                    ? "bg-primary/45"
                    : "bg-border hover:bg-muted-foreground/40"
              )}
            />
          );
        })}
      </div>

      {/* Main Stage */}
      {isCompleted ? (
        <div className="flex-1 flex flex-col items-center justify-center text-center py-2 px-1 echo-scale-in">
          <div className="h-9 w-9 rounded-full border border-primary/30 bg-primary/10 text-primary flex items-center justify-center mb-2.5">
            <Check className="h-4 w-4" aria-hidden="true" />
          </div>
          <p className="font-display italic text-[20px] leading-snug text-foreground">
            You are here. Right now is enough.
          </p>
          <p className="font-body text-[11px] text-muted-foreground mt-1.5 tabular-nums">
            {totalChecked} of 15 sensory anchors noticed
          </p>
        </div>
      ) : (
        <div className="flex-1 flex flex-col justify-center gap-2.5 min-h-0">
          <div className="flex items-baseline gap-2">
            <span className="font-display italic text-[30px] leading-none text-primary tabular-nums">
              {currentStep!.count}
            </span>
            <p className="font-body text-[12px] leading-snug text-foreground">
              {currentStep!.prompt}
            </p>
          </div>

          {/* Numbered sensory pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            {currentChecked.map((isDone, pillIdx) => (
              <button
                key={pillIdx}
                type="button"
                onMouseDown={(e) => e.stopPropagation()}
                onClick={() => handleTogglePill(pillIdx)}
                aria-pressed={isDone}
                aria-label={`${currentStep!.sense} ${pillIdx + 1} of ${currentStep!.count}`}
                className={cn(
                  "echo-fade inline-flex items-center justify-center gap-1 min-w-[34px] h-8 px-2.5 rounded-full border font-body text-[11px] tabular-nums",
                  isDone
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-background/80 text-foreground hover:bg-muted/70"
                )}
              >
                {isDone && <Check className="h-3 w-3" aria-hidden="true" />}
                <span>{pillIdx + 1}</span>
              </button>
            ))}
            <span className="font-body text-[10px] text-muted-foreground ml-1 tabular-nums">
              {acknowledgedInStep}/{currentStep!.count}
            </span>
          </div>

          {/* Optional short text note */}
          <input
            type="text"
            value={notes[stepIndex]}
            onMouseDown={(e) => e.stopPropagation()}
            onChange={(e) => {
              const val = e.target.value;
              setNotes((prev) => prev.map((n, i) => (i === stepIndex ? val : n)));
            }}
            onBlur={() => {
              void persistProgress(stepIndex, checked, notes);
            }}
            placeholder={currentStep!.placeholder}
            aria-label={`Optional note for ${currentStep!.prompt}`}
            maxLength={120}
            className="w-full rounded-lg border border-border/80 bg-background/70 px-2.5 py-1.5 font-body text-[11px] text-foreground placeholder:text-muted-foreground/80 placeholder:italic outline-none focus:border-primary/60 focus:ring-2 focus:ring-ring/20 transition-colors duration-150"
          />
        </div>
      )}

      {/* Footer navigation */}
      <div className="flex items-center justify-between gap-2 pt-1 border-t border-border/60">
        <div className="flex items-center gap-2">
          {!isCompleted && (
            <button
              type="button"
              onMouseDown={(e) => e.stopPropagation()}
              onClick={() => handleStepChange(stepIndex - 1)}
              disabled={stepIndex === 0}
              className="font-body text-[11px] text-muted-foreground hover:text-foreground disabled:opacity-40 disabled:pointer-events-none transition-colors duration-150"
            >
              ← Back
            </button>
          )}
          <button
            type="button"
            onMouseDown={(e) => e.stopPropagation()}
            onClick={handleReset}
            title="Reset grounding exercise"
            className="inline-flex items-center gap-1 font-body text-[11px] text-muted-foreground hover:text-foreground transition-colors duration-150"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            <span>{isCompleted ? "Begin again" : "Reset"}</span>
          </button>
        </div>

        {!isCompleted && (
          <button
            type="button"
            onMouseDown={(e) => e.stopPropagation()}
            onClick={() => handleStepChange(stepIndex + 1)}
            className="echo-fade rounded-full border border-primary/35 bg-primary/10 px-3 py-1 font-body text-[11px] text-primary hover:bg-primary hover:text-primary-foreground"
          >
            {stepIndex === GROUNDING_STEPS.length - 1 ? "Complete →" : "Next →"}
          </button>
        )}
      </div>
    </div>
  );
};

export default GroundingWidget;
