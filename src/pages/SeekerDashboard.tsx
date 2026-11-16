import { useState, useEffect, useMemo, useRef, type CSSProperties } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Check, Search } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { EchoLogo } from "@/components/echo/EchoLogo";
import { EchoButton } from "@/components/echo/EchoButton";
import { allTopics, supportedLanguages } from "@/data/topics";
import SharedFeatureNav from "@/components/echo/SharedFeatureNav";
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

interface ActiveSession {
  id: string;
  created_at: string;
  topic_snippet: string | null;
}

interface RatingRow {
  session_id: string;
  rating: number | null;
}

type EmotionalWeather = "clear" | "cloudy" | "rainy" | "stormy";

interface QuickCheckInOption {
  label: "Calm" | "Heavy" | "Anxious" | "Hopeful" | "Tired" | "Grateful";
  weather: EmotionalWeather;
  energy: number;
  note: string;
  nextStep:
    | { kind: "link"; label: string; to: string }
    | { kind: "starter"; label: string; starterLine: string };
}

const MAX_FIRST_MESSAGE = 500;

const QUICK_CHECKINS: readonly QuickCheckInOption[] = [
  {
    label: "Calm",
    weather: "clear",
    energy: 4,
    note: "Steady ground is worth noticing and putting into words.",
    nextStep: { kind: "link", label: "Write in Journal →", to: "/dashboard/journal" },
  },
  {
    label: "Heavy",
    weather: "rainy",
    energy: 2,
    note: "You don’t have to carry that weight silently on your own.",
    nextStep: {
      kind: "starter",
      label: "Use in session request ↓",
      starterLine: "Things feel heavy today, and I’d appreciate a quiet space to talk it through without feeling rushed.",
    },
  },
  {
    label: "Anxious",
    weather: "stormy",
    energy: 3,
    note: "When thoughts speed up, one slow minute of breathing can soften the edges.",
    nextStep: { kind: "link", label: "1-min Breathe →", to: "/dashboard/breathe" },
  },
  {
    label: "Hopeful",
    weather: "clear",
    energy: 4,
    note: "Holding onto small openings helps light stay visible later.",
    nextStep: { kind: "link", label: "Write in Journal →", to: "/dashboard/journal" },
  },
  {
    label: "Tired",
    weather: "cloudy",
    energy: 2,
    note: "Low energy is information, not failure. Go gently with yourself.",
    nextStep: { kind: "link", label: "1-min Breathe →", to: "/dashboard/breathe" },
  },
  {
    label: "Grateful",
    weather: "clear",
    energy: 5,
    note: "Capture what felt meaningful today so you can revisit it anytime.",
    nextStep: { kind: "link", label: "Write in Journal →", to: "/dashboard/journal" },
  },
];

const CONVERSATION_STARTERS = [
  "I just need someone to listen without fixing anything.",
  "I've been carrying a lot lately and feel overwhelmed.",
  "Something happened today and I'm still processing it.",
  "I feel stuck and don't quite know where to start.",
] as const;

const staggerStyle = (idx: number): CSSProperties =>
  ({ "--stagger": `${idx * 45}ms` }) as CSSProperties;

