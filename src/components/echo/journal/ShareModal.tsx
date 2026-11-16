import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { X } from "lucide-react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

type ShareType = "shared_full" | "shared_summary" | "shared_sentence";

interface ShareModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  entryId: string;
  entryContent: string;
  onShared?: () => void;
}

interface ListenerInfo {
  user_id: string;
  username: string | null;
  first_name: string | null;
}

const ShareModal = ({ open, onOpenChange, entryId, entryContent, onShared }: ShareModalProps) => {
  const navigate = useNavigate();
  const [step, setStep] = useState<1 | 2>(1);
  const [shareType, setShareType] = useState<ShareType | null>(null);
  const [fragment, setFragment] = useState("");
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [listener, setListener] = useState<ListenerInfo | null>(null);
  const [listenerLoading, setListenerLoading] = useState(false);
  const [shareMode, setShareMode] = useState<"before_session" | "without_session">(
    "before_session"
  );

  // Reset on open
  useEffect(() => {
    if (open) {
      setStep(1);
      setShareType(null);
      setFragment("");
      setSent(false);
      setLoading(false);
    }
  }, [open]);

  // Load assigned listener
  useEffect(() => {
    if (!open) return;
    const loadListener = async () => {
      setListenerLoading(true);
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        setListenerLoading(false);
        return;
      }

      // Find the most recent active session with a listener for this seeker
      const { data: sessions } = await supabase
        .from("sessions")
        .select("listener_id")
        .eq("seeker_id", user.id)
        .not("listener_id", "is", null)
        .order("created_at", { ascending: false })
        .limit(1);

      if (sessions && sessions.length > 0 && sessions[0].listener_id) {
        const { data: profile } = await supabase
          .from("listener_profiles")
          .select("user_id, username, first_name")
          .eq("user_id", sessions[0].listener_id)
          .single();
        if (profile) setListener(profile as ListenerInfo);
      }
      setListenerLoading(false);
    };
    loadListener();
  }, [open]);

  const selectType = async (type: ShareType) => {
    setShareType(type);

    if (type === "shared_full") {
      setFragment(entryContent);
      setStep(2);
    } else if (type === "shared_summary") {
      setLoading(true);
      try {
        const { data, error } = await supabase.functions.invoke("journal-summarize", {
          body: { content: entryContent },
        });
        if (error) throw error;
        setFragment(data?.summary || entryContent.slice(0, 200));
      } catch {
        toast.error("Couldn't generate summary. You can edit manually.");
        setFragment(entryContent.slice(0, 200));
      }
      setLoading(false);
      setStep(2);
    } else {
      // One sentence — pre-fill first sentence
      const firstSentence = entryContent.split(/[.!?]/)[0]?.trim() || "";
      setFragment(firstSentence);
      setStep(2);
    }
  };

  const handleSend = async () => {
    if (!fragment.trim() || !shareType) return;
    setSending(true);

    const updatePayload: {
      visibility: ShareType;
      shared_fragment: string;
      listener_id?: string;
    } = {
      visibility: shareType,
      shared_fragment: fragment.trim(),
    };

    if (listener) {
      updatePayload.listener_id = listener.user_id;
    }

    let { error } = await supabase
      .from("journal_entries")
      .update(updatePayload)
      .eq("id", entryId);

    if (error) {
      // Fallback if enum/column update isn't available yet
      const fallback = await supabase
        .from("journal_entries")
        .update({ visibility: "shared" })
        .eq("id", entryId);
      error = fallback.error;
    }

    setSending(false);

    if (error) {
      toast.error("Something went wrong.");
      return;
    }

    setSent(true);
    setTimeout(() => {
      onOpenChange(false);
      onShared?.();
    }, 1200);
  };

  const listenerName = listener?.username || listener?.first_name || "your Listener";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="echo-paper rounded-2xl border border-border p-0 max-w-md shadow-xl [&>button]:hidden">
        {/* Close button */}
        <button
          type="button"
          onClick={() => onOpenChange(false)}
          aria-label="Close share dialog"
          className="absolute top-4 right-4 rounded-full p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted/60 echo-fade"
        >
          <X size={15} />
        </button>

        <div className="p-6 sm:p-7">
          {sent ? (
            <div className="echo-rise py-10 text-center">
              <p className="font-display italic text-[24px] text-foreground">Shared.</p>
              <p className="font-body text-[12px] text-muted-foreground mt-1.5">
                Only the piece you chose was shared.
              </p>
            </div>
          ) : step === 1 ? (
            /* Step 1 — Choose what to share */
            <div className="echo-rise">
              <h2 className="font-display italic text-[22px] text-foreground mb-5">
                What do you want to share?
              </h2>

              <div className="flex flex-col gap-2.5">
                {[
                  { type: "shared_full" as ShareType, label: "The full entry" },
                  { type: "shared_summary" as ShareType, label: "A summary" },
                  { type: "shared_sentence" as ShareType, label: "One sentence" },
                ].map((opt) => (
                  <button
                    key={opt.type}
                    type="button"
                    onClick={() => selectType(opt.type)}
                    disabled={loading}
                    className="rounded-xl text-left font-body text-[12px] text-foreground border border-border bg-background/60 px-4 py-3.5 hover:border-primary/50 hover:bg-card echo-fade disabled:opacity-40"
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {loading && (
                <p className="font-body text-[11px] text-muted-foreground mt-4 flex items-center gap-1.5">
                  <span className="echo-pulse-dot text-primary" aria-hidden="true">●</span>
                  Generating summary…
                </p>
              )}
            </div>
          ) : (
            /* Step 2 — Review & confirm */
            <div className="echo-rise">
              <h2 className="font-display italic text-[22px] text-foreground mb-4">
                Review before sharing
              </h2>

              {/* Fragment preview */}
              <div className="rounded-xl border border-border bg-background/70 p-3.5 mb-4">
                {shareType === "shared_full" ? (
                  <p className="font-body text-[12px] text-foreground whitespace-pre-wrap leading-relaxed max-h-[200px] overflow-y-auto">
                    {fragment}
                  </p>
                ) : (
                  <textarea
                    value={fragment}
                    onChange={(e) => setFragment(e.target.value)}
                    rows={3}
                    aria-label="Edit shared excerpt"
                    className="w-full resize-none bg-transparent font-body text-[12px] text-foreground focus:outline-none leading-relaxed"
                    placeholder="Edit what you'd like to share…"
                  />
                )}
              </div>

              {/* Recipient */}
              <div className="mb-4">
                <p className="font-body text-[10px] text-muted-foreground uppercase tracking-[0.18em] mb-1.5">
                  Sharing with
                </p>
                {listenerLoading ? (
                  <p className="font-body text-[11px] text-muted-foreground">Loading…</p>
                ) : listener ? (
                  <p className="font-body text-[12px] text-foreground">{listenerName}</p>
                ) : (
                  <p className="font-body text-[11px] text-muted-foreground leading-relaxed">
                    You don't have an assigned Listener yet.{" "}
                    <button
                      type="button"
                      onClick={() => {
                        onOpenChange(false);
                        navigate("/chat/new");
                      }}
                      className="text-primary underline hover:opacity-80 echo-fade"
                    >
                      Request a session →
                    </button>
                  </p>
                )}
              </div>

              {/* Share mode toggle */}
              {listener && (
                <div className="flex flex-wrap gap-2 mb-6">
                  {(["before_session", "without_session"] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setShareMode(mode)}
                      className={`rounded-full border px-3 py-1 font-body text-[10px] echo-fade ${
                        shareMode === mode
                          ? "border-primary bg-primary/10 text-primary"
                          : "border-border text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {mode === "before_session"
                        ? "Share before a session"
                        : "Share without a session"}
                    </button>
                  ))}
                </div>
              )}

              {/* Actions */}
              <div className="flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setStep(1);
                    setShareType(null);
                  }}
                  className="rounded-full px-3 py-1.5 font-body text-[11px] text-muted-foreground hover:text-foreground echo-fade"
                >
                  ← Back
                </button>
                <button
                  type="button"
                  onClick={handleSend}
                  disabled={!fragment.trim() || sending}
                  className="rounded-full bg-primary text-primary-foreground px-5 py-2 font-body text-[12px] hover:opacity-90 echo-fade shadow-sm disabled:opacity-40"
                >
                  {sending ? "Sending…" : "Share"}
                </button>
              </div>
            </div>
          )}

          {/* Privacy notice */}
          {!sent && (
            <p className="font-body text-[10px] text-muted-foreground mt-6 leading-relaxed">
              You control what is shared. Your full journal stays private unless you choose
              otherwise.
            </p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export { ShareModal };
