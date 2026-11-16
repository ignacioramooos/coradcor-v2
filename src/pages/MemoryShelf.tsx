import { useEffect, useState, useCallback, useMemo, type CSSProperties } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Layers, List, Plus } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { EchoLogo } from "@/components/echo/EchoLogo";
import { cn } from "@/lib/utils";

interface ShelfEntry {
  id: string;
  content: string;
  label: string | null;
  created_at: string;
}

type KeepsakeKind = "stone" | "notebook" | "plant" | "flower";

const KEEPSAKE_META: Record<
  KeepsakeKind,
  { name: string; defaultLabel: string; hint: string }
> = {
  stone: { name: "Smooth Stone", defaultLabel: "truth", hint: "Grounding truth" },
  notebook: { name: "Pocket Notebook", defaultLabel: "lesson", hint: "Learned lesson" },
  plant: { name: "Small Plant", defaultLabel: "helped", hint: "Thing that helped" },
  flower: { name: "Dried Flower", defaultLabel: "keepsake", hint: "Gentle moment" },
};

const FILTERS = ["all", "lessons", "truths", "things that helped", "keepsakes"] as const;
type Filter = (typeof FILTERS)[number];

const filterToLabels = (f: Filter): string[] | null => {
  if (f === "all") return null;
  if (f === "things that helped") return ["helped", "things that helped", "plant"];
  if (f === "lessons") return ["lesson", "lessons", "notebook"];
  if (f === "keepsakes") return ["keepsake", "keepsakes", "flower"];
  return ["truth", "truths", "stone"];
};

function resolveKeepsakeKind(label: string | null, index: number): KeepsakeKind {
  const norm = (label || "").toLowerCase();
  if (norm.includes("truth") || norm.includes("stone")) return "stone";
  if (norm.includes("lesson") || norm.includes("note")) return "notebook";
  if (norm.includes("help") || norm.includes("plant")) return "plant";
  if (norm.includes("flower") || norm.includes("keep")) return "flower";
  const cycle: KeepsakeKind[] = ["stone", "notebook", "plant", "flower"];
  return cycle[index % cycle.length];
}

function KeepsakeSvg({ kind }: { kind: KeepsakeKind }) {
  switch (kind) {
    case "stone":
      return (
        <svg width="56" height="44" viewBox="0 0 64 50" aria-hidden="true">
          <ellipse cx="32" cy="43" rx="22" ry="5" fill="#2B4434" fillOpacity="0.14" />
          <path
            d="M12 31 C11 19, 24 10, 38 11 C50 12, 55 23, 52 33 C49 41, 18 42, 12 31 Z"
            fill="#C7BFB2"
            stroke="#5C5852"
            strokeWidth="1.4"
          />
          <path
            d="M21 19 C28 16, 39 17, 44 21"
            fill="none"
            stroke="#EFECE6"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
      );
    case "notebook":
      return (
        <svg width="56" height="50" viewBox="0 0 64 56" aria-hidden="true">
          <ellipse cx="32" cy="50" rx="22" ry="4.5" fill="#2B4434" fillOpacity="0.14" />
          {/* Spine & Cover in isometric tilt */}
          <path
            d="M15 16 L43 10 L51 39 L22 46 Z"
            fill="#2B4434"
            stroke="#1C2C22"
            strokeWidth="1.4"
          />
          <path
            d="M15 16 L22 46 L18 47 L11 18 Z"
            fill="#1D3024"
          />
          <line x1="25" y1="22" x2="39" y2="19" stroke="#FAF7F2" strokeWidth="1.4" strokeOpacity="0.7" />
          <line x1="27" y1="28" x2="38" y2="25.5" stroke="#FAF7F2" strokeWidth="1.2" strokeOpacity="0.5" />
        </svg>
      );
    case "plant":
      return (
        <svg width="56" height="54" viewBox="0 0 64 60" aria-hidden="true">
          <ellipse cx="32" cy="54" rx="18" ry="4" fill="#2B4434" fillOpacity="0.14" />
          {/* Clay pot */}
          <path d="M21 36 L43 36 L40 52 L24 52 Z" fill="#C48362" stroke="#8C5338" strokeWidth="1.3" />
          <ellipse cx="32" cy="36" rx="11.5" ry="3.2" fill="#D49574" stroke="#8C5338" strokeWidth="1.2" />
          {/* Leaves */}
          <path d="M32 35 C32 26, 22 22, 18 25 C21 30, 27 32, 32 35 Z" fill="#467054" />
          <path d="M32 35 C33 24, 43 19, 47 23 C43 29, 37 32, 32 35 Z" fill="#2B4434" />
          <path d="M32 35 C31 21, 32 13, 35 11 C38 17, 36 27, 32 35 Z" fill="#5D8A6B" />
        </svg>
      );
    case "flower":
    default:
      return (
        <svg width="56" height="54" viewBox="0 0 64 60" aria-hidden="true">
          <ellipse cx="32" cy="54" rx="16" ry="4" fill="#2B4434" fillOpacity="0.14" />
          {/* Glass apothecary jar */}
          <path
            d="M23 28 L41 28 L43 50 C43 52, 21 52, 21 50 Z"
            fill="#F3EFE6"
            fillOpacity="0.82"
            stroke="#7A8A80"
            strokeWidth="1.3"
          />
          <line x1="32" y1="45" x2="32" y2="16" stroke="#6E5A47" strokeWidth="1.5" />
          <circle cx="32" cy="14" r="4.5" fill="#D9A773" />
          <circle cx="27.5" cy="15" r="3" fill="#E8C89E" />
          <circle cx="36.5" cy="15" r="3" fill="#E8C89E" />
          <circle cx="32" cy="14" r="1.8" fill="#7D5835" />
        </svg>
      );
  }
}

