import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { MoreVertical, Mail, Phone } from "lucide-react";
import { EchoButton } from "@/components/echo/EchoButton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

/* ── Header ── */
const Header = () => (
  <header className="sticky top-0 z-20 border-b border-border/70 bg-background/85 backdrop-blur">
    <div className="mx-auto flex w-full max-w-[860px] items-center justify-between gap-4 px-4 py-3 sm:px-6">
      <Link
        to="/"
        className="font-display text-[24px] italic text-foreground select-none no-underline echo-fade"
      >
        <span className="mr-1">●</span>Cor ad Cor
      </Link>
      <nav className="hidden items-center gap-5 md:flex">
        <Link
          to="/why"
          className="font-body text-[11px] uppercase tracking-[0.24em] text-foreground echo-fade no-underline"
        >
          Why
        </Link>
        <Link
          to="/about"
          className="font-body text-[11px] uppercase tracking-[0.24em] text-primary underline underline-offset-4 echo-fade"
        >
          About
        </Link>
        <Link
          to="/recursos"
          className="font-body text-[11px] uppercase tracking-[0.24em] text-foreground echo-fade no-underline"
        >
          Recursos
        </Link>
        <Link
          to="/thanks"
          className="font-body text-[11px] uppercase tracking-[0.24em] text-foreground echo-fade no-underline"
        >
          Thanks
        </Link>
        <Link
          to="/signup/listener"
          className="font-body text-[11px] uppercase tracking-[0.24em] text-foreground echo-fade no-underline"
        >
          Listen
        </Link>
        <Link
          to="/login"
          className="font-body text-[11px] uppercase tracking-[0.24em] text-foreground echo-fade no-underline"
        >
          Login
        </Link>
      </nav>
      <div className="flex items-center gap-3 md:hidden">
        <Link
          to="/login"
          className="font-body text-[11px] uppercase tracking-[0.24em] text-foreground echo-fade no-underline"
        >
          Login
        </Link>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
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
              <Link to="/recursos">Recursos</Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild className="rounded-[10px] font-body text-[12px] text-foreground cursor-pointer">
              <Link to="/thanks">Thank you wall</Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild className="rounded-[10px] font-body text-[12px] text-foreground cursor-pointer">
              <Link to="/signup/listener">Become a Listener</Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild className="rounded-[10px] font-body text-[12px] text-foreground cursor-pointer">
              <a href="#contact">Contact</a>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  </header>
);

/* ── Hero ── */
const Hero = () => (
  <section className="pb-10 pt-12 md:pb-16 md:pt-16">
    <p className="font-body text-[11px] text-muted-foreground uppercase tracking-[0.28em] mb-4">
      About Cor ad Cor
    </p>
    <h1 className="font-display italic text-[40px] sm:text-[54px] md:text-[64px] leading-[1.05] text-foreground max-w-[760px] break-words">
      A digital third place, built for the unspeakable.
    </h1>
    <p className="mt-6 font-body text-[13px] sm:text-[14px] text-muted-foreground max-w-[620px] leading-7">
      Cor ad Cor — Latin for <em>heart to heart</em> — is anonymous, free
      peer support. Not therapy. Not advice. Not a feed. A quiet, serious
      space where one human listens to another, and that is the entire point.
    </p>
  </section>
);

/* ── Section block ── */
const Block = ({
  kicker,
  title,
  children,
}: {
  kicker: string;
  title: string;
  children: React.ReactNode;
}) => (
  <section className="py-10 md:py-14 border-t border-border/70">
    <p className="font-body text-[11px] text-muted-foreground uppercase tracking-[0.24em] mb-3">
      {kicker}
    </p>
    <h2 className="font-display italic text-[28px] sm:text-[34px] text-foreground mb-4 max-w-[680px] leading-[1.15]">
      {title}
    </h2>
    <div className="font-body text-[13px] sm:text-[14px] text-foreground/90 leading-7 max-w-[640px] flex flex-col gap-4">
      {children}
    </div>
  </section>
);

/* ── Principles grid ── */
const Principle = ({ label, desc }: { label: string; desc: string }) => (
  <div className="echo-paper rounded-[var(--radius)] border border-border/70 p-5">
    <p className="font-display italic text-[22px] sm:text-[24px] text-foreground leading-tight">
      {label}
    </p>
    <p className="font-body text-[12px] text-muted-foreground mt-2 leading-6">
      {desc}
    </p>
  </div>
);

const PrinciplesSection = () => (
  <section className="py-10 md:py-14 border-t border-border/70">
    <p className="font-body text-[11px] text-muted-foreground uppercase tracking-[0.24em] mb-6">
      What we stand on
    </p>
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
      <Principle label="Anonymous" desc="A shield, not a gimmick. The condition for honesty." />
      <Principle label="Free" desc="No paywalls. No premium tier. Connection is not a product." />
      <Principle label="Non-directive" desc="Listeners are trained to be present, not to advise." />
      <Principle label="Un-gamified" desc="No streaks, no points, no nudges. Emotional life is not a game." />
    </div>
  </section>
);

