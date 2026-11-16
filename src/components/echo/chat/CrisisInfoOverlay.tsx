import { X } from "lucide-react";

interface CrisisInfoOverlayProps {
  onClose: () => void;
}

const CRISIS_LINES: {
  country: string;
  line: string;
  hours: string;
  href?: string;
}[] = [
  { country: "Uruguay — Línea Vida", line: "0800 0767 · *0767 (celular)", hours: "24hs", href: "tel:08000767" },
  { country: "Uruguay — Apoyo emocional (MSP)", line: "0800 1920", hours: "24hs", href: "tel:08001920" },
  { country: "Uruguay — Contás Conmigo (Jóvenes)", line: "WhatsApp 099 019 500", hours: "14–22hs", href: "https://wa.me/59899019500" },
  { country: "Uruguay — Emergencias", line: "911 / 105", hours: "24hs", href: "tel:911" },
  { country: "Argentina", line: "135 (Centro de Asistencia al Suicida)", hours: "24hs", href: "tel:135" },
  { country: "Chile", line: "600 360 7777", hours: "24hs", href: "tel:6003607777" },
  { country: "Colombia", line: "106 (Línea de la Vida)", hours: "24hs", href: "tel:106" },
  { country: "España", line: "024", hours: "24hs", href: "tel:024" },
  { country: "México", line: "800 290 0024", hours: "24hs", href: "tel:8002900024" },
  { country: "United States", line: "988 Suicide & Crisis Lifeline", hours: "24/7", href: "tel:988" },
  { country: "United Kingdom", line: "116 123 (Samaritans)", hours: "24/7", href: "tel:116123" },
  { country: "Canada", line: "988", hours: "24/7", href: "tel:988" },
  { country: "Brasil", line: "188 (CVV)", hours: "24hs", href: "tel:188" },
  { country: "France", line: "3114", hours: "24/7", href: "tel:3114" },
];

export const CrisisInfoOverlay = ({ onClose }: CrisisInfoOverlayProps) => (
  <div className="absolute inset-0 bg-background z-50 flex flex-col overflow-y-auto">
    <div className="border-b border-border/70 px-4 py-2.5 flex items-center justify-between flex-shrink-0">
      <span className="font-body text-[11px] uppercase tracking-widest">
        Crisis Resources
      </span>
      <button type="button" onClick={onClose} className="text-foreground hover:opacity-70 echo-fade p-1">
        <X size={14} />
      </button>
    </div>
    <div className="px-4 py-4 max-w-echo mx-auto w-full">
      <p className="font-body text-[12px] text-muted-foreground mb-3">
        If the person you're speaking with is in crisis, share the relevant number below.
      </p>
      <div className="flex flex-col">
        {CRISIS_LINES.map((c) => (
          <div key={c.country} className="border-b border-border/60 py-2 flex items-center justify-between gap-3">
            <span className="font-body text-[12px] text-foreground">{c.country}</span>
            {c.href ? (
              <a
                href={c.href}
                target={c.href.startsWith("http") ? "_blank" : undefined}
                rel={c.href.startsWith("http") ? "noopener noreferrer" : undefined}
                className="font-body text-[11px] text-foreground underline underline-offset-2 hover:text-primary"
              >
                {c.line} — {c.hours}
              </a>
            ) : (
              <span className="font-body text-[11px] text-muted-foreground">{c.line} — {c.hours}</span>
            )}
          </div>
        ))}
      </div>
      <p className="font-body text-[11px] text-muted-foreground mt-4">
        Full directory:{" "}
        <a href="https://findahelpline.com" target="_blank" rel="noopener noreferrer" className="underline">
          findahelpline.com
        </a>
      </p>
    </div>
  </div>
);

