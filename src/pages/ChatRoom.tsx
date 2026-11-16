import { useState, useEffect, useCallback, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useRealtimeMessages, useRealtimeSession, type Message } from "@/hooks/use-realtime-chat";
import { analyzeCrisisRisk } from "@/lib/crisis-detector";
import { moderateContent, applyStrike } from "@/lib/moderate";
import { CrisisBanner } from "@/components/echo/chat/CrisisBanner";
import { ClosureFlowBanner } from "@/components/echo/chat/ClosureFlowBanner";
import { SessionEndScreen } from "@/components/echo/chat/SessionEndScreen";
import { ChatHeader } from "@/components/echo/chat/ChatHeader";
import { ChatMessages } from "@/components/echo/chat/ChatMessages";
import { ChatInput } from "@/components/echo/chat/ChatInput";
import { ChatTimer } from "@/components/echo/chat/ChatTimer";
import { EchoAdvisor } from "@/components/echo/chat/EchoAdvisor";
import { CrisisInfoOverlay } from "@/components/echo/chat/CrisisInfoOverlay";
import { SharedJournalCard } from "@/components/echo/chat/SharedJournalCard";
import { toast } from "sonner";
import { EchoButton } from "@/components/echo/EchoButton";
import { useAppearance } from "@/hooks/use-appearance";

const GRACEFUL_EXIT_MSG =
  "I've valued our 10 minutes, but I need to step away to recharge now. You did great sharing today.";

