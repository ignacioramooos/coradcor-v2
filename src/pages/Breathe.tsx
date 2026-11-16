import { useCallback, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { EchoLogo } from "@/components/echo/EchoLogo";
import BreatheCircle from "@/components/echo/breathe/BreatheCircle";
import { DURATION_OPTIONS, PATTERNS, type BreathePatternId, usePattern } from "@/components/echo/breathe/usePattern";

const WEATHER = [
  { id: "clear", label: "clear", db: "sunny" },
  { id: "cloudy", label: "cloudy", db: "cloudy" },
  { id: "stormy", label: "stormy", db: "stormy" },
  { id: "heavy", label: "heavy", db: "rainy" },
  { id: "warming_up", label: "warming up", db: "calm" },
  { id: "foggy", label: "foggy", db: "foggy" },
] as const;

const Breathe = () => {
  const navigate = useNavigate();
  const [pattern, setPattern] = useState<BreathePatternId>("calm");
  const [duration, setDuration] = useState(60);
  const [tick, setTick] = useState(false);
  const [recordId, setRecordId] = useState<string | null>(null);
  const [moodAfter, setMoodAfter] = useState<string | null>(null);
  const recordingRef = useRef(false);

  const goBack = useCallback(() => {
    if (typeof window !== "undefined" && window.history.length > 2) {
      navigate(-1);
    } else {
      navigate("/dashboard");
    }
  }, [navigate]);

  const writeSession = useCallback(
    async (completed: boolean) => {
      if (recordingRef.current) return;
      recordingRef.current = true;

      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const db = supabase as any;
      const { data } = await db
        .from("breathing_sessions")
        .insert({
          user_id: user.id,
          duration_seconds: duration,
          completed,
        })
        .select("id")
        .single();

      if (data) setRecordId(data.id);
    },
    [duration]
  );

  const session = usePattern({
    pattern,
    durationSeconds: duration,
    tick,
    onComplete: () => {
      writeSession(true);
    },
  });

  const start = () => {
    recordingRef.current = false;
    setRecordId(null);
    setMoodAfter(null);
    session.start();
  };

  const end = async () => {
    if (session.running) {
      await writeSession(false);
    }
    goBack();
  };

  const again = () => {
    recordingRef.current = false;
    setRecordId(null);
    setMoodAfter(null);
    session.reset();
  };

  const chooseMood = async (weather: (typeof WEATHER)[number]) => {
    setMoodAfter(weather.id);
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      await supabase.from("mood_logs").insert({
        user_id: user.id,
        emotional_weather: weather.db as any,
        reason: `After ${pattern} breathing (${duration}s)`,
      } as any);
    }
    if (!recordId) return;
    const db = supabase as any;
    await db
      .from("breathing_sessions")
      .update({ mood_after: weather.id })
      .eq("id", recordId);
  };

  const minutes = duration / 60;
  const doneLine = `That's ${minutes === 1 ? "a minute" : `${minutes} minutes`} back to yourself.`;

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <header className="sticky top-0 z-30 border-b border-border/70 bg-background/90 backdrop-blur">
        <div className="mx-auto flex w-full max-w-[720px] items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <EchoLogo />
            <button
              type="button"
              onClick={end}
              className="font-body text-[11px] inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground echo-fade bg-transparent border-none cursor-pointer p-0"
            >
              <ArrowLeft className="h-3 w-3" />
              <span>dashboard</span>
            </button>
          </div>
          {session.running ? (
            <button
              type="button"
              onClick={end}
              className="rounded-full border border-border/70 bg-card/80 px-3.5 py-1 font-body text-[11px] text-foreground echo-fade"
            >
              End
            </button>
          ) : (
            <span className="font-display italic text-[18px] text-muted-foreground">Breathe</span>
          )}
        </div>
      </header>

      <main className={`flex-1 flex flex-col items-center justify-center px-4 py-8 ${!session.done ? "pb-32 sm:pb-28" : ""}`}>
        {!session.done ? (
          <>
            <p className="font-body text-[13px] text-muted-foreground mb-8 echo-rise">
              Follow the circle. In. Hold. Out.
            </p>
            <div
              className="echo-breathe-stage relative flex items-center justify-center rounded-full p-5 sm:p-6"
              data-running={session.running ? "true" : "false"}
            >
              <span
                aria-hidden="true"
                className="echo-breathe-halo pointer-events-none absolute inset-0 rounded-full border border-primary/20 bg-primary/5"
              />
              <div className="relative z-10">
                <BreatheCircle
                  phase={session.currentPhase}
                  phaseRemaining={session.phaseRemaining}
                  running={session.running}
                />
              </div>
            </div>
            <p className="font-body text-[12px] text-muted-foreground mt-8 tabular-nums">
              {session.progressLabel}
            </p>
          </>
        ) : (
          <div className="echo-paper rounded-[var(--radius)] border border-border/60 p-6 sm:p-8 text-center max-w-[520px] w-full echo-scale-in">
            <h1 className="font-display italic text-[28px] sm:text-[32px] leading-snug text-foreground">
              {doneLine}
            </h1>
            <div className="flex flex-wrap items-center justify-center gap-3 mt-6">
              <button
                type="button"
                onClick={again}
                className="rounded-full border border-border/70 bg-card/80 px-5 py-1.5 font-body text-[12px] text-foreground echo-fade"
              >
                Again
              </button>
              <button
                type="button"
                onClick={goBack}
                className="rounded-full bg-primary text-primary-foreground px-5 py-1.5 font-body text-[12px] echo-fade"
              >
                Done
              </button>
            </div>

            <div className="mt-8 pt-6 border-t border-border/50">
              <p className="font-body text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
                How do you feel now?
              </p>
              <div className="flex flex-wrap justify-center gap-2 mt-4">
                {WEATHER.map((weather, i) => (
                  <button
                    key={weather.id}
                    type="button"
                    onClick={() => chooseMood(weather)}
                    style={{ "--stagger": `${i * 45}ms` } as React.CSSProperties}
                    className={`echo-rise rounded-full border px-3.5 py-1.5 font-body text-[11px] echo-fade ${
                      moodAfter === weather.id
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border/70 bg-card/70 text-foreground hover:border-primary/50"
                    }`}
                  >
                    {weather.label}
                  </button>
                ))}
              </div>
              {moodAfter ? (
                <p className="font-body text-[11px] text-primary mt-4 echo-rise">
                  Checked in — take this calm with you.
                </p>
              ) : (
                <button
                  type="button"
                  onClick={goBack}
                  className="font-body text-[11px] text-muted-foreground hover:text-foreground underline mt-4 echo-fade"
                >
                  Skip
                </button>
              )}
            </div>
          </div>
        )}
      </main>

      {!session.done && (
        <footer
          className={`fixed left-0 right-0 bottom-0 z-40 px-4 py-4 transition-opacity duration-200 ${
            session.running
              ? "opacity-90 sm:opacity-35 sm:hover:opacity-100 sm:focus-within:opacity-100"
              : "opacity-100"
          }`}
        >
          <div className="mx-auto max-w-[720px] echo-paper rounded-[var(--radius)] border border-border/60 p-3.5 sm:p-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                {(Object.keys(PATTERNS) as BreathePatternId[]).map((id) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setPattern(id)}
                    disabled={session.running}
                    className={`rounded-full font-body text-[11px] border px-3 py-1 echo-fade disabled:opacity-40 ${
                      pattern === id
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border/70 bg-card/70 text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {PATTERNS[id].label}
                  </button>
                ))}
                {DURATION_OPTIONS.map((option) => (
                  <button
                    key={option.seconds}
                    type="button"
                    onClick={() => setDuration(option.seconds)}
                    disabled={session.running}
                    className={`rounded-full font-body text-[11px] border px-3 py-1 tabular-nums echo-fade disabled:opacity-40 ${
                      duration === option.seconds
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border/70 bg-card/70 text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {option.seconds / 60} min
                  </button>
                ))}
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-4">
                <label className="font-body text-[11px] text-muted-foreground flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={tick}
                    onChange={(event) => setTick(event.target.checked)}
                    className="accent-primary"
                  />
                  tick
                </label>
                <button
                  type="button"
                  onClick={session.running ? end : start}
                  className="rounded-full bg-primary text-primary-foreground px-5 py-1.5 font-body text-[12px] echo-fade"
                >
                  {session.running ? "End" : "Start"}
                </button>
              </div>
            </div>
          </div>
        </footer>
      )}
    </div>
  );
};

export default Breathe;
