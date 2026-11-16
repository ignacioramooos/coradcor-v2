import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { EchoButton } from "@/components/echo/EchoButton";
import { EchoLogo } from "@/components/echo/EchoLogo";

interface SessionEndScreenProps {
  isSeeker: boolean;
  sessionId: string;
  userId: string;
}

const SessionEndScreen = ({ isSeeker, sessionId, userId }: SessionEndScreenProps) => {
  const navigate = useNavigate();
  const [rating, setRating] = useState<number>(0);
  const [feedback, setFeedback] = useState("");
  const [submitted, setSubmitted] = useState(false);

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
        <div className="echo-paper echo-rise rounded-2xl border border-border/80 p-6 sm:p-8 w-full max-w-[440px] text-center shadow-sm">
          <h1 className="font-display italic text-[34px] sm:text-[38px] leading-tight text-foreground">
            Session ended.
          </h1>
          <p className="font-body text-[13px] text-muted-foreground mt-3 leading-relaxed">
            Thank you for listening. Take a quiet moment for yourself.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2.5">
            <EchoButton
              type="button"
              variant="solid"
              size="md"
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