const SeekerDashboard = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const db = supabase as any;
  const firstMessageRef = useRef<HTMLTextAreaElement | null>(null);

  const [userId, setUserId] = useState<string | null>(null);
  const [email, setEmail] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [sessions, setSessions] = useState<FullSession[]>([]);
  const [activeSession, setActiveSession] = useState<ActiveSession | null>(null);
  const [ratings, setRatings] = useState<RatingRow[]>([]);
  const [pendingRequest, setPendingRequest] = useState<{ id: string } | null>(null);

  const [selectedCheckIn, setSelectedCheckIn] = useState<QuickCheckInOption | null>(null);
  const [checkInState, setCheckInState] = useState<"idle" | "saving" | "saved" | "error">("idle");

  const [topicFilter, setTopicFilter] = useState("");
  const [selectedTopics, setSelectedTopics] = useState<string[]>([]);
  const [selectedLang, setSelectedLang] = useState("English");
  const [firstMessage, setFirstMessage] = useState("");
  const [creating, setCreating] = useState(false);

  const loadAll = async () => {
    setLoadError(null);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { navigate("/login"); return; }

    const { data: profile, error: profileError } = await supabase
      .from("seeker_profiles")
      .select("id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (profileError) {
      setLoadError("We couldn't reach your space. Please try again.");
      setLoading(false);
      return;
    }
    if (!profile) {
      navigate("/login", { replace: true });
      return;
    }

    setUserId(user.id);
    setEmail(user.email ?? "");

    const [sessRes, activeSessRes, ratingRes, pendingRes] = await Promise.all([
      supabase
        .from("sessions")
        .select("id, created_at, status, timer_end_at, topic_snippet, seeker_id, listener_id")
        .eq("seeker_id", user.id)
        .eq("status", "ended")
        .order("created_at", { ascending: false })
        .limit(50),
      supabase
        .from("sessions")
        .select("id, created_at, topic_snippet")
        .eq("seeker_id", user.id)
        .eq("status", "active")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabase
        .from("session_ratings")
        .select("session_id, rating")
        .eq("user_id", user.id),
      db
        .from("chat_requests")
        .select("id, status")
        .eq("seeker_id", user.id)
        .eq("status", "pending")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
    ]);

    if (sessRes.data) setSessions(sessRes.data as any);
    setActiveSession((activeSessRes.data as ActiveSession | null) ?? null);
    if (ratingRes.data) setRatings(ratingRes.data as RatingRow[]);
    if (pendingRes?.data) setPendingRequest({ id: (pendingRes.data as any).id });
    else setPendingRequest(null);

    setLoading(false);
  };

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate("/");
  };

  const handleQuickCheckIn = async (option: QuickCheckInOption) => {
    setSelectedCheckIn(option);
    if (!userId) return;

    setCheckInState("saving");
    const { error } = await supabase.from("mood_logs").insert({
      user_id: userId,
      mood_label: option.label,
      emotional_weather: option.weather,
      energy_level: option.energy,
    });

    if (error) {
      console.error("Failed to persist mood check-in:", error);
      setCheckInState("error");
      toast.error("Couldn't save your check-in right now.");
      return;
    }

    setCheckInState("saved");
  };

  const handlePopulateStarter = (starterText: string) => {
    setFirstMessage(starterText.slice(0, MAX_FIRST_MESSAGE));
    const el = firstMessageRef.current;
    if (el) {
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      el.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "center" });
      el.focus({ preventScroll: true });
    }
  };

  const toggleTopic = (topic: string) => {
    setSelectedTopics((prev) =>
      prev.includes(topic) ? prev.filter((x) => x !== topic) : [...prev, topic]
    );
  };

  const filteredTopics = useMemo(() => {
    const q = topicFilter.trim().toLowerCase();
    if (!q) return allTopics;
    return allTopics.filter((topic) => topic.toLowerCase().includes(q));
  }, [topicFilter]);

  const canCreate =
    selectedTopics.length > 0 && firstMessage.trim().length > 0 && !pendingRequest;

  const handleCreateSession = async () => {
    if (!canCreate || !userId || creating) return;
    setCreating(true);
    try {
      const { data: request, error } = await db
        .from("chat_requests")
        .insert({
          seeker_id: userId,
          status: "pending",
          title: selectedTopics.slice(0, 2).join(", "),
          topic: firstMessage.trim(),
          opening_message: firstMessage.trim(),
          topics: selectedTopics,
          requested_language: selectedLang,
        })
        .select()
        .single();

      if (error || !request) {
        toast.error(error?.message ?? "Failed to find a listener. Please try again.");
        setCreating(false);
        return;
      }

      toast.success("Your request is live. A listener will join soon.");
      navigate(`/chat/new?request=${request.id}`);
    } catch (err) {
      console.error(err);
      toast.error("An unexpected error occurred. Please try again.");
      setCreating(false);
    }
  };

  const formatDate = (ts: string) =>
    new Date(ts).toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" });

  const ratingMap = useMemo(
    () => new Map(ratings.map((r) => [r.session_id, r.rating])),
    [ratings]
  );

  const stats = useMemo(() => {
    const total = sessions.length;
    const rated = ratings.filter((r) => r.rating != null);
    const avg =
      rated.length > 0
        ? (rated.reduce((s, r) => s + (r.rating ?? 0), 0) / rated.length).toFixed(1)
        : "—";
    const last = sessions[0]?.created_at ? formatDate(sessions[0].created_at) : "—";
    const listeners = new Set(sessions.map((s) => s.listener_id).filter(Boolean)).size;
    return { total, avg, last, listeners };
  }, [sessions, ratings]);

  const resources = [
    {
      title: "Grounding & Breathing",
      desc: "A guided breathing pause to settle your nervous system in one minute.",
      to: "/dashboard/breathe",
      cta: "Breathe now →",
    },
    {
      title: "Support Lines & Guides",
      desc: "24/7 crisis lines, emotional support contacts, and community resources.",
      to: "/recursos",
      cta: "Open resources →",
    },
    {
      title: "Informe Cor ad Cor 2026",
      desc: "Understand risk factors, protective factors, and peer support in Uruguay.",
      to: "/informe-2026",
      cta: "Read report →",
    },
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-background text-foreground">
        <DashboardHeader role="SEEKER" email="" onLogout={() => {}} onSettings={() => navigate("/settings")} />
        <main className="mx-auto w-full max-w-echo px-4 py-6 space-y-5">
          <Skeleton className="h-10 w-2/3" />
          <Skeleton className="h-64 w-full" />
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[0,1,2,3].map((i) => <Skeleton key={i} className="h-24" />)}
          </div>
          <Skeleton className="h-40 w-full" />
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <DashboardHeader role="SEEKER" email={email} onLogout={handleLogout} onSettings={() => navigate("/settings")} />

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
          {/* Greeting */}
          <section className="echo-rise flex flex-col gap-1" style={staggerStyle(0)}>
            <p className="font-body text-[11px] uppercase tracking-widest text-muted-foreground">
              Welcome back
            </p>
            <h1 className="font-display text-[42px] sm:text-[48px] leading-[1.05]">
              How are you doing today?
            </h1>
          </section>

          {/* Active session return banner */}
          {activeSession && (
            <section
              style={staggerStyle(1)}
              className="echo-rise rounded-2xl border border-primary/40 bg-primary text-primary-foreground px-5 py-4 flex items-center justify-between gap-4 flex-wrap"
            >
              <div className="flex items-start gap-3">
                <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-primary-foreground echo-pulse-dot" aria-hidden="true" />
                <div>
                  <h2 className="font-display italic text-[22px] leading-tight">
                    You have a session in progress
                  </h2>
                  <p className="font-body text-[12px] opacity-85 mt-0.5">
                    {activeSession.topic_snippet
                      ? `Topic: ${activeSession.topic_snippet}`
                      : `Started ${formatDate(activeSession.created_at)}`}
                  </p>
                </div>
              </div>
              <Link
                to={`/chat/${activeSession.id}`}
                className="echo-fade inline-flex items-center rounded-full bg-primary-foreground text-primary px-4 py-2 font-body text-[12px] font-medium hover:opacity-95 no-underline"
              >
                Return to active chat →
              </Link>
            </section>
          )}

          {/* Quick Check-In Strip */}
          <section
            style={staggerStyle(activeSession ? 2 : 1)}
            className="echo-paper rounded-2xl border border-border/70 p-5 echo-rise"
          >
            <div className="flex items-baseline justify-between gap-3 flex-wrap mb-3">
              <h2 className="font-display italic text-[22px] leading-tight text-foreground">
                How does right now feel?
              </h2>
              {selectedCheckIn && (
                <span className="inline-flex items-center gap-1 font-body text-[11px] text-muted-foreground">
                  {checkInState === "saved" && <Check className="h-3 w-3 text-primary" aria-hidden="true" />}
                  {checkInState === "saving"
                    ? "Saving…"
                    : checkInState === "saved"
                      ? "Saved to Patterns"
                      : checkInState === "error"
                        ? "Not saved"
                        : null}
                </span>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              {QUICK_CHECKINS.map((option) => {
                const active = selectedCheckIn?.label === option.label;
                return (
                  <button
                    key={option.label}
                    type="button"
                    onClick={() => void handleQuickCheckIn(option)}
                    aria-pressed={active}
                    className={cn(
                      "echo-fade rounded-full border px-3.5 py-1.5 font-body text-[12px]",
                      active
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-background/80 text-foreground hover:border-primary/40 hover:bg-muted/60"
                    )}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>

            {selectedCheckIn && (
              <div className="mt-3.5 pt-3.5 border-t border-border/70 flex items-center justify-between gap-3 flex-wrap echo-fade">
                <p className="font-body text-[12px] text-muted-foreground">
                  {selectedCheckIn.note}
                </p>
                {selectedCheckIn.nextStep.kind === "link" ? (
                  <Link
                    to={selectedCheckIn.nextStep.to}
                    className="echo-fade shrink-0 rounded-full border border-primary/35 bg-primary/10 px-3.5 py-1.5 font-body text-[11px] text-primary hover:bg-primary hover:text-primary-foreground no-underline"
                  >
                    {selectedCheckIn.nextStep.label}
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      handlePopulateStarter(
                        selectedCheckIn.nextStep.kind === "starter"
                          ? selectedCheckIn.nextStep.starterLine
                          : ""
                      )
                    }
                    className="echo-fade shrink-0 rounded-full border border-primary/35 bg-primary/10 px-3.5 py-1.5 font-body text-[11px] text-primary hover:bg-primary hover:text-primary-foreground"
                  >
                    {selectedCheckIn.nextStep.label}
                  </button>
                )}
              </div>
            )}
          </section>

          {/* Quick stats */}
          <section
            style={staggerStyle(activeSession ? 3 : 2)}
            className="echo-rise grid grid-cols-2 md:grid-cols-4 gap-3"
          >
            <StatCard label="Sessions" value={stats.total} />
            <StatCard label="Avg rating" value={stats.avg} />
            <StatCard label="Listeners" value={stats.listeners} />
            <StatCard label="Last session" value={stats.last} small />
          </section>

          <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
            {/* New session card */}
            <section
              style={staggerStyle(activeSession ? 4 : 3)}
              className="echo-paper rounded-2xl border border-border/70 p-5 echo-rise"
            >
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-display text-[22px] leading-tight">Start a new session</h2>
                {pendingRequest && (
                  <Link
                    to={`/chat/new?request=${pendingRequest.id}`}
                    className="font-body text-[11px] underline text-muted-foreground hover:text-foreground"
                  >
                    resume pending →
                  </Link>
                )}
              </div>

              {/* Topics */}
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <FieldLabel>What would you like to talk about?</FieldLabel>
                {selectedTopics.length > 0 && (
                  <span className="font-body text-[10px] text-primary tabular-nums mb-1.5">
                    {selectedTopics.length} selected
                  </span>
                )}
              </div>

              <div className="relative mb-2">
                <Search
                  className="h-3.5 w-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={topicFilter}
                  onChange={(e) => setTopicFilter(e.target.value)}
                  placeholder="Filter topics..."
                  aria-label="Filter topics"
                  className="w-full rounded-xl border border-border bg-background/80 pl-8 pr-8 py-1.5 font-body text-[12px] text-foreground placeholder:text-muted-foreground outline-none focus:border-primary/60 focus:ring-2 focus:ring-ring/20 transition-colors"
                />
                {topicFilter && (
                  <button
                    type="button"
                    onClick={() => setTopicFilter("")}
                    aria-label="Clear topic filter"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 font-body text-[13px] text-muted-foreground hover:text-foreground"
                  >
                    ×
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-1.5 max-h-[140px] overflow-y-auto pr-1">
                {filteredTopics.length === 0 ? (
                  <p className="font-body text-[12px] text-muted-foreground py-2">
                    No topics match “{topicFilter}”. Try another word.
                  </p>
                ) : (
                  filteredTopics.map((topic) => {
                    const active = selectedTopics.includes(topic);
                    return (
                      <button
                        key={topic}
                        type="button"
                        onClick={() => toggleTopic(topic)}
                        className={cn(
                          "font-body text-[11px] rounded-full border px-2.5 py-1 echo-fade",
                          active
                            ? "bg-primary text-primary-foreground border-primary"
                            : "bg-background/80 border-border text-foreground hover:bg-muted"
                        )}
                      >
                        {topic}
                      </button>
                    );
                  })
                )}
              </div>

              {/* Language */}
              <div className="mt-4">
                <FieldLabel>Preferred language</FieldLabel>
                <div className="flex flex-wrap gap-1.5">
                  {supportedLanguages.map((lang) => {
                    const active = selectedLang === lang;
                    return (
                      <button
                        key={lang}
                        type="button"
                        onClick={() => setSelectedLang(lang)}
                        className={cn(
                          "font-body text-[11px] rounded-full border px-2.5 py-1 echo-fade",
                          active
                            ? "bg-primary text-primary-foreground border-primary"
                            : "bg-background/80 border-border text-foreground hover:bg-muted"
                        )}
                      >
                        {lang}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* First message */}
              <div className="mt-4">
                <FieldLabel>Your first message</FieldLabel>
                <div className="mb-2">
                  <p className="font-body text-[11px] text-muted-foreground mb-1.5">
                    Need a starting line?
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {CONVERSATION_STARTERS.map((starter) => {
                      const active = firstMessage === starter;
                      return (
                        <button
                          key={starter}
                          type="button"
                          onClick={() => {
                            setFirstMessage(starter);
                            firstMessageRef.current?.focus();
                          }}
                          className={cn(
                            "echo-fade font-body text-[11px] text-left rounded-full border px-2.5 py-1",
                            active
                              ? "border-primary bg-primary/10 text-primary"
                              : "border-border bg-background/80 text-muted-foreground hover:text-foreground hover:bg-muted/60"
                          )}
                        >
                          “{starter}”
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="relative">
                  <textarea
                    ref={firstMessageRef}
                    value={firstMessage}
                    onChange={(e) => {
                      if (e.target.value.length <= MAX_FIRST_MESSAGE) setFirstMessage(e.target.value);
                    }}
                    placeholder="Start here. Your first message will be shown to a Listener who chooses to accept your session."
                    className="w-full rounded-xl border border-border bg-background/80 px-3 py-3 font-body text-[13px] text-foreground placeholder:text-muted-foreground placeholder:italic outline-none resize-none focus:border-primary/60 focus:ring-2 focus:ring-ring/20 transition-colors"
                    rows={4}
                  />
                  <span className="absolute bottom-2 right-3 font-body text-[10px] tabular-nums text-muted-foreground">
                    {firstMessage.length}/{MAX_FIRST_MESSAGE}
                  </span>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-3">
                <EchoButton
                  variant="solid"
                  size="md"
                  onClick={handleCreateSession}
                  disabled={!canCreate || creating}
                  className="rounded-full px-5"
                >
                  {creating ? "Finding a Listener…" : pendingRequest ? "Request already pending" : "Find a Listener"}
                </EchoButton>
                <EchoButton variant="outline" size="md" onClick={() => navigate("/dashboard/letters")} className="rounded-full">
                  Send a Bottle Letter (Async)
                </EchoButton>
                <EchoButton variant="ghost" size="md" onClick={() => navigate("/aura")} className="rounded-full">
                  {t("dashboard.talkToAura")}
                </EchoButton>
              </div>
            </section>

            {/* Shared feature nav */}
            <section
              style={staggerStyle(activeSession ? 5 : 4)}
              className="echo-paper rounded-2xl border border-border/70 p-5 echo-rise h-fit"
            >
              <h2 className="font-display text-[22px] leading-tight mb-3">Your space</h2>
              <SharedFeatureNav />
            </section>
          </div>

          {/* Past sessions */}
          <section
            style={staggerStyle(activeSession ? 6 : 5)}
            className="echo-paper rounded-2xl border border-border/70 p-5 echo-rise"
          >
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display text-[22px] leading-tight">Past Sessions</h2>
              <span className="font-body text-[11px] tabular-nums text-muted-foreground">
                {sessions.length} total
              </span>
            </div>
            {sessions.length === 0 ? (
              <EmptyState
                title="No sessions yet"
                body="Once you finish a session it will appear here with its rating."
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-border">
                      {["Date", "Topic", "Listener", "Rating"].map((h) => (
                        <th key={h} className="font-body text-[10px] uppercase tracking-widest text-muted-foreground text-left py-2 pr-3">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {sessions.slice(0, 10).map((s) => {
                      const rat = ratingMap.get(s.id);
                      const listenerLabel = s.listener_id
                        ? `Listener #${s.listener_id.slice(0, 4).toUpperCase()}`
                        : "—";
                      return (
                        <tr key={s.id} className="border-b border-border/60 last:border-0">
                          <td className="font-body text-[12px] text-foreground py-2 pr-3 whitespace-nowrap">{formatDate(s.created_at)}</td>
                          <td className="font-body text-[12px] text-muted-foreground py-2 pr-3 truncate max-w-[260px]">{s.topic_snippet ?? "—"}</td>
                          <td className="font-body text-[12px] text-muted-foreground py-2 pr-3">{listenerLabel}</td>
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

          {/* Resources */}
          <section
            style={staggerStyle(activeSession ? 7 : 6)}
            className="echo-paper rounded-2xl border border-border/70 p-5 echo-rise"
          >
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display text-[22px] leading-tight">Helpful Resources</h2>
              <Link to="/recursos" className="font-body text-[11px] text-muted-foreground hover:text-foreground underline">
                All resources →
              </Link>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {resources.map((r) => (
                <Link
                  key={r.title}
                  to={r.to}
                  className="rounded-xl border border-border bg-background/60 p-4 flex flex-col justify-between min-h-[110px] hover:bg-muted/50 transition-colors no-underline echo-fade"
                >
                  <div>
                    <p className="font-display text-[18px] leading-tight text-foreground">{r.title}</p>
                    <p className="font-body text-[12px] text-muted-foreground mt-1">{r.desc}</p>
                  </div>
                  <p className="font-body text-[11px] text-primary mt-3 underline">{r.cta}</p>
                </Link>
              ))}
            </div>
          </section>
        </div>
      </main>

      <DashboardFooter />
    </div>
  );
};

/* ───────── Subcomponents ───────── */

function DashboardHeader({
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

function DashboardFooter() {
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

function StatCard({ label, value, small }: { label: string; value: string | number; small?: boolean }) {
  return (
    <div className="echo-paper rounded-xl border border-border/70 p-4">
      <p className="font-body text-[10px] uppercase tracking-widest text-muted-foreground">{label}</p>
      <p className={cn("font-display tabular-nums leading-none mt-2", small ? "text-[18px]" : "text-[28px]")}>
        {value}
      </p>
    </div>
  );
}

function FieldLabel({ children }: { children: React.ReactNode }) {
  return (
    <label className="font-body text-[10px] uppercase tracking-widest text-muted-foreground block mb-1.5">
      {children}
    </label>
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

export default SeekerDashboard;
