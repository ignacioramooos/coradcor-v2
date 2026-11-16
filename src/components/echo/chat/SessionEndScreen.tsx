import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Check, Wind } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { EchoButton } from "@/components/echo/EchoButton";
import { EchoLogo } from "@/components/echo/EchoLogo";
import { CLOSURE_STORAGE_KEY } from "@/components/echo/chat/ClosureFlowBanner";
import {
  completeDecompression,
  loadCompassionState,
  MANDATORY_DECOMPRESSION_SECONDS,
  needsFatigueBreak,
  recordHeavyChat,
} from "@/lib/compassion-fatigue";

interface SessionEndScreenProps {
  isSeeker: boolean;
  sessionId: string;
  userId: string;
  wasIntenseChat?: boolean;
}

const SessionEndScreen = ({
  isSeeker,
  sessionId,
  userId,
  wasIntenseChat = false,
}: SessionEndScreenProps) => {
  const navigate = useNavigate();
  const [rating, setRating] = useState<number>(0);
  const [feedback, setFeedback] = useState("");
  const [submitted, setSubmitted] = useState(false);

  // Saved closure grounding step from minute 8-10
  const [groundingStep] = useState<string>(() => {
    try {
      return window.sessionStorage.getItem(CLOSURE_STORAGE_KEY(sessionId)) || "";
    } catch {
      return "";
    }
  });
  const [groundingDone, setGroundingDone] = useState(false);

  // Listener decompression & compassion fatigue guard
  const decompDoneKey = `cac_decomp_done_${sessionId}`;
  const [decompressionComplete, setDecompressionComplete] = useState(() => {
    try {
      return window.sessionStorage.getItem(decompDoneKey) === "1";
    } catch {
      return false;
    }
  });
  const [markedHeavy, setMarkedHeavy] = useState(wasIntenseChat);
  const [decompressionSeconds, setDecompressionSeconds] = useState<number | null>(() => {
    if (!isSeeker && wasIntenseChat && !decompressionComplete) {
      return MANDATORY_DECOMPRESSION_SECONDS;
    }
    return null;
  });
  const [fatigueState, setFatigueState] = useState(() => loadCompassionState(userId));

  useEffect(() => {
    if (isSeeker || !wasIntenseChat) return;
    const guardKey = `cac_heavy_recorded_${sessionId}`;
    try {
      if (!window.sessionStorage.getItem(guardKey)) {
        window.sessionStorage.setItem(guardKey, "1");
        setFatigueState(recordHeavyChat(userId));
      }
    } catch {
      setFatigueState(recordHeavyChat(userId));
    }
    setMarkedHeavy(true);
    if (!decompressionComplete) {
      setDecompressionSeconds((prev) => prev ?? MANDATORY_DECOMPRESSION_SECONDS);
    }
  }, [isSeeker, wasIntenseChat, sessionId, userId, decompressionComplete]);

  const decompressionRunning = decompressionSeconds !== null && decompressionSeconds > 0;

  useEffect(() => {
    if (!decompressionRunning) return;
    const timer = setInterval(() => {
      setDecompressionSeconds((prev) => {
        if (prev === null || prev <= 1) return 0;
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [decompressionRunning]);

  useEffect(() => {
    if (decompressionSeconds === 0 && !decompressionComplete) {
      setDecompressionComplete(true);
      setFatigueState(completeDecompression(userId));
      try {
        window.sessionStorage.setItem(decompDoneKey, "1");
      } catch {
        // ignore storage errors
      }
    }
  }, [decompressionSeconds, decompressionComplete, userId, decompDoneKey]);

  const handleSubmitRating = async () => {
    if (rating > 0) {
      await supabase.from("session_ratings").insert({
        session_id: sessionId,
        user_id: userId,
        rating,
        feedback: feedback.trim() || null,
      });
    }
    setSubmitted(true);
  };

  if (isSeeker) {
    return (
      <div className="min-h-screen bg-background text-foreground flex flex-col">
        <header className="border-b border-border px-4 sm:px-6 py-3 flex items-center justify-between bg-background/85 backdrop-blur-sm">
          <EchoLogo />
          <button
            type="button"
            onClick={() => navigate("/dashboard/seeker")}
            className="font-body text-[11px] text-muted-foreground hover:text-foreground echo-fade"
          >
            ← dashboard
          </button>
        </header>
        <main className="flex-1 flex items-center justify-center px-4 py-10">
          <div className="echo-paper echo-rise rounded-2xl border border-border/80 p-6 sm:p-8 w-full max-w-[440px] text-center shadow-sm">
            <h1 className="font-display italic text-[34px] sm:text-[38px] leading-tight text-foreground">
              Session ended.
            </h1>

            {groundingStep && (
              <div className="mt-4 rounded-xl border border-primary/30 bg-primary/[0.06] p-3.5 text-left">
                <p className="font-body text-[10px] uppercase tracking-[0.18em] text-primary">
                  Your Closure Grounding Commitment
                </p>
                <p className="font-body text-[13px] text-foreground mt-1">
                  “{groundingStep}”
                </p>
                <button
                  type="button"
                  onClick={() => setGroundingDone((v) => !v)}
                  className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-primary/35 bg-background px-3 py-1 font-body text-[11px] text-primary echo-fade"
                >
                  <Check className={`h-3 w-3 ${groundingDone ? "opacity-100" : "opacity-35"}`} />
                  <span>{groundingDone ? "Completed grounding step" : "I did this grounding step"}</span>
                </button>
              </div>
            )}

            {!submitted ? (
              <div className="mt-5">
                <p className="font-body text-[12px] text-muted-foreground">
                  How did this feel?
                </p>

                {/* 5-dot rating */}
                <div
                  className="flex justify-center gap-2.5 mt-3"
                  role="radiogroup"
                  aria-label="Session rating"
                >
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setRating(n)}
                      aria-label={`Rate ${n} out of 5`}
                      aria-checked={rating === n}
                      role="radio"
                      className={`font-body text-[24px] leading-none p-1 rounded-full echo-fade cursor-pointer ${
                        n <= rating
                          ? "text-primary"
                          : "text-muted-foreground/45 hover:text-foreground"
                      }`}
                    >
                      {n <= rating ? "●" : "○"}
                    </button>
                  ))}
                </div>

                <div className="mt-4 text-left">
                  <textarea
                    value={feedback}
                    onChange={(e) => {
                      if (e.target.value.length <= 200) setFeedback(e.target.value);
                    }}
                    aria-label="Optional session feedback"
                    placeholder="Optional reflection — up to 200 characters"
                    className="w-full rounded-xl border border-border bg-background/80 px-3 py-2.5 font-body text-[13px] text-foreground placeholder:text-muted-foreground outline-none focus:border-primary/60 resize-none transition-colors"
                    rows={3}
                  />
                  <p className="font-body text-[10px] text-muted-foreground text-right mt-1 tabular-nums">
                    {feedback.length} / 200
                  </p>
                </div>

                <div className="mt-4 flex flex-col gap-2">
                  <EchoButton
                    type="button"
                    variant="solid"
                    size="md"
                    className="w-full"
                    onClick={handleSubmitRating}
                  >
                    Done
                  </EchoButton>
                  <EchoButton
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => navigate("/dashboard/journal")}
                    className="text-muted-foreground hover:text-foreground"
                  >
                    Write in your journal →
                  </EchoButton>
                </div>
              </div>
            ) : (
              <div className="mt-4 echo-rise">
                <p className="font-body text-[13px] text-muted-foreground leading-relaxed">
                  Thank you for sharing. Take a gentle breath before moving on.
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-2.5">
                  <EchoButton
                    type="button"
                    variant="solid"
                    size="md"
                    onClick={() => navigate("/dashboard/seeker")}
                  >
                    Back to Dashboard
                  </EchoButton>
                  <EchoButton
                    type="button"
                    variant="outline"
                    size="md"
                    onClick={() => navigate("/dashboard/journal")}
                  >
                    Open Journal
                  </EchoButton>
                </div>
              </div>
            )}
          </div>
        </main>
      </div>
    );
  }

  // Listener end screen
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <header className="border-b border-border px-4 sm:px-6 py-3 flex items-center justify-between bg-background/85 backdrop-blur-sm">
        <EchoLogo />
        <button
          type="button"
          onClick={() => navigate("/dashboard/listener")}
          className="font-body text-[11px] text-muted-foreground hover:text-foreground echo-fade"
        >
          ← dashboard
        </button>
      </header>
      <main className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="echo-paper echo-rise rounded-2xl border border-border/80 p-6 sm:p-8 w-full max-w-[500px] text-center shadow-sm">
          <h1 className="font-display italic text-[34px] sm:text-[38px] leading-tight text-foreground">
            Session ended.
          </h1>
          <p className="font-body text-[13px] text-muted-foreground mt-3 leading-relaxed">
            Thank you for listening. Take a quiet moment for yourself before returning to the queue.
          </p>

          {groundingStep && (
            <div className="mt-4 rounded-xl border border-primary/25 bg-primary/[0.05] p-3.5 text-left">
              <p className="font-body text-[10px] uppercase tracking-[0.18em] text-primary">
                Your Closure Step
              </p>
              <p className="font-body text-[12px] text-foreground mt-1">“{groundingStep}”</p>
            </div>
          )}

          {/* Mandatory 2-minute decompression / Compassion Fatigue Guard */}
          <div className="mt-5 rounded-xl border border-border/70 bg-background/70 p-4 text-left">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-body text-[11px] uppercase tracking-[0.16em] text-primary">
                <Wind size={13} />
                Compassion Fatigue Guard
              </span>
              <span className="font-body text-[10px] text-muted-foreground tabular-nums">
                {fatigueState.consecutiveHeavyChats}/3 heavy chats
              </span>
            </div>

            {!markedHeavy && !needsFatigueBreak(fatigueState) && decompressionSeconds === null && (
              <div className="mt-2.5 flex items-center justify-between gap-2 flex-wrap">
                <p className="font-body text-[11px] text-muted-foreground">
                  Was this conversation emotionally heavy or draining?
                </p>
                <EchoButton
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    const updated = recordHeavyChat(userId);
                    setFatigueState(updated);
                    setMarkedHeavy(true);
                    setDecompressionSeconds(MANDATORY_DECOMPRESSION_SECONDS);
                  }}
                  className="rounded-full"
                >
                  Start 2-min decompression
                </EchoButton>
              </div>
            )}

            {(markedHeavy || needsFatigueBreak(fatigueState) || decompressionSeconds !== null) && (
              <div className="mt-2.5 flex flex-col gap-2">
                {needsFatigueBreak(fatigueState) && !decompressionComplete && (
                  <p className="font-body text-[12px] text-foreground leading-relaxed">
                    You&apos;ve held space for <strong>{fatigueState.consecutiveHeavyChats} heavy chats in a row</strong>. Pause for a mandatory 2-minute grounding breather to prevent secondary traumatic stress.
                  </p>
                )}
                {decompressionSeconds !== null && decompressionSeconds > 0 ? (
                  <div className="flex items-center justify-between gap-3 rounded-lg border border-primary/30 bg-primary/10 px-3 py-2">
                    <span className="font-body text-[12px] text-foreground">
                      Breathe out slowly · shoulders down
                    </span>
                    <span className="font-body text-[13px] font-medium text-primary tabular-nums">
                      {Math.floor(decompressionSeconds / 60)}:{String(decompressionSeconds % 60).padStart(2, "0")}
                    </span>
                  </div>
                ) : decompressionComplete ? (
                  <p className="font-body text-[12px] text-primary inline-flex items-center gap-1.5">
                    <Check size={14} /> Decompression complete — streak reset safely.
                  </p>
                ) : (
                  <EchoButton
                    size="sm"
                    variant="solid"
                    onClick={() => setDecompressionSeconds(MANDATORY_DECOMPRESSION_SECONDS)}
                    className="self-start rounded-full"
                  >
                    Begin 2-min grounding break
                  </EchoButton>
                )}
              </div>
            )}
          </div>

          <div className="mt-6 flex flex-wrap justify-center gap-2.5">
            <EchoButton
              type="button"
              variant="solid"
              size="md"
              disabled={
                (needsFatigueBreak(fatigueState) ||
                  (decompressionSeconds !== null && decompressionSeconds > 0)) &&
                !decompressionComplete
              }
              onClick={() => navigate("/listen")}
            >
              Back to Queue
            </EchoButton>
            <EchoButton
              type="button"
              variant="outline"
              size="md"
              onClick={() => navigate("/dashboard/listener")}
            >
              Dashboard
            </EchoButton>
            <EchoButton
              type="button"
              variant="ghost"
              size="md"
              onClick={async () => {
                await supabase.auth.signOut();
                navigate("/");
              }}
            >
              Log Out
            </EchoButton>
          </div>
        </div>
      </main>
    </div>
  );
};

export { SessionEndScreen };
