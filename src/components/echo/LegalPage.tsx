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
  <header className="fixed left-0 right-0 top-0 z-10 border-b border-foreground bg-background">
    <div className="mx-auto flex w-full max-w-echo items-center justify-between px-2 py-1">
      <Link
        to="/"
        className="select-none font-display text-[18px] italic text-foreground no-underline sm:text-[24px]"
      >
        <span className="mr-0.5">●</span> Cor ad Cor
      </Link>
      <nav className="flex flex-wrap items-center justify-end gap-x-1 gap-y-0 sm:gap-x-2">
        <Link
          to="/about"
          className="font-body text-[10px] uppercase tracking-widest text-foreground no-underline echo-fade sm:text-[12px]"
        >
          About
        </Link>
        <Link
          to="/privacy"
          className="font-body text-[10px] uppercase tracking-widest text-foreground no-underline echo-fade sm:text-[12px]"
        >
          Privacy
        </Link>
        <Link
          to="/terms"
          className="font-body text-[10px] uppercase tracking-widest text-foreground no-underline echo-fade sm:text-[12px]"
        >
          Terms
        </Link>
      </nav>
    </div>
  </header>
);

const Footer = () => (
  <footer className="mt-auto border-t border-foreground">
    <div className="mx-auto flex w-full max-w-echo flex-col items-center justify-between gap-1 px-2 py-1 sm:flex-row sm:gap-0">
      <p className="text-center font-body text-[11px] text-muted-foreground sm:text-left">
        Cor ad Cor - Peer support. No noise.
      </p>
      <nav className="flex flex-wrap justify-center gap-2">
        <Link to="/" className="font-body text-[11px] text-foreground no-underline echo-fade">
          Home
        </Link>
        <Link to="/why" className="font-body text-[11px] text-foreground no-underline echo-fade">
          Why
        </Link>
        <Link to="/privacy" className="font-body text-[11px] text-foreground no-underline echo-fade">
          Privacy
        </Link>
        <Link to="/terms" className="font-body text-[11px] text-foreground no-underline echo-fade">
          Terms
        </Link>
        <Link to="/about" className="font-body text-[11px] text-foreground no-underline echo-fade">
          Contact
        </Link>
      </nav>
    </div>
  </footer>
);

export const LegalSection = ({ kicker, title, children }: LegalSectionProps) => (
  <section className="border-t border-muted py-8 md:py-10">
    {kicker && (
      <p className="mb-3 font-body text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
        {kicker}
      </p>
    )}
    <h2 className="mb-4 max-w-[720px] font-display text-[25px] italic leading-tight text-foreground sm:text-[31px]">
      {title}
    </h2>
    <div className="flex max-w-[720px] flex-col gap-4 font-body text-[13px] leading-relaxed text-foreground/90 sm:text-[14px]">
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
      <main className="mx-auto w-full max-w-echo px-2 pt-[48px] sm:px-4">
        <section className="px-2 pb-10 pt-16 md:pb-14 md:pt-24">
          <p className="mb-4 font-body text-[10px] uppercase tracking-[0.25em] text-muted-foreground">
            {kicker}
          </p>
          <h1 className="max-w-[760px] break-words font-display text-[40px] italic leading-[1.05] text-foreground sm:text-[56px] md:text-[72px]">
            {title}
          </h1>
          <p className="mt-6 max-w-[680px] font-body text-[13px] leading-relaxed text-muted-foreground sm:text-[14px]">
            {intro}
          </p>
          <p className="mt-4 font-body text-[11px] uppercase tracking-widest text-muted-foreground">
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
