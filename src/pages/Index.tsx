import { useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { MoreVertical } from "lucide-react";
import { EchoButton } from "@/components/echo/EchoButton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useDailyQuote } from "@/hooks/use-quote";
import { supabase } from "@/integrations/supabase/client";
import { dashboardForRole, resolveUserRole } from "@/lib/resolve-role";
import { captureRefFromUrl } from "@/lib/referral";

const seekerSteps = [
  {
    title: "Write freely",
    description: "Share what you carry in one sentence or many, or use a gentle prompt when words don't come.",
  },
  {
    title: "Choose when to be heard",
    description: "Keep your reflection private or request an anonymous session with a trained Listener — with Aura here if you wait.",
  },
  {
    title: "Sit with real presence",
    description: "No pressure to perform or fix anything. Just someone listening as a human.",
  },
] as const;

const listenerSteps = [
  {
    title: "Share your background",
    description: "Create your profile with the languages you speak and the topics you feel ready to support.",
  },
  {
    title: "Complete Formation",
    description: "Move through nine self-paced stages, pass the live empathy simulation, and earn your certificate.",
  },
  {
    title: "Hold space for someone",
    description: "Open the waiting queue when you're available and make a quiet, real difference.",
  },
] as const;

const Header = () => (
  <header className="sticky top-0 z-20 border-b border-border/70 bg-background/85 backdrop-blur">
    <div className="mx-auto flex w-full max-w-[980px] items-center justify-between gap-4 px-4 py-3 sm:px-6">
      <Link
        to="/"
        className="font-display text-[24px] italic text-foreground no-underline echo-fade"
      >
        <span className="mr-1">●</span>Cor ad Cor
      </Link>
      <nav className="hidden items-center gap-5 md:flex">
        <Link to="/why" className="font-body text-[11px] uppercase tracking-[0.24em] text-foreground no-underline echo-fade">
          Why
        </Link>
        <Link to="/about" className="font-body text-[11px] uppercase tracking-[0.24em] text-foreground no-underline echo-fade">
          About
        </Link>
        <Link to="/recursos" className="font-body text-[11px] uppercase tracking-[0.24em] text-foreground no-underline echo-fade">
          Recursos
        </Link>
        <Link to="/thanks" className="font-body text-[11px] uppercase tracking-[0.24em] text-foreground no-underline echo-fade">
          Thanks
        </Link>
        <Link to="/signup/listener" className="font-body text-[11px] uppercase tracking-[0.24em] text-foreground no-underline echo-fade">
          Listen
        </Link>
        <Link to="/login" className="font-body text-[11px] uppercase tracking-[0.24em] text-foreground no-underline echo-fade">
          Login
        </Link>
      </nav>
      <div className="flex items-center gap-3 md:hidden">
        <Link to="/login" className="font-body text-[11px] uppercase tracking-[0.24em] text-foreground no-underline echo-fade">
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
              <Link to="/about">About Cor ad Cor</Link>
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
              <Link to="/privacy">Privacy policy</Link>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  </header>
);

const HeroSection = () => {
  const navigate = useNavigate();
  return (
    <section className="flex flex-col items-center px-2 py-16 text-center md:py-24">
      <p className="font-body text-[11px] uppercase tracking-[0.28em] text-muted-foreground">
        Anonymous. Free. Human.
      </p>
      <h1 className="mt-6 max-w-[720px] font-display text-[44px] italic leading-[1.04] text-foreground sm:text-[58px] md:text-[68px]">
        A space to write what you carry.
      </h1>
      <p className="mt-6 max-w-[520px] px-2 font-body text-[13px] leading-7 text-muted-foreground sm:text-[14px]">
        Cor ad Cor helps you process difficult moments through writing, reflection,
        and real human listening — privately and at your own pace.
      </p>
      <div className="mt-9 flex w-full flex-col gap-3 px-2 sm:w-auto sm:flex-row sm:px-0">
        <EchoButton
          variant="solid"
          size="md"
          onClick={() => navigate("/signup/seeker")}
          className="w-full rounded-full bg-primary px-6 py-3 text-[13px] text-primary-foreground sm:w-auto"
        >
          Enter Cor ad Cor
        </EchoButton>
        <EchoButton
          variant="outline"
          size="md"
          onClick={() => navigate("/signup/listener")}
          className="w-full rounded-full border-border/80 bg-background/60 px-6 py-3 text-[13px] text-foreground sm:w-auto"
        >
          Become a Listener
        </EchoButton>
      </div>
      <p className="mt-10 font-display text-[15px] italic text-muted-foreground sm:text-[16px]">
        Some come to be heard. Others come to listen.
      </p>
    </section>
  );
};

const DualRoleSection = () => {
  const navigate = useNavigate();

  return (
    <section className="border-t border-border/70 py-14 md:py-20">
      <div className="grid grid-cols-1 gap-8 md:grid-cols-2 md:gap-10">
        <article
          className="echo-paper echo-rise flex flex-col justify-between rounded-[var(--radius)] border border-border/70 px-6 py-7 sm:px-8 sm:py-9"
          style={{ animationDelay: "60ms" }}
        >
          <div>
            <p className="font-body text-[11px] uppercase tracking-[0.24em] text-muted-foreground">
              Seekers
            </p>
            <h2 className="mt-3 font-display text-[28px] italic text-foreground sm:text-[32px]">
              You need to talk
            </h2>
            <ol className="relative mt-6 flex flex-col gap-5">
              {seekerSteps.map((step, idx) => (
                <li
                  key={step.title}
                  className="echo-rise relative flex items-start gap-3.5"
                  style={{ animationDelay: `${110 + idx * 55}ms` }}
                >
                  {idx < seekerSteps.length - 1 && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-[-18px] left-[10px] top-[24px] w-px bg-border/80"
                    />
                  )}
                  <span
                    aria-hidden="true"
                    className="relative z-10 mt-0.5 flex h-[21px] w-[21px] shrink-0 items-center justify-center rounded-full border border-primary/40 bg-primary/10 font-body text-[10px] text-primary"
                  >
                    {idx + 1}
                  </span>
                  <div>
                    <p className="font-body text-[12px] font-medium text-foreground">
                      {step.title}
                    </p>
                    <p className="mt-0.5 font-body text-[12px] leading-5 text-muted-foreground">
                      {step.description}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <div className="mt-8 border-t border-border/50 pt-5">
            <EchoButton
              variant="solid"
              size="md"
              onClick={() => navigate("/signup/seeker")}
              className="w-full rounded-full bg-primary px-6 py-2.5 text-[12px] text-primary-foreground sm:w-auto"
            >
              Enter as a Seeker →
            </EchoButton>
          </div>
        </article>

        <article
          className="echo-paper echo-rise flex flex-col justify-between rounded-[var(--radius)] border border-border/70 px-6 py-7 sm:px-8 sm:py-9"
          style={{ animationDelay: "140ms" }}
        >
          <div>
            <p className="font-body text-[11px] uppercase tracking-[0.24em] text-muted-foreground">
              Listeners
            </p>
            <h2 className="mt-3 font-display text-[28px] italic text-foreground sm:text-[32px]">
              You want to listen
            </h2>
            <ol className="relative mt-6 flex flex-col gap-5">
              {listenerSteps.map((step, idx) => (
                <li
                  key={step.title}
                  className="echo-rise relative flex items-start gap-3.5"
                  style={{ animationDelay: `${180 + idx * 55}ms` }}
                >
                  {idx < listenerSteps.length - 1 && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-[-18px] left-[10px] top-[24px] w-px bg-border/80"
                    />
                  )}
                  <span
                    aria-hidden="true"
                    className="relative z-10 mt-0.5 flex h-[21px] w-[21px] shrink-0 items-center justify-center rounded-full border border-primary/40 bg-primary/10 font-body text-[10px] text-primary"
                  >
                    {idx + 1}
                  </span>
                  <div>
                    <p className="font-body text-[12px] font-medium text-foreground">
                      {step.title}
                    </p>
                    <p className="mt-0.5 font-body text-[12px] leading-5 text-muted-foreground">
                      {step.description}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <div className="mt-8 border-t border-border/50 pt-5">
            <EchoButton
              variant="outline"
              size="md"
              onClick={() => navigate("/signup/listener")}
              className="w-full rounded-full border-border/80 bg-background/60 px-6 py-2.5 text-[12px] text-foreground hover:border-primary/50 sm:w-auto"
            >
              Become a Listener →
            </EchoButton>
          </div>
        </article>
      </div>
    </section>
  );
};

const QuietPromise = () => (
  <section className="border-t border-border/70 py-14 text-center md:py-20">
    <p className="mx-auto max-w-[560px] font-display text-[28px] italic leading-[1.2] text-foreground sm:text-[34px]">
      You can arrive half-formed. Nothing here asks you to perform being okay.
    </p>
  </section>
);

const Footer = ({
  quote,
  loading,
}: {
  quote: { text: string; author: string } | null;
  loading: boolean;
}) => (
  <footer className="border-t border-border/70 pb-10 pt-8">
    <div className="mx-auto grid w-full max-w-[980px] gap-6 px-4 sm:px-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-end">
      <div>
        <p className="font-display text-[24px] italic text-foreground">Cor ad Cor</p>
        <p className="mt-2 max-w-[320px] font-body text-[12px] leading-6 text-muted-foreground">
          Peer support for the things that feel too heavy to carry alone.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
        {!loading && quote ? (
          <div className="rounded-[var(--radius)] border border-border/60 bg-card/70 px-5 py-4">
            <p className="font-body text-[10px] uppercase tracking-[0.22em] text-muted-foreground">
              Quote of the day
            </p>
            <p className="mt-2 font-display text-[20px] italic leading-[1.25] text-foreground">
              "{quote.text}"
            </p>
            <p className="mt-1 font-body text-[11px] text-muted-foreground">{quote.author}</p>
          </div>
        ) : (
          <span />
        )}
        <nav className="flex flex-wrap justify-start gap-4 sm:justify-end">
          <Link to="/about" className="font-body text-[11px] uppercase tracking-[0.2em] text-foreground no-underline echo-fade">
            About
          </Link>
          <Link to="/why" className="font-body text-[11px] uppercase tracking-[0.2em] text-foreground no-underline echo-fade">
            Why
          </Link>
          <Link to="/recursos" className="font-body text-[11px] uppercase tracking-[0.2em] text-foreground no-underline echo-fade">
            Recursos
          </Link>
          <Link to="/thanks" className="font-body text-[11px] uppercase tracking-[0.2em] text-foreground no-underline echo-fade">
            Thanks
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
  const navigate = useNavigate();
  const { quote: dailyQuote, loading: dailyLoading } = useDailyQuote();

  useEffect(() => {
    // Persist any ?ref=... before we decide whether to redirect logged-in users.
    captureRefFromUrl();
    if (window.location.search || window.location.hash) return;

    let cancelled = false;

    const routeExistingSession = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session || cancelled) return;

      const role = await resolveUserRole(session.user.id);
      if (cancelled) return;

      if (role === "listener" || role === "seeker") {
        navigate(dashboardForRole(role), { replace: true });
        return;
      }

      navigate("/onboarding", { replace: true });
    };

    routeExistingSession();

    return () => {
      cancelled = true;
    };
  }, [navigate]);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header />
      <main className="mx-auto w-full max-w-[980px] px-4 sm:px-6">
        <HeroSection />
        <DualRoleSection />
        <QuietPromise />
      </main>
      <Footer quote={dailyQuote ?? null} loading={dailyLoading} />
    </div>
  );
};

export default Index;
