import { Maximize2, Minimize2, LifeBuoy, Ban, Flag, X } from "lucide-react";
import { useState } from "react";
import { EchoButton } from "@/components/echo/EchoButton";

interface ChatHeaderProps {
  isWaiting: boolean;
  isFocusMode: boolean;
  isListener: boolean;
  onToggleFocus: () => void;
  onEndSession: () => void;
  onShowCrisisInfo: () => void;
  onBlockUser: () => void;
  onFlagSession: (reason: string) => void;
}

const FLAG_REASONS = [
  "Inappropriate content",
  "Suspected minor",
  "Feels unsafe",
  "Other",
];

export const ChatHeader = ({
  isWaiting,
  isFocusMode,
  isListener,
  onToggleFocus,
  onEndSession,
  onShowCrisisInfo,
  onBlockUser,
  onFlagSession,
}: ChatHeaderProps) => {
  const [showFlagMenu, setShowFlagMenu] = useState(false);
  const [showBlockConfirm, setShowBlockConfirm] = useState(false);

  const actionBtnClass = isFocusMode
    ? "rounded-full p-1.5 border border-background/25 bg-background/10 text-background hover:bg-background/20 echo-fade"
    : "rounded-full p-1.5 border border-border/80 bg-card/70 text-foreground hover:border-primary/45 hover:bg-card echo-fade";

  return (
    <header
      className={`px-3 sm:px-4 py-2.5 flex items-center justify-between flex-shrink-0 relative z-30 border-b ${
        isFocusMode
          ? "border-background/20 bg-foreground text-background"
          : "border-border bg-background/90 backdrop-blur-md text-foreground"
      }`}
    >
      <div className="flex items-center gap-2 min-w-0">
        <span
          className={`text-[10px] shrink-0 ${
            isWaiting ? "echo-pulse-dot" : ""
          } ${isFocusMode ? "text-background/80" : "text-primary"}`}
          aria-hidden="true"
        >
          ●
        </span>
        <span className="font-display italic text-[17px] sm:text-[18px] truncate">
          Cor ad Cor — {isWaiting ? "Waiting" : isListener ? "Listening" : "Active Session"}
        </span>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        {!isWaiting && (
          <>
            <button
              type="button"
              onClick={() => {
                setShowFlagMenu(false);
                setShowBlockConfirm(false);
                onShowCrisisInfo();
              }}
              className={actionBtnClass}
              title="Crisis Resources"
              aria-label="Crisis Resources"
            >
              <LifeBuoy size={14} />
            </button>

            <button
              type="button"
              onClick={() => {
                setShowFlagMenu(false);
                setShowBlockConfirm((v) => !v);
              }}
              className={actionBtnClass}
              title="Block User"
              aria-label="Block User"
              aria-expanded={showBlockConfirm}
            >
              <Ban size={14} />
            </button>

            <button
              type="button"
              onClick={() => {
                setShowBlockConfirm(false);
                setShowFlagMenu((v) => !v);
              }}
              className={actionBtnClass}
              title="Flag Session"
              aria-label="Flag Session"
              aria-expanded={showFlagMenu}
            >
              <Flag size={14} />
            </button>
          </>
        )}

        <button
          type="button"
          onClick={onToggleFocus}
          className={actionBtnClass}
          title={isFocusMode ? "Exit Focus Mode" : "Focus Mode"}
          aria-label={isFocusMode ? "Exit Focus Mode" : "Focus Mode"}
          aria-pressed={isFocusMode}
        >
          {isFocusMode ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
        </button>

        {!isWaiting && (
          <button
            type="button"
            onClick={onEndSession}
            className={actionBtnClass}
            title="End Session"
            aria-label="End Session"
          >
            <X size={14} />
          </button>
        )}
      </div>

      {/* Flag dropdown */}
      {showFlagMenu && (
        <div
          role="menu"
          aria-label="Flag session reason"
          className="echo-paper rounded-xl border border-border shadow-lg text-foreground absolute top-full right-3 mt-1.5 z-50 w-[230px] p-1.5"
        >
          <p className="font-body text-[10px] uppercase tracking-[0.18em] text-muted-foreground px-2.5 pt-1.5 pb-1.5">
            Flag Reason
          </p>
          {FLAG_REASONS.map((reason) => (
            <button
              key={reason}
              type="button"
              role="menuitem"
              onClick={() => {
                onFlagSession(reason);
                setShowFlagMenu(false);
              }}
              className="block w-full rounded-lg text-left font-body text-[12px] px-2.5 py-2 text-foreground hover:bg-primary/10 hover:text-primary echo-fade"
            >
              {reason}
            </button>
          ))}
        </div>
      )}

      {/* Block confirm overlay */}
      {showBlockConfirm && (
        <div
          role="dialog"
          aria-label="Confirm block user"
          className="echo-paper rounded-xl border border-border shadow-lg text-foreground absolute top-full right-3 mt-1.5 z-50 w-[290px] p-4"
        >
          <p className="font-display italic text-[16px] text-foreground leading-snug">
            Block this participant?
          </p>
          <p className="font-body text-[11px] text-muted-foreground mt-1 leading-relaxed">
            This ends the session immediately and flags it for review.
          </p>
          <div className="flex items-center gap-2 mt-3.5">
            <EchoButton
              type="button"
              variant="solid"
              size="sm"
              onClick={() => {
                onBlockUser();
                setShowBlockConfirm(false);
              }}
            >
              Confirm Block
            </EchoButton>
            <EchoButton
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setShowBlockConfirm(false)}
            >
              Cancel
            </EchoButton>
          </div>
        </div>
      )}
    </header>
  );
};
