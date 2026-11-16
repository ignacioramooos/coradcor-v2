import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowLeft, Wind } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { EchoButton } from "@/components/echo/EchoButton";
import { EchoLogo } from "@/components/echo/EchoLogo";
import {
  completeDecompression,
  loadCompassionState,
  needsFatigueBreak,
  type CompassionFatigueState,
} from "@/lib/compassion-fatigue";

interface WaitingSession {
  id: string;
  title: string;
  topic: string;
  opening_message: string | null;
  topics: string[] | null;
  requested_language: string | null;
  created_at: string;
}

const ListenQueue = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [sessions, setSessions] = useState<WaitingSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [picking, setPicking] = useState<string | null>(null);
  const [claimError, setClaimError] = useState("");
  const [now, setNow] = useState(Date.now());
  const [userId, setUserId] = useState<string | null>(null);
  const [fatigueState, setFatigueState] = useState<CompassionFatigueState | null>(null);

  const loadSessions = useCallback(async () => {
    const db = supabase as any;
    const { data } = await db
      .from("chat_requests")
      .select("id, title, topic, opening_message, topics, requested_language, created_at")
      .eq("status", "pending")
      .order("created_at", { ascending: true });

    if (data) setSessions(data as WaitingSession[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    // Auth guard: must be authenticated listener with badge
    const check = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { navigate("/login"); return; }

      const { data: profile } = await supabase
        .from("listener_profiles")
        .select("id")
        .eq("user_id", user.id)
        .maybeSingle();

      if (!profile) { navigate("/login", { replace: true }); return; }

      const { data: progress } = await supabase
        .from("formation_progress")
        .select("bot_passed")
        .eq("user_id", user.id)
        .maybeSingle();

      if (!progress?.bot_passed) { navigate("/dashboard/listener"); return; }

      setUserId(user.id);
      setFatigueState(loadCompassionState(user.id));
      loadSessions();
    };
    check();

    const channel = supabase
      .channel("waiting-sessions", { config: { private: true } })
      .on("postgres_changes", { event: "*", schema: "public", table: "chat_requests" }, () => loadSessions())
      .subscribe();

    const timer = setInterval(() => setNow(Date.now()), 1000);

    return () => {
      supabase.removeChannel(channel);
      clearInterval(timer);
    };
  }, [navigate, loadSessions]);

  const handlePickUp = async (sessionId: string) => {
    setPicking(sessionId);
    setClaimError("");
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { navigate("/login"); return; }

    const db = supabase as any;
    const { data, error } = await db.rpc("accept_chat_request", {
      request_id: sessionId,
    });

    if (error || !data) {
      console.error("Failed to claim session:", error);
      setClaimError("That request was just picked up or is no longer available.");
      setPicking(null);
      loadSessions();
      return;
    }
    navigate(`/chat/${data}`);
  };

  const getWaitTime = (createdAt: string) => {
    const diff = Math.max(0, Math.floor((now - new Date(createdAt).getTime()) / 1000));
    const mins = Math.floor(diff / 60);
    const secs = diff % 60;
    return `${mins}m ${String(secs).padStart(2, "0")}s`;
  };

  const getWaitSeconds = (createdAt: string) =>
    Math.floor((now - new Date(createdAt).getTime()) / 1000);

  const getPriorityClasses = (createdAt: string) => {
    const secs = getWaitSeconds(createdAt);
    if (secs > 900) return "border-primary/70 shadow-md ring-1 ring-primary/20";
    if (secs > 300) return "border-primary/40 shadow-sm";
    return "border-border shadow-sm";
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <header className="sticky top-0 z-30 border-b border-border/70 bg-background/90 backdrop-blur">
        <div className="mx-auto flex w-full max-w-[720px] items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <EchoLogo />
            <button
              type="button"
              onClick={() => navigate("/dashboard/listener")}
              className="font-body text-[11px] inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground echo-fade bg-transparent border-none cursor-pointer p-0"
            >
              <ArrowLeft className="h-3 w-3" />
              <span>dashboard</span>
            </button>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate("/dashboard/letters")}
              className="rounded-full border border-border/70 bg-card/70 px-3 py-1 font-body text-[10px] text-foreground hover:border-primary/40 echo-fade"
            >
              Bottle Letters Queue →
            </button>
            <span className="font-body text-[10px] uppercase tracking-[0.22em] text-muted-foreground">
              {t("queue.title")}
            </span>
          </div>
        </div>
      </header>

      <div className="flex-1 px-4 py-8 sm:px-6 mx-auto w-full max-w-[720px]">
        <h1 className="font-display italic text-[32px] sm:text-[36px] leading-tight text-foreground">
          {t("queue.heading")}
        </h1>

        {!loading && sessions.length > 0 && (
          <p className="font-body text-[12px] text-muted-foreground mt-2 inline-flex items-center gap-2">
            <span className="echo-pulse-dot inline-block h-2 w-2 rounded-full bg-primary" aria-hidden="true" />
            <span>
              {sessions.length} {sessions.length === 1 ? "person" : "people"} waiting. Earliest at the top.
            </span>
          </p>
        )}

        {claimError && (
          <div className="mt-4 rounded-xl border border-border bg-card/70 px-4 py-2.5">
            <p className="font-body text-[12px] text-foreground">{claimError}</p>
          </div>
        )}

        {fatigueState && needsFatigueBreak(fatigueState) && (
          <div
            role="status"
            className="mt-4 rounded-2xl border border-primary/40 bg-primary/[0.06] p-4 flex flex-wrap items-center justify-between gap-3"
          >
            <div className="flex items-start gap-2.5">
              <Wind className="h-4 w-4 text-primary shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="font-body text-[12px] font-medium text-foreground">
                  Compassion Fatigue Guard ({fatigueState.consecutiveHeavyChats}/3 heavy chats)
                </p>
                <p className="font-body text-[11px] text-muted-foreground mt-0.5">
                  You&apos;ve held space for 3+ consecutive heavy chats. Consider a 2-minute grounding break before accepting another live room.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <EchoButton
                size="sm"
                variant="outline"
                onClick={() => navigate("/dashboard/listener")}
                className="rounded-full"
              >
                Open Care Break
              </EchoButton>
              {userId && (
                <EchoButton
                  size="sm"
                  variant="ghost"
                  onClick={() => setFatigueState(completeDecompression(userId))}
                  className="rounded-full text-muted-foreground"
                >
                  I feel rested
                </EchoButton>
              )}
            </div>
          </div>
        )}

        <div className="mt-6 flex flex-col gap-3">
          {loading && (
            <div className="flex flex-col gap-3">
              {[0, 1].map((i) => (
                <div
                  key={i}
                  className="echo-paper rounded-2xl border border-border/60 p-5 echo-shimmer"
                >
                  <div className="h-3 w-24 rounded-full bg-muted mb-3" />
                  <div className="h-4 w-2/3 rounded-full bg-muted/70" />
                </div>
              ))}
            </div>
          )}

          {!loading && sessions.length === 0 && (
            <div className="echo-paper rounded-2xl border border-border/70 p-6 sm:p-8 text-center echo-rise">
              <p className="font-body text-[13px] text-muted-foreground">
                {t("queue.noOneWaiting")}
              </p>
            </div>
          )}

          {sessions.map((s, i) => (
            <div
              key={s.id}
              style={{ "--stagger": `${i * 45}ms` } as React.CSSProperties}
              className={`${getPriorityClasses(s.created_at)} echo-paper echo-rise border rounded-2xl hover:bg-card transition-colors p-4 sm:p-5 flex items-center justify-between gap-3`}
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1.5">
                  <span className="font-body text-[10px] uppercase tracking-[0.18em] bg-primary/10 text-primary rounded-full px-2.5 py-0.5 inline-block tabular-nums">
                    Waiting {getWaitTime(s.created_at)}
                  </span>
                </div>
                <p className="font-body text-[14px] text-foreground truncate font-medium">{s.title}</p>
                <p className="font-body text-[10px] uppercase tracking-[0.14em] text-muted-foreground truncate mt-0.5">
                  {(s.topics && s.topics.length > 0 ? s.topics.join(" · ") : "General")}
                  {s.requested_language ? ` · ${s.requested_language}` : ""}
                </p>
                <p className="font-body text-[12px] text-muted-foreground truncate mt-1.5">
                  {s.opening_message || s.topic}
                </p>
              </div>
              <EchoButton
                type="button"
                variant="solid"
                size="sm"
                onClick={() => handlePickUp(s.id)}
                disabled={picking === s.id}
                className={`rounded-full px-4 ${picking === s.id ? "opacity-40" : ""}`}
              >
                {picking === s.id ? "Joining…" : "Accept"}
              </EchoButton>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default ListenQueue;
