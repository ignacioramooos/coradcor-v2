import { useEffect, useRef, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import DOMPurify from "dompurify";

interface Message {
  id: string;
  sender_id: string;
  content: string;
  sent_at: string;
}

interface ChatMessagesProps {
  messages: Message[];
  userId: string;
  isWaiting: boolean;
  isFocusMode?: boolean;
}

const formatTime = (ts: string) => {
  const d = new Date(ts);
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
};

const escapeHtml = (s: string) =>
  s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const renderContent = (content: string) => {
  const html = escapeHtml(content)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.+?)\*/g, "<em>$1</em>")
    .replace(/__(.+?)__/g, "<u>$1</u>")
    .replace(/\n/g, "<br/>");
  const safe = DOMPurify.sanitize(html, {
    ALLOWED_TAGS: ["strong", "em", "u", "br"],
    ALLOWED_ATTR: [],
  });
  return <span dangerouslySetInnerHTML={{ __html: safe }} />;
};

const isSystemMessage = (content: string) => content.startsWith("[System]");

export const ChatMessages = ({
  messages,
  userId,
  isWaiting,
  isFocusMode,
}: ChatMessagesProps) => {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const [isAtBottom, setIsAtBottom] = useState(true);
  const prevCountRef = useRef(0);

  // Track whether the user is near the bottom; only auto-scroll if they are.
  const handleScroll = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
    setIsAtBottom(distance < 80);
  }, []);

  useEffect(() => {
    const el = scrollerRef.current;
    if (!el) return;
    handleScroll();
  }, [handleScroll]);

  useEffect(() => {
    const last = messages[messages.length - 1];
    const isMine = last?.sender_id === userId;
    const grew = messages.length > prevCountRef.current;
    prevCountRef.current = messages.length;
    if (!grew) return;

    // Always scroll to the user's own messages; otherwise only if they were near bottom.
    if (isMine || isAtBottom) {
      bottomRef.current?.scrollIntoView({
        behavior: prevCountRef.current > 1 ? "smooth" : "auto",
        block: "end",
      });
    }
  }, [messages, isAtBottom, userId]);

  return (
    <div
      ref={scrollerRef}
      onScroll={handleScroll}
      className="flex-1 min-h-0 overflow-y-auto px-3 py-4"
      style={{ overscrollBehavior: "contain" }}
    >
      <div className="mx-auto w-full max-w-echo flex flex-col gap-2.5">
        {isWaiting && (
          <div className="flex flex-col items-center justify-center py-12 gap-6">
            <div className="text-center">
              <p
                className={`font-body text-[16px] ${
                  isFocusMode ? "text-background" : "text-foreground"
                }`}
              >
                <span>●</span> Finding an Echo...
              </p>
              <p
                className={`font-body text-[11px] mt-1 ${
                  isFocusMode ? "text-background/60" : "text-muted-foreground"
                }`}
              >
                A trained Listener will be with you shortly.
              </p>
              <Link
                to="/aura"
                className={`font-body text-[11px] mt-2 underline block ${
                  isFocusMode ? "text-background/60" : "text-muted-foreground"
                }`}
              >
                While you wait, you can talk to Aura.
              </Link>
            </div>

            <div
              className={`w-full max-w-[360px] rounded-xl border p-4 ${
                isFocusMode
                  ? "border-background/30 bg-background/5"
                  : "border-border bg-card/60"
              }`}
            >
              <p
                className={`font-body text-[10px] uppercase tracking-[0.2em] mb-2 ${
                  isFocusMode ? "text-background/60" : "text-muted-foreground"
                }`}
              >
                Community Guidelines
              </p>
              <ul className="flex flex-col gap-1.5">
                {[
                  "Be honest, but kind. This is a safe space.",
                  "Listeners don't give advice. They listen.",
                  "Sessions are private and not stored.",
                  "Cor Ad Cor is not a crisis service. For emergencies, contact local services.",
                ].map((g) => (
                  <li
                    key={g}
                    className={`font-body text-[12px] leading-relaxed ${
                      isFocusMode ? "text-background" : "text-foreground"
                    }`}
                  >
                    — {g}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {messages.map((msg) => {
          if (isSystemMessage(msg.content)) {
            return (
              <div key={msg.id} className="flex justify-center my-1">
                <p
                  className={`font-body text-[10px] uppercase tracking-[0.2em] ${
                    isFocusMode ? "text-background/50" : "text-muted-foreground"
                  }`}
                >
                  {msg.content.replace(/^\[System\]\s*/, "")}
                </p>
              </div>
            );
          }
          const isMine = msg.sender_id === userId;
          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isMine ? "items-end" : "items-start"}`}
            >
              <div
                className={`max-w-[78%] rounded-2xl px-3.5 py-2 font-body text-[13px] leading-relaxed tracking-wide whitespace-pre-wrap break-words ${
                  isFocusMode
                    ? isMine
                      ? "bg-background text-foreground rounded-br-md"
                      : "bg-background/10 text-background rounded-bl-md"
                    : isMine
                      ? "bg-primary text-primary-foreground rounded-br-md shadow-sm"
                      : "bg-card text-foreground border border-border rounded-bl-md shadow-sm"
                }`}
              >
                {renderContent(msg.content)}
              </div>
              <span
                className={`font-body text-[9px] mt-1 px-1 ${
                  isFocusMode ? "text-background/40" : "text-muted-foreground"
                }`}
              >
                {formatTime(msg.sent_at)}
              </span>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      {/* Jump-to-latest pill */}
      {!isAtBottom && messages.length > 0 && (
        <button
          type="button"
          onClick={() =>
            bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" })
          }
          className="sticky bottom-3 ml-auto mr-3 mt-2 block rounded-full bg-primary text-primary-foreground font-body text-[11px] px-3 py-1.5 shadow-md hover:opacity-90 transition-opacity"
        >
          ↓ Jump to latest
        </button>
      )}
    </div>
  );
};
