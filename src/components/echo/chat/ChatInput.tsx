import { useRef, useCallback, useEffect } from "react";
import { Bold, Italic, Underline, Send } from "lucide-react";

interface ChatInputProps {
  input: string;
  setInput: (val: string) => void;
  sending: boolean;
  onSend: () => void;
  isFocusMode?: boolean;
}

const MAX_CHARS = 1000;

export const ChatInput = ({ input, setInput, sending, onSend, isFocusMode }: ChatInputProps) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-focus on mount and after send completes.
  useEffect(() => {
    textareaRef.current?.focus();
  }, []);
  useEffect(() => {
    if (!sending) textareaRef.current?.focus();
  }, [sending]);

  const insertFormat = useCallback(
    (prefix: string, suffix: string) => {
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
    },
    [input, setInput]
  );

  const handleTextareaInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    if (val.length <= MAX_CHARS) {
      setInput(val);
    }
    const el = e.target;
    el.style.height = "auto";
    const maxHeight = 8 * 24;
    el.style.height = Math.min(el.scrollHeight, maxHeight) + "px";
  };

  const canSend = !sending && input.trim().length > 0;

  return (
    <div
      className={`border-t flex-shrink-0 ${
        isFocusMode
          ? "border-background/20 bg-foreground"
          : "border-border bg-background/85 backdrop-blur-sm"
      }`}
    >
      {/* Toolbar + char counter */}
      <div className="mx-auto w-full max-w-echo flex items-center justify-between px-3 pt-2 pb-1">
        <div className="flex items-center gap-1">
          {[
            { fn: () => insertFormat("**", "**"), icon: <Bold size={12} />, title: "Bold" },
            { fn: () => insertFormat("*", "*"), icon: <Italic size={12} />, title: "Italic" },
            { fn: () => insertFormat("__", "__"), icon: <Underline size={12} />, title: "Underline" },
          ].map((btn) => (
            <button
              key={btn.title}
              onClick={btn.fn}
              type="button"
              aria-label={btn.title}
              title={btn.title}
              className={`rounded-full p-1.5 echo-fade font-body text-[11px] ${
                isFocusMode
                  ? "text-background/60 hover:bg-background/10 hover:text-background"
                  : "text-muted-foreground hover:bg-muted/70 hover:text-foreground"
              }`}
            >
              {btn.icon}
            </button>
          ))}
        </div>
        <span
          className={`font-body text-[10px] tabular-nums ${
            isFocusMode ? "text-background/50" : "text-muted-foreground"
          }`}
        >
          {input.length} / {MAX_CHARS}
        </span>
      </div>

      <div className="mx-auto w-full max-w-echo flex items-end gap-2 px-3 pb-3">
        <div
          className={`flex-1 rounded-2xl border px-3.5 py-1.5 transition-colors duration-150 ${
            isFocusMode
              ? "border-background/30 bg-background/5 focus-within:border-background/60"
              : "echo-paper border-border/80 focus-within:border-primary/60 shadow-sm"
          }`}
        >
          <label htmlFor="chat-message-input" className="sr-only">
            Message input
          </label>
          <textarea
            id="chat-message-input"
            ref={textareaRef}
            value={input}
            onChange={handleTextareaInput}
            onKeyDown={(e) => {
              if (
                e.key === "Enter" &&
                !e.shiftKey &&
                !e.nativeEvent.isComposing &&
                e.nativeEvent.keyCode !== 229
              ) {
                e.preventDefault();
                if (canSend) onSend();
              }
            }}
            placeholder="Type a message…"
            rows={1}
            disabled={sending}
            className={`w-full bg-transparent py-1.5 font-body text-[13px] leading-relaxed tracking-wide outline-none resize-none ${
              isFocusMode
                ? "text-background placeholder:text-background/45"
                : "text-foreground placeholder:text-muted-foreground"
            }`}
          />
        </div>
        <button
          type="button"
          onClick={onSend}
          disabled={!canSend}
          aria-label="Send message"
          className={`shrink-0 mb-0.5 h-10 w-10 rounded-full flex items-center justify-center echo-fade ${
            canSend
              ? isFocusMode
                ? "bg-background text-foreground hover:opacity-90 shadow-sm"
                : "bg-primary text-primary-foreground hover:opacity-90 shadow-sm"
              : isFocusMode
                ? "bg-background/15 text-background/40 cursor-not-allowed"
                : "bg-muted text-muted-foreground opacity-50 cursor-not-allowed"
          }`}
        >
          <Send size={15} />
        </button>
      </div>
    </div>
  );
};
