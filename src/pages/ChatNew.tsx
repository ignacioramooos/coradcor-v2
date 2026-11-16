import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { resolveUserRole } from "@/lib/resolve-role";
import { EchoButton } from "@/components/echo/EchoButton";
import { EchoLogo } from "@/components/echo/EchoLogo";

interface ActiveRequest {
  id: string;
  session_id: string | null;
  status: string;
}

const ChatNew = () => {
  const navigate = useNavigate();
  const [userId, setUserId] = useState<string | null>(null);
  const [role, setRole] = useState<"seeker" | "listener" | null>(null);
  const [title, setTitle] = useState("");
  const [topic, setTopic] = useState("");
  const [request, setRequest] = useState<ActiveRequest | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const db = supabase as any;
    const init = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        navigate("/login", { replace: true });
        return;
      }

      const resolvedRole = await resolveUserRole(user.id);
      if (resolvedRole === "listener") {
        navigate("/listen", { replace: true });
        return;
      }
      if (resolvedRole !== "seeker") {
        navigate("/onboarding", { replace: true });
        return;
      }

      setUserId(user.id);
      setRole("seeker");
      const requestId = new URLSearchParams(window.location.search).get("request");
      if (requestId) {
        const { data } = await db
          .from("chat_requests")
          .select("id, session_id, status")
          .eq("id", requestId)
          .eq("seeker_id", user.id)
          .maybeSingle();
        if (data?.status === "active" && data.session_id) {
          navigate(`/chat/${data.session_id}`, { replace: true });
          return;
        }
        if (data && data.status === "pending") setRequest(data as ActiveRequest);
      } else {
        // Also check if the user already has a pending request
        const { data: existing } = await db
          .from("chat_requests")
          .select("id, session_id, status")
          .eq("seeker_id", user.id)
          .eq("status", "pending")
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();
        if (existing) setRequest(existing as ActiveRequest);
      }
      setLoading(false);
    };

    init();
  }, [navigate]);

  useEffect(() => {
    if (!request?.id) return;

    const channel = supabase
      .channel(`chat-request:${request.id}`, { config: { private: true } })
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "chat_requests",
          filter: `id=eq.${request.id}`,
        },
        (payload) => {
          const next = payload.new as ActiveRequest;
          setRequest(next);
          if (next.status === "active" && next.session_id) {
            navigate(`/chat/${next.session_id}`, { replace: true });
          } else if (next.status === "cancelled") {
            setRequest(null);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [request?.id, navigate]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!userId || !title.trim() || !topic.trim() || submitting) return;

    setSubmitting(true);
    setError("");
    const db = supabase as any;

    const { data, error: insertError } = await db
      .from("chat_requests")
      .insert({
        seeker_id: userId,
        title: title.trim(),
        topic: topic.trim(),
        opening_message: topic.trim(),
        topics: [title.trim()],
        requested_language: "English",
        status: "pending",
      })
      .select("id, session_id, status")
      .single();

    if (insertError || !data) {
      setError(insertError?.message || "Could not create request.");
      setSubmitting(false);
      return;
    }

    setRequest(data as ActiveRequest);
    setSubmitting(false);
  };

  const handleCancel = async () => {
    if (!request?.id || cancelling) return;
    setCancelling(true);
    setError("");
    const db = supabase as any;
    const { error: cancelError } = await db
      .from("chat_requests")
      .update({ status: "cancelled" })
      .eq("id", request.id)
      .eq("status", "pending");

    setCancelling(false);
    if (cancelError) {
      setError("Could not cancel request. Please try again.");
      return;
    }
    setRequest(null);
  };

  if (loading || !role) {
    return (
      <div className="min-h-screen bg-background text-foreground flex flex-col">
        <header className="sticky top-0 z-30 border-b border-border/70 bg-background/90 backdrop-blur">
          <div className="mx-auto flex w-full max-w-[720px] items-center justify-between px-4 py-3 sm:px-6">
            <EchoLogo />
          </div>
        </header>
        <main className="flex-1 flex items-center justify-center px-4 py-10">
          <div className="echo-paper w-full max-w-[520px] rounded-2xl border border-border/60 p-6 sm:p-8 echo-shimmer">
            <div className="h-6 w-44 rounded-full bg-muted mb-4" />
            <div className="h-28 w-full rounded-xl bg-muted/70" />
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      <header className="sticky top-0 z-30 border-b border-border/70 bg-background/90 backdrop-blur">
        <div className="mx-auto flex w-full max-w-[720px] items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <EchoLogo />
            <button
              type="button"
              onClick={() => navigate("/dashboard/seeker")}
              className="font-body text-[11px] inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground echo-fade bg-transparent border-none cursor-pointer p-0"
            >
              <ArrowLeft className="h-3 w-3" />
              <span>dashboard</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-[520px]">
          {request ? (
            <div className="echo-paper echo-scale-in rounded-2xl border border-border/70 p-6 sm:p-8 text-center">
              <p className="font-body text-[10px] uppercase tracking-[0.22em] text-primary inline-flex items-center gap-1.5">
                <span className="echo-pulse-dot inline-block h-2 w-2 rounded-full bg-primary" aria-hidden="true" />
                Live
              </p>
              <h1 className="font-display italic text-[28px] mt-3">Your request is live.</h1>
              <p className="font-body text-[13px] text-muted-foreground mt-3 leading-relaxed">
                A Listener will arrive when they accept it. This page will move you into the room automatically.
              </p>
              {error && (
                <p className="font-body text-[12px] text-destructive mt-3">{error}</p>
              )}
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <EchoButton
                  variant="outline"
                  size="sm"
                  onClick={() => navigate("/dashboard/letters")}
                  className="rounded-full px-4"
                >
                  Send Async Bottle Letter →
                </EchoButton>
                <EchoButton
                  variant="outline"
                  size="sm"
                  onClick={() => navigate("/dashboard/seeker")}
                  className="rounded-full px-4"
                >
                  Back to dashboard
                </EchoButton>
                <EchoButton
                  variant="ghost"
                  size="sm"
                  onClick={handleCancel}
                  disabled={cancelling}
                  className="rounded-full text-muted-foreground hover:text-destructive"
                >
                  {cancelling ? "Cancelling…" : "Cancel request"}
                </EchoButton>
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="echo-paper echo-rise rounded-2xl border border-border/70 p-6 sm:p-8"
            >
              <h1 className="font-display italic text-[28px]">Request a Listener</h1>
              <p className="font-body text-[12px] text-muted-foreground mt-1">
                A trained Listener will hear you out. No advice — just presence.
              </p>

              <div className="mt-5 flex flex-col gap-4">
                <label className="flex flex-col gap-1.5">
                  <span className="font-body text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                    Brief title
                  </span>
                  <input
                    value={title}
                    onChange={(event) => setTitle(event.target.value.slice(0, 80))}
                    className="rounded-xl border border-border bg-background/80 px-3 py-2 font-body text-[13px] outline-none focus:border-primary/60 focus:ring-2 focus:ring-ring/20 transition-colors"
                    placeholder="What this is about"
                    required
                  />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="font-body text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                    Opening message
                  </span>
                  <textarea
                    value={topic}
                    onChange={(event) => setTopic(event.target.value.slice(0, 500))}
                    className="min-h-[120px] resize-none rounded-xl border border-border bg-background/80 px-3 py-2 font-body text-[13px] outline-none focus:border-primary/60 focus:ring-2 focus:ring-ring/20 transition-colors"
                    placeholder="A few words are enough."
                    required
                  />
                  <span className="font-body text-[10px] tabular-nums text-muted-foreground self-end">
                    {topic.length} / 500
                  </span>
                </label>
              </div>

              {error && (
                <p className="font-body text-[12px] text-destructive mt-3">{error}</p>
              )}

              <EchoButton
                type="submit"
                variant="solid"
                size="md"
                disabled={!title.trim() || !topic.trim() || submitting}
                className="mt-5 w-full rounded-full disabled:opacity-40"
              >
                {submitting ? "Sending…" : "Send request"}
              </EchoButton>
              <button
                type="button"
                onClick={() => navigate("/dashboard/letters")}
                className="mt-3 w-full font-body text-[11px] text-muted-foreground hover:text-primary echo-fade bg-transparent border-none cursor-pointer"
              >
                Too intense for live chat? Leave a 300-word Letter in a Bottle →
              </button>
            </form>
          )}
        </div>
      </main>
    </div>
  );
};

export default ChatNew;
