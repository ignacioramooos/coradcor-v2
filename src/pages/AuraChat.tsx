import { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { supabase } from "@/integrations/supabase/client";
import { EchoButton } from "@/components/echo/EchoButton";
import { CrisisBanner } from "@/components/echo/chat/CrisisBanner";
import { detectCrisisKeywords } from "@/lib/crisis-detector";
import { Bold, Italic, Underline, ArrowLeft } from "lucide-react";
import DOMPurify from "dompurify";

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

const CRISIS_MARKER_RE = /\[CRISIS(?:_DETECTED|_FLAG(?:GED)?|_ALERT)?\]/gi;
const SYSTEM_MARKER_RE = /\[SYSTEM(?:\s*:[^\]]*)?\]/gi;

const hasSystemCrisisMarker = (raw: string) =>
  /\[CRISIS(?:_DETECTED|_FLAG(?:GED)?|_ALERT)?\]/i.test(raw);

const stripSystemMarkers = (raw: string) =>
  raw
    .replace(CRISIS_MARKER_RE, "")
    .replace(SYSTEM_MARKER_RE, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

interface AuraMessage {
  role: "user" | "assistant";
  content: string;
}

const AURA_OPENING = "Hi. I'm Aura, Cor Ad Cor's AI listener. I'm here for you right now. What's on your mind?";
const MAX_CHARS = 1000;
const MAX_EXCHANGES = 40;
const SESSION_MINUTES = 30;

const AuraChat = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [userId, setUserId] = useState<string | null>(null);
  const [accepted, setAccepted] = useState(false);
  const [messages, setMessages] = useState<AuraMessage[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [crisisDetected, setCrisisDetected] = useState(false);
  const [showConnectPrompt, setShowConnectPrompt] = useState(false);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const getUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { navigate("/login"); return; }
      setUserId(user.id);
    };
    getUser();
  }, [navigate]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "auto" });
  }, [messages]);

  useEffect(() => {
    if (!startedAt) return;
    const timer = setInterval(() => {
      const elapsed = (Date.now() - startedAt) / 1000 / 60;
      if (elapsed >= SESSION_MINUTES && !showConnectPrompt) {
        setShowConnectPrompt(true);
      }
    }, 10000);
    return () => clearInterval(timer);
  }, [startedAt, showConnectPrompt]);

  useEffect(() => {
    const exchanges = messages.filter((m) => m.role === "user").length;
    if (exchanges >= MAX_EXCHANGES && !showConnectPrompt) {
      setShowConnectPrompt(true);
    }
  }, [messages, showConnectPrompt]);

  const startSession = async () => {
    if (!userId) return;
    setAccepted(true);
    setStartedAt(Date.now());
    setMessages([{ role: "assistant", content: AURA_OPENING }]);

    const { data } = await supabase
      .from("aura_sessions")
      .insert({ seeker_id: userId, messages: [{ role: "assistant", content: AURA_OPENING }] } as any)
      .select("id")
      .single();

    if (data) setSessionId(data.id);
  };

  const handleSend = useCallback(async () => {
    if (!input.trim() || sending || crisisDetected) return;
    const content = input.trim();
    setInput("");
    setSending(true);

    const userMsg: AuraMessage = { role: "user", content };
    const updated = [...messages, userMsg];
    setMessages(updated);

    const localCrisis = detectCrisisKeywords(content);
    if (localCrisis) {
      setCrisisDetected(true);
      if (sessionId) {
        await supabase
          .from("aura_sessions")
          .update({ flagged: true, messages: [...updated] as any })
          .eq("id", sessionId);
      }
      setSending(false);
      return;
    }

    try {
      const { data, error } = await supabase.functions.invoke("aura-chat", {
        body: { messages: updated, sessionId },
      });

      if (error || !data?.content) {
        setMessages([...updated, { role: "assistant", content: t("aura.errorResponse") }]);
        setSending(false);
        return;
      }

      const auraContent: string = data.content;
      const cleanReply = stripSystemMarkers(auraContent);

      if (hasSystemCrisisMarker(auraContent)) {
        const nextMessages = cleanReply
          ? [...updated, { role: "assistant" as const, content: cleanReply }]
          : updated;
        setMessages(nextMessages);
        setCrisisDetected(true);
        if (sessionId) {
          await supabase
            .from("aura_sessions")
            .update({ flagged: true, messages: nextMessages as any })
            .eq("id", sessionId);
        }
        setSending(false);
        return;
      }

      const allMessages = [
        ...updated,
        { role: "assistant" as const, content: cleanReply || t("aura.errorResponse") },
      ];
      setMessages(allMessages);

      if (sessionId) {
        await supabase
          .from("aura_sessions")
          .update({ messages: allMessages as any })
          .eq("id", sessionId);
      }
    } catch {
      setMessages([...updated, { role: "assistant", content: t("common.error") }]);
    }
    setSending(false);
  }, [input, sending, messages, sessionId, crisisDetected, t]);

  const insertFormat = useCallback((prefix: string, suffix: string) => {
    const ta = textareaRef.current;
    if (!ta) return;
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const selected = input.substring(start, end);
    const newVal = input.substring(0, start) + prefix + selected + suffix + input.substring(end);
    if (newVal.length <= MAX_CHARS) {
      setInput(newVal);
      setTimeout(() => {
        ta.focus();
        ta.setSelectionRange(start + prefix.length, end + prefix.length);
      }, 0);
    }
  }, [input]);

  const renderContent = (content: string) => {
    const sanitized = stripSystemMarkers(content);
    const html = escapeHtml(sanitized)
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/\*(.+?)\*/g, "<em>$1</em>")
      .replace(/__(.+?)__/g, "<u>$1</u>");
    const safe = DOMPurify.sanitize(html, { ALLOWED_TAGS: ["strong", "em", "u"], ALLOWED_ATTR: [] });
    return <span dangerouslySetInnerHTML={{ __html: safe }} />;
  };

  const endSession = async () => {
    if (sessionId) {
      await supabase
        .from("aura_sessions")
        .update({ ended_at: new Date().toISOString() } as any)
        .eq("id", sessionId);
    }
    navigate("/dashboard");
  };

  if (!accepted) {
    return (
      <div className="min-h-screen bg-background text-foreground flex flex-col">
        <header className="sticky top-0 z-30 border-b border-border/70 bg-background/90 backdrop-blur">
          <div className="mx-auto flex w-full max-w-[720px] items-center justify-between px-4 py-3 sm:px-6">
            <div className="flex items-center gap-3">
              <span className="font-display italic text-[22px] text-foreground">{t("aura.header")}</span>
              <button
                type="button"
                onClick={() => navigate("/dashboard")}
                className="font-body text-[11px] inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground echo-fade bg-transparent border-none cursor-pointer p-0"
              >
                <ArrowLeft className="h-3 w-3" />
                <span>dashboard</span>
              </button>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-card/80 px-3 py-1 font-body text-[10px] text-muted-foreground">
              <span className="h-1.5 w-1.5 rounded-full bg-primary echo-pulse-dot" />
              AI listener
            </span>
          </div>
        </header>
        <div className="flex-1 flex items-center justify-center px-4 py-10">
          <div className="echo-paper w-full max-w-[480px] rounded-[var(--radius)] border border-border/60 p-6 sm:p-8 echo-scale-in">
            <h1 className="font-display italic text-[32px] leading-tight mb-4">{t("aura.disclaimerHeading")}</h1>
            <div className="flex flex-col gap-3">
              <p className="font-body text-[13px] leading-relaxed text-muted-foreground">{t("aura.disclaimer1")}</p>
              <p className="font-body text-[13px] leading-relaxed text-muted-foreground">{t("aura.disclaimer2")}</p>
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <EchoButton variant="solid" size="md" onClick={startSession} className="rounded-full px-6">
                {t("aura.understand")}
              </EchoButton>
              <EchoButton variant="ghost" size="md" onClick={() => navigate("/dashboard")} className="rounded-full px-4">
                Back
              </EchoButton>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <header className="sticky top-0 z-30 border-b border-border/70 bg-background/90 backdrop-blur flex-shrink-0">
        <div className="mx-auto flex w-full max-w-echo items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-2 font-display italic text-[20px] text-foreground">
              <span className="h-2 w-2 rounded-full bg-primary echo-pulse-dot" />
              {t("aura.header")}
            </span>
            <button
              type="button"
              onClick={endSession}
              className="font-body text-[11px] inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground echo-fade bg-transparent border-none cursor-pointer p-0"
            >
              <ArrowLeft className="h-3 w-3" />
              <span>dashboard</span>
            </button>
          </div>
          <EchoButton
            variant="outline"
            size="sm"
            onClick={endSession}
            className="rounded-full px-4"
          >
            {t("aura.end")}
          </EchoButton>
        </div>
      </header>

      <div
        className="flex-1 overflow-y-auto px-4 py-5"
        style={{ overscrollBehavior: "contain" }}
      >
        <div className="mx-auto w-full max-w-echo flex flex-col gap-3.5">
          {messages.map((msg, i) => {
            const isUser = msg.role === "user";
            const cleanText = stripSystemMarkers(msg.content);
            if (!cleanText && !isUser) return null;
            return (
              <div key={i} className={`flex flex-col echo-rise ${isUser ? "items-end" : "items-start"}`}>
                <div
                  className={`max-w-[82%] font-body text-[13px] leading-relaxed tracking-wide ${
                    isUser
                      ? "echo-paper rounded-[var(--radius)] border border-border/60 px-4 py-2.5 text-left"
                      : "border-l border-primary/40 pl-3.5 py-0.5 text-left"
                  }`}
                >
                  {renderContent(cleanText)}
                </div>
              </div>
            );
          })}

          {sending && (
            <div className="flex flex-col items-start echo-rise">
              <div className="font-body text-[13px] text-muted-foreground border-l border-primary/40 pl-3.5 inline-flex items-center gap-2">
                <span className="inline-block h-2 w-2 rounded-full bg-primary echo-pulse-dot" />
                <span>{t("aura.thinking")}</span>
              </div>
            </div>
          )}

          {showConnectPrompt && !crisisDetected && (
            <div className="echo-paper rounded-[var(--radius)] border border-border/60 p-4 mt-2 echo-rise">
              <p className="font-body text-[13px] text-foreground">{t("aura.connectPrompt")}</p>
              <div className="mt-3">
                <EchoButton variant="solid" size="sm" onClick={() => navigate("/chat/new")} className="rounded-full px-4">
                  {t("aura.connectListener")}
                </EchoButton>
              </div>
            </div>
          )}

          <div ref={bottomRef} />
        </div>
      </div>

      {crisisDetected && (
        <>
          <CrisisBanner />
          <div className="border-t border-border/70 px-4 py-3 flex-shrink-0 bg-card/50">
            <p className="font-body text-[13px] text-foreground text-center">{t("aura.crisisPaused")}</p>
          </div>
        </>
      )}

      {!crisisDetected && (
        <div className="border-t border-border/70 bg-card/40 flex-shrink-0">
          <div className="mx-auto w-full max-w-echo flex items-center justify-between px-4 pt-2.5">
            <div className="flex items-center gap-1.5">
              {[
                { fn: () => insertFormat("**", "**"), icon: <Bold size={12} />, title: "Bold" },
                { fn: () => insertFormat("*", "*"), icon: <Italic size={12} />, title: "Italic" },
                { fn: () => insertFormat("__", "__"), icon: <Underline size={12} />, title: "Underline" },
              ].map((btn) => (
                <button
                  key={btn.title}
                  type="button"
                  onClick={btn.fn}
                  className="rounded-full p-1.5 border border-border/70 bg-card/80 text-muted-foreground hover:text-foreground echo-fade font-body text-[11px]"
                  title={btn.title}
                >
                  {btn.icon}
                </button>
              ))}
            </div>
            <span className="font-body text-[10px] tabular-nums text-muted-foreground">
              {input.length} / {MAX_CHARS}
            </span>
          </div>
          <div className="mx-auto w-full max-w-echo flex items-end px-4 pb-3 pt-1">
            <label htmlFor="aura-message-input" className="sr-only">
              Message to Aura
            </label>
            <textarea
              id="aura-message-input"
              ref={textareaRef}
              value={input}
              onChange={(e) => {
                if (e.target.value.length <= MAX_CHARS) setInput(e.target.value);
                const el = e.target;
                el.style.height = "auto";
                el.style.height = Math.min(el.scrollHeight, 8 * 24) + "px";
              }}
              onKeyDown={(e) => {
                if (
                  e.key === "Enter" &&
                  !e.shiftKey &&
                  !e.nativeEvent.isComposing &&
                  e.nativeEvent.keyCode !== 229
                ) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              placeholder={t("chat.typeMessage")}
              rows={2}
              className="flex-1 py-2 font-body text-[13px] leading-relaxed tracking-wide text-foreground bg-transparent outline-none resize-none placeholder:text-muted-foreground"
            />
            <EchoButton
              variant="solid"
              size="sm"
              onClick={handleSend}
              disabled={sending || !input.trim()}
              className={`rounded-full px-5 flex-shrink-0 ml-2 mb-1 ${sending || !input.trim() ? "opacity-40" : ""}`}
            >
              {t("chat.send")}
            </EchoButton>
          </div>
        </div>
      )}
    </div>
  );
};

export default AuraChat;
