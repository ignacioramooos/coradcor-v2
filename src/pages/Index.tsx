import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  BookOpenText,
  Headphones,
  HeartHandshake,
  Leaf,
  MoreVertical,
  NotebookPen,
  PenLine,
} from "lucide-react";
import { EchoButton } from "@/components/echo/EchoButton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useDailyQuote } from "@/hooks/use-quote";

const pillars = [
  {
    icon: PenLine,
    title: "Write",
    body: "Set things down before they turn into noise.",
  },
  {
    icon: BookOpenText,
    title: "Reflect",
    body: "Notice patterns, moods, and the lines worth keeping.",
  },
  {
    icon: HeartHandshake,
    title: "Connect",
    body: "Reach a real listener when solitude stops helping.",
  },
] as const;

const roomFeatures = [
  "Six writing modes for different emotional states",
  "A room for notes, rituals, counters, and breath",
  "A shelf for the phrases that actually help",
  "A quiet path from private reflection to human support",
] as const;

const softNotes = [
  "You can arrive half-formed.",
  "You do not need the perfect words.",
  "Nothing here asks you to perform being okay.",
] as const;

const howItWorks = [
  "Begin with a journal entry, a mood check-in, or one sentence.",
  "Keep what matters close in your room and memory shelf.",
  "When you want another person there, ask for a listener.",
] as const;

const listeningPromises = [
  "Real people, trained to stay with you instead of fixing you.",
  "Anonymous by design, so honesty has somewhere to land.",
  "A product shaped like a calm room, not a feed.",
] as const;

const Header = () => (
  <header className="sticky top-0 z-20 border-b border-border/80 bg-background/90 backdrop-blur">
    <div className="mx-auto flex w-full max-w-[1180px] items-center justify-between gap-4 px-4 py-3 sm:px-6">
      <Link
        to="/"
        className="font-display text-[28px] italic text-foreground no-underline"
      >
        <span className="mr-2 text-[18px] align-middle">o</span>
        Cor ad Cor
      </Link>
      <nav className="hidden items-center gap-5 md:flex">
        <Link to="/why" className="font-body text-[11px] uppercase tracking-[0.24em] text-foreground no-underline echo-fade">
          Why
        </Link>
        <Link to="/about" className="font-body text-[11px] uppercase tracking-[0.24em] text-foreground no-underline echo-fade">
          About
        </Link>
        <Link to="/login" className="font-body text-[11px] uppercase tracking-[0.24em] text-foreground no-underline echo-fade">
          Login
        </Link>
      </nav>
      <div className="flex items-center gap-2 md:hidden">
        <Link to="/login" className="font-body text-[11px] uppercase tracking-[0.24em] text-foreground no-underline echo-fade">
          Login
        </Link>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="rounded-full border border-border/80 p-2 echo-paper echo-fade" aria-label="More options">
              <MoreVertical size={16} strokeWidth={1.5} className="text-foreground" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="echo-paper min-w-[190px] rounded-[22px] border border-border/80 p-1">
            <DropdownMenuItem asChild className="rounded-[16px] font-body text-[12px] text-foreground cursor-pointer">
              <Link to="/why">Why we exist</Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild className="rounded-[16px] font-body text-[12px] text-foreground cursor-pointer">
              <Link to="/about">About Cor ad Cor</Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild className="rounded-[16px] font-body text-[12px] text-foreground cursor-pointer">
              <Link to="/privacy">Privacy policy</Link>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  </header>
);

const SectionHeading = ({ label, title, body }: { label: string; title: string; body: string }) => (
  <div className="max-w-[560px]">
    <p className="font-body text-[11px] uppercase tracking-[0.24em] text-muted-foreground">{label}</p>
    <h2 className="mt-4 font-display text-[38px] italic leading-[1.05] text-foreground sm:text-[48px]">
      {title}
    </h2>
    <p className="mt-4 font-body text-[13px] leading-7 text-muted-foreground sm:text-[14px]">
      {body}
    </p>
  </div>
);

