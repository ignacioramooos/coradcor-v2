import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { supabase } from "@/integrations/supabase/client";
import SiteHeader, { SiteFooter } from "@/components/echo/SiteHeader";

interface WallEntry {
  id: string | null;
  display_name: string | null;
  referral_count: number | null;
  first_referral_at: string | null;
}

const ThankYou = () => {
  const { t } = useTranslation();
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
      <SiteHeader maxWidth="max-w-[860px]" />

      <main className="mx-auto flex-1 w-full max-w-[860px] px-4 py-16 sm:px-6 sm:py-24">
        <p className="text-center font-body text-[11px] uppercase tracking-[0.28em] text-muted-foreground">
          {t("site.thanks.eyebrow")}
        </p>
        <h1 className="mt-5 text-center font-display text-[44px] italic leading-[1.05] text-foreground sm:text-[56px]">
          {t("site.thanks.title")}
        </h1>
        <p className="mx-auto mt-6 max-w-[520px] text-center font-body text-[13px] leading-7 text-muted-foreground">
          {t("site.thanks.sub")}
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
                {t("site.thanks.empty")}
              </p>
              <p className="mt-3 font-body text-[12px] leading-6 text-muted-foreground">
                {t("site.thanks.emptySub")}
              </p>
              <div className="mt-5">
                <Link
                  to="/invite"
                  className="inline-block rounded-full border border-border/80 bg-background/70 px-5 py-2 font-body text-[11px] uppercase tracking-[0.2em] text-foreground no-underline echo-fade"
                >
                  {t("site.thanks.getLink")}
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
                    title={`${e.referral_count ?? 5} ${t("site.thanks.invited")}`}
                  >
                    {e.display_name || t("site.thanks.anon")}
                  </li>
                ))}
              </ul>
              <div className="mt-10 text-center">
                <Link
                  to="/invite"
                  className="inline-block rounded-full border border-border/80 bg-background/70 px-5 py-2 font-body text-[11px] uppercase tracking-[0.2em] text-foreground no-underline echo-fade"
                >
                  {t("site.thanks.invite")}
                </Link>
              </div>
            </>
          )}
        </div>
      </main>

      <SiteFooter />
    </div>
  );
};

export default ThankYou;
