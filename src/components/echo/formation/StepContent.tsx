import { useState } from "react";
import { Check, Play, X } from "lucide-react";
import type { FormationStepData } from "./formationContent";

interface Props {
  step: FormationStepData;
  onComplete: (pointsEarned: number, answers: Record<string, { attempts: number; points: number }>) => void;
  completed: boolean;
  savedAnswers?: Record<string, { attempts: number; points: number }>;
}

type QuestionState = {
  selected: number | null;
  attempts: number;
  points: number;
  status: "unanswered" | "correct" | "retry" | "failed";
};

const StepContent = ({ step, onComplete, completed, savedAnswers }: Props) => {
  const [phase, setPhase] = useState<"reading" | "quiz">(completed ? "quiz" : "reading");
  const [currentQ, setCurrentQ] = useState(0);
  const [qStates, setQStates] = useState<QuestionState[]>(
    step.quiz.map((q) => {
      const saved = savedAnswers?.[q.id];
      if (saved) {
        return {
          selected: null,
          attempts: saved.attempts,
          points: saved.points,
          status: saved.attempts > 0 ? "correct" : "unanswered",
        };
      }
      return { selected: null, attempts: 0, points: 0, status: "unanswered" };
    })
  );
  const [stepDone, setStepDone] = useState(completed);

  const totalStepPoints = qStates.reduce((s, q) => s + q.points, 0);

  const handleAnswer = (questionIndex: number) => {
    const q = step.quiz[questionIndex];
    const state = qStates[questionIndex];
    if (state.selected === null) return;

    const newStates = [...qStates];
    const isCorrect = state.selected === q.correctIndex;
    const newAttempts = state.attempts + 1;

    if (isCorrect) {
      const pts = q.points === 0 ? 0 : newAttempts === 1 ? 2 : 1;
      newStates[questionIndex] = { ...state, attempts: newAttempts, points: pts, status: "correct" };
    } else if (newAttempts >= 2) {
      newStates[questionIndex] = { ...state, attempts: newAttempts, points: 0, status: "failed" };
    } else {
      newStates[questionIndex] = { ...state, attempts: newAttempts, selected: null, status: "retry" };
    }
    setQStates(newStates);
  };

  const advanceQuestion = () => {
    if (currentQ < step.quiz.length - 1) {
      setCurrentQ(currentQ + 1);
    } else {
      setStepDone(true);
      const answers: Record<string, { attempts: number; points: number }> = {};
      qStates.forEach((s, i) => {
        answers[step.quiz[i].id] = { attempts: s.attempts, points: s.points };
      });
      const totalPts = qStates.reduce((sum, s) => sum + s.points, 0);
      onComplete(totalPts, answers);
    }
  };

  // ─── READING PHASE ───
  if (phase === "reading") {
    return (
      <article className="echo-paper echo-rise rounded-[var(--radius)] border border-border/70 p-6 sm:p-8 echo-card-shadow">
        {step.content.map((block, i) => {
          switch (block.type) {
            case "heading":
              return (
                <h2
                  key={i}
                  className="font-display italic text-[32px] sm:text-[38px] leading-tight text-foreground mt-6 first:mt-0"
                >
                  {block.text}
                </h2>
              );
            case "subheading":
              return (
                <h3
                  key={i}
                  className="font-display italic text-[22px] sm:text-[26px] leading-tight text-foreground mt-5"
                >
                  {block.text}
                </h3>
              );
            case "paragraph":
              return (
                <p
                  key={i}
                  className="font-body text-[13px] text-foreground/90 leading-7 mt-2.5 max-w-[68ch]"
                >
                  {block.text}
                </p>
              );
            case "list":
              return (
                <ul key={i} className="mt-2.5 flex flex-col gap-1.5 max-w-[68ch]">
                  {block.items?.map((item, j) => (
                    <li
                      key={j}
                      className="font-body text-[13px] text-foreground/90 leading-6 flex items-start gap-2 pl-1"
                    >
                      <span aria-hidden="true" className="text-primary shrink-0">
                        —
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              );
            case "chat":
              return (
                <div
                  key={i}
                  className="mt-4 rounded-[14px] border border-border/70 bg-background/65 p-4 flex flex-col gap-3"
                >
                  {block.messages?.map((msg, j) => (
                    <div
                      key={j}
                      className={`flex flex-col ${
                        msg.role === "listener" ? "items-end" : "items-start"
                      }`}
                    >
                      <span className="font-body text-[10px] uppercase tracking-[0.2em] text-muted-foreground mb-1">
                        {msg.role === "seeker" ? "Seeker" : "Listener"}
                      </span>
                      <p
                        className={`font-body text-[13px] leading-6 text-foreground max-w-[85%] sm:max-w-[78%] rounded-2xl px-3.5 py-2.5 ${
                          msg.role === "listener"
                            ? "rounded-tr-sm border border-primary/25 bg-primary/10"
                            : "rounded-tl-sm border border-border/70 bg-card"
                        }`}
                      >
                        {msg.text}
                      </p>
                    </div>
                  ))}
                </div>
              );
            case "youtube":
              return (
                <div key={i} className="mt-4">
                  <a
                    href={block.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 rounded-xl border border-border/70 bg-card/80 px-4 py-3 hover:border-primary/50 echo-fade no-underline"
                  >
                    <span className="flex h-8 w-8 items-center justify-center rounded-full border border-primary/30 bg-primary/10 text-primary shrink-0">
                      <Play size={14} strokeWidth={1.8} />
                    </span>
                    <span className="font-body text-[12px] text-foreground leading-5">
                      {block.caption}
                    </span>
                  </a>
                </div>
              );
            case "divider":
              return <div key={i} className="border-t border-border/60 my-5" />;
            default:
              return null;
          }
        })}
        <div className="mt-7 pt-4 border-t border-border/60 flex items-center justify-between gap-3">
          <span className="font-body text-[11px] text-muted-foreground">
            {step.quiz.length} {step.quiz.length === 1 ? "question" : "questions"} in this stage
          </span>
          <button
            type="button"
            onClick={() => setPhase("quiz")}
            className="rounded-full border border-primary bg-primary text-primary-foreground px-6 py-2.5 font-body text-[13px] tracking-[0.04em] echo-fade"
          >
            {stepDone ? "View Quiz Summary →" : "Take Quiz →"}
          </button>
        </div>
      </article>
    );
  }

  // ─── QUIZ COMPLETE PHASE ───
  if (stepDone) {
    return (
      <div className="echo-paper echo-rise rounded-[var(--radius)] border border-border/70 p-6 sm:p-8 echo-card-shadow">
        <h2 className="font-display italic text-[32px] sm:text-[36px] leading-tight text-foreground">
          {step.title}
        </h2>
        <div className="mt-3 inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3.5 py-1.5 font-body text-[12px] text-foreground">
          <span className="text-primary">●</span>
          <span>Step complete — {totalStepPoints} points earned</span>
        </div>

        <div className="mt-5 rounded-xl border border-border/70 bg-background/60 p-4 flex flex-col gap-2">
          {step.quiz.map((q, i) => (
            <div
              key={q.id}
              className="flex items-center justify-between gap-3 font-body text-[12px] text-muted-foreground py-1 border-b border-border/40 last:border-b-0"
            >
              <span className="truncate text-foreground/90">
                Q{i + 1}: {q.question}
              </span>
              <span className="shrink-0 inline-flex items-center gap-1 text-foreground">
                {qStates[i].status === "correct" ? (
                  <>
                    <Check size={13} strokeWidth={1.8} className="text-primary" />
                    {qStates[i].points} pts
                  </>
                ) : qStates[i].status === "failed" ? (
                  <>
                    <X size={13} strokeWidth={1.8} className="text-destructive" />
                    0 pts
                  </>
                ) : (
                  `${qStates[i].points} pts`
                )}
              </span>
            </div>
          ))}
        </div>

        <div className="mt-5">
          <button
            type="button"
            onClick={() => setPhase("reading")}
            className="rounded-full border border-border/80 bg-card/80 px-5 py-2 font-body text-[12px] text-foreground hover:border-primary/50 echo-fade"
          >
            ← Review Lesson
          </button>
        </div>
      </div>
    );
  }

  const q = step.quiz[currentQ];
  const state = qStates[currentQ];
  const isAnswered = state.status === "correct" || state.status === "failed";

  return (
    <div className="echo-paper echo-rise rounded-[var(--radius)] border border-border/70 p-6 sm:p-8 echo-card-shadow">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-display italic text-[32px] sm:text-[36px] leading-tight text-foreground">
          {step.title}
        </h2>
        <span className="font-body text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
          Question {currentQ + 1} of {step.quiz.length}
        </span>
      </div>

      {q.points === 0 && (
        <p className="font-body text-[11px] text-muted-foreground mt-1">
          Introductory question (ungraded)
        </p>
      )}

      {/* Question card */}
      <div className="mt-4 rounded-xl border border-border/70 bg-background/60 p-4 sm:p-5">
        <p className="font-body text-[13px] sm:text-[14px] text-foreground leading-relaxed font-medium">
          {q.question}
        </p>

        <div className="mt-3.5 flex flex-col gap-2">
          {q.options.map((opt, oi) => {
            let cls =
              "rounded-xl border px-3.5 py-2.5 font-body text-[12px] sm:text-[13px] text-left transition-colors flex items-start gap-2.5 ";
            if (isAnswered) {
              if (oi === q.correctIndex) {
                cls += "border-primary bg-primary/15 text-foreground font-medium";
              } else if (state.selected === oi) {
                cls += "border-destructive/40 bg-destructive/10 text-muted-foreground line-through";
              } else {
                cls += "border-border/60 bg-card/60 text-muted-foreground";
              }
            } else {
              cls +=
                state.selected === oi
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border/80 bg-card text-foreground hover:border-primary/50";
            }
            return (
              <button
                key={oi}
                type="button"
                className={cls}
                disabled={isAnswered}
                onClick={() => {
                  if (isAnswered) return;
                  const ns = [...qStates];
                  ns[currentQ] = { ...state, selected: oi };
                  setQStates(ns);
                }}
              >
                <span className="shrink-0 font-medium opacity-80">
                  {String.fromCharCode(65 + oi)})
                </span>
                <span className="leading-relaxed">{opt}</span>
              </button>
            );
          })}
        </div>

        {/* Status messages */}
        {state.status === "retry" && (
          <div className="mt-3 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 flex items-center gap-2 font-body text-[12px] text-foreground">
            <X size={14} strokeWidth={1.8} className="text-destructive shrink-0" />
            <span>Incorrect. You have 1 more attempt.</span>
          </div>
        )}
        {state.status === "correct" && (
          <div className="mt-3 rounded-lg border border-primary/30 bg-primary/10 px-3 py-2 flex items-center gap-2 font-body text-[12px] text-foreground">
            <Check size={14} strokeWidth={1.8} className="text-primary shrink-0" />
            <span>
              Correct!{q.points > 0 && ` +${state.points} pts`}
            </span>
          </div>
        )}
        {state.status === "failed" && (
          <div className="mt-3 rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 font-body text-[12px] text-foreground">
            <p className="flex items-center gap-2 font-medium">
              <X size={14} strokeWidth={1.8} className="text-destructive shrink-0" />
              <span>
                Incorrect. The correct answer was: {String.fromCharCode(65 + q.correctIndex)}
              </span>
            </p>
            <p className="text-muted-foreground mt-1 leading-relaxed">{q.feedback}</p>
          </div>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setPhase("reading")}
          className="rounded-full border border-border/80 bg-card/80 px-4 py-2 font-body text-[12px] text-muted-foreground hover:text-foreground echo-fade"
        >
          ← Back to Lesson
        </button>

        {!isAnswered ? (
          <button
            type="button"
            onClick={() => handleAnswer(currentQ)}
            disabled={state.selected === null}
            className={`rounded-full border border-primary bg-primary text-primary-foreground px-6 py-2.5 font-body text-[13px] tracking-[0.04em] echo-fade ${
              state.selected === null ? "opacity-40 cursor-not-allowed" : ""
            }`}
          >
            Submit Answer
          </button>
        ) : (
          <button
            type="button"
            onClick={advanceQuestion}
            className="rounded-full border border-primary bg-primary text-primary-foreground px-6 py-2.5 font-body text-[13px] tracking-[0.04em] echo-fade"
          >
            {currentQ < step.quiz.length - 1 ? "Next Question →" : "Complete Step →"}
          </button>
        )}
      </div>
    </div>
  );
};

export { StepContent };