const DeskStillLife = () => (
  <div className="echo-card-shadow relative min-h-[440px] overflow-hidden rounded-[34px] border border-border/80 bg-[linear-gradient(180deg,#f8f0e2,#efe3cf)] p-5 sm:min-h-[520px] sm:p-7">
    <div className="echo-desk-glow absolute inset-0 opacity-90" />
    <div className="absolute right-7 top-7 h-20 w-20 rounded-full border border-border/60 bg-[linear-gradient(180deg,#f8efe1,#eadbc4)] shadow-[0_16px_30px_-20px_rgba(82,62,44,0.55)] sm:h-24 sm:w-24">
      <div className="absolute inset-[18%] rounded-full border border-primary/20 bg-background/70" />
    </div>
    <div className="absolute left-6 top-10 rotate-[-8deg] rounded-[28px] border border-border/60 bg-card/95 px-4 py-3 echo-card-shadow sm:left-10 sm:px-5 sm:py-4">
      <p className="font-display text-[30px] italic leading-none text-foreground sm:text-[36px]">take your time</p>
      <p className="mt-2 max-w-[180px] font-body text-[11px] leading-6 text-muted-foreground">
        You can arrive unsure, quiet, tired, and still be welcome.
      </p>
    </div>
    <div className="absolute bottom-8 left-5 w-[220px] rotate-[-5deg] rounded-[30px] border border-border/70 bg-background/95 p-5 echo-card-shadow sm:left-10 sm:w-[260px] sm:p-6">
      <p className="font-body text-[11px] uppercase tracking-[0.24em] text-muted-foreground">Tonight</p>
      <p className="mt-4 font-display text-[30px] italic leading-[1.05] text-foreground sm:text-[34px]">
        I do not need to carry this alone.
      </p>
      <div className="mt-5 flex items-center gap-2 font-body text-[11px] text-primary">
        <Leaf size={14} strokeWidth={1.6} />
        A room, a journal, a listener.
      </div>
    </div>
    <div className="echo-forest-panel absolute bottom-10 right-4 w-[190px] rotate-[7deg] rounded-[30px] p-5 text-primary-foreground sm:right-8 sm:w-[220px] sm:p-6">
      <p className="font-body text-[11px] uppercase tracking-[0.24em] text-primary-foreground/75">Cor ad Cor</p>
      <p className="mt-3 font-display text-[28px] italic leading-[1.08] sm:text-[34px]">
        Heard without being handled.
      </p>
      <p className="mt-4 font-body text-[11px] leading-6 text-primary-foreground/78">
        Quiet tools for the moments that do not fit into a feed.
      </p>
    </div>
    <span className="absolute right-[34%] top-[34%] h-24 w-px rotate-[24deg] bg-primary/25 sm:h-32" />
    <span className="absolute right-[31%] top-[31%] h-11 w-7 rotate-[16deg] rounded-full border border-primary/25 bg-background/45" />
    <span className="absolute right-[27%] top-[42%] h-10 w-6 rotate-[35deg] rounded-full border border-primary/20 bg-background/40" />
  </div>
);

const HeroSection = () => {
  const navigate = useNavigate();

  return (
    <section className="grid gap-10 pb-14 pt-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(360px,0.95fr)] lg:items-center lg:gap-12 lg:pt-14">
      <div>
        <p className="font-body text-[11px] uppercase tracking-[0.28em] text-muted-foreground">
          Anonymous. Free. Human.
        </p>
        <h1 className="mt-5 max-w-[620px] font-display text-[54px] italic leading-[0.94] text-foreground sm:text-[78px] lg:text-[92px]">
          A softer place to set down what you carry.
        </h1>
        <p className="mt-6 max-w-[560px] font-body text-[14px] leading-7 text-muted-foreground sm:text-[15px]">
          Cor ad Cor is a quiet room for writing, noticing, and reaching another person when you
          want one there. No performance. No gamified wellness. Just gentler ways to stay with
          what is real.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <EchoButton
            variant="solid"
            size="md"
            onClick={() => navigate("/signup/seeker")}
            className="rounded-full bg-primary px-5 py-3 text-[13px] text-primary-foreground hover:opacity-100 hover:shadow-[0_18px_36px_-24px_rgba(32,64,48,0.75)]"
          >
            Enter Cor ad Cor
          </EchoButton>
          <EchoButton
            variant="outline"
            size="md"
            onClick={() => navigate("/signup/listener")}
            className="rounded-full border-border/90 bg-background/70 px-5 py-3 text-[13px] text-foreground hover:bg-card"
          >
            Become a Listener
          </EchoButton>
        </div>
        <div className="mt-8 grid gap-3 sm:grid-cols-3">
          {softNotes.map((line) => (
            <div key={line} className="echo-paper rounded-[24px] border border-border/75 px-4 py-4">
              <p className="font-body text-[11px] leading-6 text-muted-foreground">{line}</p>
            </div>
          ))}
        </div>
      </div>
      <DeskStillLife />
    </section>
  );
};

