import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";

interface WallEntry {
  user_id: string;
  display_name: string;
  referral_count: number;
  first_referral_at: string;
}

const ThankYou = () => {
  const [entries, setEntries] = useState<WallEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data, error } = await supabase
        .from("thank_you_wall")
        .select("user_id, display_name, referral_count, first_referral_at")
        .order("first_referral_at", { ascending: true });
      if (cancelled) return;
      if (!error && data) setEntries(data as WallEntry[]);
      setLoading(false);
    })();
    return () => { cancelled = true; };
  }, []);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="sticky top-0 z-20 border-b border-border/70 bg-background/85 backdrop-blur">
        <div className="mx-auto flex w-full max-w-[820px] items-center justify-between px-4 py-3 sm:px-6">
          <Link
            to="/"
            className="font-display text-[24px] italic text-foreground no-underline echo-fade"
          >
            <span className="mr-1">●</span>Cor ad Cor
          </Link>
          <Link
            to="/"
            className="font-body text-[11px] uppercase tracking-[0.24em] text-foreground no-underline echo-fade"
          >
            Home
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[820px] px-4 py-16 sm:px-6 sm:py-24">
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
            <p className="text-center font-body text-[13px] text-muted-foreground">Loading…</p>
          ) : entries.length === 0 ? (
            <div className="mx-auto max-w-[420px] rounded-[var(--radius)] border border-border/70 bg-card/50 px-6 py-10 text-center">
              <p className="font-display text-[22px] italic text-foreground">
                The wall is quiet — for now.
              </p>
              <p className="mt-3 font-body text-[12px] leading-6 text-muted-foreground">
                Be the first to bring five hearts.
              </p>
            </div>
          ) : (
            <ul className="flex flex-wrap justify-center gap-2">
              {entries.map((e) => (
                <li
                  key={e.user_id}
                  className="rounded-full border border-border/70 bg-card/60 px-4 py-2 font-display text-[16px] italic text-foreground"
                  title={`${e.referral_count} invited`}
                >
                  {e.display_name}
                </li>
              ))}
            </ul>
          )}
        </div>
      </main>
    </div>
  );
};

export default ThankYou;
