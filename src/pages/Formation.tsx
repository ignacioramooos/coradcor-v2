import { useState, useEffect, useCallback } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Lock } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { formationSteps, PASS_THRESHOLD, MAX_POINTS } from "@/components/echo/formation/formationContent";
import { StepContent } from "@/components/echo/formation/StepContent";
import { Simulation } from "@/components/echo/formation/Simulation";
import { FormationResult } from "@/components/echo/formation/FormationResult";
import { CertificateGenerator } from "@/components/echo/formation/CertificateGenerator";
import type { EvalResult } from "@/lib/ai-client";
import { toast } from "sonner";

type View = "welcome" | "training" | "simulation-result" | "complete";

const STEP_IDS = [...formationSteps.map(s => s.id), "step-9"];
const STEP_LABELS: Record<string, string> = {
  "step-1": "1. Active Listening",
  "step-2": "2. Reflection",
  "step-3": "3. Labeling Emotions",
  "step-4": "4. Asking Questions",
  "step-5": "5. Empathy",
  "step-6": "6. Lived Experience",
  "step-7": "7. Identifying Strengths",
  "step-8": "8. Chat Protocol",
  "step-9": "9. The Simulation",
};

const Formation = () => {
  const navigate = useNavigate();
  const [view, setView] = useState<View>("welcome");
  const [activeStep, setActiveStep] = useState("step-1");
  const [completedSteps, setCompletedSteps] = useState<Set<string>>(new Set());
  const [score, setScore] = useState(0);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, { attempts: number; points: number }>>({});
  const [botPassed, setBotPassed] = useState(false);
  const [evalResult, setEvalResult] = useState<EvalResult | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [listenerName, setListenerName] = useState("");
  const [certifiedAt, setCertifiedAt] = useState<string | null>(null);
  const [simulationKey, setSimulationKey] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { navigate("/login"); return; }
      setUserId(user.id);

      let localQuiz: Record<string, { attempts: number; points: number }> = {};
      try {
        const raw = window.localStorage.getItem(`cac_formation_quiz_${user.id}`);
        if (raw) localQuiz = JSON.parse(raw);
      } catch {
        // ignore
      }

      const [{ data }, { data: profileData }] = await Promise.all([
        supabase
          .from("formation_progress")
          .select("*")
          .eq("user_id", user.id)
          .maybeSingle(),
        supabase
          .from("listener_profiles")
          .select("first_name, last_name, username")
          .eq("user_id", user.id)
          .maybeSingle(),
      ]);

      const profileFullName = [profileData?.first_name, profileData?.last_name]
        .filter((part): part is string => Boolean(part && part.trim()))
        .join(" ")
        .trim();
      const metaFullName = [user.user_metadata?.first_name, user.user_metadata?.last_name]
        .filter((part): part is string => Boolean(part && String(part).trim()))
        .join(" ")
        .trim();
      setListenerName(
        profileFullName ||
          profileData?.username ||
          metaFullName ||
          (typeof user.user_metadata?.username === "string" ? user.user_metadata.username : "") ||
          ""
      );

      if (data) {
        const row = data as any;
        setCompletedSteps(new Set(row.steps_completed || []));
        setBotPassed(row.bot_passed || false);
        setScore(row.current_score || 0);
        setCertifiedAt(row.badge_earned_at || null);
        const qa = (row.quiz_answers as Record<string, { attempts: number; points: number }>) || localQuiz;
        setQuizAnswers(qa);

        if (row.badge_earned_at || row.bot_passed) {
          setView("complete");
        } else if (row.steps_completed?.length > 0) {
          setView("training");
        }
      } else {
        setQuizAnswers(localQuiz);
      }
      setLoading(false);
    };
    load();
  }, [navigate]);

  const saveProgress = useCallback(
    async (
      steps: Set<string>,
      newScore: number,
      newAnswers: Record<string, any>,
      passed: boolean,
      earnedAtOverride?: string | null
    ) => {
      if (!userId) return;
      const stepsArray = Array.from(steps);

      try {
        window.localStorage.setItem(`cac_formation_quiz_${userId}`, JSON.stringify(newAnswers));
      } catch {
        // ignore
      }

      try {
        const payload = {
          user_id: userId,
          steps_completed: stepsArray,
          bot_passed: passed,
          current_score: newScore,
          badge_earned_at: passed ? (earnedAtOverride ?? certifiedAt ?? new Date().toISOString()) : null,
        };

        const { error: upsertError } = await supabase
          .from("formation_progress")
          .upsert(payload, { onConflict: "user_id" });

        if (upsertError) throw upsertError;
      } catch (err) {
        console.error("Failed to save formation progress:", err);
        toast.error("Failed to save progress. Please try again.");
      }
    },
    [userId, certifiedAt]
  );

  const handleStepComplete = (stepId: string, pointsEarned: number, answers: Record<string, { attempts: number; points: number }>) => {
    const nextSteps = new Set(completedSteps);
    nextSteps.add(stepId);
    setCompletedSteps(nextSteps);

    const newAnswers = { ...quizAnswers, ...answers };
    setQuizAnswers(newAnswers);

    // Recalculate total score from all answers
    const newScore = Object.values(newAnswers).reduce((s, a) => s + (a.points || 0), 0);
    setScore(newScore);
    saveProgress(nextSteps, newScore, newAnswers, botPassed);

    // Auto-advance
    const idx = STEP_IDS.indexOf(stepId);
    if (idx < STEP_IDS.length - 1) {
      setActiveStep(STEP_IDS[idx + 1]);
    }
  };

  const handleSimulationComplete = (result: EvalResult) => {
    setEvalResult(result);
    if (result.passed) {
      const nextSteps = new Set(completedSteps);
      nextSteps.add("step-9");
      setCompletedSteps(nextSteps);
      setBotPassed(true);
      const earnedAt = certifiedAt || new Date().toISOString();
      setCertifiedAt(earnedAt);
      saveProgress(nextSteps, score, quizAnswers, true, earnedAt);
      setView("complete");
    } else {
      setView("simulation-result");
    }
  };

  const handleRetry = () => {
    setView("training");
    setEvalResult(null);
    setSimulationKey(k => k + 1);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <span className="font-body text-[14px] text-muted-foreground">●</span>
      </div>
    );
  }

  const step9Locked = !formationSteps.every(s => completedSteps.has(s.id)) || score < PASS_THRESHOLD;
  const progressPercent = (completedSteps.size / STEP_IDS.length) * 100;

  const getStepIcon = (stepId: string) => {
    if (completedSteps.has(stepId)) return "●";
    if (activeStep === stepId) return "◉";
    return "○";
  };

  // ─── WELCOME SCREEN ───
  if (view === "welcome") {
    return (
      <div className="min-h-screen bg-background text-foreground flex flex-col">
        <div className="border-b border-border/70 px-4 py-3 flex items-center justify-between">
          <Link to="/" className="font-display italic text-[24px] text-foreground select-none no-underline">
            <span className="mr-0.5">●</span> Cor ad Cor
          </Link>
          <button
            type="button"
            onClick={() => navigate("/dashboard/listener")}
            className="font-body text-[11px] text-muted-foreground hover:text-foreground echo-fade"
          >
            ← dashboard
          </button>
        </div>
        <div className="flex-1 flex items-center justify-center px-4 py-10">
          <div className="echo-paper echo-card-shadow echo-rise max-w-[560px] rounded-[var(--radius)] border border-border/70 p-6 sm:p-8">
            <h1 className="font-display italic text-[42px] leading-tight text-foreground">Welcome.</h1>
            <div className="mt-4 flex flex-col gap-3">
              <p className="font-body text-[13px] text-foreground leading-relaxed">
                There are many people with no one to talk to. As a Cor ad Cor Listener, you will help create a safe space for people to share what's happening in their lives, anonymously and for free.
              </p>
              <p className="font-body text-[13px] text-muted-foreground leading-relaxed">
                This formation takes approximately 60 minutes. Your progress is saved automatically.
              </p>
              <div className="rounded-xl border border-border/70 bg-background/60 p-3.5 mt-1">
                <p className="font-body text-[12px] text-foreground">
                  <strong>Scoring:</strong> There are 23 questions. You have 2 attempts per question. Correct on the 1st attempt: 2 pts. Correct on the 2nd: 1 pt. Wrong on both: 0 pts.
                </p>
                <p className="font-body text-[12px] text-foreground mt-1">
                  You need at least <strong>{PASS_THRESHOLD} of {MAX_POINTS} points</strong> to unlock the Simulation.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setView("training")}
              className="mt-6 rounded-full border border-primary bg-primary text-primary-foreground px-6 py-2.5 font-body text-[13px] tracking-[0.04em] echo-fade"
            >
              Begin Formation →
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ─── SIMULATION RESULT (failed) ───
  if (view === "simulation-result" && evalResult) {
    return (
      <div className="min-h-screen bg-background text-foreground flex flex-col">
        <div className="border-b border-border/70 px-4 py-3 flex items-center justify-between">
          <Link to="/" className="font-display italic text-[24px] text-foreground select-none no-underline">
            <span className="mr-0.5">●</span> Cor ad Cor
          </Link>
          <button
            type="button"
            onClick={() => navigate("/dashboard/listener")}
            className="font-body text-[11px] text-muted-foreground hover:text-foreground echo-fade"
          >
            ← dashboard
          </button>
        </div>
        <div className="flex-1 flex items-center justify-center px-4 py-8">
          <FormationResult result={evalResult} onRetry={handleRetry} />
        </div>
      </div>
    );
  }

  // ─── COMPLETION SCREEN ───
  if (view === "complete") {
    return (
      <div className="min-h-screen bg-background text-foreground flex flex-col">
        <div className="border-b border-border/70 px-4 py-3 flex items-center justify-between">
          <Link to="/" className="font-display italic text-[24px] text-foreground select-none no-underline">
            <span className="mr-0.5">●</span> Cor ad Cor
          </Link>
          <button
            type="button"
            onClick={() => navigate("/dashboard/listener")}
            className="font-body text-[11px] text-muted-foreground hover:text-foreground echo-fade"
          >
            ← dashboard
          </button>
        </div>

        <main className="flex-1 flex flex-col items-center px-4 py-10 sm:py-12">
          <div className="text-center max-w-[620px]">
            <h1 className="font-display italic text-[46px] sm:text-[56px] leading-tight text-foreground">
              You're a Listener.
            </h1>
            <p className="font-body text-[13px] text-muted-foreground mt-2">
              Certified Peer Listener · Curriculum Score: {score} / {MAX_POINTS} pts
            </p>
          </div>

          <div className="echo-scale-in w-full max-w-[820px] mt-7">
            <CertificateGenerator
              userId={userId!}
              defaultName={listenerName}
              score={score}
              maxPoints={MAX_POINTS}
              certifiedAt={certifiedAt}
              tierTitle="Tier 1 · Novice Companion"
            />
          </div>

          {evalResult && (
            <div className="mt-7 w-full max-w-[820px]">
              <p className="font-body text-[11px] uppercase tracking-[0.22em] text-muted-foreground mb-3">
                Simulation Evaluation
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {Object.entries(evalResult.feedback).map(([key, value]) => (
                  <div key={key} className="echo-paper rounded-[var(--radius)] border border-border/70 p-4">
                    <p className="font-body text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
                      {key.replace(/_/g, " ")}
                    </p>
                    <p className="font-body text-[13px] text-foreground mt-1.5 leading-relaxed">{value}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => navigate("/dashboard/listener")}
              className="rounded-full border border-primary bg-primary text-primary-foreground px-6 py-2.5 font-body text-[13px] tracking-[0.04em] echo-fade"
            >
              Go to Dashboard →
            </button>
            <button
              type="button"
              onClick={() => navigate("/listen")}
              className="rounded-full border border-border/80 bg-card/80 text-foreground px-6 py-2.5 font-body text-[13px] tracking-[0.04em] hover:border-primary/50 echo-fade"
            >
              Open Waiting Queue →
            </button>
          </div>
        </main>
      </div>
    );
  }

  // ─── TRAINING VIEW ───
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {/* Top bar */}
      <div className="border-b border-border/70 px-4 py-2.5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link to="/" className="font-display italic text-[22px] sm:text-[24px] text-foreground select-none no-underline">
            <span className="mr-0.5">●</span> Cor ad Cor — Formation
          </Link>
          <button
            type="button"
            onClick={() => navigate("/dashboard/listener")}
            className="font-body text-[11px] text-muted-foreground hover:text-foreground echo-fade"
          >
            ← dashboard
          </button>
        </div>
        <span className="font-body text-[12px] text-foreground shrink-0">
          {score} / {MAX_POINTS} pts
        </span>
      </div>

      {/* Progress bar */}
      <div className="w-full h-1 bg-secondary relative overflow-hidden">
        <div
          className="h-1 w-full origin-left bg-primary transition-transform duration-200 ease-echo-out"
          style={{ transform: `scaleX(${progressPercent / 100})` }}
        />
      </div>

      <div className="flex flex-1 min-h-0 flex-col md:flex-row">
        {/* Sidebar (horizontal scroll on mobile, vertical on md+) */}
        <aside className="border-b md:border-b-0 md:border-r border-border/70 flex-shrink-0 py-2.5 px-3 md:py-4 md:w-[230px] flex md:flex-col gap-1 overflow-x-auto md:overflow-y-auto">
          {STEP_IDS.map(stepId => {
            const isLocked = stepId === "step-9" && step9Locked;
            const isActive = activeStep === stepId;
            return (
              <button
                key={stepId}
                type="button"
                onClick={() => { if (!isLocked) setActiveStep(stepId); }}
                disabled={isLocked}
                className={`text-left px-2.5 py-1.5 rounded-lg font-body text-[12px] flex items-center gap-1.5 whitespace-nowrap md:whitespace-normal echo-fade ${
                  isActive ? "bg-card text-foreground font-medium border border-border/70" : "text-muted-foreground hover:text-foreground"
                } ${isLocked ? "opacity-40 cursor-not-allowed" : "cursor-pointer"}`}
              >
                {isLocked ? <Lock size={12} strokeWidth={1.5} /> : (
                  <span className="text-[14px] w-3 text-center">{getStepIcon(stepId)}</span>
                )}
                <span>{STEP_LABELS[stepId]}</span>
              </button>
            );
          })}

          {/* Score threshold indicator */}
          <div className="hidden md:block mt-auto pt-3 border-t border-border/70">
            <p className="font-body text-[10px] text-muted-foreground">
              Simulation unlocks at {PASS_THRESHOLD} pts
            </p>
            <div className="w-full h-1 rounded-full bg-secondary mt-1 relative overflow-hidden">
              <div
                className="h-full bg-primary"
                style={{ width: `${Math.min(100, (score / PASS_THRESHOLD) * 100)}%` }}
              />
            </div>
            <p className="font-body text-[10px] text-foreground mt-1">
              {score} / {PASS_THRESHOLD}
              {score >= PASS_THRESHOLD && " ✓"}
            </p>
          </div>
        </aside>

        {/* Main content */}
        <main className="flex-1 p-4 sm:p-6 overflow-y-auto">
          <div className="max-w-echo mx-auto">
            {activeStep !== "step-9" ? (
              <StepContent
                key={activeStep}
                step={formationSteps.find(s => s.id === activeStep)!}
                onComplete={(pts, answers) => handleStepComplete(activeStep, pts, answers)}
                completed={completedSteps.has(activeStep)}
                savedAnswers={quizAnswers}
              />
            ) : (
              <Simulation
                key={simulationKey}
                onComplete={handleSimulationComplete}
              />
            )}
          </div>
        </main>
      </div>
    </div>
  );
};

export default Formation;
