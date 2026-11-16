import { useState, useEffect, useCallback, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";

interface ChatTimerProps {
  sessionId: string;
  timerEndAt: string | null;
  extensionsUsed: number;
  extendVotes: string[];
  userId: string;
  onTimeUp: () => void;
  onClosurePhaseChange?: (inClosure: boolean) => void;
  closureActive?: boolean;
  onToggleClosure?: () => void;
  isFocusMode?: boolean;
}

export const ChatTimer = ({
  sessionId,
  timerEndAt,
  extensionsUsed,
  extendVotes,
  userId,
  onTimeUp,
  onClosurePhaseChange,
  closureActive,
  onToggleClosure,
  isFocusMode,
}: ChatTimerProps) => {
  const [remaining, setRemaining] = useState<number | null>(null);
  const [showExtendPrompt, setShowExtendPrompt] = useState(false);
  const [hasVoted, setHasVoted] = useState(false);
  const onTimeUpRef = useRef(onTimeUp);
  const onClosurePhaseChangeRef = useRef(onClosurePhaseChange);
  const lastClosureActiveRef = useRef<boolean | null>(null);

  onTimeUpRef.current = onTimeUp;
  onClosurePhaseChangeRef.current = onClosurePhaseChange;

  useEffect(() => {
    setHasVoted(extendVotes.includes(userId));
  }, [extendVotes, userId]);

  useEffect(() => {
    if (!timerEndAt) return;

    const tick = () => {
      const end = new Date(timerEndAt).getTime();
      const now = Date.now();
      const diff = Math.max(0, Math.floor((end - now) / 1000));
      setRemaining(diff);

      const inClosure = diff <= 120 && diff > 0;
      if (lastClosureActiveRef.current !== inClosure) {
        lastClosureActiveRef.current = inClosure;
        onClosurePhaseChangeRef.current?.(inClosure);
      }

      if (diff <= 60 && diff > 0 && extensionsUsed < 2) {
        setShowExtendPrompt(true);
      } else if (diff > 60) {
        setShowExtendPrompt(false);
      }

      if (diff === 0) {
        onTimeUpRef.current();
      }
    };

    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [timerEndAt, extensionsUsed]);

  const handleVoteExtend = useCallback(async () => {
    if (hasVoted || !sessionId) return;
    const newVotes = [...extendVotes, userId];

    if (newVotes.length >= 2) {
      // Both voted — extend by 5 minutes and reset votes
      const newEnd = new Date(new Date(timerEndAt!).getTime() + 5 * 60 * 1000).toISOString();
      await supabase
        .from("sessions")
        .update({
          timer_end_at: newEnd,
          extensions_used: extensionsUsed + 1,
          extend_votes: [],
        })
        .eq("id", sessionId);
    } else {
      await supabase
        .from("sessions")
        .update({ extend_votes: newVotes })
        .eq("id", sessionId);
    }
  }, [hasVoted, sessionId, extendVotes, userId, timerEndAt, extensionsUsed]);

  if (remaining === null) return null;

  const mins = Math.floor(remaining / 60);
  const secs = remaining % 60;
  const display = `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  const isLow = remaining <= 60;

  return (
    <div
      className={`flex-shrink-0 border-b ${
        isFocusMode
          ? "border-background/20 bg-foreground text-background"
          : "border-border/80 bg-card/40 backdrop-blur-sm"
      }`}
    >
      <div className="mx-auto w-full max-w-echo flex items-center justify-between gap-3 px-4 py-1.5">
        <div className="flex items-center gap-2.5">
          <span
            aria-label={`Time remaining ${display}`}
            className={`font-body text-[11px] tracking-[0.18em] tabular-nums ${
              isLow
                ? isFocusMode
                  ? "text-background font-medium"
                  : "text-primary font-medium"
                : isFocusMode
                  ? "text-background/60"
                  : "text-muted-foreground"
            }`}
          >
            {display}
          </span>
          {onToggleClosure && (
            <button
              type="button"
              onClick={onToggleClosure}
              aria-pressed={Boolean(closureActive)}
              className={`rounded-full border px-2.5 py-0.5 font-body text-[10px] echo-fade ${
                closureActive
                  ? isFocusMode
                    ? "border-background bg-background text-foreground"
                    : "border-primary bg-primary text-primary-foreground"
                  : isFocusMode
                    ? "border-background/30 text-background/75 hover:bg-background/10"
                    : "border-border bg-background/60 text-muted-foreground hover:text-foreground"
              }`}
            >
              Closure ritual
            </button>
          )}
        </div>
        {showExtendPrompt && extensionsUsed < 2 && (
          <div className="flex items-center gap-2 echo-rise">
            <span
              className={`font-body text-[11px] ${
                isFocusMode ? "text-background/70" : "text-muted-foreground"
              }`}
            >
              Extend +5 min? ({extendVotes.length}/2)
            </span>
            {!hasVoted ? (
              <button
                type="button"
                onClick={handleVoteExtend}
                aria-label="Vote to extend session by 5 minutes"
                className={`rounded-full font-body text-[11px] px-3 py-0.5 border echo-fade ${
                  isFocusMode
                    ? "border-background/40 bg-background/10 text-background hover:bg-background hover:text-foreground"
                    : "border-primary/50 bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground"
                }`}
              >
                Extend
              </button>
            ) : (
              <span
                className={`rounded-full border px-2.5 py-0.5 font-body text-[10px] ${
                  isFocusMode
                    ? "border-background/25 text-background/70"
                    : "border-border bg-card/60 text-muted-foreground"
                }`}
              >
                Voted ●
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
