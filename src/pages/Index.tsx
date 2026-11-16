import { useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { EchoButton } from "@/components/echo/EchoButton";
import SiteHeader from "@/components/echo/SiteHeader";
import { useDailyQuote } from "@/hooks/use-quote";
import { useSiteUser } from "@/hooks/use-site-user";
import { captureRefFromUrl } from "@/lib/referral";

const seekerSteps = ["s1", "s2", "s3"] as const;
const listenerSteps = ["l1", "l2", "l3"] as const;

const HeroSection = ({ signedIn }: { signedIn: boolean }) => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  return (
    <section className="flex flex-col items-center px-2 py-16 text-center md:py-24">
      <p className="font-body text-[11px] uppercase tracking-[0.28em] text-muted-foreground">{t("site.landing.eyebrow")}</p>
      <h1 className="mt-6 max-w-[720px] font-display text-[44px] italic leading-[1.04] text-foreground sm:text-[58px] md:text-[68px]">
        {t("site.landing.title")}
      </h1>
      <p className="mt-6 max-w-[520px] px-2 font-body text-[13px] leading-7 text-muted-foreground sm:text-[14px]">{t("site.landing.sub")}</p>
      <div className="mt-9 flex w-full flex-col gap-3 px-2 sm:w-auto sm:flex-row sm:px-0">
        <EchoButton
          variant="solid"
          size="md"
          onClick={() => navigate(signedIn ? "/dashboard" : "/signup/seeker")}
          className="w-full rounded-full bg-primary px-6 py-3 text-[13px] text-primary-foreground sm:w-auto"
        >
          {signedIn ? t("site.landing.goDashboard") : t("site.landing.enter")}
        </EchoButton>
        {!signedIn && (
          <EchoButton
            variant="outline"
            size="md"
            onClick={() => navigate("/signup/listener")}
            className="w-full rounded-full border-border/80 bg-background/60 px-6 py-3 text-[13px] text-foreground sm:w-auto"
          >
            {t("site.landing.becomeListener")}
          </EchoButton>
        )}
      </div>
      <p className="mt-10 font-display text-[15px] italic text-muted-foreground sm:text-[16px]">{t("site.landing.tagline")}</p>
    </section>
  );
};

const StepList = ({ steps, delay }: { steps: readonly string[]; delay: number }) => {
  const { t } = useTranslation();
  return (
    <ol className="relative mt-6 flex flex-col gap-5">
      {steps.map((s, idx) => (
        <li key={s} className="echo-rise relative flex items-start gap-3.5" style={{ animationDelay: `${delay + idx * 55}ms` }}>
          {idx < steps.length - 1 && (
            <span aria-hidden="true" className="absolute bottom-[-18px] left-[10px] top-[24px] w-px bg-border/80" />
          )}
          <span
            aria-hidden="true"
            className="relative z-10 mt-0.5 flex h-[21px] w-[21px] shrink-0 items-center justify-center rounded-full border border-primary/40 bg-primary/10 font-body text-[10px] text-primary"
          >
            {idx + 1}
          </span>
          <div>
            <p className="font-body text-[12px] font-medium text-foreground">{t(`site.landing.${s}t`)}</p>
            <p className="mt-0.5 font-body text-[12px] leading-5 text-muted-foreground">{t(`site.landing.${s}d`)}</p>
          </div>
        </li>
      ))}
    </ol>
  );
};

