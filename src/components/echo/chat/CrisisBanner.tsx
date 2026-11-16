import { AlertTriangle, ChevronDown, ChevronUp } from "lucide-react";
import { useState } from "react";

interface CrisisBannerProps {
  collapsed?: boolean;
}

const CrisisBanner = ({ collapsed: initialCollapsed }: CrisisBannerProps) => {
  const [collapsed, setCollapsed] = useState(initialCollapsed ?? false);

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
    <div className="bg-foreground text-background px-3 py-2 flex items-start justify-between gap-2 flex-shrink-0">
      <div>
        <p className="font-body text-[12px] leading-tight">
          If you or someone you know is in immediate danger, please contact emergency services or a
          crisis line.
        </p>
        <p className="font-body text-[11px] mt-0.5 opacity-85">
          Uruguay:{" "}
          <a href="tel:08000767" className="underline">0800 0767</a>{" "}·{" "}
          <a href="tel:*0767" className="underline">*0767</a> (Línea Vida 24hs) ·{" "}
          <a href="tel:08001920" className="underline">0800 1920</a> (MSP)
        </p>
        <p className="font-body text-[11px] opacity-80">
          International:{" "}
          <a
            href="https://findahelpline.com"
            target="_blank"
            rel="noopener noreferrer"
            className="underline"
          >
            findahelpline.com
          </a>
        </p>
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
