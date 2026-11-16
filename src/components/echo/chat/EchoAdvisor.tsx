import { useState } from "react";
import { ChevronDown, ChevronUp, ThumbsUp, ThumbsDown } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { EchoButton } from "@/components/echo/EchoButton";

interface EchoAdvisorProps {
  sessionId?: string;
  messages: { sender_id: string; content: string }[];
  listenerId: string;
  seekerId?: string | null;
}

export const EchoAdvisor = ({ sessionId, messages, listenerId }: EchoAdvisorProps) => {
  const [collapsed, setCollapsed] = useState(
    () => typeof window !== "undefined" && window.innerWidth < 768
  );
  const [suggestion, setSuggestion] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [feedbackGiven, setFeedbackGiven] = useState(false);

  const handleFeedback = async (helpful: boolean) => {
    setFeedbackGiven(true);
    if (sessionId && listenerId) {
      const { error } = await supabase.from("advisor_feedback").insert({
        session_id: sessionId,
        listener_id: listenerId,
        suggestion_text: suggestion,
        helpful,
      });
      if (error) {
        console.error("Failed to persist advisor feedback:", error);
      }
    }
  };

  const getSuggestion = async () => {
    setLoading(true);
    setSuggestion(null);
    setFeedbackGiven(false);

    const formatted = messages.slice(-6).map((m) => ({
      role: m.sender_id === listenerId ? "listener" : "seeker",
      content: m.content,
    }));

    try {
      const { data, error } = await supabase.functions.invoke("echo-advisor", {
        body: { messages: formatted },
      });

      if (error || !data?.suggestion) {
        setSuggestion("Unable to generate suggestion right now.");
      } else {
        setSuggestion(data.suggestion);
      }
    } catch {
      setSuggestion("Unable to generate suggestion right now.");
    }
    setLoading(false);
  };

  if (collapsed) {
    return (
      <aside
        aria-label="Cor Advisor"
        className="border-l border-border bg-card/50 backdrop-blur-sm flex-shrink-0 w-[42px] sm:w-[48px] flex flex-col items-center pt-2.5"
      >
        <button
          type="button"
          onClick={() => setCollapsed(false)}
          className="rounded-full text-muted-foreground hover:text-foreground hover:bg-muted/60 echo-fade p-1.5"
          title="Open Cor Advisor"
          aria-label="Open Cor Advisor"
        >
          <ChevronDown size={14} />
        </button>
        <span
          className="font-body text-[9px] uppercase tracking-[0.18em] text-muted-foreground mt-2"
          style={{ writingMode: "vertical-rl" }}
        >
          Cor Advisor
        </span>
      </aside>
    );
  }

  return (
    <aside
      aria-label="Cor Advisor"
      className="border-l border-border bg-card/50 backdrop-blur-sm flex-shrink-0 w-[240px] sm:w-[272px] flex flex-col"
    >
      {/* Header */}
      <div className="border-b border-border px-3 py-2 flex items-center justify-between">
        <span className="font-body text-[10px] uppercase tracking-[0.2em] text-foreground flex items-center gap-1.5">
          <span className="text-primary" aria-hidden="true">●</span>
          Cor Advisor
        </span>
        <button
          type="button"
          onClick={() => setCollapsed(true)}
          className="rounded-full text-muted-foreground hover:text-foreground hover:bg-muted/60 echo-fade p-1"
          title="Collapse Cor Advisor"
          aria-label="Collapse Cor Advisor"
        >
          <ChevronUp size={13} />
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-3 py-3">
        {!suggestion && !loading && (
          <p className="font-body text-[11px] text-muted-foreground leading-relaxed mb-2">
            Need a gentle prompt? Request a suggestion tailored to the last few messages.
          </p>
        )}

        {loading && (
          <p className="font-body text-[11px] text-muted-foreground flex items-center gap-1.5">
            <span className="echo-pulse-dot text-primary" aria-hidden="true">●</span>
            Thinking…
          </p>
        )}

        {suggestion && (
          <div className="echo-paper echo-rise rounded-xl border border-border/80 p-3 mb-2.5 shadow-sm">
            <p className="font-body text-[12px] text-foreground leading-relaxed">
              {suggestion}
            </p>
          </div>
        )}

        {suggestion && !feedbackGiven && (
          <div className="flex items-center gap-1.5 mb-2">
            <button
              type="button"
              onClick={() => handleFeedback(true)}
              className="rounded-full p-1.5 border border-border bg-background/80 text-foreground hover:border-primary/50 hover:text-primary echo-fade"
              title="Helpful"
              aria-label="Mark suggestion helpful"
            >
              <ThumbsUp size={12} />
            </button>
            <button
              type="button"
              onClick={() => handleFeedback(false)}
              className="rounded-full p-1.5 border border-border bg-background/80 text-muted-foreground hover:border-destructive/50 hover:text-destructive echo-fade"
              title="Not helpful"
              aria-label="Mark suggestion not helpful"
            >
              <ThumbsDown size={12} />
            </button>
          </div>
        )}

        {feedbackGiven && (
          <p className="font-body text-[10px] text-muted-foreground mb-2">
            Thanks for the feedback.
          </p>
        )}
      </div>

      {/* Action */}
      <div className="border-t border-border px-3 py-2.5">
        <EchoButton
          type="button"
          variant="outline"
          size="sm"
          onClick={getSuggestion}
          disabled={loading}
          className={`w-full ${loading ? "opacity-40" : ""}`}
        >
          {loading ? "Generating…" : "Get Suggestion"}
        </EchoButton>
      </div>
    </aside>
  );
};
