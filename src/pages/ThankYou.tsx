import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { MoreVertical } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface WallEntry {
  id: string | null;
  display_name: string | null;
  referral_count: number | null;
  first_referral_at: string | null;
}

const ThankYou = () => {
  const [entries, setEntries] = useState<WallEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data, error } = await supabase
        .from("thank_you_wall")
        .select("id, display_name, referral_count, first_referral_at")
        .order("first_referral_at", { ascending: true });
      if (cancelled) return;
      if (!error && data) setEntries(data as WallEntry[]);
      setLoading(false);
    })();
    return () => { cancelled = true; };
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <header className="sticky top-0 z-20 border-b border-border/70 bg-background/85 backdrop-blur">
        <div className="mx-auto flex w-full max-w-[860px] items-center justify-between px-4 py-3 sm:px-6">
          <Link
            to="/"
            className="font-display text-[24px] italic text-foreground no-underline echo-fade"
          >
            <span className="mr-1">●</span>Cor ad Cor
          </Link>
          <nav className="hidden items-center gap-5 sm:flex">
            <Link
              to="/why"
              className="font-body text-[11px] uppercase tracking-[0.24em] text-foreground no-underline echo-fade"
            >
              Why
            </Link>
            <Link
              to="/about"
              className="font-body text-[11px] uppercase tracking-[0.24em] text-foreground no-underline echo-fade"
            >
              About
            </Link>
            <Link
              to="/recursos"
              className="font-body text-[11px] uppercase tracking-[0.24em] text-foreground no-underline echo-fade"
            >
              Recursos
            </Link>
            <Link
              to="/"
              className="font-body text-[11px] uppercase tracking-[0.24em] text-foreground no-underline echo-fade"
            >
              Home
            </Link>
          </nav>
          <div className="flex items-center gap-3 sm:hidden">
            <Link
              to="/"
              className="font-body text-[11px] uppercase tracking-[0.24em] text-foreground no-underline echo-fade"
            >
              Home
            </Link>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="rounded-full border border-border/70 p-2 echo-fade"
                  aria-label="More options"
                >
                  <MoreVertical size={16} strokeWidth={1.5} className="text-foreground" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="echo-paper min-w-[180px] rounded-[16px] border border-border/70 p-1"
              >
                <DropdownMenuItem asChild className="rounded-[10px] font-body text-[12px] text-foreground cursor-pointer">
                  <Link to="/why">Why we exist</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild className="rounded-[10px] font-body text-[12px] text-foreground cursor-pointer">
                  <Link to="/about">About Cor ad Cor</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild className="rounded-[10px] font-body text-[12px] text-foreground cursor-pointer">
                  <Link to="/recursos">Recursos</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild className="rounded-[10px] font-body text-[12px] text-foreground cursor-pointer">
                  <Link to="/signup/listener">Become a Listener</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild className="rounded-[10px] font-body text-[12px] text-foreground cursor-pointer">
                  <Link to="/login">Login</Link>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      <main className="mx-auto flex-1 w-full max-w-[860px] px-4 py-16 sm:px-6 sm:py-24">
        <p className="text-center font-body text-[11px] uppercase tracking-[0.28em] text-muted-foreground">
          Thank you wall
        </p>
        <h1 className="mt-5 text-center font-display text-[44px] italic leading-[1.05] text-foreground sm:text-[56px]">
          The hands that grew this space.
        </h1>
        <p className="mx-auto mt-6 max-w-[520px] text-center font-body text-[13px] leading-7 text-muted-foreground">
          Each name below invited at least five people to Cor ad Cor. Every seeker and
          listener they brought is one more heart in this small, quiet room.
        </p>

        <div className="mt-14">
          {loading ? (
            <div className="flex flex-wrap justify-center gap-2.5">
              {[120, 148, 108, 136, 118].map((w, i) => (
                <div
                  key={i}
                  style={{ width: w }}
                  className="echo-paper h-10 rounded-full border border-border/60 echo-shimmer"
                />
              ))}
            </div>
          ) : entries.length === 0 ? (
            <div className="echo-paper mx-auto max-w-[440px] rounded-[var(--radius)] border border-border/70 px-6 py-10 text-center">
              <p className="font-display text-[22px] italic text-foreground">
                The wall is quiet — for now.
              </p>
              <p className="mt-3 font-body text-[12px] leading-6 text-muted-foreground">
                Be the first to bring five hearts.
              </p>
              <div className="mt-5">
                <Link
                  to="/invite"
                  className="inline-block rounded-full border border-border/80 bg-background/70 px-5 py-2 font-body text-[11px] uppercase tracking-[0.2em] text-foreground no-underline echo-fade"
                >
                  Get your invite link →
                </Link>
              </div>
            </div>
          ) : (
            <>
              <ul className="flex flex-wrap justify-center gap-2.5">
                {entries.map((e, idx) => (
                  <li
                    key={e.id ?? `${e.display_name ?? "friend"}-${e.first_referral_at ?? idx}-${idx}`}
                    style={{ animationDelay: `${Math.min(idx, 12) * 35}ms` }}
                    className="echo-paper echo-rise rounded-full border border-border/70 px-4 py-2 font-display text-[17px] italic text-foreground"
                    title={`${e.referral_count ?? 5} invited`}
                  >
                    {e.display_name || "Anonymous friend"}
                  </li>
                ))}
              </ul>
              <div className="mt-10 text-center">
                <Link
                  to="/invite"
                  className="inline-block rounded-full border border-border/80 bg-background/70 px-5 py-2 font-body text-[11px] uppercase tracking-[0.2em] text-foreground no-underline echo-fade"
                >
                  Invite five hearts →
                </Link>
              </div>
            </>
          )}
        </div>
      </main>

      <footer className="border-t border-border/70 pb-10 pt-8">
        <div className="mx-auto flex w-full max-w-[860px] flex-wrap items-center justify-between gap-4 px-4 sm:px-6">
          <p className="font-display text-[18px] italic text-foreground">Cor ad Cor</p>
          <nav className="flex flex-wrap gap-4">
            <Link to="/" className="font-body text-[11px] uppercase tracking-[0.2em] text-foreground no-underline echo-fade">Home</Link>
            <Link to="/about" className="font-body text-[11px] uppercase tracking-[0.2em] text-foreground no-underline echo-fade">About</Link>
            <Link to="/why" className="font-body text-[11px] uppercase tracking-[0.2em] text-foreground no-underline echo-fade">Why</Link>
            <Link to="/recursos" className="font-body text-[11px] uppercase tracking-[0.2em] text-foreground no-underline echo-fade">Recursos</Link>
            <Link to="/privacy" className="font-body text-[11px] uppercase tracking-[0.2em] text-foreground no-underline echo-fade">Privacy</Link>
            <Link to="/terms" className="font-body text-[11px] uppercase tracking-[0.2em] text-foreground no-underline echo-fade">Terms</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
};

export default ThankYou;