const PillarsSection = () => (
  <section className="border-y border-border/80 py-8">
    <div className="grid gap-4 md:grid-cols-3">
      {pillars.map(({ icon: Icon, title, body }) => (
        <article key={title} className="rounded-[28px] border border-border/70 bg-card/70 px-5 py-5 echo-card-shadow">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-accent text-foreground">
              <Icon size={18} strokeWidth={1.7} />
            </div>
            <h2 className="font-display text-[30px] italic text-foreground">{title}</h2>
          </div>
          <p className="mt-4 max-w-[280px] font-body text-[12px] leading-6 text-muted-foreground sm:text-[13px]">
            {body}
          </p>
        </article>
      ))}
    </div>
  </section>
);

const PersonalSpaceSection = () => (
  <section className="grid gap-8 py-14 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-start">
    <SectionHeading
      label="Your room"
      title="More intimate than a chat window."
      body="Build a personal corner that feels like yours: a journal, a shelf, breathing space, mood reflections, and the small rituals that help you return to yourself."
    />
    <div className="grid gap-4">
      <div className="echo-paper grid gap-6 rounded-[34px] border border-border/75 p-6 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <div className="rounded-[28px] border border-border/70 bg-background/80 p-5">
          <p className="font-body text-[11px] uppercase tracking-[0.24em] text-muted-foreground">Journal</p>
          <p className="mt-4 font-display text-[32px] italic leading-[1.08] text-foreground">
            Today I keep circling the same thought.
          </p>
          <div className="mt-6 space-y-3">
            <div className="h-px w-full bg-border/80" />
            <div className="h-px w-[88%] bg-border/60" />
            <div className="h-px w-[76%] bg-border/50" />
          </div>
          <div className="mt-6 flex items-center gap-2 font-body text-[11px] text-primary">
            <NotebookPen size={14} strokeWidth={1.6} />
            Free, guided, bullet, or just one sentence.
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {roomFeatures.map((feature) => (
            <div key={feature} className="rounded-[24px] border border-border/70 bg-card/75 px-4 py-4">
              <p className="font-body text-[11px] leading-6 text-foreground/85">{feature}</p>
            </div>
          ))}
        </div>
      </div>
      <div className="rounded-[30px] border border-border/70 bg-[linear-gradient(135deg,rgba(245,235,220,0.92),rgba(236,227,212,0.9))] px-5 py-5 md:px-6">
        <p className="font-display text-[30px] italic leading-[1.08] text-foreground">
          Connection is not an add-on here. It is the next honest step when writing is not enough.
        </p>
      </div>
    </div>
  </section>
);

const ListeningSection = () => (
  <section className="grid gap-8 py-14 lg:grid-cols-[minmax(0,1fr)_minmax(320px,0.82fr)] lg:items-center">
    <div className="echo-forest-panel rounded-[36px] border border-primary/30 px-6 py-7 text-primary-foreground sm:px-8 sm:py-9">
      <p className="font-body text-[11px] uppercase tracking-[0.24em] text-primary-foreground/72">Real listeners</p>
      <h2 className="mt-4 max-w-[520px] font-display text-[42px] italic leading-[1.02] text-primary-foreground sm:text-[54px]">
        Real people. No scripts. No algorithm pretending to care.
      </h2>
      <div className="mt-8 grid gap-3">
        {listeningPromises.map((line) => (
          <div key={line} className="rounded-[24px] border border-primary-foreground/18 bg-primary-foreground/6 px-4 py-4">
            <p className="font-body text-[11px] leading-6 text-primary-foreground/84">{line}</p>
          </div>
        ))}
      </div>
    </div>
    <div className="space-y-5">
      <SectionHeading
        label="How it works"
        title="A clear path from private reflection to human presence."
        body="You can stay in your own room for as long as you need. When you choose to open the door, listeners meet you without pressure, advice, or spectacle."
      />
      <div className="grid gap-3">
        {howItWorks.map((step, index) => (
          <div key={step} className="echo-paper flex items-start gap-4 rounded-[24px] border border-border/75 px-4 py-4">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent font-body text-[11px] text-foreground">
              0{index + 1}
            </span>
            <p className="font-body text-[12px] leading-6 text-foreground/85 sm:text-[13px]">{step}</p>
          </div>
        ))}
      </div>
    </div>
  </section>
);

