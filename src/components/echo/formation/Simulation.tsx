import { useState, useRef, useEffect, useCallback } from "react";
import { AlertTriangle, Bold, Check, Italic, Maximize2, Minimize2, Sparkles, Underline, X } from "lucide-react";
import {
  generateSimulation,
  evaluateFreeText,
  finalEvaluation,
  evaluateReflectionVsAdvice,
  SIMULATION_SCENARIOS,
  type SimTurn,
  type FinalEvalResult,
  type SimulationScenarioId,
} from "@/lib/simulation-client";
import type { EvalResult } from "@/lib/ai-client";

interface SimulationProps {
  onComplete: (result: EvalResult) => void;
}

type TurnResponse = {
  turnIndex: number;
  response: string;
  correct: boolean;
  feedback: string;
};

type Phase =
  | "loading"
  | "active"
  | "evaluating-free-text"
  | "showing-feedback"
  | "retry-screen"
  | "restart-screen"
  | "final-evaluating"
  | "passed"
  | "failed";

const renderFormatted = (content: string) => {
  const escaped = content
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
  const html = escaped
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>")
    .replace(/__(.+?)__/g, "<u>$1</u>");
  return <span dangerouslySetInnerHTML={{ __html: html }} />;
};

const Simulation = ({ onComplete }: SimulationProps) => {
  const [scenarioId, setScenarioId] = useState<SimulationScenarioId>("standard_mix");
  const [phase, setPhase] = useState<Phase>("loading");
  const [turns, setTurns] = useState<SimTurn[]>([]);
  const [currentTurn, setCurrentTurn] = useState(0);
  const [responses, setResponses] = useState<TurnResponse[]>([]);
  const [retriesUsed, setRetriesUsed] = useState(0);
  const [freeTextInput, setFreeTextInput] = useState("");
  const [currentFeedback, setCurrentFeedback] = useState<{ correct: boolean; text: string } | null>(null);
  const isSubmitting = useRef(false);
  const loadRequestIdRef = useRef(0);
  const [finalResult, setFinalResult] = useState<FinalEvalResult | null>(null);
  const [error, setError] = useState("");
  const [isFocusMode, setIsFocusMode] = useState(false);
  const messagesRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const loadSimulation = useCallback(async (selectedScenario: SimulationScenarioId = scenarioId) => {
    const reqId = ++loadRequestIdRef.current;
    isSubmitting.current = false;
    setPhase("loading");
    setError("");
    setFinalResult(null);
    setCurrentTurn(0);
    setResponses([]);
    setCurrentFeedback(null);
    setFreeTextInput("");
    try {
      const newTurns = await generateSimulation(selectedScenario);
      if (loadRequestIdRef.current !== reqId) return;
      setTurns(newTurns);
      setPhase("active");
    } catch (e) {
      if (loadRequestIdRef.current !== reqId) return;
      setError(e instanceof Error ? e.message : "Failed to generate simulation");
      setPhase("active");
    }
  }, [scenarioId]);

  useEffect(() => {
    loadSimulation(scenarioId);
  }, [loadSimulation, scenarioId]);

  useEffect(() => {
    messagesRef.current?.scrollTo({ top: messagesRef.current.scrollHeight, behavior: "auto" });
  }, [responses, currentFeedback, currentTurn]);

  const insertFormat = useCallback(
    (prefix: string, suffix: string) => {
      const ta = textareaRef.current;
      if (!ta) return;
      const start = ta.selectionStart;
      const end = ta.selectionEnd;
      const selected = freeTextInput.substring(start, end);
      const newVal =
        freeTextInput.substring(0, start) +
        prefix +
        selected +
        suffix +
        freeTextInput.substring(end);
      setFreeTextInput(newVal);
      setTimeout(() => {
        ta.focus();
        ta.setSelectionRange(start + prefix.length, end + prefix.length);
      }, 0);
    },
    [freeTextInput]
  );

  // ─── HANDLE MULTIPLE CHOICE ───
  const handleMCSelect = (optionIndex: number) => {
    const turn = turns[currentTurn];
    if (!turn.options) return;
    const option = turn.options[optionIndex];

    if (option.correct) {
      const resp: TurnResponse = {
        turnIndex: currentTurn,
        response: option.text,
        correct: true,
        feedback: turn.correct_feedback,
      };
      setResponses((prev) => [...prev, resp]);
      setCurrentFeedback({ correct: true, text: turn.correct_feedback });
      setPhase("showing-feedback");
    } else {
      if (retriesUsed < 2) {
        setCurrentFeedback({ correct: false, text: option.feedback });
        setPhase("retry-screen");
      } else {
        setPhase("restart-screen");
      }
    }
  };

  // ─── HANDLE FREE TEXT ───
  const handleFreeTextSubmit = async () => {
    if (!freeTextInput.trim() || isSubmitting.current) return;
    isSubmitting.current = true;
    const reqId = loadRequestIdRef.current;
    const submittedText = freeTextInput.trim();
    const turn = turns[currentTurn];
    setPhase("evaluating-free-text");

    try {
      const evalResult = await evaluateFreeText(
        turn.evaluation_criteria || "Demonstrates active listening, empathy, and avoids giving advice.",
        submittedText
      );
      if (loadRequestIdRef.current !== reqId) return;

      if (evalResult.passed) {
        const resp: TurnResponse = {
          turnIndex: currentTurn,
          response: submittedText,
          correct: true,
          feedback: evalResult.feedback,
        };
        setResponses((prev) => [...prev, resp]);
        setCurrentFeedback({ correct: true, text: evalResult.feedback });
        setFreeTextInput("");
        setPhase("showing-feedback");
      } else {
        if (retriesUsed < 2) {
          setCurrentFeedback({ correct: false, text: evalResult.feedback });
          setPhase("retry-screen");
        } else {
          setPhase("restart-screen");
        }
      }
    } catch (e) {
      if (loadRequestIdRef.current !== reqId) return;
      setError(e instanceof Error ? e.message : "Evaluation failed");
      const resp: TurnResponse = {
        turnIndex: currentTurn,
        response: submittedText,
        correct: true,
        feedback: "Response accepted.",
      };
      setResponses((prev) => [...prev, resp]);
      setFreeTextInput("");
      setCurrentFeedback({ correct: true, text: "Response accepted." });
      setPhase("showing-feedback");
    } finally {
      if (loadRequestIdRef.current === reqId) {
        isSubmitting.current = false;
      }
    }
  };

  // ─── ADVANCE TO NEXT TURN ───
  const advanceTurn = async () => {
    const reqId = loadRequestIdRef.current;
    setCurrentFeedback(null);
    if (currentTurn + 1 >= turns.length) {
      setPhase("final-evaluating");
      try {
        const convoText = responses
          .map((r) => {
            const turnItem = turns[r.turnIndex];
            return `Alex: ${turnItem?.seeker_message ?? ""}\nListener: ${r.response}`;
          })
          .join("\n\n");

        const candidateTexts = responses.map((r) => r.response);
        const result = await finalEvaluation(convoText, candidateTexts);
        if (loadRequestIdRef.current !== reqId) return;
        setFinalResult(result);

        if (result.overall_passed) {
          setPhase("passed");
          onComplete({
            score: result.score,
            passed: true,
            feedback: result.feedback,
          });
        } else {
          setPhase("failed");
        }
      } catch (e) {
        if (loadRequestIdRef.current !== reqId) return;
        setError(e instanceof Error ? e.message : "Final evaluation failed");
        setPhase("failed");
      }
    } else {
      setCurrentTurn((prev) => prev + 1);
      setPhase("active");
    }
  };

  // ─── RETRY ───
  const handleRetry = () => {
    setRetriesUsed((prev) => prev + 1);
    setCurrentFeedback(null);
    setFreeTextInput("");
    setPhase("active");
  };

  // ─── RESTART ───
  const handleRestart = () => {
    setRetriesUsed(0);
    loadSimulation();
  };

  const turn = turns[currentTurn];

  return (
    <div
      className={`flex flex-col ${
        isFocusMode
          ? "fixed inset-0 z-50 bg-background"
          : "echo-paper rounded-[var(--radius)] border border-border/70 echo-card-shadow overflow-hidden"
      }`}
      style={{ minHeight: isFocusMode ? undefined : "70vh" }}
    >
      {/* Top bar */}
      <div className="border-b border-border/70 bg-card/85 px-4 py-2.5 flex items-center justify-between gap-3 flex-shrink-0">
        <span className="font-display italic text-[18px] text-foreground flex items-center gap-1.5">
          <span className="text-primary">●</span> Cor ad Cor — Formation: Simulation
        </span>
        <div className="flex items-center gap-3">
          {turns.length > 0 && phase !== "loading" && (
            <span className="font-body text-[11px] text-muted-foreground">
              Turn {Math.min(currentTurn + 1, turns.length)} / {turns.length}
            </span>
          )}
          <span className="font-body text-[11px] text-foreground inline-flex items-center gap-1">
            <AlertTriangle size={12} strokeWidth={1.6} className="text-primary" />
            {2 - retriesUsed} {2 - retriesUsed === 1 ? "retry" : "retries"} left
          </span>
          <button
            type="button"
            onClick={() => setIsFocusMode((f) => !f)}
            className="rounded-md p-1 text-muted-foreground hover:text-foreground echo-fade"
            title={isFocusMode ? "Exit Focus Mode" : "Focus Mode"}
            aria-label={isFocusMode ? "Exit Focus Mode" : "Enter Focus Mode"}
          >
            {isFocusMode ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
          </button>
        </div>
      </div>

      {/* Aura Dynamic Roleplay Track Bar + Live Reflection vs Advice Meter */}
      <div className="border-b border-border/60 bg-background/70 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 font-body text-[10px] uppercase tracking-[0.18em] text-muted-foreground mr-1">
            <Sparkles size={11} className="text-primary" aria-hidden="true" />
            Aura Scenario:
          </span>
          {SIMULATION_SCENARIOS.map((sc) => {
            const active = scenarioId === sc.id;
            return (
              <button
                key={sc.id}
                type="button"
                onClick={() => {
                  if (sc.id !== scenarioId) {
                    setRetriesUsed(0);
                    setScenarioId(sc.id);
                  }
                }}
                title={sc.desc}
                className={`rounded-full border px-2.5 py-0.5 font-body text-[10px] echo-fade ${
                  active
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border/70 bg-card/60 text-muted-foreground hover:text-foreground"
                }`}
              >
                {sc.label}
              </button>
            );
          })}
        </div>
        {responses.length > 0 && (() => {
          const liveBreakdown = evaluateReflectionVsAdvice(responses.map((r) => r.response));
          return (
            <div className="flex items-center gap-3 font-body text-[10px] text-muted-foreground tabular-nums">
              <span>Reflection: <strong className="text-primary">{liveBreakdown.reflectionRatio}%</strong></span>
              <span>No-Advice Discipline: <strong className="text-foreground">{liveBreakdown.adviceAvoidanceRatio}%</strong></span>
            </div>
          );
        })()}
      </div>

      {/* ─── LOADING ─── */}
      {phase === "loading" && (
        <div className="flex-1 flex items-center justify-center p-8">
          <div className="text-center">
            <span className="font-body text-[14px] text-primary">●</span>
            <p className="font-body text-[12px] text-muted-foreground mt-2">
              Preparing your live empathy simulation...
            </p>
          </div>
        </div>
      )}

      {/* ─── RETRY SCREEN ─── */}
      {phase === "retry-screen" && (
        <div className="flex-1 flex items-center justify-center px-4 py-8">
          <div className="max-w-[460px] text-center echo-rise">
            <h2 className="font-display italic text-[36px] text-foreground">Not quite.</h2>
            <p className="font-body text-[13px] text-foreground/90 mt-2.5 leading-relaxed">
              {currentFeedback?.text}
            </p>
            <p className="font-body text-[12px] text-muted-foreground mt-3">
              You have {2 - retriesUsed - 1} {2 - retriesUsed - 1 === 1 ? "retry" : "retries"} remaining.
              {retriesUsed >= 1 && " This is your last retry."}
            </p>
            <button
              type="button"
              onClick={handleRetry}
              className="mt-5 rounded-full border border-primary bg-primary text-primary-foreground px-6 py-2.5 font-body text-[13px] tracking-[0.04em] echo-fade"
            >
              Try this turn again
            </button>
          </div>
        </div>
      )}

      {/* ─── RESTART SCREEN ─── */}
      {phase === "restart-screen" && (
        <div className="flex-1 flex items-center justify-center px-4 py-8">
          <div className="max-w-[460px] text-center echo-rise">
            <h2 className="font-display italic text-[36px] text-foreground">Starting over.</h2>
            <p className="font-body text-[13px] text-foreground/90 mt-2.5 leading-relaxed">
              The simulation generates a new scenario each time. This means more practice, never repetition.
            </p>
            <button
              type="button"
              onClick={handleRestart}
              className="mt-5 rounded-full border border-primary bg-primary text-primary-foreground px-6 py-2.5 font-body text-[13px] tracking-[0.04em] echo-fade"
            >
              Begin New Simulation →
            </button>
          </div>
        </div>
      )}

      {/* ─── FINAL EVALUATING ─── */}
      {phase === "final-evaluating" && (
        <div className="flex-1 flex items-center justify-center p-8">
          <div className="text-center">
            <span className="font-body text-[14px] text-primary">●</span>
            <p className="font-body text-[12px] text-muted-foreground mt-2">
              Evaluating your performance...
            </p>
          </div>
        </div>
      )}

      {/* ─── EVALUATING FREE TEXT ─── */}
      {phase === "evaluating-free-text" && (
        <div className="flex-1 flex items-center justify-center p-8">
          <div className="text-center">
            <span className="font-body text-[14px] text-primary">●</span>
            <p className="font-body text-[12px] text-muted-foreground mt-2">
              Evaluating response...
            </p>
          </div>
        </div>
      )}

      {/* ─── PASSED ─── */}
      {phase === "passed" && finalResult && (
        <div className="flex-1 flex items-center justify-center px-4 py-8">
          <div className="max-w-[500px] text-center echo-scale-in">
            <h1 className="font-display italic text-[46px] text-foreground">You passed.</h1>
            <p className="font-body text-[13px] text-muted-foreground mt-2">
              Simulation Score: {finalResult.score}/100
            </p>
            {finalResult.reflectionBreakdown && (
              <div className="mt-4 rounded-xl border border-primary/25 bg-primary/[0.05] p-3.5 text-left">
                <p className="font-body text-[10px] uppercase tracking-[0.18em] text-primary mb-2">
                  Active Reflection vs. Problem-Solving Evaluation
                </p>
                <div className="grid grid-cols-2 gap-3 font-body text-[11px] tabular-nums">
                  <div>
                    <div className="flex justify-between mb-1">
                      <span>Active Reflection</span>
                      <span>{finalResult.reflectionBreakdown.reflectionRatio}%</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                      <div className="h-full bg-primary" style={{ width: `${finalResult.reflectionBreakdown.reflectionRatio}%` }} />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between mb-1">
                      <span>Advice Avoidance</span>
                      <span>{finalResult.reflectionBreakdown.adviceAvoidanceRatio}%</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                      <div className="h-full bg-foreground/80" style={{ width: `${finalResult.reflectionBreakdown.adviceAvoidanceRatio}%` }} />
                    </div>
                  </div>
                </div>
              </div>
            )}
            <div className="mt-4 flex flex-col gap-2 text-left">
              {Object.entries(finalResult.feedback).map(([key, value]) => (
                <div key={key} className="rounded-xl border border-border/70 bg-background/70 p-3.5">
                  <p className="font-body text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                    {key.replace(/_/g, " ")}
                  </p>
                  <p className="font-body text-[12px] text-foreground mt-1 leading-relaxed">{value}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ─── FAILED ─── */}
      {phase === "failed" && (
        <div className="flex-1 flex items-center justify-center px-4 py-8">
          <div className="max-w-[500px] text-center echo-rise">
            <h1 className="font-display italic text-[44px] text-foreground">Not yet.</h1>
            {finalResult && (
              <>
                <p className="font-body text-[13px] text-muted-foreground mt-2">
                  Score: {finalResult.score}/100 (need 60 to pass)
                </p>
                {finalResult.reflectionBreakdown && (
                  <div className="mt-4 rounded-xl border border-border/70 bg-background/70 p-3.5 text-left">
                    <p className="font-body text-[10px] uppercase tracking-[0.18em] text-muted-foreground mb-2">
                      Active Reflection vs. Problem-Solving Evaluation
                    </p>
                    <div className="grid grid-cols-2 gap-3 font-body text-[11px] tabular-nums">
                      <div>
                        <div className="flex justify-between mb-1">
                          <span>Active Reflection</span>
                          <span>{finalResult.reflectionBreakdown.reflectionRatio}%</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                          <div className="h-full bg-primary" style={{ width: `${finalResult.reflectionBreakdown.reflectionRatio}%` }} />
                        </div>
                      </div>
                      <div>
                        <div className="flex justify-between mb-1">
                          <span>Advice Avoidance</span>
                          <span>{finalResult.reflectionBreakdown.adviceAvoidanceRatio}%</span>
                        </div>
                        <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                          <div className="h-full bg-foreground/80" style={{ width: `${finalResult.reflectionBreakdown.adviceAvoidanceRatio}%` }} />
                        </div>
                      </div>
                    </div>
                  </div>
                )}
                <div className="mt-4 flex flex-col gap-2 text-left">
                  {Object.entries(finalResult.feedback).map(([key, value]) => (
                    <div key={key} className="rounded-xl border border-border/70 bg-background/70 p-3.5">
                      <p className="font-body text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                        {key.replace(/_/g, " ")}
                      </p>
                      <p className="font-body text-[12px] text-foreground mt-1 leading-relaxed">{value}</p>
                    </div>
                  ))}
                </div>
              </>
            )}
            {error && (
              <p className="font-body text-[11px] text-destructive mt-3 flex items-center justify-center gap-1.5">
                <AlertTriangle size={12} /> {error}
              </p>
            )}
            <button
              type="button"
              onClick={handleRestart}
              className="mt-5 rounded-full border border-primary bg-primary text-primary-foreground px-6 py-2.5 font-body text-[13px] tracking-[0.04em] echo-fade"
            >
              Retry Simulation →
            </button>
          </div>
        </div>
      )}

      {/* ─── ACTIVE / SHOWING FEEDBACK ─── */}
      {(phase === "active" || phase === "showing-feedback") && turn && (
        <>
          <div
            ref={messagesRef}
            className={`flex-1 min-h-0 overflow-y-auto px-4 py-4 flex flex-col gap-3.5 bg-background/40 ${
              isFocusMode ? "" : "max-h-[calc(100vh-320px)]"
            }`}
            style={{ overscrollBehavior: "contain" }}
          >
            {responses.map((resp, i) => {
              const t = turns[resp.turnIndex];
              const isLatest = i === responses.length - 1 && phase === "showing-feedback";
              return (
                <div key={i} className="flex flex-col gap-2">
                  {/* Alex message */}
                  <div className="flex items-start gap-2">
                    <div className="w-6 h-6 rounded-full border border-border/80 bg-card flex items-center justify-center flex-shrink-0 mt-0.5">
                      <span className="font-body text-[10px] text-muted-foreground">A</span>
                    </div>
                    <div className="rounded-2xl rounded-tl-sm border border-border/70 bg-card px-3.5 py-2.5 max-w-[78%]">
                      <p className="font-body text-[13px] text-foreground leading-relaxed">
                        {t.seeker_message}
                      </p>
                    </div>
                  </div>
                  {/* Listener response */}
                  <div className="flex justify-end">
                    <div className="rounded-2xl rounded-tr-sm bg-primary text-primary-foreground px-3.5 py-2.5 max-w-[78%]">
                      <p className="font-body text-[13px] leading-relaxed">
                        {renderFormatted(resp.response)}
                      </p>
                    </div>
                  </div>
                  {!isLatest && (
                    <div
                      className={`rounded-xl border px-3 py-2 font-body text-[11px] flex items-start gap-2 ${
                        resp.correct
                          ? "border-primary/25 bg-primary/10 text-foreground"
                          : "border-destructive/30 bg-destructive/10 text-foreground"
                      }`}
                    >
                      {resp.correct ? (
                        <Check size={13} strokeWidth={1.8} className="text-primary shrink-0 mt-0.5" />
                      ) : (
                        <X size={13} strokeWidth={1.8} className="text-destructive shrink-0 mt-0.5" />
                      )}
                      <span className="leading-relaxed">{resp.feedback}</span>
                    </div>
                  )}
                </div>
              );
            })}

            {/* Current turn - Alex's message */}
            {phase === "active" && (
              <div className="flex items-start gap-2">
                <div className="w-6 h-6 rounded-full border border-border/80 bg-card flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="font-body text-[10px] text-muted-foreground">A</span>
                </div>
                <div className="rounded-2xl rounded-tl-sm border border-border/70 bg-card px-3.5 py-2.5 max-w-[78%]">
                  <p className="font-body text-[13px] text-foreground leading-relaxed">
                    {turn.seeker_message}
                  </p>
                </div>
              </div>
            )}

            {/* Current feedback after correct response */}
            {phase === "showing-feedback" && currentFeedback && (
              <div className="rounded-xl border border-primary/25 bg-primary/10 px-3.5 py-2.5 font-body text-[12px] text-foreground flex items-start gap-2">
                <Check size={14} strokeWidth={1.8} className="text-primary shrink-0 mt-0.5" />
                <span className="leading-relaxed">{currentFeedback.text}</span>
              </div>
            )}

            {error && phase === "active" && (
              <p className="font-body text-[11px] text-destructive flex items-center gap-1.5">
                <AlertTriangle size={12} /> {error}
              </p>
            )}
          </div>

          {/* Input area */}
          <div className="border-t border-border/70 bg-card/70 flex-shrink-0">
            {phase === "showing-feedback" ? (
              <div className="px-4 py-3">
                <button
                  type="button"
                  onClick={advanceTurn}
                  className="w-full rounded-full border border-primary bg-primary text-primary-foreground py-2.5 font-body text-[13px] tracking-[0.04em] echo-fade"
                >
                  {currentTurn + 1 >= turns.length ? "Complete Simulation →" : "Next Turn →"}
                </button>
              </div>
            ) : phase === "active" && turn.response_type === "multiple_choice" && turn.options ? (
              <div className="px-4 py-3 flex flex-col gap-2">
                {turn.options.map((opt, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => handleMCSelect(i)}
                    className="w-full rounded-xl border border-border/80 bg-background/80 text-foreground px-3.5 py-2.5 font-body text-[13px] text-left transition-colors hover:border-primary hover:bg-primary hover:text-primary-foreground"
                  >
                    <span className="font-medium opacity-80 mr-1.5">
                      {String.fromCharCode(65 + i)})
                    </span>
                    {opt.text}
                  </button>
                ))}
              </div>
            ) : phase === "active" && turn.response_type === "free_text" ? (
              <div className="px-4 py-3">
                <div className="flex items-center gap-1 mb-1.5">
                  <button
                    type="button"
                    onClick={() => insertFormat("**", "**")}
                    className="rounded-md p-1 text-muted-foreground hover:text-foreground echo-fade"
                    title="Bold"
                    aria-label="Bold"
                  >
                    <Bold size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => insertFormat("*", "*")}
                    className="rounded-md p-1 text-muted-foreground hover:text-foreground echo-fade"
                    title="Italic"
                    aria-label="Italic"
                  >
                    <Italic size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => insertFormat("__", "__")}
                    className="rounded-md p-1 text-muted-foreground hover:text-foreground echo-fade"
                    title="Underline"
                    aria-label="Underline"
                  >
                    <Underline size={14} />
                  </button>
                </div>
                <label htmlFor="sim-listener-response" className="sr-only">
                  Type your response as a Listener
                </label>
                <textarea
                  id="sim-listener-response"
                  ref={textareaRef}
                  value={freeTextInput}
                  onChange={(e) => setFreeTextInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (
                      e.key === "Enter" &&
                      !e.shiftKey &&
                      !e.nativeEvent.isComposing &&
                      e.nativeEvent.keyCode !== 229
                    ) {
                      e.preventDefault();
                      handleFreeTextSubmit();
                    }
                  }}
                  placeholder="Type your response as a Listener..."
                  rows={4}
                  className="w-full rounded-[10px] border border-input bg-background px-3 py-2.5 font-body text-[13px] text-foreground placeholder:text-muted-foreground outline-none resize-none transition-colors focus:border-ring focus:ring-2 focus:ring-ring/20"
                  style={{ maxHeight: "240px" }}
                />
                <div className="flex justify-end mt-2">
                  <button
                    type="button"
                    onClick={handleFreeTextSubmit}
                    disabled={!freeTextInput.trim()}
                    className={`rounded-full border border-primary bg-primary text-primary-foreground px-5 py-2 font-body text-[12px] tracking-[0.04em] echo-fade ${
                      !freeTextInput.trim() ? "opacity-40 cursor-not-allowed" : ""
                    }`}
                  >
                    Send Response →
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        </>
      )}
    </div>
  );
};

export { Simulation };
