import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { EchoButton } from "@/components/echo/EchoButton";

interface SharedEntry {
  id: string;
  shared_fragment: string;
  visibility: string;
  created_at: string;
}

interface SharedJournalCardProps {
  seekerId: string;
  seekerName: string;
  listenerId: string;
  onContinue: () => void;
}

const SharedJournalCard = ({
  seekerId,
  seekerName,
  listenerId,
  onContinue,
}: SharedJournalCardProps) => {
  const [entries, setEntries] = useState<SharedEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const load = async () => {
      const { data } = await supabase
        .from("journal_entries")
        .select("*")
        .eq("user_id", seekerId)
        .neq("visibility", "private")
        .order("created_at", { ascending: false })
        .limit(5);

      if (data) {
        const filtered = data
          .filter((e) => (!e.listener_id || e.listener_id === listenerId) && !e.read_at)
          .map((e) => ({
            id: e.id,
            shared_fragment: e.shared_fragment || e.content || "",
            visibility: e.visibility,
            created_at: e.created_at,
          }))
          .filter((e) => e.shared_fragment.trim().length > 0);
        setEntries(filtered);
      }
      setLoading(false);
    };
    load();
  }, [seekerId, listenerId]);

  const markAsRead = async () => {
    const ids = entries.map((e) => e.id);
    if (ids.length > 0) {
      await supabase
        .from("journal_entries")
        .update({ read_at: new Date().toISOString() })
        .in("id", ids);
    }
  };

  const handleContinue = async () => {
    await markAsRead();
    onContinue();
  };

  const handleSkip = async () => {
    await markAsRead();
    setDismissed(true);
    onContinue();
  };

  if (loading) return null;
  if (entries.length === 0 || dismissed) return null;

  return (
    <div className="echo-rise max-w-[520px] w-full mx-auto px-4 py-4">
      <div className="echo-paper rounded-2xl border border-border/80 p-5 sm:p-6 shadow-sm">
        <p className="font-display italic text-[20px] text-foreground mb-1">
          Shared before this session
        </p>
        <p className="font-body text-[12px] text-muted-foreground mb-4">
          {seekerName} shared a note with you ahead of talking.
        </p>

        <div className="flex flex-col gap-3">
          {entries.map((entry) => (
            <div
              key={entry.id}
              className="rounded-xl border border-border/70 bg-background/60 p-4"
            >
              <p className="font-body text-[12px] text-foreground whitespace-pre-wrap leading-relaxed">
                {entry.shared_fragment}
              </p>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3 mt-5">
          <EchoButton type="button" variant="solid" size="sm" onClick={handleContinue}>
            Continue to session →
          </EchoButton>
          <button
            type="button"
            onClick={handleSkip}
            className="font-body text-[11px] text-muted-foreground hover:text-foreground echo-fade px-2 py-1"
          >
            Skip
          </button>
        </div>
      </div>
    </div>
  );
};

export { SharedJournalCard };
