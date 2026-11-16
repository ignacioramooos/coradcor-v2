import { useEffect, useState, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, BookOpen, Plus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { analyzeCrisisRisk } from "@/lib/crisis-detector";
import { CrisisBanner } from "@/components/echo/chat/CrisisBanner";
import { EchoLogo } from "@/components/echo/EchoLogo";
import { ModeSelector } from "@/components/echo/journal/ModeSelector";
import { MoodCheckin } from "@/components/echo/journal/MoodCheckin";
import { JournalSidebar } from "@/components/echo/journal/JournalSidebar";
import { ShelfModal } from "@/components/echo/journal/ShelfModal";
import { ShareModal } from "@/components/echo/journal/ShareModal";
import { FreeEditor } from "@/components/echo/journal/modes/FreeEditor";
import { GuidedEditor } from "@/components/echo/journal/modes/GuidedEditor";
import { DualPerspectiveEditor } from "@/components/echo/journal/modes/DualPerspectiveEditor";
import { BulletEditor } from "@/components/echo/journal/modes/BulletEditor";
import { UnspeakableEditor } from "@/components/echo/journal/modes/UnspeakableEditor";
import { OneSentenceEditor } from "@/components/echo/journal/modes/OneSentenceEditor";
import { PromptedEditor } from "@/components/echo/journal/modes/PromptedEditor";
import { SomaticBodyMapWidget, type SomaticSelection } from "@/components/echo/room/widgets/SomaticBodyMapWidget";
import type { JournalMode } from "@/components/echo/journal/journalData";
import { useIsMobile } from "@/hooks/use-mobile";
import { toast } from "sonner";

interface JournalEntry {
  id: string;
  mode: string;
  content: string | null;
  mood_before: string | null;
  mood_after: string | null;
  created_at: string;
}

const Journal = () => {
  const navigate = useNavigate();
  const isMobile = useIsMobile();

  const [userId, setUserId] = useState<string | null>(null);
  const [mode, setMode] = useState<JournalMode>("free");
  const [content, setContent] = useState("");
  const [emotionTags, setEmotionTags] = useState<string[]>([]);
  const [moodBefore, setMoodBefore] = useState<string | null>(null);
  const [moodAfter, setMoodAfter] = useState<string | null>(null);
  const [somaticOpen, setSomaticOpen] = useState(false);
  const [somaticSelections, setSomaticSelections] = useState<SomaticSelection[]>([]);
  const [saving, setSaving] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const MAX_CHARS = 20000;

  // Post-save state
  const [savedEntryId, setSavedEntryId] = useState<string | null>(null);
  const [savedContent, setSavedContent] = useState("");
  const [showPostSave, setShowPostSave] = useState(false);
  const [shelfOpen, setShelfOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);

  // Sidebar, mobile drawer & read-only
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [viewingEntry, setViewingEntry] = useState<JournalEntry | null>(null);

  const loadEntries = useCallback(async (uid: string) => {
    const { data } = await supabase
      .from("journal_entries")
      .select("id, mode, content, mood_before, mood_after, created_at")
      .eq("user_id", uid)
      .order("created_at", { ascending: false })
      .limit(100);
    if (data) setEntries(data as JournalEntry[]);
  }, []);

  useEffect(() => {
    const init = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { navigate("/login", { replace: true }); return; }
      setUserId(user.id);
      await loadEntries(user.id);
      setLoaded(true);
    };
    init();
  }, [navigate, loadEntries]);

  useEffect(() => {
    if (!mobileDrawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileDrawerOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileDrawerOpen]);

  const resetEditor = () => {
    setContent("");
    setEmotionTags([]);
    setSomaticSelections([]);
    setMoodBefore(null);
    setMoodAfter(null);
    setShowPostSave(false);
    setSavedEntryId(null);
    setViewingEntry(null);
  };

  const switchMode = (m: JournalMode) => {
    setMode(m);
    setContent("");
    setEmotionTags([]);
    setSomaticSelections([]);
    setShowPostSave(false);
    setSavedEntryId(null);
    setViewingEntry(null);
  };

  const handleSave = async () => {
    if (!userId || !content.trim()) return;
    if (content.length > MAX_CHARS) {
      toast.error(`Entry is too long. Please keep it under ${MAX_CHARS.toLocaleString()} characters.`);
      return;
    }
    setSaving(true);

    let finalContent = content;
    if (somaticSelections.length > 0) {
      finalContent += `\n\n[somatic: ${somaticSelections
        .map((s) => `${s.regionId}:${s.sensation}`)
        .join(", ")}]`;
    }
    if (mode === "unspeakable" && emotionTags.length > 0) {
      finalContent = finalContent + "\n\n[tags: " + emotionTags.join(", ") + "]";
    }

    try {
      let insertRes = await supabase
        .from("journal_entries")
        .insert({
          user_id: userId,
          mode: mode as any,
          content: finalContent,
          mood_before: moodBefore,
          visibility: "private" as any,
        } as any)
        .select()
        .single();

      // Enum compatibility fallback if dual_perspective isn't migrated on remote DB
      if (insertRes.error && mode === "dual_perspective") {
        insertRes = await supabase
          .from("journal_entries")
          .insert({
            user_id: userId,
            mode: "guided" as any,
            content: finalContent,
            mood_before: moodBefore,
            visibility: "private" as any,
          } as any)
          .select()
          .single();
      }

      const { data, error } = insertRes;

      if (error) throw error;
      if (!data) throw new Error("No data returned from insert");

      const entry = data as any;
      setSavedEntryId(entry.id);
      setSavedContent(finalContent);
      setShowPostSave(true);
      await loadEntries(userId);
      toast.success("Entry saved");
    } catch (err) {
      console.error("Failed to save entry:", err);
      const msg = err instanceof Error && /network|fetch/i.test(err.message)
        ? "Network hiccup. Your entry hasn’t been lost — try again in a moment."
        : "Failed to save entry. Please try again.";
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleMoodAfter = async (mood: string) => {
    setMoodAfter(mood);
    if (savedEntryId) {
      try {
        const { error } = await supabase
          .from("journal_entries")
          .update({ mood_after: mood } as any)
          .eq("id", savedEntryId);
        if (error) throw error;
      } catch (err) {
        console.error("Failed to update mood:", err);
        toast.error("Failed to save mood. Please try again.");
      }
    }
  };

  const handleViewEntry = (id: string) => {
    const entry = entries.find((e) => e.id === id);
    if (entry) {
      setViewingEntry(entry);
      setShowPostSave(false);
      setSavedEntryId(null);
      setMobileDrawerOpen(false);
    }
  };

  const handleDeleteEntry = async () => {
    if (!viewingEntry) return;
    if (deletingId !== viewingEntry.id) {
      setDeletingId(viewingEntry.id);
      // Auto-cancel the confirm after 4s
      setTimeout(() => setDeletingId((d) => (d === viewingEntry.id ? null : d)), 4000);
      return;
    }
    try {
      const { error } = await supabase.from("journal_entries").delete().eq("id", viewingEntry.id);
      if (error) throw error;
      setViewingEntry(null);
      setDeletingId(null);
      if (userId) await loadEntries(userId);
      toast.success("Entry deleted");
    } catch (err) {
      console.error("Failed to delete entry:", err);
      toast.error("Failed to delete entry. Please try again.");
    }
  };

  const renderEditor = () => {
    switch (mode) {
      case "free":
        return <FreeEditor value={content} onChange={setContent} />;
      case "guided":
        return <GuidedEditor value={content} onChange={setContent} />;
      case "dual_perspective":
        return <DualPerspectiveEditor value={content} onChange={setContent} />;
      case "bullet":
        return <BulletEditor value={content} onChange={setContent} />;
      case "unspeakable":
        return (
          <UnspeakableEditor
            value={content}
            onChange={setContent}
            tags={emotionTags}
            onTagsChange={setEmotionTags}
            onBurnComplete={() => setSomaticSelections([])}
          />
        );
      case "one_sentence":
        return <OneSentenceEditor value={content} onChange={setContent} />;
      case "prompted":
        return <PromptedEditor value={content} onChange={setContent} />;
      default:
        return null;
    }
  };

  const crisisRisk = useMemo(() => analyzeCrisisRisk(content), [content]);

  const modeLabels: Record<string, string> = {
    free: "Free",
    guided: "Guided",
    dual_perspective: "Dual Perspective",
    bullet: "Bullet",
    unspeakable: "Unspeakable",
    one_sentence: "One Sentence",
    prompted: "Prompted",
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {/* Sticky warm-paper header */}
      <header className="sticky top-0 z-30 border-b border-border/70 bg-background/90 backdrop-blur">
        <div className="mx-auto flex w-full max-w-[1040px] items-center justify-between gap-2 px-4 py-3 sm:px-6">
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
              onClick={() => setMobileDrawerOpen((o) => !o)}
              aria-expanded={mobileDrawerOpen}
              aria-controls="journal-past-entries-drawer"
              className="md:hidden rounded-full border border-border/70 bg-card/80 px-3.5 py-1.5 font-body text-[11px] text-foreground inline-flex items-center gap-1.5 echo-fade"
            >
              <BookOpen className="h-3.5 w-3.5 text-primary" />
              <span>Past entries</span>
              {loaded && entries.length > 0 && (
                <span className="tabular-nums text-[10px] text-muted-foreground">
                  ({entries.length})
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => { resetEditor(); setViewingEntry(null); setMobileDrawerOpen(false); }}
              className="rounded-full bg-primary text-primary-foreground px-4 py-1.5 font-body text-[12px] inline-flex items-center gap-1.5 echo-fade"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>New entry</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Past Entries Drawer (< 768px) */}
      <div
        id="journal-past-entries-drawer"
        aria-hidden={!mobileDrawerOpen}
        className={`md:hidden fixed inset-0 z-50 flex echo-drawer-backdrop bg-foreground/20 backdrop-blur-[2px] ${
          mobileDrawerOpen ? "opacity-100 visible pointer-events-auto" : "opacity-0 invisible pointer-events-none"
        }`}
      >
        <div
          data-open={mobileDrawerOpen ? "true" : "false"}
          className="echo-drawer-panel echo-paper h-full w-[280px] max-w-[85vw] border-r border-border/70 flex flex-col overflow-hidden"
        >
          <div className="flex items-center justify-between px-4 py-3 border-b border-border/60">
            <span className="font-display italic text-[20px] text-foreground">Past entries</span>
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(false)}
              className="rounded-full border border-border/70 bg-card/80 px-3 py-1 font-body text-[11px] text-muted-foreground hover:text-foreground echo-fade"
            >
              Close
            </button>
          </div>
          <div className="flex-1 overflow-y-auto">
            <JournalSidebar
              entries={entries}
              activeId={viewingEntry?.id || null}
              onSelect={handleViewEntry}
              collapsed={false}
              onToggle={() => setMobileDrawerOpen(false)}
            />
          </div>
        </div>
        <button
          type="button"
          aria-label="Close past entries"
          className="flex-1 bg-transparent border-none cursor-default"
          onClick={() => setMobileDrawerOpen(false)}
        />
      </div>

      {/* Body */}
      <div className="flex flex-1 relative">
        {/* Desktop Sidebar */}
        {!isMobile && (
          <div className="hidden md:flex">
            <JournalSidebar
              entries={entries}
              activeId={viewingEntry?.id || null}
              onSelect={handleViewEntry}
              collapsed={sidebarCollapsed}
              onToggle={() => setSidebarCollapsed((c) => !c)}
            />
          </div>
        )}

        {/* Main content */}
        <main className={`flex-1 flex flex-col max-w-[740px] mx-auto w-full px-4 sm:px-6 py-6 sm:py-8 ${!isMobile && sidebarCollapsed ? "md:ml-6" : ""}`}>
          {viewingEntry ? (
            /* Read-only view */
            <article className="echo-paper rounded-[var(--radius)] border border-border/60 p-5 sm:p-8 echo-rise">
              <div className="flex flex-wrap items-center gap-2 mb-3">
                <p className="font-body text-[10px] uppercase tracking-wider text-muted-foreground">
                  {new Date(viewingEntry.created_at).toLocaleDateString(undefined, {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })}
                </p>
                <span className="font-body text-[10px] text-muted-foreground">·</span>
                <span className="rounded-full border border-border/60 bg-background/70 px-2.5 py-0.5 font-body text-[10px] text-muted-foreground">
                  {modeLabels[viewingEntry.mode] || viewingEntry.mode}
                </span>
              </div>
              {viewingEntry.mood_before && (
                <p className="font-body text-[11px] text-muted-foreground mb-5">
                  Mood before: <span className="text-foreground">{viewingEntry.mood_before}</span>
                </p>
              )}
              <div className="font-body text-[13px] text-foreground whitespace-pre-wrap leading-relaxed">
                {viewingEntry.content || ""}
              </div>
              {viewingEntry.mood_after && (
                <p className="font-body text-[11px] text-muted-foreground mt-6">
                  Mood after: <span className="text-foreground">{viewingEntry.mood_after}</span>
                </p>
              )}
              <div className="mt-8 pt-5 border-t border-border/50 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setViewingEntry(null)}
                  className="rounded-full border border-border/70 bg-card/80 px-4 py-1.5 font-body text-[11px] text-foreground echo-fade"
                >
                  Back to writing
                </button>
                <button
                  type="button"
                  onClick={handleDeleteEntry}
                  className={`rounded-full border px-4 py-1.5 font-body text-[11px] echo-fade ${
                    deletingId === viewingEntry.id
                      ? "border-destructive/60 bg-destructive/10 text-destructive"
                      : "border-border/70 text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {deletingId === viewingEntry.id ? "Click again to confirm" : "Delete entry"}
                </button>
              </div>
            </article>
          ) : (
            /* Writing view */
            <div className="echo-paper rounded-[var(--radius)] border border-border/60 p-5 sm:p-8 flex flex-col flex-1 echo-rise">
              {/* Mode selector */}
              <ModeSelector active={mode} onChange={switchMode} />

              {/* Mood before */}
              <div className="mt-6 mb-4">
                <MoodCheckin
                  label="Right now I feel —"
                  value={moodBefore}
                  onChange={setMoodBefore}
                />
              </div>

              {/* Optional Somatic Body Map Check-in */}
              <div className="mb-6">
                <button
                  type="button"
                  onClick={() => setSomaticOpen((o) => !o)}
                  aria-expanded={somaticOpen}
                  className="rounded-full border border-border/70 bg-background/70 px-3.5 py-1 font-body text-[11px] text-muted-foreground hover:text-foreground hover:border-primary/40 echo-fade"
                >
                  {somaticOpen ? "Hide Somatic Body Map" : "+ Somatic Body Map (check body sensations)"}
                  {somaticSelections.length > 0 && ` (${somaticSelections.length})`}
                </button>
                {somaticOpen && (
                  <div className="mt-3 echo-scale-in">
                    <SomaticBodyMapWidget
                      compact
                      value={somaticSelections}
                      onSelectChange={setSomaticSelections}
                    />
                  </div>
                )}
              </div>

              {crisisRisk.flagged && (
                <div className="mb-4 rounded-xl overflow-hidden border border-foreground/20">
                  <CrisisBanner
                    engineLabel={
                      crisisRisk.offline
                        ? `Offline Edge Safety (${crisisRisk.engine})`
                        : `Edge Safety Interceptor (${crisisRisk.engine})`
                    }
                  />
                </div>
              )}

              {/* Editor */}
              <div className="flex-1">{renderEditor()}</div>

              {/* Post-save actions */}
              {showPostSave && savedEntryId ? (
                <div className="mt-8 rounded-[var(--radius)] border border-border/60 bg-background/60 p-5 echo-scale-in">
                  {/* Mood after */}
                  <div className="mb-5">
                    <MoodCheckin
                      label="After writing, I feel —"
                      value={moodAfter}
                      onChange={handleMoodAfter}
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => { resetEditor(); }}
                      className="rounded-full border border-border/70 bg-card/80 px-4 py-1.5 font-body text-[11px] text-muted-foreground hover:text-foreground echo-fade"
                    >
                      Keep this for yourself
                    </button>
                    <button
                      type="button"
                      onClick={() => setShelfOpen(true)}
                      className="rounded-full border border-border/70 bg-card/80 px-4 py-1.5 font-body text-[11px] text-foreground echo-fade"
                    >
                      Save a line to your shelf
                    </button>
                    <button
                      type="button"
                      onClick={() => setShareOpen(true)}
                      className="rounded-full bg-primary text-primary-foreground px-4 py-1.5 font-body text-[11px] echo-fade"
                    >
                      Share with a Listener
                    </button>
                  </div>
                </div>
              ) : (
                /* Save button + char counter */
                <div className="flex items-center justify-between mt-8 pt-4 border-t border-border/40">
                  <p className={`font-body text-[10px] tabular-nums ${
                    content.length > MAX_CHARS ? "text-destructive" : "text-muted-foreground"
                  }`}>
                    {content.length > 0 && `${content.length.toLocaleString()} / ${MAX_CHARS.toLocaleString()}`}
                  </p>
                  <button
                    type="button"
                    onClick={handleSave}
                    disabled={!content.trim() || saving || content.length > MAX_CHARS}
                    className="rounded-full bg-primary text-primary-foreground px-6 py-2 font-body text-[12px] echo-fade disabled:opacity-35 disabled:cursor-not-allowed"
                  >
                    {saving ? "Saving…" : "Save"}
                  </button>
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      {/* Modals */}
      {savedEntryId && userId && (
        <>
          <ShelfModal
            open={shelfOpen}
            onOpenChange={setShelfOpen}
            entryId={savedEntryId}
            entryContent={savedContent}
            userId={userId}
          />
          <ShareModal
            open={shareOpen}
            onOpenChange={setShareOpen}
            entryId={savedEntryId}
            entryContent={savedContent}
            onShared={() => setShowPostSave(false)}
          />
        </>
      )}
    </div>
  );
};

export default Journal;