const FinalCTA = () => {
  const navigate = useNavigate();

  return (
    <section className="py-10 pb-16">
      <div className="echo-paper rounded-[38px] border border-border/75 px-6 py-8 text-center sm:px-10 sm:py-10">
        <p className="font-body text-[11px] uppercase tracking-[0.24em] text-muted-foreground">Cor ad Cor</p>
        <p className="mx-auto mt-4 max-w-[640px] font-display text-[42px] italic leading-[1.04] text-foreground sm:text-[56px]">
          Come to be heard. Stay long enough to feel less alone.
        </p>
        <p className="mx-auto mt-4 max-w-[520px] font-body text-[13px] leading-7 text-muted-foreground sm:text-[14px]">
          Whether you need a page, a room, or another human voice, the door opens the same way:
          gently.
        </p>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <EchoButton
            variant="solid"
            size="md"
            onClick={() => navigate("/signup/seeker")}
            className="rounded-full bg-primary px-5 py-3 text-[13px] text-primary-foreground"
          >
            Enter Cor ad Cor
          </EchoButton>
          <EchoButton
            variant="outline"
            size="md"
            onClick={() => navigate("/signup/listener")}
            className="rounded-full border-border/90 bg-background/70 px-5 py-3 text-[13px] text-foreground"
          >
            Become a Listener
          </EchoButton>
        </div>
      </div>
    </section>
  );
};

const Footer = ({ quote, loading }: { quote: { text: string; author: string } | null; loading: boolean }) => (
  <footer className="border-t border-border/80 pb-8 pt-6">
    <div className="mx-auto grid w-full max-w-[1180px] gap-6 px-4 sm:px-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-end">
      <div>
        <p className="font-display text-[28px] italic text-foreground">Cor ad Cor</p>
        <p className="mt-2 max-w-[320px] font-body text-[12px] leading-6 text-muted-foreground">
          Peer support for the things that feel too heavy to carry alone.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
        {!loading && quote ? (
          <div className="rounded-[26px] border border-border/70 bg-card/75 px-5 py-4">
            <p className="font-body text-[10px] uppercase tracking-[0.22em] text-muted-foreground">Quote of the day</p>
            <p className="mt-3 font-display text-[24px] italic leading-[1.2] text-foreground">
              "{quote.text}"
            </p>
            <p className="mt-2 font-body text-[11px] text-muted-foreground">{quote.author}</p>
          </div>
        ) : null}
        <nav className="flex flex-wrap justify-start gap-4 sm:justify-end">
          <Link to="/about" className="font-body text-[11px] uppercase tracking-[0.2em] text-foreground no-underline echo-fade">
            About
          </Link>
          <Link to="/why" className="font-body text-[11px] uppercase tracking-[0.2em] text-foreground no-underline echo-fade">
            Why
          </Link>
          <Link to="/privacy" className="font-body text-[11px] uppercase tracking-[0.2em] text-foreground no-underline echo-fade">
            Privacy
          </Link>
          <Link to="/terms" className="font-body text-[11px] uppercase tracking-[0.2em] text-foreground no-underline echo-fade">
            Terms
          </Link>
        </nav>
      </div>
    </div>
  </footer>
);

const Index = () => {
  const { quote: dailyQuote, loading: dailyLoading } = useDailyQuote();

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header />
      <main className="mx-auto w-full max-w-[1180px] px-4 sm:px-6">
        <HeroSection />
        <PillarsSection />
        <PersonalSpaceSection />
        <ListeningSection />
        <FinalCTA />
      </main>
      <Footer quote={dailyQuote ?? null} loading={dailyLoading} />
      <Link
        to="/signup/seeker"
        className="fixed bottom-4 right-4 flex items-center gap-2 rounded-full border border-border/80 bg-background/92 px-4 py-3 font-body text-[11px] uppercase tracking-[0.22em] text-foreground no-underline echo-card-shadow echo-fade sm:bottom-6 sm:right-6"
      >
        Start writing
        <ArrowRight size={14} strokeWidth={1.6} />
      </Link>
      <div className="fixed inset-x-0 bottom-0 h-24 bg-[linear-gradient(180deg,transparent,rgba(239,228,212,0.75))] pointer-events-none" />
    </div>
  );
};

export default Index;
