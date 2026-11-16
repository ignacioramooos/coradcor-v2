import { useState } from "react";
import { RefreshCw } from "lucide-react";
import { useRandomQuote } from "@/hooks/use-quote";

interface Props {
  widgetId: string;
  config: Record<string, any>;
  onRemove?: () => void;
}

const QuoteWidget = ({ onRemove }: Props) => {
  const { quote, loading, refresh } = useRandomQuote();
  const [confirmRemove, setConfirmRemove] = useState(false);

  const handleRemove = () => {
    if (onRemove) onRemove();
  };

  return (
    <div
      className="group h-full flex flex-col p-4 relative"
      onMouseLeave={() => {
        setConfirmRemove(false);
      }}
    >
      {/* Hover/focus action */}
      {!confirmRemove && (
        <div className="absolute top-2 right-2 z-10">
          <button
            type="button"
            onClick={() => setConfirmRemove(true)}
            onMouseDown={(e) => e.stopPropagation()}
            className="rounded-full bg-background/85 px-2.5 py-0.5 font-body text-[9px] text-muted-foreground opacity-75 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 focus:opacity-100 focus-visible:opacity-100 hover:text-foreground transition-[opacity,color] duration-150"
          >
            remove
          </button>
        </div>
      )}

      {/* Remove confirmation */}
      {confirmRemove && (
        <div className="absolute inset-0 bg-background/95 backdrop-blur-sm flex flex-col items-center justify-center p-4 z-10 echo-scale-in">
          <p className="font-body text-[11px] text-foreground text-center mb-3">
            Remove this widget?
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleRemove}
              className="rounded-full bg-primary text-primary-foreground px-3 py-1 font-body text-[10px] echo-fade"
            >
              yes, remove
            </button>
            <button
              type="button"
              onClick={() => setConfirmRemove(false)}
              className="rounded-full border border-border/70 px-3 py-1 font-body text-[10px] text-muted-foreground hover:text-foreground echo-fade"
            >
              cancel
            </button>
          </div>
        </div>
      )}

      {/* Quote content */}
      <div className="flex-1 flex flex-col items-center justify-center text-center gap-3 px-2 overflow-hidden">
        {loading ? (
          <p className="font-body text-[11px] text-muted-foreground">…</p>
        ) : quote ? (
          <>
            <p className="font-display italic text-[18px] sm:text-[20px] text-foreground leading-snug">
              "{quote.text}"
            </p>
            <p className="font-body text-[11px] text-muted-foreground tracking-wide">
              — {quote.author}
            </p>
          </>
        ) : null}
      </div>

      {/* Refresh */}
      <div className="flex justify-end pt-2 shrink-0">
        <button
          onClick={refresh}
          disabled={loading}
          className="font-body text-[10px] text-muted-foreground hover:text-foreground transition-colors duration-150 flex items-center gap-1 disabled:opacity-40"
          title="Get a new quote"
        >
          <RefreshCw size={10} />
          new quote
        </button>
      </div>
    </div>
  );
};

export default QuoteWidget;
