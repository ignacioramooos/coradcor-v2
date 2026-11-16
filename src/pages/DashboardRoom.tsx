import { useEffect, useState, useCallback, useRef, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { ResponsiveGridLayout } from "react-grid-layout";
import "react-grid-layout/css/styles.css";
import { supabase } from "@/integrations/supabase/client";
import { EchoLogo } from "@/components/echo/EchoLogo";
import { WidgetPalette, type WidgetType } from "@/components/echo/room/WidgetPalette";
import { RoomWidget } from "@/components/echo/room/RoomWidget";
import {
  RoomEmptyState,
  type RoomPresetId,
} from "@/components/echo/room/RoomEmptyState";
import { useAppearance } from "@/hooks/use-appearance";
import { useRandomQuote, FALLBACK_QUOTES, type Quote } from "@/hooks/use-quote";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  ambientAudioEngine,
  SOUNDSCAPE_PROFILES,
  type SoundscapeProfile,
} from "@/lib/ambient-audio";

type LayoutItem = {
  i: string;
  x: number;
  y: number;
  w: number;
  h: number;
  minW?: number;
  maxW?: number;
  minH?: number;
  maxH?: number;
};
type WidgetConfig = Record<string, unknown>;

interface DashboardWidget {
  id: string;
  type: string;
  position_x: number;
  position_y: number;
  width: number;
  height: number;
  config: WidgetConfig;
}

interface DashboardWidgetRow {
  id: string;
  type: string;
  position_x: number | null;
  position_y: number | null;
  width: number | null;
  height: number | null;
  config: WidgetConfig | null;
}

const ROOM_PRESETS: {
  id: RoomPresetId;
  label: string;
  desc: string;
  widgetCount: number;
}[] = [
  {
    id: "calm",
    label: "Calm",
    desc: "Mood reflection, emotional weather, and a sticky note.",
    widgetCount: 3,
  },
  {
    id: "focused",
    label: "Focused",
    desc: "Counter, quick journal, and one thing that helped.",
    widgetCount: 3,
  },
  {
    id: "expressive",
    label: "Expressive",
    desc: "Today I Am, mood reflection, memory shelf, and quick journal.",
    widgetCount: 4,
  },
  {
    id: "steady",
    label: "Steady",
    desc: "Breathe, mood reflection, and emotional weather.",
    widgetCount: 3,
  },
];

const PRESET_LAYOUTS: Record<
  RoomPresetId,
  { type: WidgetType; x: number; y: number; w: number; h: number }[]
> = {
  calm: [
    { type: "mood_reflection", x: 0, y: 0, w: 2, h: 2 },
    { type: "emotional_weather", x: 2, y: 0, w: 2, h: 2 },
    { type: "sticky_note", x: 4, y: 0, w: 2, h: 2 },
  ],
  focused: [
    { type: "counter", x: 0, y: 0, w: 2, h: 2 },
    { type: "journal_quick", x: 2, y: 0, w: 3, h: 2 },
    { type: "one_thing_helped", x: 5, y: 0, w: 2, h: 1 },
  ],
  expressive: [
    { type: "today_i_am", x: 0, y: 0, w: 3, h: 2 },
    { type: "mood_reflection", x: 3, y: 0, w: 2, h: 2 },
    { type: "memory_shelf", x: 5, y: 0, w: 2, h: 3 },
    { type: "journal_quick", x: 0, y: 2, w: 3, h: 2 },
  ],
  steady: [
    { type: "breathe", x: 0, y: 0, w: 3, h: 2 },
    { type: "mood_reflection", x: 3, y: 0, w: 2, h: 2 },
    { type: "emotional_weather", x: 5, y: 0, w: 2, h: 2 },
  ],
};

function buildBreakpointLayout(widgets: DashboardWidget[], maxCols: number): LayoutItem[] {
  let cursorY = 0;
  return widgets.map((w) => {
    const clampedW = Math.min(Math.max(w.width, 1), maxCols);
    const fitsX = w.position_x + clampedW <= maxCols ? w.position_x : 0;
    const item: LayoutItem = {
      i: w.id,
      x: maxCols <= 2 ? 0 : fitsX,
      y: maxCols <= 2 ? cursorY : w.position_y,
      w: maxCols === 1 ? 1 : clampedW,
      h: w.height,
      minW: 1,
      maxW: Math.min(4, maxCols),
      minH: 1,
      maxH: 3,
    };
    cursorY += w.height;
    return item;
  });
}

