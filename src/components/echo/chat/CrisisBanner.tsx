import { AlertTriangle, ChevronDown, ChevronUp, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { OFFLINE_HOTLINE_DIRECTORY } from "@/lib/crisis-detector";

interface CrisisBannerProps {
  collapsed?: boolean;
  engineLabel?: string;
}

const CrisisBanner = ({ collapsed: initialCollapsed, engineLabel = "Edge Safety Interceptor · Offline-Ready" }: CrisisBannerProps) => {
  const [collapsed, setCollapsed] = useState(initialCollapsed ?? false);
  const [showFullDirectory, setShowFullDirectory] = useState(false);

  if (collapsed) {
    return (
      <div className="bg-foreground text-background px-3 py-1 flex items-center justify-between flex-shrink-0">
        <span className="font-body text-[11px] inline-flex items-center gap-1.5">
          <AlertTriangle size={12} strokeWidth={1.75} aria-hidden="true" />
          Crisis resources available
        </span>
        <button
          type="button"
          onClick={() => setCollapsed(false)}
          aria-label="Expand crisis resources"
          className="echo-fade p-1"
        >
          <ChevronDown size={13} />
        </button>
      </div>
    );
  }

  return (
    <div className="bg-foreground text-background px-3 py-2.5 flex items-start justify-between gap-2 flex-shrink-0">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2 mb-1">
          <span className="inline-flex items-center gap-1 rounded-full bg-background/15 px-2 py-0.5 font-body text-[9px] uppercase tracking-[0.16em] text-background/95">
            <ShieldCheck size={10} aria-hidden="true" />
            {engineLabel}
          </span>
        </div>
        <p className="font-body text-[12px] leading-tight">
          If you or someone you know is in immediate danger, please contact emergency services or a
          crisis line.
        </p>
        <p className="font-body text-[11px] mt-1 opacity-90">
          Uruguay:{" "}
          <a href="tel:08000767" className="underline">0800 0767</a>{" "}·{" "}
          <a href="tel:*0767" className="underline">*0767</a> (Línea Vida 24hs) ·{" "}
          <a href="tel:08001920" className="underline">0800 1920</a> (ASSE / MSP)
        </p>
        <p className="font-body text-[11px] opacity-85 mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <span>
            International:{" "}
            <a
              href="https://findahelpline.com"
              target="_blank"
              rel="noopener noreferrer"
              className="underline"
            >
              findahelpline.com
            </a>
          </span>
          <button
            type="button"
            onClick={() => setShowFullDirectory((v) => !v)}
            className="underline font-body text-[10px] opacity-85 hover:opacity-100 bg-transparent border-none p-0 text-background cursor-pointer"
          >
            {showFullDirectory ? "Hide offline directory" : "View offline directory"}
          </button>
        </p>
        {showFullDirectory && (
          <div className="mt-2 pt-2 border-t border-background/20 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1">
            {OFFLINE_HOTLINE_DIRECTORY.map((entry) => (
              <div key={entry.country} className="flex items-center justify-between gap-2 font-body text-[10px]">
                <span className="opacity-80 truncate">{entry.country}</span>
                <a
                  href={entry.href}
                  target={entry.href.startsWith("http") ? "_blank" : undefined}
                  rel={entry.href.startsWith("http") ? "noopener noreferrer" : undefined}
                  className="underline shrink-0"
                >
                  {entry.line}
                </a>
              </div>
            ))}
          </div>
        )}
      </div>
      <button
        type="button"
        onClick={() => setCollapsed(true)}
        aria-label="Collapse crisis resources"
        className="flex-shrink-0 echo-fade p-1"
      >
        <ChevronUp size={14} strokeWidth={1.5} />
      </button>
    </div>
  );
};

export { CrisisBanner };
