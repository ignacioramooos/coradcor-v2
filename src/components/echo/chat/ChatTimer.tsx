import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";

interface ChatTimerProps {
  sessionId: string;
  timerEndAt: string | null;
  extensionsUsed: number;
  extendVotes: string[];
  userId: string;
  onTimeUp: () => void;
  isFocusMode?: boolean;
}

export const ChatTimer = ({
  sessionId,
  timerEndAt,
  extensionsUsed,
  extendVotes,
  userId,
  onTimeUp,
  isFocusMode,
}: ChatTimerProps) => {
  const [remaining, setRemaining] = useState<number | null>(null);
  const [showExtendPrompt, setShowExtendPrompt] = useState(false);
  const [hasVoted, setHasVoted] = useState(false);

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

      if (diff <= 60 && diff > 0 && extensionsUsed < 2) {
        setShowExtendPrompt(true);
      } else if (diff > 60) {
        setShowExtendPrompt(false);
      }

      if (diff === 0) {
        onTimeUp();
      }
    };

    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [timerEndAt, extensionsUsed, onTimeUp]);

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
