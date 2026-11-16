import { EchoButton } from "@/components/echo/EchoButton";
import type { EvalResult } from "@/lib/ai-client";

interface FormationResultProps {
  result: EvalResult;
  onRetry: () => void;
}

const FormationResult = ({ result, onRetry }: FormationResultProps) => {
  return (
    <div className="echo-paper echo-card-shadow echo-scale-in w-full max-w-[540px] rounded-[var(--radius)] border border-border/70 p-6 sm:p-8 flex flex-col items-center">
      <h1 className="font-display italic text-[42px] sm:text-[48px] leading-tight text-foreground text-center">
        {result.passed ? "You're a Listener." : "Not yet."}
      </h1>

      {result.passed && (
        <div className="mt-4 rounded-2xl border border-border/70 bg-background/70 px-6 py-3 text-center">
          <span className="font-display italic text-[24px] text-foreground">
            <span className="text-primary mr-1">●</span>Cor ad Cor
          </span>
          <p className="font-body text-[11px] uppercase tracking-[0.2em] text-muted-foreground mt-0.5">
            Certified Listener
          </p>
        </div>
      )}

      <p className="font-body text-[13px] text-muted-foreground mt-3">
        Simulation Score: {result.score}/100
      </p>

      <div className="mt-5 w-full flex flex-col gap-2.5">
        {Object.entries(result.feedback).map(([key, value]) => (
          <div key={key} className="rounded-xl border border-border/70 bg-background/60 p-3.5">
            <p className="font-body text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
              {key.replace(/_/g, " ")}
            </p>
            <p className="font-body text-[13px] text-foreground mt-1 leading-relaxed">{value}</p>
          </div>
        ))}
      </div>

      {!result.passed && (
        <div className="mt-6 flex flex-col items-center gap-3 text-center">
          <p className="font-body text-[12px] text-muted-foreground">
            You need 60/100 to pass. Review the material and try again.
          </p>
          <EchoButton
            variant="solid"
            size="md"
            onClick={onRetry}
            className="rounded-full bg-primary px-6 py-2.5 text-[13px] text-primary-foreground"
          >
            Retry Simulation →
          </EchoButton>
        </div>
      )}
    </div>
  );
};

export { FormationResult };
