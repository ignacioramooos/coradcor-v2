import { useCallback, useEffect, useRef, useState } from "react";
import { Flame, ShieldCheck } from "lucide-react";
import { EMOTION_TAGS } from "../journalData";

interface UnspeakableEditorProps {
  value: string;
  onChange: (v: string) => void;
  tags: string[];
  onTagsChange: (tags: string[]) => void;
  onBurnComplete?: () => void;
}

interface AshParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  ember: boolean;
}

const UnspeakableEditor = ({
  value,
  onChange,
  tags,
  onTagsChange,
  onBurnComplete,
}: UnspeakableEditorProps) => {
  const [liveDissolve, setLiveDissolve] = useState(true);
  const [isBurning, setIsBurning] = useState(false);
  const [burnedMessage, setBurnedMessage] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const particlesRef = useRef<AshParticle[]>([]);
  const rafRef = useRef<number | null>(null);
  const burnFlashTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const prefersReducedMotion = () =>
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const startAshLoop = useCallback(() => {
    if (rafRef.current !== null) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const tick = () => {
      const particles = particlesRef.current;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.alpha -= 0.012;
        if (p.alpha <= 0.02 || p.y < -16) {
          particles.splice(i, 1);
          continue;
        }
        if (p.ember) {
          ctx.fillStyle = `rgba(196, 108, 62, ${p.alpha})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Soft smoke/ash wisp shader
          const radius = p.size * 2.4;
          const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, radius);
          grad.addColorStop(0, `rgba(92, 86, 80, ${p.alpha * 0.45})`);
          grad.addColorStop(1, "rgba(92, 86, 80, 0)");
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (particles.length > 0) {
        rafRef.current = window.requestAnimationFrame(tick);
      } else {
        rafRef.current = null;
      }
    };

    rafRef.current = window.requestAnimationFrame(tick);
  }, []);

  const spawnAshParticles = useCallback(
    (count: number, burst = false) => {
      if (prefersReducedMotion()) return;
      const canvas = canvasRef.current;
      const width = canvas?.width || 480;
      const height = canvas?.height || 180;

      for (let i = 0; i < count; i++) {
        particlesRef.current.push({
          x: Math.random() * width,
          y: burst ? height * (0.25 + Math.random() * 0.65) : height * (0.55 + Math.random() * 0.35),
          vx: (Math.random() - 0.5) * 1.4,
          vy: -(0.7 + Math.random() * (burst ? 2.2 : 1.2)),
          size: 1.5 + Math.random() * 3,
          alpha: 0.55 + Math.random() * 0.35,
          ember: Math.random() > 0.62,
        });
      }
      startAshLoop();
    },
    [startAshLoop]
  );

  useEffect(() => {
    return () => {
      if (burnFlashTimerRef.current) clearTimeout(burnFlashTimerRef.current);
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, []);

  const toggleTag = (tag: string) => {
    if (tags.includes(tag)) {
      onTagsChange(tags.filter((t) => t !== tag));
    } else {
      onTagsChange([...tags, tag]);
    }
  };

  const handleTextChange = (nextVal: string) => {
    setBurnedMessage(false);
    onChange(nextVal);
    if (liveDissolve) {
      spawnAshParticles(4, false);
    }
  };

  const handleBurnAndWipe = () => {
    // Zero server transmission: purge local state & tags instantly in client memory
    onChange("");
    onTagsChange([]);
    setBurnedMessage(true);
    onBurnComplete?.();

    spawnAshParticles(55, true);
    if (!prefersReducedMotion()) {
      setIsBurning(true);
      if (burnFlashTimerRef.current) clearTimeout(burnFlashTimerRef.current);
      burnFlashTimerRef.current = setTimeout(() => {
        setIsBurning(false);
      }, 280);
    }
  };

  return (
    <div className="flex flex-col gap-4 min-h-[240px]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-display italic text-[17px] text-foreground">
            Burn After Writing — Unspeakable Release
          </p>
          <p className="font-body text-[11px] text-muted-foreground">
            Let raw words turn to ash here with zero server transmission, or save privately if you choose.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setLiveDissolve((v) => !v)}
          aria-pressed={liveDissolve}
          className={`rounded-full border px-3 py-1 font-body text-[10px] inline-flex items-center gap-1.5 echo-fade ${
            liveDissolve
              ? "border-primary/40 bg-primary/10 text-primary"
              : "border-border bg-background/70 text-muted-foreground"
          }`}
        >
          <Flame className="h-3 w-3" aria-hidden="true" />
          <span>{liveDissolve ? "Ash shader: active" : "Ash shader: off"}</span>
        </button>
      </div>

      <div className="relative rounded-xl border border-border/70 bg-background/60 p-3.5 overflow-hidden">
        <canvas
          ref={canvasRef}
          width={560}
          height={180}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 w-full h-full z-10"
        />
        <label htmlFor="burn-after-writing-input" className="sr-only">
          Raw thoughts for Burn After Writing release
        </label>
        <textarea
          id="burn-after-writing-input"
          value={value}
          onChange={(e) => handleTextChange(e.target.value)}
          placeholder="I can't explain it yet. Type anything you never want sent or judged..."
          className={`relative z-20 w-full flex-1 resize-none bg-transparent font-body text-[13px] leading-relaxed text-foreground focus:outline-none min-h-[150px] transition-opacity duration-300 ${
            isBurning ? "opacity-15 blur-[1px]" : "opacity-100"
          }`}
        />
      </div>

      {burnedMessage && (
        <div
          role="status"
          className="rounded-xl border border-primary/30 bg-primary/[0.06] px-3.5 py-2.5 flex items-center gap-2 font-body text-[12px] text-foreground echo-scale-in"
        >
          <ShieldCheck className="h-4 w-4 text-primary shrink-0" aria-hidden="true" />
          <span>
            Dissolved into ash. Client memory wiped immediately with zero server transmission.
          </span>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {EMOTION_TAGS.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => toggleTag(tag)}
              className={`rounded-full font-body text-[11px] px-3 py-1 border echo-fade ${
                tags.includes(tag)
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border/70 bg-background/60 text-muted-foreground hover:border-primary/50 hover:text-foreground"
              }`}
            >
              {tag}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={handleBurnAndWipe}
          disabled={!value.trim() && tags.length === 0}
          className="inline-flex items-center gap-1.5 rounded-full border border-destructive/45 bg-destructive/10 px-4 py-1.5 font-body text-[11px] text-destructive hover:bg-destructive hover:text-destructive-foreground echo-fade disabled:opacity-35 disabled:cursor-not-allowed"
        >
          <Flame className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Burn &amp; Dissolve into Ash</span>
        </button>
      </div>
    </div>
  );
};

export { UnspeakableEditor };
