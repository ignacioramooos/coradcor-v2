import { useEffect, useState } from "react";
import { Activity, RotateCcw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

export interface SomaticSelection {
  regionId: SomaticRegionId;
  sensation: string;
}

export type SomaticRegionId =
  | "head"
  | "throat"
  | "shoulders"
  | "chest"
  | "gut"
  | "hands";

interface SomaticRegionMeta {
  id: SomaticRegionId;
  label: string;
  emotionHint: string;
  cx: number;
  cy: number;
  r: number;
}

export const SOMATIC_REGIONS: readonly SomaticRegionMeta[] = [
  {
    id: "head",
    label: "Head / Brow",
    emotionHint: "Overthinking, racing mind, mental fatigue",
    cx: 80,
    cy: 30,
    r: 13,
  },
  {
    id: "throat",
    label: "Throat",
    emotionHint: "Unspoken words, holding back tears",
    cx: 80,
    cy: 56,
    r: 10,
  },
  {
    id: "shoulders",
    label: "Shoulders",
    emotionHint: "Carrying too much responsibility or vigilance",
    cx: 48,
    cy: 76,
    r: 11,
  },
  {
    id: "chest",
    label: "Chest / Heart",
    emotionHint: "Anxiety, ache, grief, or tightness",
    cx: 80,
    cy: 90,
    r: 14,
  },
  {
    id: "gut",
    label: "Gut / Stomach",
    emotionHint: "Dread, nervous butterflies, uneasiness",
    cx: 80,
    cy: 126,
    r: 13,
  },
  {
    id: "hands",
    label: "Hands",
    emotionHint: "Restlessness, tension, urge to brace",
    cx: 118,
    cy: 124,
    r: 10,
  },
];

export const SOMATIC_SENSATIONS = [
  "Tightness",
  "Heaviness",
  "Heat",
  "Flutter",
  "Numbness",
] as const;

interface SomaticBodyMapWidgetProps {
  widgetId?: string;
  config?: Record<string, any>;
  onRemove?: () => void;
  compact?: boolean;
  value?: SomaticSelection[];
  onSelectChange?: (selections: SomaticSelection[]) => void;
}

function parseInitialSelections(raw: unknown): SomaticSelection[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter(
    (item): item is SomaticSelection =>
      Boolean(item) &&
      typeof item === "object" &&
      typeof item.regionId === "string" &&
      typeof item.sensation === "string"
  );
}

const SomaticBodyMapWidget = ({
  widgetId,
  config,
  compact = false,
  value,
  onSelectChange,
}: SomaticBodyMapWidgetProps) => {
  const [selections, setSelections] = useState<SomaticSelection[]>(() =>
    value ?? parseInitialSelections(config?.somaticSelections)
  );
  const [activeRegion, setActiveRegion] = useState<SomaticRegionId>(
    (selections[0]?.regionId as SomaticRegionId) || "chest"
  );

  useEffect(() => {
    if (value !== undefined) {
      setSelections(value);
    }
  }, [value]);

  const persist = async (next: SomaticSelection[]) => {
    onSelectChange?.(next);
    if (!widgetId) return;
    const { error } = await supabase
      .from("dashboard_widgets")
      .update({
        config: {
          ...(config ?? {}),
          somaticSelections: next,
        },
      })
      .eq("id", widgetId);
    if (error) {
      console.error("Failed to persist somatic body map:", error);
    }
  };

  const handleToggleSensation = (sensation: string) => {
    const existingIdx = selections.findIndex((s) => s.regionId === activeRegion);
    let next: SomaticSelection[];
    if (existingIdx >= 0 && selections[existingIdx].sensation === sensation) {
      next = selections.filter((s) => s.regionId !== activeRegion);
    } else if (existingIdx >= 0) {
      next = selections.map((s) =>
        s.regionId === activeRegion ? { regionId: activeRegion, sensation } : s
      );
    } else {
      next = [...selections, { regionId: activeRegion, sensation }];
    }
    setSelections(next);
    void persist(next);
  };

  const activeMeta =
    SOMATIC_REGIONS.find((r) => r.id === activeRegion) ?? SOMATIC_REGIONS[3];
  const currentSensation = selections.find((s) => s.regionId === activeRegion)?.sensation;

  return (
    <div
      className={cn(
        "echo-paper h-full w-full overflow-y-auto rounded-[calc(var(--radius)+6px)] border border-border p-4 flex flex-col justify-between gap-3",
        compact && "border-border/70 bg-background/70"
      )}
    >
      <div className="flex items-start justify-between gap-2 pr-12">
        <div>
          <div className="flex items-center gap-1.5">
            <Activity className="h-3.5 w-3.5 text-primary shrink-0" aria-hidden="true" />
            <h3 className="font-display italic text-[19px] leading-tight text-foreground">
              Somatic Body Map
            </h3>
          </div>
          <p className="font-body text-[10px] text-muted-foreground mt-0.5">
            Tap where tension lives right now to connect body &amp; emotion.
          </p>
        </div>
      </div>

      <div className={cn("flex items-center gap-4", compact ? "flex-col sm:flex-row" : "flex-col")}>
        {/* Minimalist Human Silhouette SVG */}
        <svg
          width="140"
          height="168"
          viewBox="0 0 160 190"
          role="group"
          aria-label="Somatic Body Silhouette Map"
          className="shrink-0 select-none"
          onMouseDown={(e) => e.stopPropagation()}
        >
          {/* Silhouette outline */}
          <g
            fill="none"
            stroke="currentColor"
            strokeOpacity="0.28"
            strokeWidth="1.6"
            className="text-foreground"
          >
            <circle cx="80" cy="30" r="16" />
            <path d="M72 45 L72 56 L50 64 C40 68 35 79 34 94 L30 132 M88 45 L88 56 L110 64 C120 68 125 79 126 94 L130 132" />
            <path d="M54 65 L57 142 L103 142 L106 65" />
            <path d="M62 142 L60 182 M98 142 L100 182" />
          </g>

          {/* Interactive Tension Hotspots */}
          {SOMATIC_REGIONS.map((region) => {
            const matched = selections.find((s) => s.regionId === region.id);
            const selected = activeRegion === region.id;
            const mirrorCx =
              region.id === "shoulders" ? 112 : region.id === "hands" ? 42 : null;
            return (
              <g key={region.id}>
                {mirrorCx !== null && (
                  <circle
                    cx={mirrorCx}
                    cy={region.cy}
                    r={region.r}
                    aria-hidden="true"
                    className="pointer-events-none transition-all duration-150"
                    fill={
                      matched
                        ? "hsl(var(--primary) / 0.28)"
                        : selected
                          ? "hsl(var(--primary) / 0.12)"
                          : "transparent"
                    }
                    stroke={
                      selected || matched
                        ? "hsl(var(--primary) / 0.75)"
                        : "hsl(var(--muted-foreground) / 0.28)"
                    }
                    strokeWidth={selected ? 1.5 : 1}
                    strokeDasharray="2 2"
                  />
                )}
                <circle
                  cx={region.cx}
                  cy={region.cy}
                  r={region.r}
                  role="button"
                  tabIndex={0}
                  aria-label={`Select ${region.label} body zone`}
                  aria-pressed={selected}
                  onMouseDown={(e) => e.stopPropagation()}
                  onClick={() => setActiveRegion(region.id)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      setActiveRegion(region.id);
                    } else if (e.key === " ") {
                      e.preventDefault();
                    }
                  }}
                  onKeyUp={(e) => {
                    if (e.key === " ") {
                      e.preventDefault();
                      setActiveRegion(region.id);
                    }
                  }}
                  className="cursor-pointer transition-all duration-150"
                  fill={
                    matched
                      ? "hsl(var(--primary) / 0.38)"
                      : selected
                        ? "hsl(var(--primary) / 0.16)"
                        : "transparent"
                  }
                  stroke={
                    selected || matched
                      ? "hsl(var(--primary))"
                      : "hsl(var(--muted-foreground) / 0.45)"
                  }
                  strokeWidth={selected ? 2 : 1.2}
                />
                <title>{region.label}</title>
              </g>
            );
          })}
        </svg>

        {/* Region Details + Sensation Tags */}
        <div className="flex-1 min-w-0 w-full flex flex-col gap-2">
          <div className="flex flex-wrap gap-1">
            {SOMATIC_REGIONS.map((region) => {
              const hasSensation = selections.some((s) => s.regionId === region.id);
              const isSelected = activeRegion === region.id;
              return (
                <button
                  key={region.id}
                  type="button"
                  onMouseDown={(e) => e.stopPropagation()}
                  onClick={() => setActiveRegion(region.id)}
                  className={cn(
                    "rounded-full border px-2 py-0.5 font-body text-[10px] echo-fade",
                    isSelected
                      ? "border-primary bg-primary text-primary-foreground"
                      : hasSensation
                        ? "border-primary/45 bg-primary/10 text-primary"
                        : "border-border bg-background/80 text-muted-foreground hover:text-foreground"
                  )}
                >
                  {region.label}
                </button>
              );
            })}
          </div>

          <div className="rounded-lg border border-border/70 bg-background/70 px-3 py-2">
            <p className="font-body text-[11px] font-medium text-foreground">
              {activeMeta.label}
            </p>
            <p className="font-body text-[10px] text-muted-foreground mt-0.5">
              {activeMeta.emotionHint}
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {SOMATIC_SENSATIONS.map((sens) => {
              const chosen = currentSensation === sens;
              return (
                <button
                  key={sens}
                  type="button"
                  onMouseDown={(e) => e.stopPropagation()}
                  onClick={() => handleToggleSensation(sens)}
                  aria-pressed={chosen}
                  className={cn(
                    "rounded-full border px-2.5 py-0.5 font-body text-[10px] echo-fade",
                    chosen
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-background/70 text-foreground hover:border-primary/40"
                  )}
                >
                  {sens}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Recorded Summary + Reset */}
      <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-border/60">
        <p className="font-body text-[10px] text-muted-foreground truncate">
          {selections.length > 0
            ? selections
                .map((s) => {
                  const lbl =
                    SOMATIC_REGIONS.find((r) => r.id === s.regionId)?.label ?? s.regionId;
                  return `${lbl}: ${s.sensation}`;
                })
                .join(" · ")
            : "Tap a body zone and pick what sensation fits."}
        </p>
        {selections.length > 0 && (
          <button
            type="button"
            onMouseDown={(e) => e.stopPropagation()}
            onClick={() => {
              setSelections([]);
              void persist([]);
            }}
            className="inline-flex items-center gap-1 font-body text-[10px] text-muted-foreground hover:text-foreground shrink-0"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            <span>Clear</span>
          </button>
        )}
      </div>
    </div>
  );
};

export default SomaticBodyMapWidget;
export { SomaticBodyMapWidget };
