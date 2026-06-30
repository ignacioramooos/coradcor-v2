import { useState, useEffect, useMemo } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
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

interface RatingRow {
  session_id: string;
  rating: number | null;
}

const MAX_FIRST_MESSAGE = 500;

const SeekerDashboard = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const db = supabase as any;

  const [userId, setUserId] = useState<string | null>(null);
  const [email, setEmail] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [sessions, setSessions] = useState<FullSession[]>([]);
  const [ratings, setRatings] = useState<RatingRow[]>([]);
  const [pendingRequest, setPendingRequest] = useState<{ id: string } | null>(null);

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

    const [sessRes, ratingRes, pendingRes] = await Promise.all([
      supabase
        .from("sessions")
        .select("id, created_at, status, timer_end_at, topic_snippet, seeker_id, listener_id")
        .eq("seeker_id", user.id)
        .eq("status", "ended")
        .order("created_at", { ascending: false })
        .limit(50),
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

  const toggleTopic = (topic: string) => {
    setSelectedTopics((prev) =>
      prev.includes(topic) ? prev.filter((x) => x !== topic) : [...prev, topic]
    );
  };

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
    { title: "Anxiety Guide", desc: "Understanding and managing anxiety in daily life." },
    { title: "Managing Stress", desc: "Simple techniques to reduce stress and find calm." },
    { title: "Understanding Depression", desc: "What depression looks like and where to find help." },
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-background text-foreground">
        <DashboardHeader role="SEEKER" email="" onLogout={() => {}} />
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
      <DashboardHeader role="SEEKER" email={email} onLogout={handleLogout} />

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
          <section className="flex flex-col gap-1">
            <p className="font-body text-[11px] uppercase tracking-widest text-muted-foreground">
              Welcome back
            </p>
            <h1 className="font-display text-[42px] sm:text-[48px] leading-[1.05]">
              How are you doing today?
            </h1>
          </section>

          {/* Quick stats */}
          <section className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <StatCard label="Sessions" value={stats.total} />
            <StatCard label="Avg rating" value={stats.avg} />
            <StatCard label="Listeners" value={stats.listeners} />
            <StatCard label="Last session" value={stats.last} small />
          </section>

          <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
            {/* New session card */}
            <section className="rounded-2xl border border-border bg-card/60 p-5 shadow-sm">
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
              <FieldLabel>What would you like to talk about?</FieldLabel>
              <div className="flex flex-wrap gap-1.5 max-h-[140px] overflow-y-auto pr-1">
                {allTopics.map((topic) => {
                  const active = selectedTopics.includes(topic);
                  return (
                    <button
                      key={topic}
                      type="button"
                      onClick={() => toggleTopic(topic)}
                      className={cn(
                        "font-body text-[11px] rounded-full border px-2.5 py-1 transition-colors duration-150",
                        active
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-background border-border text-foreground hover:bg-muted"
                      )}
                    >
                      {topic}
                    </button>
                  );
                })}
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
                          "font-body text-[11px] rounded-full border px-2.5 py-1 transition-colors duration-150",
                          active
                            ? "bg-foreground text-background border-foreground"
                            : "bg-background border-border text-foreground hover:bg-muted"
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
                <div className="relative">
                  <textarea
                    value={firstMessage}
                    onChange={(e) => {
                      if (e.target.value.length <= MAX_FIRST_MESSAGE) setFirstMessage(e.target.value);
                    }}
                    placeholder="Start here. Your first message will be shown to a Listener who chooses to accept your session."
                    className="w-full rounded-xl border border-border bg-background px-3 py-3 font-body text-[13px] text-foreground placeholder:text-muted-foreground placeholder:italic outline-none resize-none focus:border-primary/60 focus:ring-2 focus:ring-ring/20 transition"
                    rows={4}
                  />
                  <span className="absolute bottom-2 right-3 font-body text-[10px] text-muted-foreground">
                    {firstMessage.length}/{MAX_FIRST_MESSAGE}
                  </span>
                </div>
              </div>

              <div className="mt-4 flex items-center gap-3">
                <EchoButton
                  variant="solid"
                  size="md"
                  onClick={handleCreateSession}
                  disabled={!canCreate || creating}
                >
                  {creating ? "Finding a Listener…" : pendingRequest ? "Request already pending" : "Find a Listener"}
                </EchoButton>
                <Link to="/aura">
                  <EchoButton variant="ghost" size="md">{t("dashboard.talkToAura")}</EchoButton>
                </Link>
              </div>
            </section>

            {/* Shared feature nav */}
            <section className="rounded-2xl border border-border bg-card/60 p-5 shadow-sm">
              <h2 className="font-display text-[22px] leading-tight mb-3">Your space</h2>
              <SharedFeatureNav />
            </section>
          </div>

          {/* Past sessions */}
          <section className="rounded-2xl border border-border bg-card/60 p-5 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display text-[22px] leading-tight">Past Sessions</h2>
              <span className="font-body text-[11px] text-muted-foreground">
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
          <section className="rounded-2xl border border-border bg-card/60 p-5 shadow-sm">
            <h2 className="font-display text-[22px] leading-tight mb-3">Helpful Resources</h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {resources.map((r) => (
                <div
                  key={r.title}
                  className="rounded-xl border border-border bg-background/60 p-4 flex flex-col justify-between min-h-[110px] hover:bg-muted/50 transition-colors"
                >
                  <div>
                    <p className="font-display text-[18px] leading-tight">{r.title}</p>
                    <p className="font-body text-[12px] text-muted-foreground mt-1">{r.desc}</p>
                  </div>
                  <p className="font-body text-[11px] text-primary mt-3 underline cursor-pointer">Read →</p>
                </div>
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

function DashboardHeader({ role, email, onLogout }: { role: string; email: string; onLogout: () => void }) {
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
          <Link to="/settings">
            <EchoButton variant="outline" size="sm">{t("nav.settings")}</EchoButton>
          </Link>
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
    <div className="rounded-xl border border-border bg-card/60 p-4 shadow-sm">
      <p className="font-body text-[10px] uppercase tracking-widest text-muted-foreground">{label}</p>
      <p className={cn("font-display leading-none mt-2", small ? "text-[18px]" : "text-[28px]")}>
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
  return <div className={cn("rounded-xl bg-muted/60 animate-pulse", className)} />;
}

export default SeekerDashboard;
