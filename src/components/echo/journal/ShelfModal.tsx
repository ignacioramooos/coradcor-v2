import { useState, useEffect } from "react";
import { Check } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";

interface ShelfModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  entryId: string;
  entryContent: string;
  userId: string;
}

const LABELS = [
  { id: "lesson", label: "lesson" },
  { id: "truth", label: "truth" },
  { id: "helped", label: "helped" },
] as const;

const ShelfModal = ({ open, onOpenChange, entryId, entryContent, userId }: ShelfModalProps) => {
  const [fragment, setFragment] = useState(entryContent.slice(0, 100));
  const [label, setLabel] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (open) {
      setFragment(entryContent.slice(0, 100));
      setLabel(null);
      setSaved(false);
    }
  }, [open, entryContent]);

  const save = async () => {
    if (!fragment.trim()) return;
    await supabase.from("memory_shelf").insert({
      user_id: userId,
      source_entry_id: entryId,
      content: fragment.trim(),
      label: label || null,
    } as any);
    setSaved(true);
    setTimeout(() => { onOpenChange(false); setSaved(false); }, 1200);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="echo-paper border border-border rounded-2xl p-6 max-w-md shadow-xl">
        <DialogHeader>
          <DialogTitle className="font-display italic text-[22px] text-foreground">
            Save to your shelf
          </DialogTitle>
        </DialogHeader>
        <p className="font-body text-[11px] text-muted-foreground mt-1">
          Type or paste the fragment you want to keep.
        </p>
        <textarea
          value={fragment}
          onChange={(e) => setFragment(e.target.value)}
          rows={3}
          aria-label="Excerpt to save to memory shelf"
          className="w-full resize-none rounded-xl border border-border bg-background/70 p-3 font-body text-[12px] text-foreground leading-relaxed focus:outline-none focus:border-primary/60 mt-2"
        />
        <div className="flex flex-wrap items-center gap-2 mt-3">
          <span className="font-body text-[10px] text-muted-foreground">Label:</span>
          {LABELS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setLabel(label === item.id ? null : item.id)}
              className={`font-body text-[10px] rounded-full border px-2.5 py-1 echo-fade ${
                label === item.id
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-background/60 text-muted-foreground hover:text-foreground"
              }`}
            >
              #{item.label}
            </button>
          ))}
        </div>
        <div className="flex justify-end mt-5">
          {saved ? (
            <p className="font-body text-[11px] text-primary inline-flex items-center gap-1 echo-rise">
              <Check size={12} strokeWidth={2} />
              Saved
            </p>
          ) : (
            <button
              type="button"
              onClick={save}
              disabled={!fragment.trim()}
              className="font-body text-[12px] rounded-full bg-primary text-primary-foreground px-5 py-1.5 echo-fade disabled:opacity-30"
            >
              Save
            </button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export { ShelfModal };

