import { ReactNode, useEffect } from "react";
import { Link } from "react-router-dom";

export const LEGAL_UPDATED = "May 9, 2026";

interface LegalPageProps {
  title: string;
  kicker: string;
  intro: string;
  children: ReactNode;
}

interface LegalSectionProps {
  kicker?: string;
  title: string;
  children: ReactNode;
}

const Header = () => (
  <header className="sticky top-0 z-20 border-b border-border/70 bg-background/85 backdrop-blur">
    <div className="mx-auto flex w-full max-w-[860px] items-center justify-between gap-4 px-4 py-3 sm:px-6">
      <Link
        to="/"
        className="select-none font-display text-[24px] italic text-foreground no-underline echo-fade"
      >
        <span className="mr-1">●</span>Cor ad Cor
      </Link>
      <nav className="flex flex-wrap items-center justify-end gap-4 sm:gap-5">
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
          to="/privacy"
          className="font-body text-[11px] uppercase tracking-[0.24em] text-foreground no-underline echo-fade"
        >
          Privacy
        </Link>
        <Link
          to="/terms"
          className="font-body text-[11px] uppercase tracking-[0.24em] text-foreground no-underline echo-fade"
        >
          Terms
        </Link>
      </nav>
    </div>
  </header>
);

const Footer = () => (
  <footer className="mt-auto border-t border-border/70 pb-10 pt-8">
    <div className="mx-auto flex w-full max-w-[860px] flex-wrap items-center justify-between gap-4 px-4 sm:px-6">
      <p className="font-display text-[18px] italic text-foreground">
        Cor ad Cor
      </p>
      <nav className="flex flex-wrap gap-4">
        <Link to="/" className="font-body text-[11px] uppercase tracking-[0.2em] text-foreground no-underline echo-fade">
          Home
        </Link>
        <Link to="/why" className="font-body text-[11px] uppercase tracking-[0.2em] text-foreground no-underline echo-fade">
          Why
        </Link>
        <Link to="/about" className="font-body text-[11px] uppercase tracking-[0.2em] text-foreground no-underline echo-fade">
          About
        </Link>
        <Link to="/recursos" className="font-body text-[11px] uppercase tracking-[0.2em] text-foreground no-underline echo-fade">
          Recursos
        </Link>
        <Link to="/privacy" className="font-body text-[11px] uppercase tracking-[0.2em] text-foreground no-underline echo-fade">
          Privacy
        </Link>
        <Link to="/terms" className="font-body text-[11px] uppercase tracking-[0.2em] text-foreground no-underline echo-fade">
          Terms
        </Link>
      </nav>
    </div>
  </footer>
);

export const LegalSection = ({ kicker, title, children }: LegalSectionProps) => (
  <section className="border-t border-border/70 py-8 md:py-12">
    {kicker && (
      <p className="mb-3 font-body text-[11px] uppercase tracking-[0.24em] text-muted-foreground">
        {kicker}
      </p>
    )}
    <h2 className="mb-4 max-w-[720px] font-display text-[26px] italic leading-[1.15] text-foreground sm:text-[32px]">
      {title}
    </h2>
    <div className="flex max-w-[720px] flex-col gap-4 font-body text-[13px] leading-7 text-foreground/90 sm:text-[14px]">
      {children}
    </div>
  </section>
);

export const LegalList = ({ children }: { children: ReactNode }) => (
  <ul className="flex list-disc flex-col gap-2 pl-5 marker:text-muted-foreground">
    {children}
  </ul>
);

const LegalPage = ({ title, kicker, intro, children }: LegalPageProps) => {
  useEffect(() => {
    document.title = `${title} | Cor ad Cor`;
  }, [title]);

  return (
    <div className="flex min-h-screen flex-col overflow-x-hidden bg-background text-foreground">
      <Header />
      <main className="mx-auto w-full max-w-[860px] px-4 pb-16 sm:px-6">
        <section className="pb-10 pt-12 md:pb-14 md:pt-16">
          <p className="mb-4 font-body text-[11px] uppercase tracking-[0.28em] text-muted-foreground">
            {kicker}
          </p>
          <h1 className="max-w-[760px] break-words font-display text-[40px] italic leading-[1.05] text-foreground sm:text-[54px] md:text-[64px]">
            {title}
          </h1>
          <p className="mt-6 max-w-[680px] font-body text-[13px] leading-7 text-muted-foreground sm:text-[14px]">
            {intro}
          </p>
          <p className="mt-4 font-body text-[11px] uppercase tracking-[0.24em] text-muted-foreground">
            Last updated: {LEGAL_UPDATED}
          </p>
        </section>
        {children}
      </main>
      <Footer />
    </div>
  );
};

export default LegalPage;
