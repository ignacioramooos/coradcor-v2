import { useState, useEffect } from "react";
import { Check, Wind, X } from "lucide-react";

interface ClosureFlowBannerProps {
  sessionId: string;
  isFocusMode?: boolean;
  onShareCommitment?: (text: string) => Promise<void> | void;
  onDismiss?: () => void;
}

const GROUNDING_CHIPS = [
  "Drink a glass of water",
  "Step outside for fresh air",
  "Take 3 slow breaths",
  "Rest my eyes away from screens",
] as const;

export const CLOSURE_STORAGE_KEY = (sessionId: string) =>
  `cac_closure_grounding_${sessionId}`;

const ClosureFlowBanner = ({
  sessionId,
  isFocusMode,
  onShareCommitment,
  onDismiss,
}: ClosureFlowBannerProps) => {
  const [commitment, setCommitment] = useState(() => {
    try {
      return window.sessionStorage.getItem(CLOSURE_STORAGE_KEY(sessionId)) || "";
    } catch {
      return "";
    }
  });
  const [saved, setSaved] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [breathPhase, setBreathPhase] = useState<"Inhale" | "Hold" | "Exhale">("Inhale");

  useEffect(() => {
    const cycle = ["Inhale", "Hold", "Exhale"] as const;
    let idx = 0;
    const timer = setInterval(() => {
      idx = (idx + 1) % cycle.length;
      setBreathPhase(cycle[idx]);
    }, 4000);
    return () => clearInterval(timer);
  }, []);

  const handleSave = async (shareInChat: boolean) => {
    const cleaned = commitment.trim();
    if (!cleaned || sharing) return;
    try {
      window.sessionStorage.setItem(CLOSURE_STORAGE_KEY(sessionId), cleaned);
    } catch {
      // ignore storage failure
    }
    if (shareInChat && onShareCommitment) {
      setSharing(true);
      try {
        await onShareCommitment(cleaned);
        setSaved(true);
      } catch {
        // Keep unsaved state so user can retry sharing
      } finally {
        setSharing(false);
      }
      return;
    }
    setSaved(true);
  };

  return (
    <section
      aria-label="Gentle session closure ritual"
      className={`border-b px-4 py-3 flex-shrink-0 echo-rise ${
        isFocusMode
          ? "border-background/20 bg-foreground/95 text-background"
          : "border-primary/25 bg-primary/[0.06] text-foreground"
      }`}
    >
      <div className="mx-auto w-full max-w-echo flex flex-col gap-2.5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span
              aria-hidden="true"
              className={`h-7 w-7 rounded-full flex items-center justify-center shrink-0 border ${
                isFocusMode
                  ? "border-background/30 bg-background/10 text-background"
                  : "border-primary/35 bg-primary/15 text-primary"
              }`}
            >
              <Wind size={13} className="echo-pulse-dot" />
            </span>
            <div>
              <p className="font-display italic text-[17px] leading-tight">
                Gentle closure — let&apos;s take a collective breath ({breathPhase} · 4s)
              </p>
              <p
                className={`font-body text-[11px] mt-0.5 ${
                  isFocusMode ? "text-background/75" : "text-muted-foreground"
                }`}
              >
                What is one grounding thing you will do right after you close this screen?
              </p>
            </div>
          </div>
          {onDismiss && (
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Hide closure flow"
              className="p-1 opacity-70 hover:opacity-100 echo-fade"
            >
              <X size={13} />
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-1.5">
          {GROUNDING_CHIPS.map((chip) => {
            const selected = commitment === chip;
            return (
              <button
                key={chip}
                type="button"
                onClick={() => {
                  setCommitment(chip);
                  setSaved(false);
                }}
                className={`rounded-full border px-2.5 py-1 font-body text-[10px] echo-fade ${
                  selected
                    ? isFocusMode
                      ? "border-background bg-background text-foreground"
                      : "border-primary bg-primary text-primary-foreground"
                    : isFocusMode
                      ? "border-background/25 bg-background/10 text-background/85"
                      : "border-border bg-background/80 text-muted-foreground hover:text-foreground"
                }`}
              >
                {chip}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={commitment}
            onChange={(e) => {
              setCommitment(e.target.value);
              setSaved(false);
            }}
            placeholder="Your grounding next step..."
            maxLength={140}
            aria-label="Your grounding next step"
            className={`flex-1 min-w-[200px] rounded-full border px-3 py-1.5 font-body text-[12px] outline-none ${
              isFocusMode
                ? "border-background/30 bg-background/10 text-background placeholder:text-background/50"
                : "border-border bg-background/85 text-foreground placeholder:text-muted-foreground focus:border-primary/60"
            }`}
          />
          <button
            type="button"
            disabled={!commitment.trim() || sharing}
            onClick={() => void handleSave(true)}
            className={`inline-flex items-center gap-1 rounded-full border px-3.5 py-1.5 font-body text-[11px] echo-fade disabled:opacity-40 ${
              isFocusMode
                ? "border-background bg-background text-foreground"
                : "border-primary bg-primary text-primary-foreground"
            }`}
          >
            {saved && <Check size={12} />}
            <span>{sharing ? "Sharing…" : saved ? "Shared & Saved" : "Commit & Share"}</span>
          </button>
          <button
            type="button"
            disabled={!commitment.trim() || sharing}
            onClick={() => void handleSave(false)}
            className={`rounded-full border px-3 py-1.5 font-body text-[11px] echo-fade disabled:opacity-40 ${
              isFocusMode
                ? "border-background/30 text-background/85 hover:bg-background/10"
                : "border-border bg-background/70 text-foreground hover:bg-muted/60"
            }`}
          >
            Save privately
          </button>
        </div>
      </div>
    </section>
  );
};

export { ClosureFlowBanner };