const DashboardRoom = () => {
  const navigate = useNavigate();
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth : 1200
  );
  const [widgets, setWidgets] = useState<DashboardWidget[]>([]);
  const [loading, setLoading] = useState(true);
  const [roomError, setRoomError] = useState("");
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [presetsOpen, setPresetsOpen] = useState(false);
  const [pendingPreset, setPendingPreset] = useState<RoomPresetId | null>(null);
  const [pendingClear, setPendingClear] = useState(false);
  const [presetBusy, setPresetBusy] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const { bgUrl, bgIntensity } = useAppearance();

  // Background quote state
  const [showBgQuote, setShowBgQuote] = useState(false);
  const [bgQuoteMode, setBgQuoteMode] = useState<"random" | "selected">("random");
  const [selectedQuoteIdx, setSelectedQuoteIdx] = useState(0);
  const [activeSoundscape, setActiveSoundscape] = useState<SoundscapeProfile | null>(() =>
    ambientAudioEngine.getActiveProfile()
  );
  const [soundVolume, setSoundVolume] = useState(() =>
    Math.round(ambientAudioEngine.getVolume() * 100)
  );
  const {
    quote: randomQuote,
    loading: randomQuoteLoading,
    refresh: refreshRandomQuote,
  } = useRandomQuote();

  const activeBgQuote: Quote | null = showBgQuote
    ? bgQuoteMode === "random"
      ? randomQuote
      : FALLBACK_QUOTES[selectedQuoteIdx]
    : null;

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const obs = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setContainerWidth(entry.contentRect.width);
      }
    });
    obs.observe(el);
    setContainerWidth(el.clientWidth);
    return () => obs.disconnect();
  }, [loading]);

  const loadWidgets = useCallback(async (uid: string) => {
    setRoomError("");
    const { data, error } = await supabase
      .from("dashboard_widgets")
      .select("*")
      .eq("user_id", uid)
      .order("created_at", { ascending: true });

    if (error) {
      console.error("Failed to load room widgets:", error);
      setRoomError("We could not open your room. Please try again.");
      setLoading(false);
      return;
    }

    if (data) {
      setWidgets(
        (data as DashboardWidgetRow[]).map((d) => ({
          id: d.id,
          type: d.type,
          position_x: d.position_x ?? 0,
          position_y: d.position_y ?? 0,
          width: d.width ?? 2,
          height: d.height ?? 2,
          config: d.config || {},
        }))
      );
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    const init = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        navigate("/login", { replace: true });
        return;
      }
      setUserId(user.id);
      await loadWidgets(user.id);
    };
    init();
  }, [navigate, loadWidgets]);

  useEffect(() => {
    if (!paletteOpen) {
      document.body.style.pointerEvents = "";
    }

    return () => {
      document.body.style.pointerEvents = "";
    };
  }, [paletteOpen]);

  useEffect(() => {
    const unsub = ambientAudioEngine.subscribe(() => {
      setActiveSoundscape(ambientAudioEngine.getActiveProfile());
      setSoundVolume(Math.round(ambientAudioEngine.getVolume() * 100));
    });
    return () => {
      unsub();
      ambientAudioEngine.stop();
    };
  }, []);

  const addWidget = async (type: WidgetType) => {
    if (!userId) return;
    setRoomError("");
    const maxY = widgets.reduce((max, w) => Math.max(max, w.position_y + w.height), 0);
    const defaultWidth =
      type === "somatic_map" || type === "daily_ritual" || type === "ambient_sound" ? 3 : 2;
    const defaultHeight = type === "somatic_map" || type === "daily_ritual" ? 3 : 2;
    const baseInsert = {
      user_id: userId,
      type,
      position_x: 0,
      position_y: maxY,
      width: defaultWidth,
      height: defaultHeight,
      config: {},
    };

    let { data, error } = await supabase
      .from("dashboard_widgets")
      .insert(baseInsert)
      .select()
      .single();

    // Compatibility fallback if live DB check constraint hasn't been relaxed to allow newer widget types yet
    if (
      error &&
      (type === "grounding" ||
        type === "somatic_map" ||
        type === "ambient_sound" ||
        type === "daily_ritual") &&
      (error.code === "23514" || /dashboard_widgets_type_check/i.test(error.message || ""))
    ) {
      const fallback = await supabase
        .from("dashboard_widgets")
        .insert({
          ...baseInsert,
          type: "breathe",
          config: { widget_kind: type },
        })
        .select()
        .single();
      data = fallback.data;
      error = fallback.error;
    }

    if (error) {
      console.error("Failed to add room widget:", error);
      setRoomError("That widget could not be added. Please try again.");
      return;
    }

    if (data) {
      const row = data as DashboardWidgetRow;
      setWidgets((prev) => [
        ...prev,
        {
          id: row.id,
          type: row.type,
          position_x: row.position_x ?? 0,
          position_y: row.position_y ?? maxY,
          width: row.width ?? 2,
          height: row.height ?? 2,
          config: row.config || {},
        },
      ]);
    }
    setPaletteOpen(false);
  };

  const applyPreset = async (preset: RoomPresetId) => {
    if (!userId || presetBusy) return;
    setPresetBusy(true);
    setRoomError("");

    if (widgets.length > 0) {
      const { error: deleteError } = await supabase
        .from("dashboard_widgets")
        .delete()
        .eq("user_id", userId);

      if (deleteError) {
        console.error("Failed to clear existing room widgets:", deleteError);
        setRoomError("Could not replace your current room layout. Please try again.");
        setPresetBusy(false);
        return;
      }
    }

    const items = PRESET_LAYOUTS[preset];
    const inserts = items.map((item) => ({
      user_id: userId,
      type: item.type,
      position_x: item.x,
      position_y: item.y,
      width: item.w,
      height: item.h,
      config: {},
    }));

    const { data, error } = await supabase.from("dashboard_widgets").insert(inserts).select();

    if (error) {
      console.error("Failed to apply room preset:", error);
      setRoomError("That room preset could not be created. Please try again.");
      setPresetBusy(false);
      return;
    }

    if (data) {
      setWidgets(
        (data as DashboardWidgetRow[]).map((d) => ({
          id: d.id,
          type: d.type,
          position_x: d.position_x ?? 0,
          position_y: d.position_y ?? 0,
          width: d.width ?? 2,
          height: d.height ?? 2,
          config: d.config || {},
        }))
      );
    }

    setPendingPreset(null);
    setPendingClear(false);
    setPresetsOpen(false);
    setPresetBusy(false);
  };

  const clearRoom = async () => {
    if (!userId || presetBusy) return;
    setPresetBusy(true);
    setRoomError("");
    const prev = widgets;
    setWidgets([]);

    const { error } = await supabase.from("dashboard_widgets").delete().eq("user_id", userId);

    if (error) {
      console.error("Failed to clear room:", error);
      setWidgets(prev);
      setRoomError("Your room could not be cleared. Please try again.");
      setPresetBusy(false);
      return;
    }

    setPendingClear(false);
    setPendingPreset(null);
    setPresetsOpen(false);
    setPresetBusy(false);
  };

  const onLayoutChange = useCallback(
    (layout: readonly LayoutItem[]) => {
      layout.forEach((item) => {
        const widget = widgets.find((w) => w.id === item.i);
        if (
          widget &&
          (widget.position_x !== item.x ||
            widget.position_y !== item.y ||
            widget.width !== item.w ||
            widget.height !== item.h)
        ) {
          supabase
            .from("dashboard_widgets")
            .update({
              position_x: item.x,
              position_y: item.y,
              width: item.w,
              height: item.h,
            })
            .eq("id", item.i)
            .then(({ error }) => {
              if (error) {
                console.error("Failed to save room widget layout:", error);
              }
            });
        }
      });

      setWidgets((prev) =>
        prev.map((w) => {
          const l = layout.find((li) => li.i === w.id);
          if (!l) return w;
          return { ...w, position_x: l.x, position_y: l.y, width: l.w, height: l.h };
        })
      );
    },
    [widgets]
  );

  const removeWidget = useCallback(
    async (id: string) => {
      const prev = widgets;
      // optimistic update — vanish immediately
      setWidgets((current) => current.filter((w) => w.id !== id));
      const { error } = await supabase.from("dashboard_widgets").delete().eq("id", id);
      if (error) {
        console.error("Failed to remove widget:", error);
        setRoomError("That widget could not be removed. It will return on next reload.");
        setWidgets(prev);
      }
    },
    [widgets]
  );

  const isMobileLayout = containerWidth < 640;

  const layouts = useMemo(
    () => ({
      lg: buildBreakpointLayout(widgets, 12),
      md: buildBreakpointLayout(widgets, 8),
      sm: buildBreakpointLayout(widgets, 6),
      xs: buildBreakpointLayout(widgets, 2),
      xxs: buildBreakpointLayout(widgets, 1),
    }),
    [widgets]
  );

  const sortedMobileWidgets = useMemo(
    () =>
      [...widgets].sort((a, b) => a.position_y - b.position_y || a.position_x - b.position_x),
    [widgets]
  );

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center bg-background">
        <p className="font-body text-[12px] text-muted-foreground">Loading…</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col relative">
      {/* Background image layer */}
      {bgUrl && (
        <div
          className="fixed inset-0 pointer-events-none -z-10 bg-cover bg-center bg-no-repeat"
          style={{ backgroundImage: `url(${bgUrl})`, opacity: bgIntensity / 100 }}
        />
      )}

      {/* Background quote overlay */}
      {activeBgQuote && !randomQuoteLoading && (
        <div className="fixed inset-0 pointer-events-none z-0 flex items-center justify-center px-8">
          <div className="text-center max-w-2xl">
            <p className="font-display italic text-[28px] sm:text-[40px] md:text-[52px] text-foreground opacity-[0.08] leading-tight">
              "{activeBgQuote.text}"
            </p>
            <p className="font-body text-[11px] sm:text-[13px] text-foreground opacity-[0.08] mt-3 tracking-wide">
              — {activeBgQuote.author}
            </p>
          </div>
        </div>
      )}

      {/* Header */}
      <header className="sticky top-0 z-50 flex flex-wrap items-center justify-between gap-2 px-4 sm:px-6 py-3 bg-background/85 backdrop-blur-md border-b border-border pointer-events-auto">
        <div className="flex items-center gap-3 sm:gap-4">
          <EchoLogo />
          <button
            type="button"
            onClick={() => navigate("/dashboard")}
            className="font-body text-[11px] text-muted-foreground hover:text-foreground echo-fade"
          >
            ← dashboard
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:gap-4">
          <button
            type="button"
            onClick={() => navigate("/dashboard/patterns")}
            className="font-body text-[11px] text-muted-foreground hover:text-foreground echo-fade"
          >
            patterns
          </button>

          {/* Room Presets control */}
          <Popover
            open={presetsOpen}
            onOpenChange={(open) => {
              setPresetsOpen(open);
              if (!open) {
                setPendingPreset(null);
                setPendingClear(false);
              }
            }}
          >
            <PopoverTrigger asChild>
              <button
                type="button"
                aria-label="Room presets"
                className={`font-body text-[11px] echo-fade ${
                  presetsOpen
                    ? "text-foreground border-b border-primary"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                presets
              </button>
            </PopoverTrigger>
            <PopoverContent
              align="end"
              className="echo-paper rounded-xl border border-border p-0 shadow-lg w-[300px]"
            >
              <div className="px-4 py-3.5 border-b border-border/70">
                <p className="font-display italic text-[16px] text-foreground leading-tight">
                  Room presets
                </p>
                <p className="font-body text-[10px] text-muted-foreground mt-1">
                  Arrange your space or start fresh.
                </p>
              </div>

              {pendingPreset ? (
                <div className="p-4 flex flex-col gap-3">
                  <p className="font-body text-[12px] text-foreground leading-relaxed">
                    Replace your current layout with{" "}
                    <span className="font-display italic text-[15px]">
                      {ROOM_PRESETS.find((p) => p.id === pendingPreset)?.label}
                    </span>
                    ?
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={presetBusy}
                      onClick={() => applyPreset(pendingPreset)}
                      className="rounded-full bg-primary text-primary-foreground px-3.5 py-1.5 font-body text-[11px] hover:opacity-90 echo-fade disabled:opacity-40"
                    >
                      {presetBusy ? "Applying…" : "Replace layout"}
                    </button>
                    <button
                      type="button"
                      disabled={presetBusy}
                      onClick={() => setPendingPreset(null)}
                      className="rounded-full border border-border bg-card/60 px-3.5 py-1.5 font-body text-[11px] text-muted-foreground hover:text-foreground echo-fade"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : pendingClear ? (
                <div className="p-4 flex flex-col gap-3">
                  <p className="font-body text-[12px] text-foreground leading-relaxed">
                    Clear all {widgets.length} widget{widgets.length === 1 ? "" : "s"} from your
                    room?
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={presetBusy}
                      onClick={clearRoom}
                      className="rounded-full bg-destructive text-destructive-foreground px-3.5 py-1.5 font-body text-[11px] hover:opacity-90 echo-fade disabled:opacity-40"
                    >
                      {presetBusy ? "Clearing…" : "Clear room"}
                    </button>
                    <button
                      type="button"
                      disabled={presetBusy}
                      onClick={() => setPendingClear(false)}
                      className="rounded-full border border-border bg-card/60 px-3.5 py-1.5 font-body text-[11px] text-muted-foreground hover:text-foreground echo-fade"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className="p-3 flex flex-col gap-1.5">
                  {ROOM_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      disabled={presetBusy}
                      onClick={() => {
                        if (widgets.length === 0) {
                          applyPreset(p.id);
                        } else {
                          setPendingPreset(p.id);
                        }
                      }}
                      className="w-full rounded-xl border border-border/70 bg-background/60 px-3 py-2.5 text-left hover:border-primary/45 hover:bg-card echo-fade disabled:opacity-40"
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-display italic text-[16px] text-foreground">
                          {p.label}
                        </span>
                        <span className="font-body text-[10px] text-muted-foreground">
                          {p.widgetCount} widgets
                        </span>
                      </div>
                      <p className="font-body text-[10px] text-muted-foreground mt-0.5 leading-snug">
                        {p.desc}
                      </p>
                    </button>
                  ))}

                  {widgets.length > 0 && (
                    <div className="pt-2 mt-1 border-t border-border/70 flex justify-between items-center px-1">
                      <span className="font-body text-[10px] text-muted-foreground">
                        Start over
                      </span>
                      <button
                        type="button"
                        onClick={() => setPendingClear(true)}
                        className="font-body text-[11px] text-muted-foreground hover:text-destructive echo-fade"
                      >
                        Reset room
                      </button>
                    </div>
                  )}
                </div>
              )}
            </PopoverContent>
          </Popover>

          {/* Background quote control */}
          <Popover>
            <PopoverTrigger asChild>
              <button
                type="button"
                aria-label="Background quote"
                className={`font-body text-[11px] echo-fade ${
                  showBgQuote
                    ? "text-foreground border-b border-primary"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                quote
              </button>
            </PopoverTrigger>
            <PopoverContent
              align="end"
              className="echo-paper rounded-xl border border-border p-0 shadow-lg w-[290px]"
            >
              <div className="p-4 border-b border-border/70">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-display italic text-[16px] text-foreground">
                    Background quote
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowBgQuote((v) => !v)}
                    className={`rounded-full font-body text-[10px] px-3 py-1 border echo-fade ${
                      showBgQuote
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-card/60 text-muted-foreground hover:border-primary/45 hover:text-foreground"
                    }`}
                  >
                    {showBgQuote ? "on" : "off"}
                  </button>
                </div>
                <p className="font-body text-[10px] text-muted-foreground mt-1">
                  Displays a quote subtly behind your widgets.
                </p>
              </div>

              {showBgQuote && (
                <div className="p-4 flex flex-col gap-3">
                  {/* Mode selector */}
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setBgQuoteMode("random")}
                      className={`rounded-full font-body text-[10px] px-3 py-1 border echo-fade ${
                        bgQuoteMode === "random"
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-card/60 text-muted-foreground hover:border-primary/45 hover:text-foreground"
                      }`}
                    >
                      random
                    </button>
                    <button
                      type="button"
                      onClick={() => setBgQuoteMode("selected")}
                      className={`rounded-full font-body text-[10px] px-3 py-1 border echo-fade ${
                        bgQuoteMode === "selected"
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-card/60 text-muted-foreground hover:border-primary/45 hover:text-foreground"
                      }`}
                    >
                      choose
                    </button>
                  </div>

                  {bgQuoteMode === "random" ? (
                    <div className="flex flex-col gap-2">
                      {randomQuote && (
                        <p className="font-display italic text-[14px] text-foreground leading-snug line-clamp-2">
                          "{randomQuote.text}"
                        </p>
                      )}
                      <button
                        type="button"
                        onClick={refreshRandomQuote}
                        disabled={randomQuoteLoading}
                        className="font-body text-[10px] text-primary hover:opacity-80 echo-fade self-start disabled:opacity-40"
                      >
                        ↺ new quote
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-1 max-h-[200px] overflow-y-auto pr-1">
                      {FALLBACK_QUOTES.map((q, i) => (
                        <button
                          key={i}
                          type="button"
                          onClick={() => setSelectedQuoteIdx(i)}
                          className={`rounded-lg text-left px-2.5 py-2 font-body text-[10px] leading-snug echo-fade ${
                            selectedQuoteIdx === i
                              ? "bg-primary text-primary-foreground"
                              : "text-muted-foreground hover:text-foreground hover:bg-muted/70"
                          }`}
                        >
                          "{q.text}"
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </PopoverContent>
          </Popover>

          {/* Ambient Soundscapes control */}
          <Popover>
            <PopoverTrigger asChild>
              <button
                type="button"
                aria-label="Ambient soundscapes"
                className={`font-body text-[11px] echo-fade inline-flex items-center gap-1.5 ${
                  activeSoundscape
                    ? "text-foreground border-b border-primary"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {activeSoundscape && (
                  <span className="h-1.5 w-1.5 rounded-full bg-primary echo-pulse-dot" aria-hidden="true" />
                )}
                <span>soundscapes</span>
              </button>
            </PopoverTrigger>
            <PopoverContent
              align="end"
              className="echo-paper rounded-xl border border-border p-0 shadow-lg w-[300px]"
            >
              <div className="p-4 border-b border-border/70 flex items-center justify-between gap-2">
                <div>
                  <p className="font-display italic text-[16px] text-foreground leading-tight">
                    Ambient Soundscapes
                  </p>
                  <p className="font-body text-[10px] text-muted-foreground mt-0.5">
                    Generative WebAudio comfort textures.
                  </p>
                </div>
                {activeSoundscape && (
                  <button
                    type="button"
                    onClick={() => {
                      ambientAudioEngine.stop();
                      setActiveSoundscape(null);
                    }}
                    className="rounded-full border border-border bg-card/70 px-2.5 py-0.5 font-body text-[10px] text-muted-foreground hover:text-foreground echo-fade"
                  >
                    Mute
                  </button>
                )}
              </div>

              <div className="p-3 flex flex-col gap-1.5">
                {SOUNDSCAPE_PROFILES.map((profile) => {
                  const isPlaying = activeSoundscape === profile.id;
                  return (
                    <button
                      key={profile.id}
                      type="button"
                      aria-pressed={isPlaying}
                      onClick={() => {
                        if (isPlaying) {
                          ambientAudioEngine.stop();
                          setActiveSoundscape(null);
                        } else {
                          ambientAudioEngine.start(profile.id);
                          setActiveSoundscape(profile.id);
                        }
                      }}
                      className={`w-full rounded-xl border px-3 py-2 text-left echo-fade ${
                        isPlaying
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border/70 bg-background/60 text-foreground hover:border-primary/45 hover:bg-card"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display italic text-[15px] leading-tight">
                          {profile.label}
                        </span>
                        <span className="font-body text-[9px] uppercase tracking-wider opacity-80">
                          {isPlaying ? "Playing" : "Play"}
                        </span>
                      </div>
                      <p
                        className={`font-body text-[10px] mt-0.5 leading-snug ${
                          isPlaying ? "opacity-85" : "text-muted-foreground"
                        }`}
                      >
                        {profile.desc}
                      </p>
                    </button>
                  );
                })}

                <div className="pt-2 mt-1 border-t border-border/70 flex items-center gap-2 px-1">
                  <span className="font-body text-[10px] text-muted-foreground shrink-0">
                    Volume
                  </span>
                  <input
                    type="range"
                    min={5}
                    max={100}
                    value={soundVolume}
                    aria-label="Sanctuary soundscape volume"
                    onChange={(e) => {
                      const next = Number(e.target.value);
                      setSoundVolume(next);
                      ambientAudioEngine.setVolume(next / 100);
                    }}
                    className="flex-1 accent-primary cursor-pointer"
                  />
                  <span className="font-body text-[10px] tabular-nums text-muted-foreground w-7 text-right">
                    {soundVolume}%
                  </span>
                </div>
              </div>
            </PopoverContent>
          </Popover>

          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            className="font-body text-[11px] sm:text-[12px] rounded-full bg-primary text-primary-foreground px-3.5 sm:px-4 py-1.5 hover:opacity-90 echo-fade shadow-sm"
          >
            + Add widget
          </button>
        </div>
      </header>

      {/* Content */}
      <main
        ref={containerRef}
        className="relative z-10 flex-1 flex flex-col px-4 pb-8 pointer-events-auto"
      >
        {roomError && (
          <div className="mx-auto mt-4 flex w-full max-w-[560px] items-center justify-between gap-4 rounded-xl border border-border bg-card/80 px-4 py-3 shadow-sm">
            <p className="font-body text-[12px] text-foreground">{roomError}</p>
            {userId && (
              <button
                type="button"
                onClick={() => loadWidgets(userId)}
                className="shrink-0 font-body text-[11px] text-primary underline hover:opacity-80"
              >
                retry
              </button>
            )}
          </div>
        )}
        {widgets.length === 0 ? (
          <div className="flex-1 flex items-center justify-center">
            <RoomEmptyState onSelectPreset={applyPreset} />
          </div>
        ) : isMobileLayout ? (
          <div className="mt-4 flex flex-col gap-4 w-full">
            {sortedMobileWidgets.map((w) => (
              <div
                key={w.id}
                style={{ minHeight: Math.max(200, w.height * 110) }}
                className="w-full rounded-2xl border border-border bg-card/75 backdrop-blur-sm shadow-sm overflow-hidden echo-rise"
              >
                <RoomWidget
                  id={w.id}
                  type={w.type}
                  config={w.config}
                  onRemove={() => removeWidget(w.id)}
                />
              </div>
            ))}
          </div>
        ) : (
          <ResponsiveGridLayout
            className="mt-4"
            width={containerWidth}
            breakpoints={{ lg: 1200, md: 996, sm: 768, xs: 480, xxs: 0 }}
            cols={{ lg: 12, md: 8, sm: 6, xs: 2, xxs: 1 }}
            rowHeight={120}
            margin={[16, 16]}
            layouts={layouts}
            onLayoutChange={onLayoutChange}
          >
            {widgets.map((w) => (
              <div
                key={w.id}
                className="rounded-2xl border border-border bg-card/75 backdrop-blur-sm shadow-sm hover:shadow-md transition-shadow duration-200 overflow-hidden echo-rise"
              >
                <RoomWidget
                  id={w.id}
                  type={w.type}
                  config={w.config}
                  onRemove={() => removeWidget(w.id)}
                />
              </div>
            ))}
          </ResponsiveGridLayout>
        )}
      </main>

      <WidgetPalette open={paletteOpen} onOpenChange={setPaletteOpen} onAdd={addWidget} />
    </div>
  );
};

export default DashboardRoom;
