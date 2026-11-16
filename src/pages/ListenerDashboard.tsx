import { useState, useEffect, useMemo, type CSSProperties } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Award, Check, ChevronDown, ChevronUp, Mail, ShieldAlert, Users, Wind } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { EchoLogo } from "@/components/echo/EchoLogo";
import { EchoButton } from "@/components/echo/EchoButton";
import SharedFeatureNav from "@/components/echo/SharedFeatureNav";
import CertificateGenerator from "@/components/echo/formation/CertificateGenerator";
import { MAX_POINTS } from "@/components/echo/formation/formationContent";
import {
  computeListenerTier,
  LISTENER_SPECIALIZATIONS,
  loadListenerSpecializations,
  saveListenerSpecializations,
} from "@/lib/listener-tiers";
import {
  completeDecompression,
  LISTENER_CARE_PODS,
  loadCompassionState,
  MANDATORY_DECOMPRESSION_SECONDS,
  needsFatigueBreak,
  recordHeavyChat,
  toggleCarePodRsvp,
  type CompassionFatigueState,
} from "@/lib/compassion-fatigue";
import { cn } from "@/lib/utils";

interface FullSession {
  id: string;
  created_at: string;
  status: string;
  timer_end_at: string | null;
  topic_snippet: string | null;
  seeker_id: string;
  listener_id: string | null;
}

interface RatingRow {
  session_id: string;
  rating: number | null;
}

interface FormationStep {
  steps_completed: string[];
  current_score: number | null;
}

interface WarmupPrompt {
  skill: string;
  prompt: string;
  example: string;
}

const TOTAL_FORMATION_STEPS = 9;

const WARMUP_PROMPTS: readonly WarmupPrompt[] = [
  {
    skill: "Affective Reflection",
    prompt: "Mirror back both the content and the emotional weight in your own words before asking anything else.",
    example: "“It sounds like carrying that deadline alongside family tension has left you feeling stretched thin.”",
  },
  {
    skill: "Open Questions",
    prompt: "Trade closed yes/no questions for gentle invitations that let the Seeker steer where the conversation goes.",
    example: "“What part of all this feels heaviest to sit with right now?”",
  },
  {
    skill: "Holding Silence",
    prompt: "You don’t need to rush in with advice or fill every pause. Steady presence gives people room to hear themselves.",
    example: "Wait a breath before replying — let the Seeker decide what feels most important to say next.",
  },
  {
    skill: "Labeling Emotions",
    prompt: "Name the feeling beneath the story softly and tentatively, leaving space for the Seeker to clarify or reshape it.",
    example: "“I wonder if there’s some grief or disappointment mixed into all of that?”",
  },
  {
    skill: "Strengths Spotting",
    prompt: "Notice the quiet honesty, care, or persistence already present inside what the Seeker chose to share.",
    example: "“It takes real courage to admit how exhausted you feel and still reach out for support tonight.”",
  },
];

const staggerStyle = (idx: number): CSSProperties =>
  ({ "--stagger": `${idx * 45}ms` }) as CSSProperties;