const MemoryShelfPage = () => {
  const navigate = useNavigate();
  const [userId, setUserId] = useState<string | null>(null);
  const [entries, setEntries] = useState<ShelfEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<Filter>("all");
  const [viewMode, setViewMode] = useState<"isometric" | "list">("isometric");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Label editing state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editLabel, setEditLabel] = useState("");

  // Inline keepsake composer
  const [composerOpen, setComposerOpen] = useState(false);
  const [newKeepsakeKind, setNewKeepsakeKind] = useState<KeepsakeKind>("stone");
  const [newContent, setNewContent] = useState("");
  const [placing, setPlacing] = useState(false);

  const load = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { navigate("/login", { replace: true }); return; }
    setUserId(user.id);

    let query = supabase
      .from("memory_shelf")
      .select("id, content, label, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    const labelVariants = filterToLabels(filter);
    if (labelVariants) {
      query = query.in("label", labelVariants);
    }

    const { data } = await query;
    if (data) setEntries(data as ShelfEntry[]);
    setLoading(false);
  }, [filter, navigate]);

  useEffect(() => { load(); }, [load]);

  const handleRemove = async (id: string) => {
    const prevEntries = entries;
    setEntries((prev) => prev.filter((e) => e.id !== id));
    if (selectedId === id) setSelectedId(null);
    const { error } = await supabase.from("memory_shelf").delete().eq("id", id);
    if (error) {
      setEntries(prevEntries);
      toast.error("Could not remove keepsake. Please try again.");
    }
  };

  const handleLabelSave = async (id: string) => {
    const normalized = editLabel.trim().toLowerCase().replace(/^#/, "");
    const { error } = await supabase
      .from("memory_shelf")
      .update({ label: normalized || null } as any)
      .eq("id", id);
    if (error) {
      toast.error("Could not update label. Please try again.");
      return;
    }
    setEntries((prev) =>
      prev.map((e) => (e.id === id ? { ...e, label: normalized || null } : e))
    );
    setEditingId(null);
  };

  const handlePlaceKeepsake = async () => {
    if (!userId || !newContent.trim() || placing) return;
    setPlacing(true);
    const label = KEEPSAKE_META[newKeepsakeKind].defaultLabel;
    try {
      const { data, error } = await supabase
        .from("memory_shelf")
        .insert({
          user_id: userId,
          content: newContent.trim(),
          label,
        })
        .select("id, content, label, created_at")
        .single();

      if (error) throw error;
      if (data) {
        const saved = data as ShelfEntry;
        setFilter("all");
        setEntries((prev) => [saved, ...prev]);
        setSelectedId(saved.id);
      }
      setNewContent("");
      setComposerOpen(false);
      toast.success(`Placed ${KEEPSAKE_META[newKeepsakeKind].name} on your shelf.`);
    } catch (err) {
      console.error("Failed to place keepsake:", err);
      toast.error("Could not save keepsake right now.");
    } finally {
      setPlacing(false);
    }
  };

  const formatDate = (d: string) =>
    new Date(d).toLocaleDateString(undefined, {
      year: "numeric",
      month: "long",
      day: "numeric",
    });

  // Group into rows of 3 for warm wooden shelf planks
  const shelfRows = useMemo(() => {
    const rows: ShelfEntry[][] = [];
    for (let i = 0; i < entries.length; i += 3) {
      rows.push(entries.slice(i, i + 3));
    }
    return rows;
  }, [entries]);

  const activeEntry = useMemo(
    () => entries.find((e) => e.id === selectedId) ?? entries[0] ?? null,
    [entries, selectedId]
  );

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {/* Sticky warm-paper header */}
      <header className="sticky top-0 z-30 border-b border-border/70 bg-background/90 backdrop-blur">
        <div className="mx-auto flex w-full max-w-[840px] items-center justify-between gap-2 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <EchoLogo />
            <button
              type="button"
              onClick={() => navigate("/dashboard/room")}
              className="font-body text-[11px] inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground echo-fade bg-transparent border-none cursor-pointer p-0"
            >
              <ArrowLeft className="h-3 w-3" />
              <span>dashboard</span>
            </button>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setComposerOpen((v) => !v)}
              className="rounded-full border border-border/70 bg-card/80 px-3 py-1.5 font-body text-[11px] text-foreground hover:border-primary/40 inline-flex items-center gap-1 echo-fade"
            >
              <Plus className="h-3 w-3" aria-hidden="true" />
              <span>Place keepsake</span>
            </button>
            <button
              type="button"
              onClick={() => navigate("/dashboard/journal")}
              className="rounded-full bg-primary text-primary-foreground px-3.5 py-1.5 font-body text-[11px] echo-fade"
            >
              + Journal
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-[840px] mx-auto w-full px-4 sm:px-6 py-8">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
          <div>
            <p className="font-body text-[10px] uppercase tracking-[0.22em] text-muted-foreground">
              Tangible Sanctuary Keepsakes
            </p>
            <h1 className="font-display italic text-[32px] sm:text-[40px] text-foreground leading-tight">
              Memory Shelf
            </h1>
          </div>

          {/* 3D Isometric vs Classic List toggle */}
          <div className="inline-flex rounded-full border border-border/70 bg-card/70 p-0.5">
            <button
              type="button"
              onClick={() => setViewMode("isometric")}
              className={cn(
                "rounded-full px-3 py-1 font-body text-[11px] inline-flex items-center gap-1.5 echo-fade",
                viewMode === "isometric"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Layers className="h-3 w-3" aria-hidden="true" />
              <span>Isometric Shelf</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className={cn(
                "rounded-full px-3 py-1 font-body text-[11px] inline-flex items-center gap-1.5 echo-fade",
                viewMode === "list"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <List className="h-3 w-3" aria-hidden="true" />
              <span>Classic List</span>
            </button>
          </div>
        </div>

        {/* Inline Place a Keepsake composer */}
        {composerOpen && (
          <section className="echo-paper rounded-2xl border border-primary/30 p-5 mb-6 echo-scale-in">
            <p className="font-display italic text-[20px] text-foreground mb-1">
              Place a Keepsake on Your Shelf
            </p>
            <p className="font-body text-[11px] text-muted-foreground mb-3">
              Choose an object to represent this truth, lesson, or small victory.
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-3">
              {(Object.keys(KEEPSAKE_META) as KeepsakeKind[]).map((kind) => {
                const selected = newKeepsakeKind === kind;
                return (
                  <button
                    key={kind}
                    type="button"
                    onClick={() => setNewKeepsakeKind(kind)}
                    className={cn(
                      "rounded-xl border p-2.5 flex flex-col items-center gap-1 text-center echo-fade",
                      selected
                        ? "border-primary bg-primary/[0.08]"
                        : "border-border/70 bg-background/70 hover:border-primary/40"
                    )}
                  >
                    <KeepsakeSvg kind={kind} />
                    <span className="font-body text-[11px] font-medium text-foreground">
                      {KEEPSAKE_META[kind].name}
                    </span>
                    <span className="font-body text-[9.5px] text-muted-foreground">
                      {KEEPSAKE_META[kind].hint}
                    </span>
                  </button>
                );
              })}
            </div>

            <textarea
              value={newContent}
              onChange={(e) => setNewContent(e.target.value.slice(0, 320))}
              rows={3}
              aria-label="Keepsake reflection text"
              placeholder="Write a sentence or truth worth holding onto..."
              className="w-full rounded-xl border border-border bg-background/85 p-3 font-body text-[13px] text-foreground placeholder:text-muted-foreground outline-none focus:border-primary/60 resize-none"
            />
            <div className="mt-3 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setComposerOpen(false)}
                className="rounded-full border border-border px-3.5 py-1.5 font-body text-[11px] text-muted-foreground hover:text-foreground echo-fade"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!newContent.trim() || placing}
                onClick={handlePlaceKeepsake}
                className="rounded-full bg-primary text-primary-foreground px-4 py-1.5 font-body text-[11px] echo-fade disabled:opacity-40"
              >
                {placing ? "Placing…" : "Place on Shelf"}
              </button>
            </div>
          </section>
        )}

        {/* Filter pills */}
        <div className="flex flex-wrap gap-2 mb-7">
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => {
                if (f !== filter) {
                  setFilter(f);
                  setLoading(true);
                }
              }}
              className={`rounded-full border px-3.5 py-1.5 font-body text-[11px] echo-fade ${
                filter === f
                  ? "bg-primary text-primary-foreground border-primary"
                  : "border-border/70 bg-card/70 text-muted-foreground hover:text-foreground"
              }`}
            >
              {f}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex flex-col gap-3">
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="echo-paper rounded-[var(--radius)] border border-border/60 p-5 echo-shimmer"
              >
                <div className="h-3.5 w-3/4 rounded-full bg-muted mb-3" />
                <div className="h-2.5 w-32 rounded-full bg-muted/70" />
              </div>
            ))}
          </div>
        ) : entries.length === 0 ? (
          <div className="echo-paper rounded-[var(--radius)] border border-border/60 p-6 sm:p-8 text-center echo-rise">
            <p className="font-body text-[12px] text-muted-foreground italic">
              {filter === "all" ? "Nothing saved yet." : `No entries with label "${filter}".`}
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={() => setComposerOpen(true)}
                className="rounded-full bg-primary text-primary-foreground px-4 py-1.5 font-body text-[11px] echo-fade"
              >
                Place your first keepsake
              </button>
              <button
                type="button"
                onClick={() => navigate("/dashboard/journal")}
                className="rounded-full border border-border/70 bg-card/80 px-4 py-1.5 font-body text-[11px] text-foreground echo-fade"
              >
                Save a line from your journal
              </button>
            </div>
          </div>
        ) : viewMode === "isometric" ? (
          <div className="flex flex-col gap-6 echo-rise">
            {/* Layered 3D Isometric Oak Shelves */}
            <div
              className="rounded-2xl border border-border/70 bg-card/55 p-5 sm:p-7 flex flex-col gap-8 overflow-hidden"
              style={{ perspective: "900px" }}
            >
              {shelfRows.map((row, rowIdx) => (
                <div key={rowIdx} className="relative flex flex-col items-stretch">
                  {/* Objects sitting on this shelf plank */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 px-2 sm:px-5 pb-3 items-end">
                    {row.map((entry, colIdx) => {
                      const globalIdx = rowIdx * 3 + colIdx;
                      const kind = resolveKeepsakeKind(entry.label, globalIdx);
                      const isSelected = activeEntry?.id === entry.id;
                      return (
                        <button
                          key={entry.id}
                          type="button"
                          onClick={() => setSelectedId(entry.id)}
                          aria-pressed={isSelected}
                          style={{ "--stagger": `${globalIdx * 45}ms` } as CSSProperties}
                          className={cn(
                            "echo-rise echo-fade group relative rounded-xl border p-3.5 flex flex-col items-center text-center transition-all",
                            isSelected
                              ? "border-primary bg-background shadow-md -translate-y-1"
                              : "border-border/60 bg-background/80 hover:border-primary/45 hover:-translate-y-0.5"
                          )}
                        >
                          <div className="mb-1.5 transform group-hover:scale-105 transition-transform duration-150">
                            <KeepsakeSvg kind={kind} />
                          </div>
                          <p className="font-display italic text-[14px] text-foreground leading-snug line-clamp-2">
                            “{entry.content}”
                          </p>
                          <span className="mt-1.5 font-body text-[9.5px] uppercase tracking-wider text-muted-foreground">
                            {KEEPSAKE_META[kind].name}
                            {entry.label ? ` · #${entry.label}` : ""}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Isometric wooden plank with subtle 3D bevel */}
                  <div
                    aria-hidden="true"
                    className="h-3.5 w-full rounded-sm border border-[#B89F84]/60 shadow-[0_10px_18px_-8px_rgba(48,36,24,0.28)]"
                    style={{
                      background: "linear-gradient(180deg, #E5D4BE 0%, #D2BA9C 68%, #B99D7D 100%)",
                      transform: "rotateX(22deg)",
                      transformOrigin: "top center",
                    }}
                  />
                </div>
              ))}
            </div>

            {/* Selected Keepsake Detail Drawer Card */}
            {activeEntry && (
              <article className="echo-paper rounded-2xl border border-primary/30 p-5 sm:p-6 echo-scale-in">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <span className="font-body text-[10px] uppercase tracking-[0.18em] text-primary">
                    Inspected Keepsake · {formatDate(activeEntry.created_at)}
                  </span>
                  {activeEntry.label && (
                    <span className="rounded-full border border-primary/25 bg-primary/10 px-2.5 py-0.5 font-body text-[10px] text-foreground">
                      #{activeEntry.label}
                    </span>
                  )}
                </div>
                <p className="font-display italic text-[22px] text-foreground leading-relaxed">
                  “{activeEntry.content}”
                </p>

                <div className="mt-4 pt-3 border-t border-border/50 flex flex-wrap items-center gap-2.5">
                  {editingId === activeEntry.id ? (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <input
                        value={editLabel}
                        onChange={(e) => setEditLabel(e.target.value)}
                        onKeyDown={(e) => {
                          if (
                            e.key === "Enter" &&
                            !e.nativeEvent.isComposing &&
                            e.nativeEvent.keyCode !== 229
                          ) {
                            void handleLabelSave(activeEntry.id);
                          }
                        }}
                        aria-label="Edit keepsake label"
                        placeholder="lesson / truth / helped"
                        autoFocus
                        className="font-body text-[11px] text-foreground bg-background/80 border border-border/70 rounded-full px-3 py-0.5 focus:outline-none w-[160px]"
                      />
                      <button
                        type="button"
                        onClick={() => handleLabelSave(activeEntry.id)}
                        className="rounded-full bg-primary text-primary-foreground px-2.5 py-0.5 font-body text-[10px] echo-fade"
                      >
                        save
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="rounded-full border border-border/70 px-2.5 py-0.5 font-body text-[10px] text-muted-foreground hover:text-foreground echo-fade"
                      >
                        cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(activeEntry.id);
                        setEditLabel(activeEntry.label || "");
                      }}
                      className="rounded-full border border-border/70 bg-background/70 px-3 py-1 font-body text-[10px] text-muted-foreground hover:text-foreground echo-fade"
                    >
                      {activeEntry.label ? `Edit label (#${activeEntry.label})` : "+ Add keepsake label"}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => handleRemove(activeEntry.id)}
                    className="ml-auto rounded-full border border-border/70 px-3 py-1 font-body text-[10px] text-muted-foreground hover:text-destructive echo-fade"
                  >
                    remove keepsake
                  </button>
                </div>
              </article>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {entries.map((entry, i) => (
              <div
                key={entry.id}
                style={{ "--stagger": `${i * 45}ms` } as CSSProperties}
                className="echo-paper rounded-[var(--radius)] border border-border/60 p-4 sm:p-5 group echo-rise"
              >
                <p className="font-body text-[13px] text-foreground leading-relaxed">
                  {entry.content}
                </p>
                <div className="flex flex-wrap items-center gap-2.5 mt-3 pt-3 border-t border-border/40">
                  <p className="font-body text-[10px] text-muted-foreground">
                    {formatDate(entry.created_at)}
                  </p>

                  {editingId === entry.id ? (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <input
                        value={editLabel}
                        onChange={(e) => setEditLabel(e.target.value)}
                        onKeyDown={(e) => {
                          if (
                            e.key === "Enter" &&
                            !e.nativeEvent.isComposing &&
                            e.nativeEvent.keyCode !== 229
                          ) {
                            void handleLabelSave(entry.id);
                          }
                        }}
                        aria-label="Edit keepsake label"
                        placeholder="lesson / truth / helped"
                        autoFocus
                        className="font-body text-[11px] text-foreground bg-background/80 border border-border/70 rounded-full px-3 py-0.5 focus:outline-none w-[150px]"
                      />
                      <button
                        type="button"
                        onClick={() => handleLabelSave(entry.id)}
                        className="rounded-full bg-primary text-primary-foreground px-2.5 py-0.5 font-body text-[10px] echo-fade"
                      >
                        save
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="rounded-full border border-border/70 px-2.5 py-0.5 font-body text-[10px] text-muted-foreground hover:text-foreground echo-fade"
                      >
                        cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => { setEditingId(entry.id); setEditLabel(entry.label || ""); }}
                      className={`rounded-full border px-2.5 py-0.5 font-body text-[10px] echo-fade ${
                        entry.label
                          ? "border-primary/25 bg-primary/10 text-foreground"
                          : "border-border/60 bg-background/60 text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {entry.label ? `#${entry.label}` : "+ add label"}
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => handleRemove(entry.id)}
                    className="ml-auto rounded-full border border-transparent hover:border-border/60 px-2.5 py-0.5 font-body text-[10px] text-muted-foreground hover:text-foreground echo-fade opacity-75 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100 focus-visible:opacity-100"
                  >
                    remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};

export default MemoryShelfPage;