/* ── Scraper-resistant, click-to-reveal phone contact ── */
const decodePhone = (): { display: string; href: string } => {
  // Stored as split char codes so the full number never appears contiguously in static HTML/JS
  const codes = [43, 53, 57, 56, 32, 57, 50, 32, 54, 54, 55, 32, 55, 53, 53];
  const display = codes.map((c) => String.fromCharCode(c)).join("");
  const href = `tel:${display.replace(/\s+/g, "")}`;
  return { display, href };
};

const ProtectedPhoneCard = () => {
  const [revealed, setRevealed] = useState(false);

  if (revealed) {
    const { display, href } = decodePhone();
    return (
      <a
        href={href}
        className="echo-paper flex items-center gap-3.5 rounded-[var(--radius)] border border-border/70 px-5 py-4 echo-fade no-underline"
      >
        <Phone size={16} strokeWidth={1.5} className="text-foreground shrink-0" />
        <div>
          <p className="font-body text-[10px] uppercase tracking-[0.22em] text-muted-foreground">Phone</p>
          <p className="font-body text-[13px] text-foreground mt-0.5">{display}</p>
        </div>
      </a>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setRevealed(true)}
      aria-label="Reveal phone number"
      className="echo-paper flex w-full items-center gap-3.5 rounded-[var(--radius)] border border-border/70 px-5 py-4 text-left echo-fade cursor-pointer"
    >
      <Phone size={16} strokeWidth={1.5} className="text-foreground shrink-0" />
      <div>
        <p className="font-body text-[10px] uppercase tracking-[0.22em] text-muted-foreground">Phone</p>
        <p className="font-body text-[13px] text-foreground mt-0.5">
          +598 •• ••• 755 <span className="text-[11px] text-muted-foreground">· Tap to reveal</span>
        </p>
      </div>
    </button>
  );
};

/* ── Contact ── */
const ContactSection = () => (
  <section id="contact" className="py-10 md:py-14 border-t border-border/70">
    <p className="font-body text-[11px] text-muted-foreground uppercase tracking-[0.24em] mb-3">
      Contact
    </p>
    <h2 className="font-display italic text-[28px] sm:text-[34px] text-foreground mb-4 max-w-[680px] leading-[1.15]">
      Reach out.
    </h2>
    <p className="font-body text-[13px] sm:text-[14px] text-foreground/90 leading-7 max-w-[640px] mb-6">
      For partnerships, press, listener applications, or anything else — we
      read every message.
    </p>
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-[540px]">
      <a
        href="mailto:cor@coradcor.org"
        className="echo-paper flex items-center gap-3.5 rounded-[var(--radius)] border border-border/70 px-5 py-4 echo-fade no-underline"
      >
        <Mail size={16} strokeWidth={1.5} className="text-foreground shrink-0" />
        <div>
          <p className="font-body text-[10px] uppercase tracking-[0.22em] text-muted-foreground">Email</p>
          <p className="font-body text-[13px] text-foreground mt-0.5">cor@coradcor.org</p>
        </div>
      </a>
      <ProtectedPhoneCard />
    </div>
    <p className="font-body text-[11px] text-muted-foreground mt-6 max-w-[520px] leading-6">
      Note: This is not a crisis line. If you or someone you know is in
      immediate danger, please visit our{" "}
      <Link to="/recursos" className="text-foreground underline underline-offset-4 echo-fade">
        help lines directory
      </Link>{" "}
      or contact your local emergency services.
    </p>
  </section>
);

/* ── Final CTA ── */
const FinalCTA = () => {
  const navigate = useNavigate();
  return (
    <section className="py-14 md:py-20 border-t border-border/70 text-center">
      <p className="font-display italic text-[24px] sm:text-[30px] text-foreground mb-8 px-2 max-w-[560px] mx-auto leading-snug">
        Two doors. One quiet room.
      </p>
      <div className="flex flex-col sm:flex-row gap-3 justify-center px-2 sm:px-0">
        <EchoButton
          variant="solid"
          size="md"
          onClick={() => navigate("/signup/seeker")}
          className="w-full rounded-full px-6 py-3 sm:w-auto"
        >
          Enter Cor ad Cor
        </EchoButton>
        <EchoButton
          variant="outline"
          size="md"
          onClick={() => navigate("/signup/listener")}
          className="w-full rounded-full border-border/80 bg-background/60 px-6 py-3 sm:w-auto"
        >
          Become a Listener
        </EchoButton>
      </div>
    </section>
  );
};

