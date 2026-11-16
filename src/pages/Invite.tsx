import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Copy, Check } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { EchoLogo } from "@/components/echo/EchoLogo";
import { EchoButton } from "@/components/echo/EchoButton";
import { EchoInput } from "@/components/echo/EchoInput";
import {
  buildReferralUrl,
  generateReferralCode,
} from "@/lib/referral";

const GOAL = 5;

const Invite = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [code, setCode] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState("");
  const [savingName, setSavingName] = useState(false);
  const [count, setCount] = useState(0);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        navigate("/login");
        return;
      }

      // Fetch or create referral code for this user
      let { data: row } = await supabase
        .from("referral_codes")
        .select("code, display_name")
        .eq("user_id", user.id)
        .maybeSingle();

      if (!row) {
        // Try to derive a nice default display name
        const [{ data: seeker }, { data: listener }] = await Promise.all([
          supabase.from("seeker_profiles").select("username").eq("user_id", user.id).maybeSingle(),
          supabase.from("listener_profiles").select("username, first_name").eq("user_id", user.id).maybeSingle(),
        ]);
        const defaultName =
          seeker?.username ||
          listener?.username ||
          listener?.first_name ||
          "Anonymous friend";

        // Try inserting with retries on the (unlikely) unique collision
        let attempt = 0;
        let inserted = false;
        while (attempt < 5 && !inserted) {
          const candidate = generateReferralCode(8);
          const { data, error } = await supabase
            .from("referral_codes")
            .insert({ user_id: user.id, code: candidate, display_name: defaultName })
            .select("code, display_name")
            .single();
          if (!error && data) {
            row = data;
            inserted = true;
            break;
          }
          attempt++;
        }
        if (!inserted) {
          toast.error("Couldn't generate your invite link. Please try again.");
          setLoading(false);
          return;
        }
      }

      // Count confirmed referrals
      const { count: refCount } = await supabase
        .from("referrals")
        .select("id", { count: "exact", head: true })
        .eq("referrer_user_id", user.id);

      if (cancelled) return;
      setCode(row!.code);
      setDisplayName(row!.display_name ?? "");
      setCount(refCount ?? 0);
      setLoading(false);
    };

    load();
    return () => { cancelled = true; };
  }, [navigate]);

  const url = code ? buildReferralUrl(code) : "";
  const remaining = Math.max(0, GOAL - count);
  const onWall = count >= GOAL;

  const handleCopy = async () => {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success("Link copied");
      setTimeout(() => setCopied(false), 1600);
    } catch {
      toast.error("Couldn't copy — select the link manually.");
    }
  };

  const saveDisplayName = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const trimmed = displayName.trim().slice(0, 40);
    setSavingName(true);
    const { error } = await supabase
      .from("referral_codes")
      .update({ display_name: trimmed || null })
      .eq("user_id", user.id);
    setSavingName(false);
    if (error) {
      toast.error("Couldn't save your name.");
      return;
    }
    setDisplayName(trimmed);
    toast.success("Saved");
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-30 border-b border-border/70 bg-background/90 backdrop-blur">
        <div className="mx-auto flex w-full max-w-[720px] items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <EchoLogo />
            <button
              type="button"
              onClick={() => (window.history.length > 2 ? navigate(-1) : navigate("/dashboard"))}
              className="font-body text-[11px] inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground echo-fade bg-transparent border-none cursor-pointer p-0"
            >
              <ArrowLeft className="h-3 w-3" />
              <span>dashboard</span>
            </button>
          </div>
          <Link
            to="/thanks"
            className="rounded-full border border-border/70 bg-card/80 px-3.5 py-1 font-body text-[10px] uppercase tracking-[0.2em] text-muted-foreground hover:text-foreground no-underline echo-fade"
          >
            Thank you wall
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[720px] px-4 py-8 sm:px-6 sm:py-10">
        <h1 className="font-display text-[36px] italic leading-[1.06] text-foreground sm:text-[50px]">
          Bring five hearts. Land on the wall.
        </h1>
        <p className="mt-4 max-w-[520px] font-body text-[13px] leading-7 text-muted-foreground">
          Share your link. When five people you invite create an account —
          seeker or listener — your name is added to our public{" "}
          <Link to="/thanks" className="text-foreground underline echo-fade">Thank You wall</Link>{" "}
          inside the app.
        </p>

        {loading ? (
          <div className="mt-10 flex flex-col gap-5">
            {[0, 1].map((i) => (
              <div
                key={i}
                className="echo-paper rounded-[var(--radius)] border border-border/60 p-6 echo-shimmer"
              >
                <div className="h-3 w-32 rounded-full bg-muted mb-4" />
                <div className="h-10 w-full rounded-full bg-muted/70" />
              </div>
            ))}
          </div>
        ) : (
          <>
            {/* Link card */}
            <div
              style={{ "--stagger": "0ms" } as React.CSSProperties}
              className="mt-10 echo-paper rounded-[var(--radius)] border border-border/60 p-5 sm:p-6 echo-rise"
            >
              <p className="font-body text-[11px] uppercase tracking-[0.22em] text-muted-foreground">
                Your invite link
              </p>
              <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
                <div className="flex-1 rounded-full border border-border/70 bg-background/70 px-4 py-2 font-body text-[13px] text-foreground truncate">
                  {url}
                </div>
                <EchoButton
                  variant="solid"
                  size="sm"
                  onClick={handleCopy}
                  className="rounded-full px-5"
                >
                  {copied ? (
                    <span className="inline-flex items-center gap-1.5"><Check className="h-3.5 w-3.5" /> Copied</span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5"><Copy className="h-3.5 w-3.5" /> Copy link</span>
                  )}
                </EchoButton>
              </div>

              {/* Progress */}
              <div className="mt-6">
                <div className="flex items-baseline justify-between">
                  <p className="font-body text-[11px] uppercase tracking-[0.22em] text-muted-foreground">
                    Progress
                  </p>
                  <p className="font-display text-[17px] italic tabular-nums text-foreground">
                    {count} / {GOAL}
                  </p>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full w-full origin-left rounded-full bg-primary transition-transform duration-200 ease-echo-out"
                    style={{ transform: `scaleX(${Math.min(1, count / GOAL)})` }}
                  />
                </div>
                <p className="mt-3 font-body text-[12px] leading-6 text-muted-foreground">
                  {onWall
                    ? "You're on the Thank You wall. Thank you for growing this space."
                    : remaining === 1
                      ? "One more friend and your name lands on the wall."
                      : `${remaining} more friends to land on the wall.`}
                </p>
              </div>
            </div>

            {/* Display name */}
            <div
              style={{ "--stagger": "45ms" } as React.CSSProperties}
              className="mt-6 echo-paper rounded-[var(--radius)] border border-border/60 p-5 sm:p-6 echo-rise"
            >
              <p className="font-body text-[11px] uppercase tracking-[0.22em] text-muted-foreground">
                Name shown on the wall
              </p>
              <p className="mt-1 font-body text-[12px] text-muted-foreground">
                Only this shows publicly. No emails, no identifiers.
              </p>
              <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-end">
                <div className="flex-1">
                  <EchoInput
                    value={displayName}
                    maxLength={40}
                    placeholder="Your name or a handle"
                    onChange={(e) => setDisplayName(e.target.value)}
                  />
                </div>
                <EchoButton
                  variant="outline"
                  size="sm"
                  onClick={saveDisplayName}
                  disabled={savingName}
                  className="rounded-full px-5"
                >
                  {savingName ? "Saving…" : "Save"}
                </EchoButton>
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
};

export default Invite;
