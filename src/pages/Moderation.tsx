import { useState, useEffect, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { supabase } from "@/integrations/supabase/client";
import { EchoLogo } from "@/components/echo/EchoLogo";
import { EchoButton } from "@/components/echo/EchoButton";

/* ── Types ── */

interface FlaggedSession {
  id: string;
  created_at: string;
  topic_snippet: string | null;
  seeker_id: string;
  status?: string | null;
  flagged?: boolean | null;
  flag_reason?: string | null;
}

interface Message {
  id: string;
  sender_id: string;
  content: string;
  sent_at: string;
  flagged: boolean;
}

interface ListenerOverview {
  user_id: string;
  username: string | null;
  totalSessions: number;
  flaggedSessions: number;
  evaluationFlags: number;
}

interface ListenerProfile {
  user_id: string;
  username: string | null;
  bio: string | null;
  created_at: string | null;
  formationScore: number | null;
  badgeDate: string | null;
  sessionCount: number;
  evalFlags: string[];
}

const EVAL_FLAGS = [
  "Ghost chatting (listener went silent)",
  "Improper blocking",
  "Requesting/sharing contact info",
  "Inappropriate content (sexual, harassment)",
  "Advice-giving (violation of listener protocol)",
  "Crisis mishandling",
  "No issues found",
];

/* ── Main Component ── */

const Moderation = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [loading, setLoading] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  const [activeSection, setActiveSection] = useState<"flagged" | "random" | "overview">("flagged");

  // Flagged sessions
  const [flaggedSessions, setFlaggedSessions] = useState<FlaggedSession[]>([]);
  const [flaggedLoading, setFlaggedLoading] = useState(false);

  // Transcript viewer
  const [viewingSessionId, setViewingSessionId] = useState<string | null>(null);
  const [transcript, setTranscript] = useState<Message[]>([]);
  const [transcriptLoading, setTranscriptLoading] = useState(false);

  // Random review
  const [randomSession, setRandomSession] = useState<FlaggedSession | null>(null);
  const [randomTranscript, setRandomTranscript] = useState<Message[]>([]);
  const [randomLoading, setRandomLoading] = useState(false);
  const [evalFlags, setEvalFlags] = useState<string[]>([]);
  const [evalNotes, setEvalNotes] = useState("");
  const [submittingEval, setSubmittingEval] = useState(false);
  const [evalSubmitted, setEvalSubmitted] = useState(false);
  const [evalError, setEvalError] = useState("");

  // Listener overview
  const [listeners, setListeners] = useState<ListenerOverview[]>([]);
  const [listenersLoading, setListenersLoading] = useState(false);
  const [listenerProfile, setListenerProfile] = useState<ListenerProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);

  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    const checkAuth = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { navigate("/login"); return; }
      setUserId(user.id);

      const { data: profile } = await (supabase as any)
        .from("listener_profiles")
        .select("role")
        .eq("user_id", user.id)
        .maybeSingle();

      if (!profile || !["moderator", "admin"].includes(profile.role)) {
        navigate("/dashboard");
        return;
      }

      setAuthorized(true);
      setLoading(false);
    };
    checkAuth();
  }, [navigate]);

  /* ── Flagged Sessions ── */

  const loadFlagged = useCallback(async () => {
    setFlaggedLoading(true);
    try {
      const { data: flaggedMsgSessions } = await supabase
        .from("messages")
        .select("session_id")
        .eq("flagged", true);

      const flaggedIds = new Set(
        (flaggedMsgSessions || [])
          .map((m: any) => m.session_id)
          .filter((id: unknown): id is string => typeof id === "string" && id.length > 0)
      );

      const { data: sessions } = await supabase
        .from("sessions")
        .select("id, created_at, topic_snippet, seeker_id, status, flagged, flag_reason")
        .in("status", ["active", "ended"])
        .order("created_at", { ascending: false })
        .limit(200);

      if (sessions) {
        const flagged = sessions.filter((s: any) => flaggedIds.has(s.id) || s.flagged === true);
        setFlaggedSessions(flagged as FlaggedSession[]);
      } else {
        setFlaggedSessions([]);
      }
    } finally {
      setFlaggedLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authorized) loadFlagged();
  }, [authorized, loadFlagged]);

  const openTranscript = async (sessionId: string) => {
    setViewingSessionId(sessionId);
    setTranscriptLoading(true);
    try {
      const { data } = await supabase
        .from("messages")
        .select("id, sender_id, content, sent_at, flagged")
        .eq("session_id", sessionId)
        .order("sent_at", { ascending: true });
      setTranscript((data || []) as Message[]);
    } finally {
      setTranscriptLoading(false);
    }
  };

  /* ── Random Review ── */

  const pullRandom = async () => {
    setRandomLoading(true);
    setEvalSubmitted(false);
    setEvalError("");
    setEvalFlags([]);
    setEvalNotes("");

    try {
      const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

      const { data: sessions } = await supabase
        .from("sessions")
        .select("id, created_at, topic_snippet, seeker_id, status")
        .eq("status", "ended")
        .gte("created_at", sevenDaysAgo)
        .limit(200);

      if (!sessions || sessions.length === 0) {
        setRandomSession(null);
        setRandomTranscript([]);
        return;
      }

      const picked = sessions[Math.floor(Math.random() * sessions.length)] as FlaggedSession;
      setRandomSession(picked);

      const { data: msgs } = await supabase
        .from("messages")
        .select("id, sender_id, content, sent_at, flagged")
        .eq("session_id", picked.id)
        .order("sent_at", { ascending: true });

      setRandomTranscript((msgs || []) as Message[]);
    } finally {
      setRandomLoading(false);
    }
  };

  const submitEvaluation = async () => {
    if (!randomSession || !userId || evalFlags.length === 0) return;
    setSubmittingEval(true);
    setEvalError("");

    try {
      const { error } = await supabase.from("evaluations").insert({
        session_id: randomSession.id,
        moderator_id: userId,
        flags_checked: evalFlags,
        notes: evalNotes || null,
      } as any);

      if (error) {
        setEvalError(error.message || "Could not submit evaluation.");
        return;
      }

      setEvalSubmitted(true);
    } finally {
      setSubmittingEval(false);
    }
  };

  /* ── Listener Overview ── */

  const loadListeners = useCallback(async () => {
    setListenersLoading(true);
    try {
      const { data: listenerProfiles } = await (supabase as any)
        .from("listener_profiles")
        .select("user_id, username")
        .eq("role", "listener");

      if (!listenerProfiles || listenerProfiles.length === 0) {
        setListeners([]);
        return;
      }

      const { data: allSessions } = await supabase
        .from("sessions")
        .select("id, listener_id, created_at, status, flagged")
        .in("status", ["active", "ended"])
        .not("listener_id", "is", null);

      const { data: flaggedMsgs } = await supabase
        .from("messages")
        .select("session_id")
        .eq("flagged", true);

      const { data: allEvals } = await supabase
        .from("evaluations")
        .select("session_id, flags_checked");

      const flaggedSessionIds = new Set(
        (flaggedMsgs || [])
          .map((m: any) => m.session_id)
          .filter((id: unknown): id is string => typeof id === "string" && id.length > 0)
      );

      (allSessions || []).forEach((s: any) => {
        if (s.flagged === true && s.id) {
          flaggedSessionIds.add(s.id);
        }
      });

      const sessionsByListener = new Map<string, string[]>();
      (allSessions || []).forEach((s: any) => {
        if (!s.listener_id) return;
        const arr = sessionsByListener.get(s.listener_id) || [];
        arr.push(s.id);
        sessionsByListener.set(s.listener_id, arr);
      });

      const evalsBySession = new Map<string, number>();
      (allEvals || []).forEach((e: any) => {
        const flags = (e.flags_checked || []).filter((f: string) => f !== "No issues found");
        const current = evalsBySession.get(e.session_id) || 0;
        evalsBySession.set(e.session_id, current + flags.length);
      });

      const overview: ListenerOverview[] = listenerProfiles.map((p: any) => {
        const sessionIds = sessionsByListener.get(p.user_id) || [];
        const flaggedCount = sessionIds.filter((id) => flaggedSessionIds.has(id)).length;
        const evalFlagCount = sessionIds.reduce((sum, id) => sum + (evalsBySession.get(id) || 0), 0);

        return {
          user_id: p.user_id,
          username: p.username,
          totalSessions: sessionIds.length,
          flaggedSessions: flaggedCount,
          evaluationFlags: evalFlagCount,
        };
      });

      overview.sort((a, b) => b.flaggedSessions + b.evaluationFlags - (a.flaggedSessions + a.evaluationFlags));
      setListeners(overview);
    } finally {
      setListenersLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authorized && activeSection === "overview") loadListeners();
  }, [authorized, activeSection, loadListeners]);

  /* ── Listener Profile View ── */

  const viewListenerProfile = async (listenerId: string) => {
    setProfileLoading(true);
    try {
      const [{ data: profile }, { data: formation }, { data: sessions }] = await Promise.all([
        (supabase as any)
          .from("listener_profiles")
          .select("user_id, username, bio, created_at")
          .eq("user_id", listenerId)
          .maybeSingle(),
        supabase
          .from("formation_progress")
          .select("current_score, badge_earned_at")
          .eq("user_id", listenerId)
          .maybeSingle(),
        supabase
          .from("sessions")
          .select("id")
          .eq("listener_id", listenerId)
          .in("status", ["active", "ended"]),
      ]);

      const sessionIds = (sessions || []).map((s: any) => s.id);

      let allFlags: string[] = [];
      if (sessionIds.length > 0) {
        const { data: evals } = await supabase
          .from("evaluations")
          .select("flags_checked")
          .in("session_id", sessionIds);

        allFlags = (evals || []).flatMap((e: any) =>
          (e.flags_checked || []).filter((f: string) => f !== "No issues found")
        );
      }

      setListenerProfile({
        user_id: profile?.user_id || listenerId,
        username: profile?.username || null,
        bio: profile?.bio || null,
        created_at: profile?.created_at || null,
        formationScore: formation?.current_score ?? null,
        badgeDate: formation?.badge_earned_at || null,
        sessionCount: sessionIds.length,
        evalFlags: allFlags,
      });
    } finally {
      setProfileLoading(false);
    }
  };

  /* ── Render ── */

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="font-body text-[13px] text-muted-foreground">{t("common.loading")}</p>
      </div>
    );
  }

  if (!authorized) return null;

  const formatDate = (ts: string) =>
    new Date(ts).toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" });

  const truncateId = (id: string) => id.slice(0, 8).toUpperCase();

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-border/70 bg-background/90 backdrop-blur">
        <div className="mx-auto w-full max-w-echo px-4 py-3 sm:px-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <EchoLogo />
            <Link
              to="/dashboard/listener"
              className="font-body text-[11px] inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground echo-fade"
            >
              <span>← dashboard</span>
            </Link>
          </div>
          <span className="font-body text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
            Moderation Panel
          </span>
        </div>
      </header>

      {/* Section Tabs */}
      <div className="border-b border-border/70 bg-card/40">
        <div className="mx-auto w-full max-w-echo px-4 sm:px-6 flex flex-wrap gap-2 py-2.5">
          {(["flagged", "random", "overview"] as const).map((sec) => (
            <button
              key={sec}
              type="button"
              onClick={() => {
                setActiveSection(sec);
                setViewingSessionId(null);
                setListenerProfile(null);
              }}
              className={`rounded-full border px-3.5 py-1.5 font-body text-[11px] uppercase tracking-wider echo-fade whitespace-nowrap ${
                activeSection === sec
                  ? "bg-primary text-primary-foreground border-primary"
                  : "border-border/70 bg-card/70 text-muted-foreground hover:text-foreground"
              }`}
            >
              {sec === "flagged" ? "Flagged Sessions" : sec === "random" ? "Random Review" : "Listener Overview"}
            </button>
          ))}
        </div>
      </div>

      <main className="flex-1 mx-auto w-full max-w-echo px-4 py-6 sm:px-6">
        {/* ── Flagged Sessions ── */}
        {activeSection === "flagged" && !viewingSessionId && (
          <section className="echo-rise">
            <div className="flex items-center justify-between gap-3 mb-4">
              <h2 className="font-display italic text-[28px] sm:text-[32px] leading-tight">
                Flagged Sessions
              </h2>
              <EchoButton variant="outline" size="sm" onClick={loadFlagged} disabled={flaggedLoading}>
                {flaggedLoading ? t("common.loading") : "Refresh"}
              </EchoButton>
            </div>
            {flaggedLoading ? (
              <div className="echo-paper rounded-[var(--radius)] border border-border/70 p-6">
                <p className="font-body text-[13px] text-muted-foreground">{t("common.loading")}</p>
              </div>
            ) : flaggedSessions.length === 0 ? (
              <div className="echo-paper rounded-[var(--radius)] border border-border/70 p-6">
                <p className="font-body text-[13px] text-muted-foreground">No flagged sessions found.</p>
              </div>
            ) : (
              <div className="echo-paper rounded-[var(--radius)] border border-border/70 overflow-x-auto">
                <table className="w-full min-w-[520px]">
                  <thead>
                    <tr className="border-b border-border/70 bg-secondary/40">
                      {["Session ID", "Status", "Flag Reason", "Date", "Review"].map((h) => (
                        <th key={h} className="font-body text-[10px] uppercase tracking-widest text-muted-foreground text-left py-2.5 px-4">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {flaggedSessions.map((s) => (
                      <tr key={s.id} className="border-b border-border/50 last:border-b-0">
                        <td className="font-body text-[12px] text-foreground py-2.5 px-4 tabular-nums">
                          {truncateId(s.id)}
                        </td>
                        <td className="font-body text-[11px] py-2.5 px-4">
                          <span
                            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] uppercase tracking-wider border ${
                              s.status === "active"
                                ? "border-primary/40 bg-primary/10 text-primary"
                                : "border-border/70 bg-secondary/60 text-muted-foreground"
                            }`}
                          >
                            {s.status || "ended"}
                          </span>
                        </td>
                        <td className="font-body text-[12px] text-muted-foreground py-2.5 px-4">
                          {s.flag_reason || "Message flagged"}
                        </td>
                        <td className="font-body text-[12px] text-muted-foreground py-2.5 px-4">
                          {formatDate(s.created_at)}
                        </td>
                        <td className="py-2.5 px-4">
                          <EchoButton variant="outline" size="sm" onClick={() => openTranscript(s.id)}>
                            Review
                          </EchoButton>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {/* ── Transcript Viewer (Flagged) ── */}
        {activeSection === "flagged" && viewingSessionId && (
          <section className="echo-rise">
            <button
              type="button"
              onClick={() => setViewingSessionId(null)}
              className="font-body text-[11px] text-muted-foreground hover:text-foreground underline echo-fade mb-4 block"
            >
              ← Back to flagged sessions
            </button>
            <h2 className="font-display italic text-[26px] leading-tight mb-3">
              Transcript — {truncateId(viewingSessionId)}
            </h2>
            {transcriptLoading ? (
              <div className="echo-paper rounded-[var(--radius)] border border-border/70 p-6">
                <p className="font-body text-[13px] text-muted-foreground">{t("common.loading")}</p>
              </div>
            ) : transcript.length === 0 ? (
              <div className="echo-paper rounded-[var(--radius)] border border-border/70 p-6">
                <p className="font-body text-[13px] text-muted-foreground">No messages in this session.</p>
              </div>
            ) : (
              <div
                className="echo-paper rounded-[var(--radius)] border border-border/70 p-4 sm:p-5 max-h-[500px] overflow-y-auto flex flex-col gap-3"
                style={{ overscrollBehavior: "contain" }}
              >
                {transcript.map((msg) => (
                  <div
                    key={msg.id}
                    className={`rounded-[10px] p-2.5 ${
                      msg.flagged
                        ? "border-l-2 border-destructive bg-destructive/5 pl-3"
                        : "border border-border/40 bg-background/60"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-body text-[10px] uppercase tracking-widest text-muted-foreground tabular-nums">
                        {truncateId(msg.sender_id)}
                      </span>
                      <span className="font-body text-[10px] text-muted-foreground tabular-nums">
                        {new Date(msg.sent_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </span>
                      {msg.flagged && (
                        <span className="rounded-full bg-destructive text-destructive-foreground font-body text-[10px] px-2 py-0.5 uppercase tracking-wider">
                          FLAGGED
                        </span>
                      )}
                    </div>
                    <p className="font-body text-[13px] text-foreground mt-1">{msg.content}</p>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* ── Random Review ── */}
        {activeSection === "random" && (
          <section className="echo-rise">
            <h2 className="font-display italic text-[28px] sm:text-[32px] leading-tight mb-4">
              Random Session Review
            </h2>

            {!randomSession && (
              <div className="echo-paper rounded-[var(--radius)] border border-border/70 p-6">
                <p className="font-body text-[13px] text-muted-foreground mb-4">
                  Pull a completed session from the past 7 days for quality review.
                </p>
                <EchoButton variant="solid" size="md" onClick={pullRandom} disabled={randomLoading}>
                  {randomLoading ? "Pulling..." : "Pull Random Session for Review"}
                </EchoButton>
              </div>
            )}

            {randomSession && (
              <div className="flex flex-col gap-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="font-body text-[12px] text-muted-foreground">
                    Session: {truncateId(randomSession.id)} · {formatDate(randomSession.created_at)}
                  </span>
                  <EchoButton variant="outline" size="sm" onClick={pullRandom}>
                    Pull Another
                  </EchoButton>
                </div>

                {/* Transcript */}
                <div
                  className="echo-paper rounded-[var(--radius)] border border-border/70 p-4 sm:p-5 max-h-[400px] overflow-y-auto flex flex-col gap-2.5"
                  style={{ overscrollBehavior: "contain" }}
                >
                  {randomTranscript.length === 0 ? (
                    <p className="font-body text-[13px] text-muted-foreground">No messages.</p>
                  ) : (
                    randomTranscript.map((msg) => (
                      <div key={msg.id} className="rounded-[10px] border border-border/40 bg-background/60 p-2.5">
                        <div className="flex items-center gap-2">
                          <span className="font-body text-[10px] uppercase tracking-widest text-muted-foreground tabular-nums">
                            {truncateId(msg.sender_id)}
                          </span>
                          <span className="font-body text-[10px] text-muted-foreground tabular-nums">
                            {new Date(msg.sent_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                          </span>
                        </div>
                        <p className="font-body text-[13px] text-foreground mt-1">{msg.content}</p>
                      </div>
                    ))
                  )}
                </div>

                {/* Evaluation Form */}
                {!evalSubmitted ? (
                  <div className="echo-paper rounded-[var(--radius)] border border-border/70 p-5 sm:p-6">
                    <h3 className="font-display italic text-[22px] leading-tight mb-3">Evaluation</h3>
                    <div className="flex flex-col gap-2">
                      {EVAL_FLAGS.map((flag) => (
                        <label key={flag} className="flex items-start gap-2.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={evalFlags.includes(flag)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setEvalFlags([...evalFlags, flag]);
                              } else {
                                setEvalFlags(evalFlags.filter((f) => f !== flag));
                              }
                            }}
                            className="mt-[3px] accent-primary"
                          />
                          <span className="font-body text-[12px] text-foreground">{flag}</span>
                        </label>
                      ))}
                    </div>

                    <textarea
                      value={evalNotes}
                      onChange={(e) => setEvalNotes(e.target.value)}
                      placeholder="Additional notes (optional)..."
                      className="w-full rounded-[10px] border border-border/70 bg-background/70 px-3 py-2 font-body text-[13px] text-foreground placeholder:text-muted-foreground outline-none resize-none mt-4 focus:border-ring focus:ring-2 focus:ring-ring/20"
                      rows={3}
                    />

                    {evalError && (
                      <p role="alert" className="font-body text-[11px] text-destructive mt-3">
                        ⚠ {evalError}
                      </p>
                    )}

                    <div className="mt-4">
                      <EchoButton
                        variant="solid"
                        size="md"
                        onClick={submitEvaluation}
                        disabled={evalFlags.length === 0 || submittingEval}
                        className={evalFlags.length === 0 ? "opacity-40 cursor-not-allowed" : ""}
                      >
                        {submittingEval ? "Submitting..." : "Submit Evaluation"}
                      </EchoButton>
                    </div>
                  </div>
                ) : (
                  <div className="echo-paper rounded-[var(--radius)] border border-border/70 p-5">
                    <p className="font-body text-[13px] text-foreground">
                      ● Evaluation submitted. Thank you.
                    </p>
                  </div>
                )}
              </div>
            )}
          </section>
        )}

        {/* ── Listener Overview ── */}
        {activeSection === "overview" && !listenerProfile && (
          <section className="echo-rise">
            <h2 className="font-display italic text-[28px] sm:text-[32px] leading-tight mb-4">
              Listener Quality Overview
            </h2>
            {listenersLoading ? (
              <div className="echo-paper rounded-[var(--radius)] border border-border/70 p-6">
                <p className="font-body text-[13px] text-muted-foreground">{t("common.loading")}</p>
              </div>
            ) : listeners.length === 0 ? (
              <div className="echo-paper rounded-[var(--radius)] border border-border/70 p-6">
                <p className="font-body text-[13px] text-muted-foreground">No listeners found.</p>
              </div>
            ) : (
              <div className="echo-paper rounded-[var(--radius)] border border-border/70 overflow-x-auto">
                <table className="w-full min-w-[520px]">
                  <thead>
                    <tr className="border-b border-border/70 bg-secondary/40">
                      {["Listener", "Total Sessions", "Flagged", "Eval Flags", ""].map((h, idx) => (
                        <th key={idx} className="font-body text-[10px] uppercase tracking-widest text-muted-foreground text-left py-2.5 px-4">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {listeners.map((l) => (
                      <tr key={l.user_id} className="border-b border-border/50 last:border-b-0">
                        <td className="font-body text-[12px] text-foreground py-2.5 px-4">
                          {l.username || truncateId(l.user_id)}
                        </td>
                        <td className="font-body text-[12px] text-muted-foreground py-2.5 px-4 tabular-nums">
                          {l.totalSessions}
                        </td>
                        <td className="font-body text-[12px] text-muted-foreground py-2.5 px-4 tabular-nums">
                          {l.flaggedSessions}
                        </td>
                        <td className="font-body text-[12px] text-muted-foreground py-2.5 px-4 tabular-nums">
                          {l.evaluationFlags}
                        </td>
                        <td className="py-2.5 px-4">
                          <EchoButton variant="outline" size="sm" onClick={() => viewListenerProfile(l.user_id)}>
                            View Profile
                          </EchoButton>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {/* ── Listener Profile ── */}
        {activeSection === "overview" && listenerProfile && (
          <section className="echo-rise">
            <button
              type="button"
              onClick={() => setListenerProfile(null)}
              className="font-body text-[11px] text-muted-foreground hover:text-foreground underline echo-fade mb-4 block"
            >
              ← Back to overview
            </button>
            <h2 className="font-display italic text-[28px] sm:text-[32px] leading-tight mb-3">
              {listenerProfile.username || truncateId(listenerProfile.user_id)}
            </h2>

            {profileLoading ? (
              <div className="echo-paper rounded-[var(--radius)] border border-border/70 p-6">
                <p className="font-body text-[13px] text-muted-foreground">{t("common.loading")}</p>
              </div>
            ) : (
              <div className="flex flex-col gap-3 mt-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="echo-paper rounded-[var(--radius)] border border-border/70 p-4">
                    <span className="font-body text-[10px] uppercase tracking-widest text-muted-foreground">Sessions</span>
                    <p className="font-display text-[28px] leading-none mt-1 tabular-nums">{listenerProfile.sessionCount}</p>
                  </div>
                  <div className="echo-paper rounded-[var(--radius)] border border-border/70 p-4">
                    <span className="font-body text-[10px] uppercase tracking-widest text-muted-foreground">Formation Score</span>
                    <p className="font-display text-[28px] leading-none mt-1 tabular-nums">
                      {listenerProfile.formationScore ?? "—"}
                    </p>
                  </div>
                </div>

                {listenerProfile.badgeDate && (
                  <p className="font-body text-[12px] text-muted-foreground">
                    ● Certified: {formatDate(listenerProfile.badgeDate)}
                  </p>
                )}

                {listenerProfile.bio && (
                  <div className="echo-paper rounded-[var(--radius)] border border-border/70 p-4">
                    <span className="font-body text-[10px] uppercase tracking-widest text-muted-foreground">Bio</span>
                    <p className="font-body text-[13px] text-foreground mt-1">{listenerProfile.bio}</p>
                  </div>
                )}

                {listenerProfile.evalFlags.length > 0 && (
                  <div className="echo-paper rounded-[var(--radius)] border border-border/70 p-4">
                    <span className="font-body text-[10px] uppercase tracking-widest text-muted-foreground">Evaluation Flags Received</span>
                    <ul className="mt-1.5 flex flex-col gap-1">
                      {listenerProfile.evalFlags.map((f, i) => (
                        <li key={i} className="font-body text-[12px] text-foreground">— {f}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <p className="font-body text-[11px] text-muted-foreground mt-2">
                  Administrative actions are handled outside this console.
                </p>
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
};

export default Moderation;