const About = () => {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground overflow-x-hidden">
      <Header />

      <main className="mx-auto w-full max-w-[860px] px-4 sm:px-6">
        <Hero />

        <Block kicker="01 — Mission" title="To make being heard feel ordinary again.">
          <p>
            We exist to rebuild a layer modern life has quietly stripped away:
            the simple, human experience of someone sitting with you while you
            say what's on your mind.
          </p>
          <p>
            Not to fix you. Not to diagnose you. Not to optimize you. Just to
            be present — anonymously, freely, and without an agenda.
          </p>
        </Block>

        <Block kicker="02 — The missing middle" title="Between self-help and a clinic, almost nothing.">
          <p>
            The clinical system is built for diagnosis. It asks people to be
            ill enough to qualify, articulate enough to describe it, and
            resourced enough to afford it. Therapy is essential — and
            irreplaceable for those who need it.
          </p>
          <p>
            But most everyday distress — grief, transition, exhaustion, fear,
            shame — does not look like a disorder. It looks like a person who
            simply has nowhere to put what they feel. Cor ad Cor is built for
            that gap. The "missing middle" between silence and a clinic.
          </p>
        </Block>

        <Block kicker="03 — Presence, not advice" title="Trained to listen — not to fix.">
          <p>
            Drawing on the work of Carl Rogers, our Listeners practice
            unconditional positive regard, empathy, and congruence. The goal
            is <em>attunement</em>: a calm, non-judgmental container in which a
            speaker's nervous system can settle and their own clarity can
            surface.
          </p>
          <p>
            The urge to give advice usually comes from the listener's
            discomfort with another person's pain. We train past it. By
            withholding solutions, the Listener returns agency to the speaker —
            the ground where real insight is formed.
          </p>
          <p>
            Every Listener completes <em>The Formation</em>: a multi-step
            training including readings, quizzes, and a live AI simulation,
            before they can ever take a real session.
          </p>
        </Block>

        <Block kicker="04 — Why anonymous" title="A shield that makes honesty possible.">
          <p>
            Anonymity is not just a safety feature. It is a psychological tool.
            People share their unspeakable thoughts — fears, shames, griefs —
            far more honestly when their real-world identity is not on the
            line. Sociologists call it the "stranger on a train" effect; we
            built an entire infrastructure around it.
          </p>
          <p>
            No identities are exchanged. Sessions are private and ephemeral by
            design. What is said here, stays here.
          </p>
        </Block>

        <Block kicker="05 — What we refuse" title="No streaks. No points. No noise.">
          <p>
            Most mental health apps gamify emotional life — turning grief into
            a daily check-in streak and self-knowledge into a leaderboard. We
            think that trivializes the work and exploits the user.
          </p>
          <p>
            Cor ad Cor has no rewards, no notifications begging you back, no
            stock imagery of smiling strangers, no engagement metrics dressed
            up as care. The product is the conversation. Nothing else.
          </p>
        </Block>

        <PrinciplesSection />

        <Block kicker="06 — What we are not" title="A clear line, drawn on purpose.">
          <p>
            Cor ad Cor is <strong>not</strong> a crisis service, not therapy,
            not medical care, and not a social network. Listeners are trained
            volunteers — not clinicians.
          </p>
          <p>
            For emergencies, please contact your local crisis line or
            emergency services. For ongoing clinical needs, please seek a
            qualified professional. We sit beside those resources, never in
            place of them.
          </p>
        </Block>

        <ContactSection />

        <FinalCTA />
      </main>

      <footer className="mt-auto border-t border-border/70 pb-10 pt-8">
        <div className="mx-auto flex w-full max-w-[860px] flex-wrap items-center justify-between gap-4 px-4 sm:px-6">
          <p className="font-display text-[18px] italic text-foreground">
            Cor ad Cor
          </p>
          <nav className="flex flex-wrap gap-4">
            <Link to="/" className="font-body text-[11px] uppercase tracking-[0.2em] text-foreground echo-fade no-underline">Home</Link>
            <Link to="/why" className="font-body text-[11px] uppercase tracking-[0.2em] text-foreground echo-fade no-underline">Why</Link>
            <Link to="/recursos" className="font-body text-[11px] uppercase tracking-[0.2em] text-foreground echo-fade no-underline">Recursos</Link>
            <Link to="/thanks" className="font-body text-[11px] uppercase tracking-[0.2em] text-foreground echo-fade no-underline">Thanks</Link>
            <Link to="/privacy" className="font-body text-[11px] uppercase tracking-[0.2em] text-foreground echo-fade no-underline">Privacy</Link>
            <Link to="/terms" className="font-body text-[11px] uppercase tracking-[0.2em] text-foreground echo-fade no-underline">Terms</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
};

export default About;