const ChatRoom = () => {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();
  const { session, loading: sessionLoading } = useRealtimeSession(sessionId);
  const { messages, loading: messagesLoading, appendMessage } = useRealtimeMessages(sessionId);

  const [userId, setUserId] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [showCrisisBanner, setShowCrisisBanner] = useState(false);
  const [isFocusMode, setIsFocusMode] = useState(false);
  const [kicked, setKicked] = useState(false);
  const [showCrisisInfo, setShowCrisisInfo] = useState(false);
  const [showSharedCard, setShowSharedCard] = useState(true);
  const [locallyFlaggedIds, setLocallyFlaggedIds] = useState<Set<string>>(() => new Set());
  const [inClosureWindow, setInClosureWindow] = useState(false);
  const [manualClosureOpen, setManualClosureOpen] = useState(false);
  const [closureDismissed, setClosureDismissed] = useState(false);
  const [isOffline, setIsOffline] = useState(
    () => typeof navigator !== "undefined" && navigator.onLine === false
  );
  const [crisisEngineLabel, setCrisisEngineLabel] = useState("Edge Safety Interceptor · Offline-Ready");

  const isSeeker = session?.seeker_id === userId;
  const isListener = session?.listener_id === userId;
  const { bgUrl, bgIntensity } = useAppearance();

  useEffect(() => {
    const onOffline = () => setIsOffline(true);
    const onOnline = () => setIsOffline(false);
    window.addEventListener("offline", onOffline);
    window.addEventListener("online", onOnline);
    return () => {
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("online", onOnline);
    };
  }, []);

  useEffect(() => {
    const getUser = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        navigate("/login");
        return;
      }
      setUserId(user.id);
    };
    getUser();
  }, [navigate]);

  // Start timer when session becomes active. Only the listener sets it,
  // so the two participants don't race on writing timer_end_at.
  useEffect(() => {
    if (!session || !sessionId || !userId) return;
    if (session.status === "active" && !session.timer_end_at && session.listener_id === userId) {
      const endAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();
      (async () => {
        try {
          // Only write if still null - defensive race guard.
          const { error } = await supabase
            .from("sessions")
            .update({ timer_end_at: endAt })
            .eq("id", sessionId)
            .is("timer_end_at", null);
          if (error) {
            console.error("Failed to start timer:", error);
            toast.error("Failed to start session timer");
          }
        } catch (err) {
          console.error("Error starting timer:", err);
          toast.error("Failed to start session timer");
        }
      })();
    }
  }, [session, sessionId, userId]);

  // Clean up any legacy opening-message hint. The accept_chat_request RPC
  // inserts the opening message server-side, so the client must NOT re-insert.
  useEffect(() => {
    if (sessionId) sessionStorage.removeItem(`echo-opening-${sessionId}`);
  }, [sessionId]);

  // Offline/Edge WebAssembly + Regex crisis detection (instant synchronous evaluation + session latch)
  const inputCrisisRisk = useMemo(() => analyzeCrisisRisk(input), [input]);

  useEffect(() => {
    if (inputCrisisRisk.flagged) {
      setShowCrisisBanner(true);
      setCrisisEngineLabel(
        inputCrisisRisk.offline || isOffline
          ? `Offline Edge Safety (${inputCrisisRisk.engine})`
          : `Edge Safety Interceptor (${inputCrisisRisk.engine})`
      );
    }
  }, [inputCrisisRisk, isOffline]);

  useEffect(() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      const risk = analyzeCrisisRisk(messages[i].content);
      if (risk.flagged) {
        setShowCrisisBanner(true);
        setCrisisEngineLabel(
          risk.offline || isOffline
            ? `Offline Edge Safety (${risk.engine})`
            : `Edge Safety Interceptor (${risk.engine})`
        );
        break;
      }
    }
  }, [messages, isOffline]);

  const handleSend = useCallback(async () => {
    if (!input.trim() || sending || !sessionId || !userId || kicked) return;
    const content = input.trim();
    setInput("");
    setSending(true);

    const modResult = await moderateContent(content, isSeeker ? "seeker" : "room");

    if (modResult.flagged) {
      if (modResult.action === "crisis_alert") {
        setShowCrisisBanner(true);
      } else if (modResult.action === "kick") {
        const strikeAction = applyStrike(userId);
        if (strikeAction === "warn_silent") {
          console.warn("Strike 1 for user", userId, modResult.triggeredCategories);
        } else if (strikeAction === "warn_visible") {
          toast.warning("Your message may violate community guidelines. Please be respectful.");
        } else if (strikeAction === "kick") {
          setKicked(true);
          try {
            await supabase.from("messages").insert({
              session_id: sessionId,
              sender_id: userId,
              content: "[System] A user was removed for violating community guidelines.",
              flagged: true,
            });
            await supabase.from("sessions").update({ status: "ended" as const }).eq("id", sessionId);
          } catch (err) {
            console.error("Error kicking user:", err);
          }
          setSending(false);
          return;
        }
      }
    }

    const isMessageFlagged = Boolean(modResult.flagged || analyzeCrisisRisk(content).flagged);

    try {
      const { data, error } = await supabase
        .from("messages")
        .insert({
          session_id: sessionId,
          sender_id: userId,
          content,
          flagged: isMessageFlagged,
        })
        .select("id, session_id, sender_id, content, sent_at, flagged")
        .single();
      if (error) {
        throw error;
      }
      if (data) {
        appendMessage(data as Message);
      }
    } catch (err) {
      console.error("Failed to send message:", err);
      toast.error("Failed to send message. Please try again.");
      setInput(content); // Restore message so user can retry
    } finally {
      setSending(false);
    }
  }, [input, sending, sessionId, userId, kicked, isSeeker, appendMessage]);

  const handleEndSession = async () => {
    if (!sessionId || !userId) return;
    if (isListener) {
      await supabase.from("messages").insert({
        session_id: sessionId,
        sender_id: userId,
        content: GRACEFUL_EXIT_MSG,
      });
    }
    await supabase.from("sessions").update({ status: "ended" as const }).eq("id", sessionId);
  };

  const handleTimeUp = useCallback(async () => {
    if (!sessionId) return;
    await supabase.from("sessions").update({ status: "ended" as const }).eq("id", sessionId);
  }, [sessionId]);

  const handleBlockUser = async () => {
    if (sessionId && userId) {
      await supabase.from("messages").insert({
        session_id: sessionId,
        sender_id: userId,
        content: "[Flagged] Participant blocked user and ended session.",
        flagged: true,
      });
      await supabase
        .from("sessions")
        .update({ flagged: true, flag_reason: "Participant blocked user" })
        .eq("id", sessionId);
    }
    toast.info("User blocked. Session flagged for review.");
    await handleEndSession();
  };

  const handleFlagSession = async (reason: string) => {
    if (!sessionId || !userId) return;

    const latestOtherMsg = [...messages]
      .reverse()
      .find(
        (m) =>
          m.sender_id &&
          m.sender_id !== userId &&
          !m.content.startsWith("[System]") &&
          !m.content.startsWith("[Flagged]")
      );

    let msgUpdateError: unknown = null;
    if (latestOtherMsg) {
      const { error } = await supabase
        .from("messages")
        .update({ flagged: true })
        .eq("id", latestOtherMsg.id);
      if (error) {
        msgUpdateError = error;
        console.error("Failed to mark message flagged:", error);
      } else {
        setLocallyFlaggedIds((prev) => {
          const next = new Set(prev);
          next.add(latestOtherMsg.id);
          return next;
        });
      }
    }

    const { error: sessionError } = await supabase
      .from("sessions")
      .update({ flagged: true, flag_reason: reason })
      .eq("id", sessionId);
    if (sessionError) {
      console.error("Failed to flag session:", sessionError);
    }

    await supabase.from("messages").insert({
      session_id: sessionId,
      sender_id: userId,
      content: `[Flagged] ${reason}`,
      flagged: true,
    });

    if (msgUpdateError && sessionError) {
      toast.error("We couldn't save that flag right now. Please try again.");
      return;
    }

    toast.info(`Session flagged for review: ${reason}`);
  };

  const visibleMessages = useMemo(
    () =>
      messages.map((m) =>
        locallyFlaggedIds.has(m.id) ? { ...m, flagged: true } : m
      ),
    [messages, locallyFlaggedIds]
  );

  const wasIntenseChat = useMemo(
    () =>
      showCrisisBanner ||
      Boolean(session?.flagged) ||
      messages.some((m) => m.flagged || analyzeCrisisRisk(m.content).flagged),
    [showCrisisBanner, session?.flagged, messages]
  );

  const isWaiting = session?.status === "waiting";
  const isEnded = session?.status === "ended";

  if (sessionLoading || messagesLoading || !userId) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="font-body text-[13px] text-muted-foreground">Loading…</p>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-4">
        <div className="echo-paper rounded-2xl border border-border/80 p-6 text-center max-w-sm shadow-sm">
          <p className="font-display italic text-[24px] text-foreground">Session not found.</p>
          <EchoButton
            type="button"
            variant="outline"
            size="sm"
            className="mt-4"
            onClick={() => navigate("/dashboard")}
          >
            Return to Dashboard
          </EchoButton>
        </div>
      </div>
    );
  }

  if (kicked) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-4">
        <div className="echo-paper rounded-2xl border border-border/80 p-6 sm:p-8 text-center max-w-md shadow-sm">
          <p className="font-display italic text-[28px] text-foreground">Session Ended</p>
          <p className="font-body text-[13px] text-muted-foreground mt-2 leading-relaxed">
            You've been removed from this room for violating community guidelines.
          </p>
          <EchoButton
            type="button"
            variant="outline"
            size="sm"
            className="mt-5"
            onClick={() => navigate("/")}
          >
            Return Home
          </EchoButton>
        </div>
      </div>
    );
  }

  if (isEnded) {
    return (
      <SessionEndScreen
        isSeeker={isSeeker}
        sessionId={sessionId!}
        userId={userId}
        wasIntenseChat={wasIntenseChat}
      />
    );
  }

  return (
    <div
      className={`flex flex-col relative ${
        isFocusMode
          ? "fixed inset-0 z-50 bg-foreground text-background"
          : "min-h-screen bg-background text-foreground"
      }`}
    >
      {/* Background image layer */}
      {bgUrl && !isFocusMode && (
        <div
          className="fixed inset-0 pointer-events-none -z-10 bg-cover bg-center bg-no-repeat"
          style={{ backgroundImage: `url(${bgUrl})`, opacity: bgIntensity / 100 }}
        />
      )}
      <ChatHeader
        isWaiting={isWaiting}
        isFocusMode={isFocusMode}
        isListener={isListener}
        onToggleFocus={() => setIsFocusMode((f) => !f)}
        onEndSession={handleEndSession}
        onShowCrisisInfo={() => setShowCrisisInfo(true)}
        onBlockUser={handleBlockUser}
        onFlagSession={handleFlagSession}
      />

      {/* Timer */}
      {!isWaiting && session.timer_end_at && userId && (
        <ChatTimer
          sessionId={sessionId!}
          timerEndAt={session.timer_end_at}
          extensionsUsed={session.extensions_used ?? 0}
          extendVotes={session.extend_votes ?? []}
          userId={userId}
          onTimeUp={handleTimeUp}
          onClosurePhaseChange={setInClosureWindow}
          closureActive={manualClosureOpen || (inClosureWindow && !closureDismissed)}
          onToggleClosure={() => {
            const currentlyOpen = manualClosureOpen || (inClosureWindow && !closureDismissed);
            if (currentlyOpen) {
              setManualClosureOpen(false);
              if (inClosureWindow) setClosureDismissed(true);
            } else {
              setClosureDismissed(false);
              setManualClosureOpen(true);
            }
          }}
          isFocusMode={isFocusMode}
        />
      )}

      {/* Minute 8-10 Soft De-escalation & Grounding Closure Flow */}
      {!isWaiting && (manualClosureOpen || (inClosureWindow && !closureDismissed)) && sessionId && (
        <ClosureFlowBanner
          sessionId={sessionId}
          isFocusMode={isFocusMode}
          onDismiss={() => {
            setManualClosureOpen(false);
            setClosureDismissed(true);
          }}
          onShareCommitment={async (text) => {
            if (!userId) return;
            const { data, error } = await supabase
              .from("messages")
              .insert({
                session_id: sessionId,
                sender_id: userId,
                content: `[Grounding Closure] After this chat, I will: ${text}`,
                flagged: false,
              })
              .select("id, session_id, sender_id, content, sent_at, flagged")
              .single();
            if (error) {
              toast.error("Could not share grounding closure step. Saved locally.");
              throw error;
            }
            if (data) appendMessage(data as Message);
            toast.success("Grounding closure step shared.");
          }}
        />
      )}

      {/* Pre-session shared journal card (listener only) */}
      {isListener && showSharedCard && session.seeker_id && userId && (
        <SharedJournalCard
          seekerId={session.seeker_id}
          seekerName="This person"
          listenerId={userId}
          onContinue={() => setShowSharedCard(false)}
        />
      )}

      {/* Main chat area: messages + optional advisor */}
      <div className="flex flex-1 min-h-0 relative">
        {/* Crisis info overlay */}
        {showCrisisInfo && <CrisisInfoOverlay onClose={() => setShowCrisisInfo(false)} />}

        {/* Messages container - single scroll surface lives inside ChatMessages */}
        <div className="flex-1 min-w-0 flex flex-col min-h-0">
          <ChatMessages
            messages={visibleMessages}
            userId={userId}
            isWaiting={isWaiting}
            isFocusMode={isFocusMode}
          />
        </div>

        {/* Listener-only advisor panel */}
        {isListener && !isWaiting && session.listener_id && (
          <EchoAdvisor
            sessionId={sessionId}
            messages={visibleMessages}
            listenerId={session.listener_id}
            seekerId={session.seeker_id}
          />
        )}
      </div>

      {/* Crisis banner */}
      {(showCrisisBanner || inputCrisisRisk.flagged) && (
        <CrisisBanner
          engineLabel={
            inputCrisisRisk.flagged
              ? inputCrisisRisk.offline || isOffline
                ? `Offline Edge Safety (${inputCrisisRisk.engine})`
                : `Edge Safety Interceptor (${inputCrisisRisk.engine})`
              : crisisEngineLabel
          }
        />
      )}

      {/* Input area */}
      {!isWaiting ? (
        <ChatInput
          input={input}
          setInput={setInput}
          sending={sending}
          onSend={handleSend}
          isFocusMode={isFocusMode}
        />
      ) : isListener ? (
        <div className="border-t border-border px-3 py-3 bg-background/80">
          <p className="font-body text-[12px] text-muted-foreground text-center">
            Establishing connection…
          </p>
        </div>
      ) : null}
    </div>
  );
};

export default ChatRoom;
