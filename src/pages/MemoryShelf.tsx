import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { EchoLogo } from "@/components/echo/EchoLogo";

interface ShelfEntry {
  id: string;
  content: string;
  label: string | null;
  created_at: string;
}

const FILTERS = ["all", "lessons", "truths", "things that helped"] as const;
type Filter = (typeof FILTERS)[number];

const filterToLabels = (f: Filter): string[] | null => {
  if (f === "all") return null;
  if (f === "things that helped") return ["helped", "things that helped"];
  if (f === "lessons") return ["lesson", "lessons"];
  return ["truth", "truths"];
};

const MemoryShelfPage = () => {
  const navigate = useNavigate();
  const [entries, setEntries] = useState<ShelfEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<Filter>("all");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editLabel, setEditLabel] = useState("");

  const load = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { navigate("/login", { replace: true }); return; }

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
    await supabase.from("memory_shelf").delete().eq("id", id);
    setEntries((prev) => prev.filter((e) => e.id !== id));
  };

  const handleLabelSave = async (id: string) => {
    const normalized = editLabel.trim().toLowerCase().replace(/^#/, "");
    await supabase
      .from("memory_shelf")
      .update({ label: normalized || null } as any)
      .eq("id", id);
    setEntries((prev) =>
      prev.map((e) => (e.id === id ? { ...e, label: normalized || null } : e))
    );
    setEditingId(null);
  };

  const formatDate = (d: string) =>
    new Date(d).toLocaleDateString(undefined, {
      year: "numeric",
      month: "long",
      day: "numeric",
    });

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {/* Sticky warm-paper header */}
      <header className="sticky top-0 z-30 border-b border-border/70 bg-background/90 backdrop-blur">
        <div className="mx-auto flex w-full max-w-[720px] items-center justify-between px-4 py-3 sm:px-6">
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
          <button
            type="button"
            onClick={() => navigate("/journal")}
            className="rounded-full bg-primary text-primary-foreground px-3.5 py-1.5 font-body text-[11px] echo-fade"
          >
            + Journal
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-[720px] mx-auto w-full px-4 sm:px-6 py-8">
        <h1 className="font-display italic text-[32px] sm:text-[38px] text-foreground mb-6">
          Memory Shelf
        </h1>

        {/* Filter pills */}
        <div className="flex flex-wrap gap-2 mb-8">
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => { setFilter(f); setLoading(true); }}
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
            <button
              type="button"
              onClick={() => navigate("/journal")}
              className="mt-4 rounded-full border border-border/70 bg-card/80 px-4 py-1.5 font-body text-[11px] text-foreground echo-fade"
            >
              Save a line from your journal
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {entries.map((entry, i) => (
              <div
                key={entry.id}
                style={{ "--stagger": `${i * 45}ms` } as React.CSSProperties}
                className="echo-paper rounded-[var(--radius)] border border-border/60 p-4 sm:p-5 group echo-rise"
              >
                <p className="font-body text-[13px] text-foreground leading-relaxed">
                  {entry.content}
                </p>
                <div className="flex flex-wrap items-center gap-2.5 mt-3 pt-3 border-t border-border/40">
                  <p className="font-body text-[10px] text-muted-foreground">
                    {formatDate(entry.created_at)}
                  </p>

                  {/* Label */}
                  {editingId === entry.id ? (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <input
                        value={editLabel}
                        onChange={(e) => setEditLabel(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && handleLabelSave(entry.id)}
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