const ListenerDashboard = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const db = supabase as any;

  const [email, setEmail] = useState("");
  const [userId, setUserId] = useState<string | null>(null);
  const [listenerName, setListenerName] = useState("Certified Listener");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [certified, setCertified] = useState(false);
  const [certifiedAt, setCertifiedAt] = useState<string | null>(null);
  const [showCertificate, setShowCertificate] = useState(false);
  const [waitingCount, setWaitingCount] = useState(0);
  const [formationProgress, setFormationProgress] = useState<FormationStep | null>(null);
  const [warmupIndex, setWarmupIndex] = useState(0);

  const [sessions, setSessions] = useState<FullSession[]>([]);
  const [ratings, setRatings] = useState<RatingRow[]>([]);
  const [isModerator, setIsModerator] = useState(false);
  const [specializations, setSpecializations] = useState<string[]>([]);
  const [fatigueState, setFatigueState] = useState<CompassionFatigueState>({
    consecutiveHeavyChats: 0,
    lastDecompressionAt: null,
    lastHeavyChatAt: null,
    carePodRsvps: [],
  });
  const [decompressionSecs, setDecompressionSecs] = useState<number | null>(null);

  const loadAll = async () => {
    setLoadError(null);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { navigate("/login"); return; }

    const { data: profile, error: profileError } = await supabase
      .from("listener_profiles")
      .select("id, first_name, last_name, username, role")
      .eq("user_id", user.id)
      .maybeSingle();

    if (profileError) {
      setLoadError("We couldn't load your dashboard. Please try again.");
      setLoading(false);
      return;
    }
    if (!profile) {
      navigate("/login", { replace: true });
      return;
    }

    const userEmail = user.email ?? "";
    const profileRow = profile as {
      id: string;
      first_name?: string | null;
      last_name?: string | null;
      username?: string | null;
      role?: string | null;
    };
    const computedName =
      [profileRow.first_name, profileRow.last_name]
        .filter(Boolean)
        .join(" ")
        .trim() ||
      profileRow.username ||
      userEmail.split("@")[0] ||
      "Certified Listener";

    setUserId(user.id);
    setEmail(userEmail);
    setListenerName(computedName);
    setIsModerator(profileRow.role === "moderator");
    setSpecializations(loadListenerSpecializations(user.id));
    setFatigueState(loadCompassionState(user.id));

    const [progressRes, waitingRes, sessRes, ratingRes] = await Promise.all([
      supabase
        .from("formation_progress")
        .select("bot_passed, badge_earned_at, steps_completed, current_score")
        .eq("user_id", user.id)
        .maybeSingle(),
      db
        .from("chat_requests")
        .select("*", { count: "exact", head: true })
        .eq("status", "pending"),
      supabase
        .from("sessions")
        .select("id, created_at, status, timer_end_at, topic_snippet, seeker_id, listener_id")
        .eq("listener_id", user.id)
        .eq("status", "ended")
        .order("created_at", { ascending: false })
        .limit(50),
      supabase
        .from("session_ratings")
        .select("session_id, rating")
        .not("rating", "is", null),
    ]);

    const progress = progressRes.data as any;
    if (progress?.bot_passed || progress?.badge_earned_at) {
      setCertified(true);
      setCertifiedAt(progress.badge_earned_at);
    } else {
      setCertified(false);
      setCertifiedAt(null);
    }
    if (progress) {
      setFormationProgress({
        steps_completed: progress.steps_completed || [],
        current_score: progress.current_score,
      });
    }

    setWaitingCount((waitingRes as any).count || 0);
    if (sessRes.data) setSessions(sessRes.data as FullSession[]);
    if (ratingRes.data) setRatings(ratingRes.data as RatingRow[]);

    setLoading(false);
  };

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const decompressionRunning = decompressionSecs !== null && decompressionSecs > 0;

  useEffect(() => {
    if (!decompressionRunning) return;
    const tmr = setInterval(() => {
      setDecompressionSecs((prev) => {
        if (prev === null || prev <= 1) return 0;
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(tmr);
  }, [decompressionRunning]);

  useEffect(() => {
    if (decompressionSecs === 0 && userId) {
      setFatigueState(completeDecompression(userId));
    }
  }, [decompressionSecs, userId]);

  // Realtime: update waiting queue count as requests appear/disappear
  useEffect(() => {
    const channel = supabase
      .channel("listener-dashboard-queue")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "chat_requests" },
        async () => {
          const { count } = await db
            .from("chat_requests")
            .select("*", { count: "exact", head: true })
            .eq("status", "pending");
          setWaitingCount(count || 0);
        }
      )
      .subscribe();
    return () => { supabase.removeChannel(channel); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate("/");
  };

  const formatDate = (ts: string) =>
    new Date(ts).toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" });

  const { thisWeek, lastWeek, weekDiff, positivePercent, relevantRatings, ratingMap, peopleHeard } = useMemo(() => {
    const now = new Date();
    const startThis = new Date(now);
    startThis.setDate(now.getDate() - now.getDay());
    startThis.setHours(0, 0, 0, 0);
    const startLast = new Date(startThis);
    startLast.setDate(startLast.getDate() - 7);

    const tw = sessions.filter((s) => new Date(s.created_at) >= startThis).length;
    const lw = sessions.filter((s) => {
      const d = new Date(s.created_at);
      return d >= startLast && d < startThis;
    }).length;

    const sessionIds = new Set(sessions.map((s) => s.id));
    const relevant = ratings.filter((r) => sessionIds.has(r.session_id) && r.rating !== null);
    const positive = relevant.filter((r) => (r.rating ?? 0) >= 4).length;
    const pct = relevant.length > 0 ? Math.round((positive / relevant.length) * 100) : 0;

    return {
      thisWeek: tw,
      lastWeek: lw,
      weekDiff: tw - lw,
      relevantRatings: relevant,
      positivePercent: pct,
      ratingMap: new Map(ratings.map((r) => [r.session_id, r.rating])),
      peopleHeard: new Set(sessions.map((s) => s.seeker_id)).size,
    };
  }, [sessions, ratings]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background text-foreground">
        <Header role="LISTENER" email="" onLogout={() => {}} onSettings={() => navigate("/settings")} />
        <main className="mx-auto w-full max-w-echo px-4 py-6 space-y-5">
          <Skeleton className="h-12 w-1/2" />
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[0,1,2,3].map((i) => <Skeleton key={i} className="h-24" />)}
          </div>
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-48 w-full" />
        </main>
      </div>
    );
  }

  const stepsDone = formationProgress?.steps_completed.length ?? 0;
  const currentWarmup = WARMUP_PROMPTS[warmupIndex];
  const certificateScore = formationProgress?.current_score ?? MAX_POINTS;
  const tierInfo = computeListenerTier({
    sessionsCompleted: sessions.length,
    positivePercent: relevantRatings.length > 0 ? positivePercent : 100,
    isModerator,
    specializations,
  });
  const fatigueBreakRequired = needsFatigueBreak(fatigueState);

  const handleToggleSpec = (spec: string) => {
    if (!userId) return;
    const next = specializations.includes(spec)
      ? specializations.filter((s) => s !== spec)
      : [...specializations, spec];
    setSpecializations(next);
    saveListenerSpecializations(userId, next);
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <Header role="LISTENER" email={email} onLogout={handleLogout} onSettings={() => navigate("/settings")} />

      <main className="flex-1 mx-auto w-full max-w-echo px-4 py-6">
        {loadError && (
          <div className="mb-5 rounded-xl border border-destructive/40 bg-destructive/5 px-4 py-3 flex items-center justify-between gap-4">
            <p className="font-body text-[13px] text-destructive">{loadError}</p>
            <EchoButton size="sm" variant="outline" onClick={() => { setLoading(true); loadAll(); }}>
              Retry
            </EchoButton>
          </div>
        )}

        <div className="flex flex-col gap-6">
          {/* Greeting + status */}
          <section className="echo-rise flex flex-col gap-1" style={staggerStyle(0)}>
            <p className="font-body text-[11px] uppercase tracking-widest text-muted-foreground">
              Ready to listen
            </p>
            <h1 className="font-display text-[42px] sm:text-[48px] leading-[1.05]">
              {certified ? "Welcome back, Listener." : "Almost there."}
            </h1>
            <div className="flex items-center gap-2 mt-1 flex-wrap">
              {certified ? (
                <span className="font-body text-[11px] uppercase tracking-wider rounded-full border border-primary/40 bg-primary/10 text-primary px-2 py-0.5">
                  Active
                </span>
              ) : (
                <span className="font-body text-[11px] uppercase tracking-wider rounded-full border border-border bg-muted text-muted-foreground px-2 py-0.5">
                  In formation
                </span>
              )}
              {certifiedAt && (
                <span className="font-body text-[11px] text-muted-foreground">
                  Certified {formatDate(certifiedAt)}
                </span>
              )}
            </div>
          </section>

          {/* Active Listening Certificate Card OR Formation banner */}
          {certified ? (
            <section
              style={staggerStyle(1)}
              className="echo-paper rounded-2xl border border-primary/25 p-5 echo-rise"
            >
              <div className="flex items-start justify-between gap-4 flex-wrap">
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 h-9 w-9 shrink-0 rounded-xl border border-primary/30 bg-primary/10 text-primary flex items-center justify-center">
                    <Award className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-display italic text-[24px] leading-tight text-foreground">
                        Your Active Listening Certificate
                      </h2>
                      <span className="rounded-full border border-primary/35 bg-primary/10 px-2.5 py-0.5 font-body text-[10px] uppercase tracking-[0.14em] text-primary">
                        {tierInfo.title}
                      </span>
                    </div>
                    <p className="font-body text-[12px] text-muted-foreground mt-1 tabular-nums">
                      Issued to <span className="text-foreground">{listenerName}</span> · {certificateScore}/{MAX_POINTS} pts
                      {" · "}{tierInfo.serviceHours} hrs verified service
                      {certifiedAt ? ` · ${formatDate(certifiedAt)}` : ""}
                    </p>
                  </div>
                </div>

                <EchoButton
                  variant={showCertificate ? "outline" : "solid"}
                  size="sm"
                  onClick={() => setShowCertificate((v) => !v)}
                  aria-expanded={showCertificate}
                  className="echo-fade rounded-full px-4 inline-flex items-center gap-1.5"
                >
                  <span>{showCertificate ? "Hide certificate" : "View & download certificate"}</span>
                  {showCertificate ? (
                    <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                </EchoButton>
              </div>

              {/* Tiered Peer Listener Specialization Track */}
              <div className="mt-4 pt-4 border-t border-border/70 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-body text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                    Specialization Tracks (Tier 2 Recognition)
                  </p>
                  <p className="font-body text-[11px] text-muted-foreground mt-0.5">
                    {tierInfo.nextTierHint}
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {LISTENER_SPECIALIZATIONS.map((spec) => {
                    const active = specializations.includes(spec);
                    return (
                      <button
                        key={spec}
                        type="button"
                        onClick={() => handleToggleSpec(spec)}
                        aria-pressed={active}
                        className={cn(
                          "rounded-full border px-3 py-1 font-body text-[11px] echo-fade",
                          active
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-background/80 text-muted-foreground hover:text-foreground"
                        )}
                      >
                        {spec}
                      </button>
                    );
                  })}
                </div>
              </div>

              {showCertificate && userId && (
                <div className="mt-5 pt-5 border-t border-border/80 echo-scale-in">
                  <CertificateGenerator
                    userId={userId}
                    defaultName={listenerName}
                    score={certificateScore}
                    maxPoints={MAX_POINTS}
                    certifiedAt={certifiedAt}
                    tierTitle={tierInfo.title}
                    specializations={tierInfo.specializations}
                    serviceHours={tierInfo.serviceHours}
                    tierInfo={tierInfo}
                  />
                </div>
              )}
            </section>
          ) : (
            <div
              style={staggerStyle(1)}
              className="echo-rise rounded-2xl border border-primary/30 bg-primary/5 px-5 py-4 flex items-center justify-between gap-4 flex-wrap"
            >
              <div>
                <p className="font-display italic text-[22px] leading-tight">Complete your formation</p>
                <p className="font-body text-[12px] text-muted-foreground mt-0.5">
                  {stepsDone}/{TOTAL_FORMATION_STEPS} steps completed — finish all 9 steps to unlock your downloadable{" "}
                  <span className="text-foreground">● Cor ad Cor Active Listening Certificate</span>.
                </p>
              </div>
              <EchoButton variant="solid" size="md" onClick={() => navigate("/formation")} className="rounded-full px-5">
                Continue formation →
              </EchoButton>
            </div>
          )}

          {/* Stats */}
          <section style={staggerStyle(2)} className="echo-rise grid grid-cols-2 md:grid-cols-4 gap-3">
            <StatCard
              label="This week"
              value={thisWeek}
              sub={`vs ${lastWeek} last week ${weekDiff > 0 ? "↑" : weekDiff < 0 ? "↓" : "—"}`}
            />
            <StatCard label="Total supported" value={sessions.length} />
            <StatCard label="People heard" value={peopleHeard} />
            <StatCard
              label="Positive ratings"
              value={relevantRatings.length > 0 ? `${positivePercent}%` : "—"}
            />
          </section>

          <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
            <div className="flex flex-col gap-5">
              {/* Listen CTA */}
              <section
                style={staggerStyle(3)}
                className="echo-paper rounded-2xl border border-border/70 p-5 echo-rise flex flex-col gap-3"
              >
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div>
                    <h2 className="font-display text-[24px] leading-tight">
                      {waitingCount === 0 ? "No one is waiting." : `${waitingCount} ${waitingCount === 1 ? "person" : "people"} waiting`}
                    </h2>
                    <p className="font-body text-[12px] text-muted-foreground mt-1">
                      {waitingCount === 0
                        ? "Stay close. The queue updates in real time."
                        : "Open the queue to accept a session."}
                    </p>
                  </div>
                  <span className={cn(
                    "font-body text-[10px] uppercase tracking-widest rounded-full px-2.5 py-0.5 border inline-flex items-center gap-1.5",
                    waitingCount > 0
                      ? "border-primary/40 bg-primary/10 text-primary"
                      : "border-border bg-muted text-muted-foreground"
                  )}>
                    {waitingCount > 0 && <span className="h-1.5 w-1.5 rounded-full bg-primary echo-pulse-dot" />}
                    live
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-3 mt-1">
                  <EchoButton variant="solid" size="md" disabled={!certified} onClick={() => navigate("/listen")} className="rounded-full px-5">
                    {t("dashboard.openQueue")}
                  </EchoButton>
                  <EchoButton variant="outline" size="md" disabled={!certified} onClick={() => navigate("/dashboard/letters")} className="rounded-full inline-flex items-center gap-1.5">
                    <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Bottle Letters (24h Async)</span>
                  </EchoButton>
                  <EchoButton variant="ghost" size="md" onClick={() => navigate("/dashboard/breathe")} className="rounded-full">
                    Take a minute first
                  </EchoButton>
                </div>
              </section>

              {/* Compassion Fatigue Guard & Listener Care Pods */}
              <section
                style={staggerStyle(4)}
                className={cn(
                  "echo-paper rounded-2xl border p-5 echo-rise flex flex-col gap-4",
                  fatigueBreakRequired ? "border-primary bg-primary/[0.05]" : "border-border/70"
                )}
              >
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div>
                    <div className="flex items-center gap-2">
                      {fatigueBreakRequired ? (
                        <ShieldAlert className="h-4 w-4 text-primary" aria-hidden="true" />
                      ) : (
                        <Wind className="h-4 w-4 text-primary" aria-hidden="true" />
                      )}
                      <h2 className="font-display italic text-[22px] leading-tight text-foreground">
                        Compassion Fatigue Guard &amp; Care Pods
                      </h2>
                    </div>
                    <p className="font-body text-[12px] text-muted-foreground mt-1">
                      {fatigueBreakRequired
                        ? `Notice: ${fatigueState.consecutiveHeavyChats} consecutive heavy chats logged. Pause for a mandatory 2-minute decompression session before your next room.`
                        : "Protect against secondary traumatic stress with scheduled decompression & peer debrief circles."}
                    </p>
                  </div>
                  <span className="rounded-full border border-border bg-background/80 px-2.5 py-0.5 font-body text-[10px] text-muted-foreground tabular-nums">
                    {fatigueState.consecutiveHeavyChats} / 3 heavy streak
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  {decompressionSecs !== null && decompressionSecs > 0 ? (
                    <div className="inline-flex items-center gap-2 rounded-full border border-primary/40 bg-primary/10 px-4 py-1.5 font-body text-[12px] text-primary tabular-nums">
                      <span>Decompressing… {Math.floor(decompressionSecs / 60)}:{String(decompressionSecs % 60).padStart(2, "0")}</span>
                    </div>
                  ) : (
                    <EchoButton
                      variant={fatigueBreakRequired ? "solid" : "outline"}
                      size="sm"
                      onClick={() => setDecompressionSecs(MANDATORY_DECOMPRESSION_SECONDS)}
                      className="rounded-full"
                    >
                      {fatigueBreakRequired ? "Start Mandatory 2-Min Grounding" : "Run 2-Min Decompression"}
                    </EchoButton>
                  )}
                  {decompressionSecs === 0 && (
                    <span className="font-body text-[11px] text-primary inline-flex items-center gap-1">
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      Decompression complete — streak reset safely.
                    </span>
                  )}
                  <EchoButton
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      if (userId) setFatigueState(recordHeavyChat(userId));
                    }}
                    className="rounded-full text-muted-foreground"
                  >
                    + Log heavy chat
                  </EchoButton>
                  {fatigueState.consecutiveHeavyChats > 0 && (
                    <EchoButton
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        if (userId) {
                          setDecompressionSecs(null);
                          setFatigueState(completeDecompression(userId));
                        }
                      }}
                      className="rounded-full text-muted-foreground"
                    >
                      Mark rested
                    </EchoButton>
                  )}
                </div>

                <div className="pt-3 border-t border-border/60">
                  <p className="font-body text-[10px] uppercase tracking-[0.18em] text-muted-foreground mb-2.5 inline-flex items-center gap-1.5">
                    <Users className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                    <span>Monthly Listener Care Pods (Supervision Circles)</span>
                  </p>
                  <div className="grid gap-2.5 sm:grid-cols-3">
                    {LISTENER_CARE_PODS.map((pod) => {
                      const joined = fatigueState.carePodRsvps.includes(pod.id);
                      return (
                        <div
                          key={pod.id}
                          className={cn(
                            "rounded-xl border p-3 flex flex-col justify-between gap-2 bg-background/60",
                            joined ? "border-primary/45 bg-primary/[0.04]" : "border-border/70"
                          )}
                        >
                          <div>
                            <p className="font-body text-[12px] font-medium text-foreground leading-snug">
                              {pod.title}
                            </p>
                            <p className="font-body text-[10px] text-primary mt-1">{pod.schedule}</p>
                            <p className="font-body text-[10px] text-muted-foreground mt-1 leading-relaxed">
                              {pod.focus}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              if (userId) setFatigueState(toggleCarePodRsvp(userId, pod.id));
                            }}
                            className={cn(
                              "self-start rounded-full border px-3 py-1 font-body text-[10px] echo-fade inline-flex items-center gap-1",
                              joined
                                ? "border-primary bg-primary text-primary-foreground"
                                : "border-border bg-card text-foreground hover:border-primary/50"
                            )}
                          >
                            {joined && <Check className="h-3 w-3" aria-hidden="true" />}
                            <span>{joined ? "Pod Spot Reserved" : "Join Care Pod"}</span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </section>

              {/* Before You Listen — Active Listening Practice Warm-Up Card */}
              <section
                style={staggerStyle(4)}
                className="echo-paper rounded-2xl border border-border/70 p-5 echo-rise flex flex-col gap-3"
              >
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <h2 className="font-display italic text-[22px] leading-tight text-foreground">
                    Before You Listen — Active Listening Practice
                  </h2>
                  <span className="font-body text-[10px] uppercase tracking-wider rounded-full border border-primary/30 bg-primary/10 text-primary px-2.5 py-0.5 tabular-nums">
                    {warmupIndex + 1}/{WARMUP_PROMPTS.length} · {currentWarmup.skill}
                  </span>
                </div>

                <p className="font-body text-[13px] leading-relaxed text-foreground">
                  {currentWarmup.prompt}
                </p>

                <blockquote className="rounded-xl border border-border/80 bg-background/70 px-3.5 py-2.5 font-body text-[12px] italic leading-relaxed text-muted-foreground">
                  {currentWarmup.example}
                </blockquote>

                <div className="flex items-center justify-between gap-3 flex-wrap pt-1">
                  <EchoButton
                    variant="outline"
                    size="sm"
                    onClick={() => setWarmupIndex((i) => (i + 1) % WARMUP_PROMPTS.length)}
                    className="echo-fade rounded-full px-4"
                  >
                    Next reminder ↺
                  </EchoButton>
                  <Link
                    to="/formation"
                    className="font-body text-[11px] text-primary hover:underline echo-fade"
                  >
                    Review formation →
                  </Link>
                </div>
              </section>
            </div>

            {/* Shared features */}
            <section
              style={staggerStyle(4)}
              className="echo-paper rounded-2xl border border-border/70 p-5 echo-rise h-fit"
            >
              <h2 className="font-display text-[22px] leading-tight mb-3">Your space</h2>
              <SharedFeatureNav />
            </section>
          </div>

          {/* Formation progress */}
          {!certified && formationProgress && (
            <section
              style={staggerStyle(5)}
              className="echo-paper rounded-2xl border border-border/70 p-5 echo-rise"
            >
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-display text-[22px] leading-tight">Formation progress</h2>
                <span className="font-body text-[11px] tabular-nums text-muted-foreground">
                  {stepsDone}/{TOTAL_FORMATION_STEPS}
                </span>
              </div>
              <div className="h-2 rounded-full bg-muted overflow-hidden">
                <div
                  className="h-full w-full origin-left rounded-full bg-primary transition-transform duration-200 ease-echo-out"
                  style={{ transform: `scaleX(${Math.min(1, stepsDone / TOTAL_FORMATION_STEPS)})` }}
                />
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {Array.from({ length: TOTAL_FORMATION_STEPS }, (_, i) => {
                  const done = formationProgress.steps_completed.includes(`step-${i + 1}`);
                  return (
                    <span
                      key={i}
                      className={cn(
                        "font-body text-[10px] rounded-full border px-2 py-0.5",
                        done
                          ? "bg-primary/10 text-primary border-primary/40"
                          : "border-border text-muted-foreground"
                      )}
                    >
                      step {i + 1}
                    </span>
                  );
                })}
              </div>
              <div className="mt-4">
                <EchoButton variant="outline" size="sm" onClick={() => navigate("/formation")} className="rounded-full px-4">
                  Continue formation
                </EchoButton>
              </div>
            </section>
          )}

          {/* Recent sessions */}
          <section
            style={staggerStyle(certified ? 5 : 6)}
            className="echo-paper rounded-2xl border border-border/70 p-5 echo-rise"
          >
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display text-[22px] leading-tight">Recent sessions</h2>
              <span className="font-body text-[11px] tabular-nums text-muted-foreground">
                {sessions.length} total
              </span>
            </div>
            {sessions.length === 0 ? (
              <EmptyState
                title="No sessions yet"
                body="When you complete a session it will appear here with its rating."
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-border">
                      {["Date", "Topic", "Rating"].map((h) => (
                        <th key={h} className="font-body text-[10px] uppercase tracking-widest text-muted-foreground text-left py-2 pr-3">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {sessions.slice(0, 10).map((s) => {
                      const rat = ratingMap.get(s.id);
                      return (
                        <tr key={s.id} className="border-b border-border/60 last:border-0">
                          <td className="font-body text-[12px] text-foreground py-2 pr-3 whitespace-nowrap">{formatDate(s.created_at)}</td>
                          <td className="font-body text-[12px] text-muted-foreground py-2 pr-3 truncate max-w-[280px]">{s.topic_snippet ?? "—"}</td>
                          <td className="font-body text-[12px] py-2 pr-3 text-foreground">
                            {rat != null ? "●".repeat(rat) + "○".repeat(5 - rat) : "—"}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
};

/* ───────── Subcomponents ───────── */

function Header({
  role,
  email,
  onLogout,
  onSettings,
}: {
  role: string;
  email: string;
  onLogout: () => void;
  onSettings: () => void;
}) {
  const { t } = useTranslation();
  return (
    <header className="border-b border-border bg-background/80 backdrop-blur sticky top-0 z-30">
      <div className="mx-auto w-full max-w-echo px-4 py-3 flex items-center justify-between gap-3">
        <EchoLogo />
        <div className="flex items-center gap-2">
          <span className="hidden sm:inline-block font-body text-[10px] uppercase tracking-widest text-muted-foreground border border-border rounded-full px-2 py-0.5">
            {role}
          </span>
          {email && (
            <span className="hidden md:inline-block font-body text-[11px] text-muted-foreground truncate max-w-[180px]">
              {email}
            </span>
          )}
          <EchoButton variant="outline" size="sm" onClick={onSettings}>{t("nav.settings")}</EchoButton>
          <EchoButton variant="ghost" size="sm" onClick={onLogout}>
            {t("nav.logout")}
          </EchoButton>
        </div>
      </div>
    </header>
  );
}

function Footer() {
  return (
    <footer className="border-t border-border mt-8">
      <div className="mx-auto w-full max-w-echo px-4 py-3">
        <p className="font-body text-[10px] text-muted-foreground">
          ● Cor Ad Cor is peer support only. Listeners are trained volunteers, not clinicians.
          For emergencies, contact your local crisis services.
        </p>
      </div>
    </footer>
  );
}

function StatCard({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return (
    <div className="echo-paper rounded-xl border border-border/70 p-4">
      <p className="font-body text-[10px] uppercase tracking-widest text-muted-foreground">{label}</p>
      <p className="font-display tabular-nums text-[28px] leading-none mt-2">{value}</p>
      {sub && <p className="font-body text-[10px] text-muted-foreground mt-1">{sub}</p>}
    </div>
  );
}

function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <div className="rounded-xl border border-dashed border-border bg-background/40 p-6 text-center">
      <p className="font-display text-[18px]">{title}</p>
      <p className="font-body text-[12px] text-muted-foreground mt-1">{body}</p>
    </div>
  );
}

function Skeleton({ className }: { className?: string }) {
  return <div className={cn("rounded-xl bg-muted/60 echo-shimmer", className)} />;
}

export default ListenerDashboard;
