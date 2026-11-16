import { useEffect, useRef, useState } from "react";
import { HeartHandshake, Sparkles } from "lucide-react";

interface DualPerspectiveEditorProps {
  value: string;
  onChange: (value: string) => void;
}

const COMPASSION_CUES = [
  "Speak as if you were sitting beside someone you love.",
  "Name the shared human struggle without minimizing the hurt.",
  "Drop the scoreboard — offer warmth rather than performance metrics.",
] as const;

const CRITIC_MARKER = "### What my inner critic is saying";
const FRIEND_MARKER = "### What I would say to a close friend in this exact situation";

function parseDualPerspective(raw: string): { critic: string; friend: string } {
  if (!raw.trim()) return { critic: "", friend: "" };
  const friendIdx = raw.indexOf(FRIEND_MARKER);
  if (friendIdx === -1) {
    return {
      critic: raw.replace(CRITIC_MARKER, "").trim(),
      friend: "",
    };
  }
  const criticPart = raw
    .slice(0, friendIdx)
    .replace(CRITIC_MARKER, "")
    .trim();
  const friendPart = raw
    .slice(friendIdx + FRIEND_MARKER.length)
    .trim();
  return { critic: criticPart, friend: friendPart };
}

function serializeDualPerspective(critic: string, friend: string): string {
  if (!critic.trim() && !friend.trim()) return "";
  return `${CRITIC_MARKER}\n${critic.trim()}\n\n${FRIEND_MARKER}\n${friend.trim()}`;
}

const DualPerspectiveEditor = ({ value, onChange }: DualPerspectiveEditorProps) => {
  const initial = parseDualPerspective(value);
  const [criticText, setCriticText] = useState(initial.critic);
  const [friendText, setFriendText] = useState(initial.friend);
  const lastSerializedRef = useRef(value);

  useEffect(() => {
    if (value !== lastSerializedRef.current) {
      lastSerializedRef.current = value;
      const parsed = parseDualPerspective(value);
      setCriticText(parsed.critic);
      setFriendText(parsed.friend);
    }
  }, [value]);

  const handleCriticChange = (next: string) => {
    setCriticText(next);
    const serialized = serializeDualPerspective(next, friendText);
    lastSerializedRef.current = serialized;
    onChange(serialized);
  };

  const handleFriendChange = (next: string) => {
    setFriendText(next);
    const serialized = serializeDualPerspective(criticText, next);
    lastSerializedRef.current = serialized;
    onChange(serialized);
  };

  return (
    <div className="flex flex-col gap-4 echo-rise">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-display italic text-[19px] text-foreground leading-snug">
            Self-Compassion Split (Kristin Neff Protocol)
          </p>
          <p className="font-body text-[11px] text-muted-foreground mt-0.5">
            Separate the voice that judges from the voice that cares for a close friend.
          </p>
        </div>
        <span className="rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 font-body text-[10px] text-primary">
          2-Column Practice
        </span>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {/* Left Pane: Inner Critic */}
        <div className="rounded-xl border border-border/80 bg-background/70 p-4 flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="dual-critic-input"
              className="font-body text-[11px] uppercase tracking-[0.16em] text-muted-foreground font-medium"
            >
              What my inner critic is saying
            </label>
          </div>
          <textarea
            id="dual-critic-input"
            value={criticText}
            onChange={(e) => handleCriticChange(e.target.value)}
            rows={7}
            placeholder="Notice the harsh script without fighting it yet. What does the voice accuse or fear?"
            className="w-full flex-1 resize-none rounded-lg border border-border/60 bg-card/50 p-3 font-body text-[13px] leading-relaxed text-foreground placeholder:text-muted-foreground placeholder:italic outline-none focus:border-primary/50"
          />
        </div>

        {/* Right Pane: Close Friend */}
        <div className="rounded-xl border border-primary/30 bg-primary/[0.04] p-4 flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="dual-friend-input"
              className="inline-flex items-center gap-1.5 font-body text-[11px] uppercase tracking-[0.16em] text-primary font-medium"
            >
              <HeartHandshake className="h-3.5 w-3.5" aria-hidden="true" />
              <span>What I would say to a close friend in this exact situation</span>
            </label>
          </div>
          <textarea
            id="dual-friend-input"
            value={friendText}
            onChange={(e) => handleFriendChange(e.target.value)}
            rows={7}
            placeholder="Imagine a dear friend walked in carrying this exact weight. What gentle truth would you offer them?"
            className="w-full flex-1 resize-none rounded-lg border border-primary/25 bg-background/90 p-3 font-body text-[13px] leading-relaxed text-foreground placeholder:text-muted-foreground placeholder:italic outline-none focus:border-primary/60"
          />
        </div>
      </div>

      {/* Gentle compassion starter pills */}
      <div className="flex flex-wrap items-center gap-1.5 pt-1">
        <span className="inline-flex items-center gap-1 font-body text-[10px] uppercase tracking-wider text-muted-foreground mr-1">
          <Sparkles className="h-3 w-3 text-primary" aria-hidden="true" />
          Try starting with:
        </span>
        {COMPASSION_CUES.map((cue) => (
          <button
            key={cue}
            type="button"
            onClick={() =>
              handleFriendChange(
                friendText.trim() ? `${friendText.trim()}\n${cue}` : cue
              )
            }
            className="rounded-full border border-border/70 bg-background/70 px-2.5 py-1 font-body text-[10px] text-muted-foreground hover:text-foreground hover:border-primary/40 echo-fade"
          >
            + {cue}
          </button>
        ))}
      </div>
    </div>
  );
};

export { DualPerspectiveEditor };