const DualRoleSection = () => {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const card = "echo-paper echo-rise flex flex-col justify-between rounded-[var(--radius)] border border-border/70 px-6 py-7 sm:px-8 sm:py-9";
  return (
    <section className="border-t border-border/70 py-14 md:py-20">
      <div className="grid grid-cols-1 gap-8 md:grid-cols-2 md:gap-10">
        <article className={card} style={{ animationDelay: "60ms" }}>
          <div>
            <p className="font-body text-[11px] uppercase tracking-[0.24em] text-muted-foreground">{t("site.landing.seekers")}</p>
            <h2 className="mt-3 font-display text-[28px] italic text-foreground sm:text-[32px]">{t("site.landing.seekersTitle")}</h2>
            <StepList steps={seekerSteps} delay={110} />
          </div>
          <div className="mt-8 border-t border-border/50 pt-5">
            <EchoButton variant="solid" size="md" onClick={() => navigate("/signup/seeker")} className="w-full rounded-full bg-primary px-6 py-2.5 text-[12px] text-primary-foreground sm:w-auto">
              {t("site.landing.enterSeeker")}
            </EchoButton>
          </div>
        </article>
        <article className={card} style={{ animationDelay: "140ms" }}>
          <div>
            <p className="font-body text-[11px] uppercase tracking-[0.24em] text-muted-foreground">{t("site.landing.listeners")}</p>
            <h2 className="mt-3 font-display text-[28px] italic text-foreground sm:text-[32px]">{t("site.landing.listenersTitle")}</h2>
            <StepList steps={listenerSteps} delay={180} />
          </div>
          <div className="mt-8 border-t border-border/50 pt-5">
            <EchoButton variant="outline" size="md" onClick={() => navigate("/signup/listener")} className="w-full rounded-full border-border/80 bg-background/60 px-6 py-2.5 text-[12px] text-foreground hover:border-primary/50 sm:w-auto">
              {t("site.landing.becomeListenerArrow")}
            </EchoButton>
          </div>
        </article>
      </div>
    </section>
  );
};

const Footer = ({ quote, loading }: { quote: { text: string; author: string } | null; loading: boolean }) => {
  const { t } = useTranslation();
  const links = [["/about", "about"], ["/why", "why"], ["/recursos", "resources"], ["/philosophy", "philosophy"], ["/thanks", "thanks"], ["/privacy", "privacy"], ["/terms", "terms"]];
  return (
    <footer className="border-t border-border/70 pb-10 pt-8">
      <div className="mx-auto grid w-full max-w-[980px] gap-6 px-4 sm:px-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-end">
        <div>
          <p className="font-display text-[24px] italic text-foreground">Cor ad Cor</p>
          <p className="mt-2 max-w-[320px] font-body text-[12px] leading-6 text-muted-foreground">{t("site.landing.footerTag")}</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
          {!loading && quote ? (
            <div className="rounded-[var(--radius)] border border-border/60 bg-card/70 px-5 py-4">
              <p className="font-body text-[10px] uppercase tracking-[0.22em] text-muted-foreground">{t("site.landing.quoteOfDay")}</p>
              <p className="mt-2 font-display text-[20px] italic leading-[1.25] text-foreground">"{quote.text}"</p>
              <p className="mt-1 font-body text-[11px] text-muted-foreground">{quote.author}</p>
            </div>
          ) : (
            <span />
          )}
          <nav className="flex flex-wrap justify-start gap-4 sm:justify-end">
            {links.map(([to, k]) => (
              <Link key={to} to={to} className="font-body text-[11px] uppercase tracking-[0.2em] text-foreground no-underline echo-fade">{t(`site.nav.${k}`)}</Link>
            ))}
          </nav>
        </div>
      </div>
    </footer>
  );
};

const Index = () => {
  const { t } = useTranslation();
  const { quote: dailyQuote, loading: dailyLoading } = useDailyQuote();
  const { user } = useSiteUser();

  useEffect(() => {
    // Keep ?ref=... for referral attribution. Signed-in users are no longer redirected away.
    captureRefFromUrl();
  }, []);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteHeader />
      <main className="mx-auto w-full max-w-[980px] px-4 sm:px-6">
        <HeroSection signedIn={!!user} />
        <DualRoleSection />
        <section className="border-t border-border/70 py-14 text-center md:py-20">
          <p className="mx-auto max-w-[560px] font-display text-[28px] italic leading-[1.2] text-foreground sm:text-[34px]">{t("site.landing.promise")}</p>
        </section>
      </main>
      <Footer quote={dailyQuote ?? null} loading={dailyLoading} />
    </div>
  );
};

export default Index;
