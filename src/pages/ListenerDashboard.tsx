import { useState, useEffect, useMemo } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { supabase } from "@/integrations/supabase/client";
import { EchoLogo } from "@/components/echo/EchoLogo";
import { EchoButton } from "@/components/echo/EchoButton";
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

interface FormationStep {
  steps_completed: string[];
  current_score: number | null;
}

const TOTAL_FORMATION_STEPS = 9;

const ListenerDashboard = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const db = supabase as any;

  const [email, setEmail] = useState("");
  const [userId, setUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [certified, setCertified] = useState(false);
  const [certifiedAt, setCertifiedAt] = useState<string | null>(null);
  const [waitingCount, setWaitingCount] = useState(0);
  const [formationProgress, setFormationProgress] = useState<FormationStep | null>(null);

  const [sessions, setSessions] = useState<FullSession[]>([]);
  const [ratings, setRatings] = useState<RatingRow[]>([]);

  const loadAll = async () => {
    setLoadError(null);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { navigate("/login"); return; }

    const { data: profile, error: profileError } = await supabase
      .from("listener_profiles")
      .select("id")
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

    setUserId(user.id);
    setEmail(user.email ?? "");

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
    if (progress?.bot_passed) {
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

  const { thisWeek, lastWeek, weekDiff, positivePercent, relevantRatings, ratingMap } = useMemo(() => {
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
    };
  }, [sessions, ratings]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background text-foreground">
        <Header role="LISTENER" email="" onLogout={() => {}} />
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

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <Header role="LISTENER" email={email} onLogout={handleLogout} />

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
          <section className="flex flex-col gap-1">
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

          {/* Certification banner */}
          {!certified && (
            <div className="rounded-2xl border border-primary/30 bg-primary/5 px-5 py-4 flex items-center justify-between gap-4 flex-wrap">
              <div>
                <p className="font-display text-[20px] leading-tight">Complete your formation</p>
                <p className="font-body text-[12px] text-muted-foreground mt-0.5">
                  {stepsDone}/{TOTAL_FORMATION_STEPS} steps completed.
                </p>
              </div>
              <Link to="/formation">
                <EchoButton variant="solid" size="md">Continue formation →</EchoButton>
              </Link>
            </div>
          )}

          {/* Stats */}
          <section className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <StatCard
              label="This week"
              value={thisWeek}
              sub={`vs ${lastWeek} last week ${weekDiff > 0 ? "↑" : weekDiff < 0 ? "↓" : "—"}`}
            />
            <StatCard label="Total supported" value={sessions.length} />
            <StatCard label="Avg duration" value="—" />
            <StatCard
              label="Positive ratings"
              value={relevantRatings.length > 0 ? `${positivePercent}%` : "—"}
            />
          </section>

          <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
            {/* Listen CTA */}
            <section className="rounded-2xl border border-border bg-card/60 p-5 shadow-sm flex flex-col gap-3">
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
                  "font-body text-[10px] uppercase tracking-widest rounded-full px-2 py-0.5 border",
                  waitingCount > 0
                    ? "border-primary/40 bg-primary/10 text-primary"
                    : "border-border bg-muted text-muted-foreground"
                )}>
                  live
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-3 mt-1">
                <Link to="/listen">
                  <EchoButton variant="solid" size="md" disabled={!certified}>
                    {t("dashboard.openQueue")}
                  </EchoButton>
                </Link>
                <Link to="/dashboard/breathe">
                  <EchoButton variant="ghost" size="md">Take a minute first</EchoButton>
                </Link>
              </div>
            </section>

            {/* Shared features */}
            <section className="rounded-2xl border border-border bg-card/60 p-5 shadow-sm">
              <h2 className="font-display text-[22px] leading-tight mb-3">Your space</h2>
              <SharedFeatureNav />
            </section>
          </div>

          {/* Formation progress */}
          {!certified && formationProgress && (
            <section className="rounded-2xl border border-border bg-card/60 p-5 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-display text-[22px] leading-tight">Formation progress</h2>
                <span className="font-body text-[11px] text-muted-foreground">
                  {stepsDone}/{TOTAL_FORMATION_STEPS}
                </span>
              </div>
              <div className="h-2 rounded-full bg-muted overflow-hidden">
                <div
                  className="h-full bg-primary transition-all duration-500"
                  style={{ width: `${(stepsDone / TOTAL_FORMATION_STEPS) * 100}%` }}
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
                <Link to="/formation">
                  <EchoButton variant="outline" size="sm">Continue formation</EchoButton>
                </Link>
              </div>
            </section>
          )}

          {/* Recent sessions */}
          <section className="rounded-2xl border border-border bg-card/60 p-5 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-display text-[22px] leading-tight">Recent sessions</h2>
              <span className="font-body text-[11px] text-muted-foreground">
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

function Header({ role, email, onLogout }: { role: string; email: string; onLogout: () => void }) {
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
    <div className="rounded-xl border border-border bg-card/60 p-4 shadow-sm">
      <p className="font-body text-[10px] uppercase tracking-widest text-muted-foreground">{label}</p>
      <p className="font-display text-[28px] leading-none mt-2">{value}</p>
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
  return <div className={cn("rounded-xl bg-muted/60 animate-pulse", className)} />;
}

export default ListenerDashboard;
