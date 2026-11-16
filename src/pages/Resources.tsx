import { Link } from "react-router-dom";
import { MoreVertical, Phone, BookOpen, Wind, BookText, Sparkles, ArrowUpRight } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const Header = () => (
  <header className="sticky top-0 z-20 border-b border-border/70 bg-background/85 backdrop-blur">
    <div className="mx-auto flex w-full max-w-[860px] items-center justify-between gap-4 px-4 py-3 sm:px-6">
      <Link to="/" className="font-display text-[24px] italic text-foreground no-underline echo-fade">
        <span className="mr-1">●</span>Cor ad Cor
      </Link>
      <nav className="hidden items-center gap-5 md:flex">
        <Link to="/why" className="font-body text-[11px] uppercase tracking-[0.24em] text-foreground no-underline echo-fade">Why</Link>
        <Link to="/about" className="font-body text-[11px] uppercase tracking-[0.24em] text-foreground no-underline echo-fade">About</Link>
        <Link to="/recursos" className="font-body text-[11px] uppercase tracking-[0.24em] text-primary underline underline-offset-4 echo-fade">Recursos</Link>
        <Link to="/thanks" className="font-body text-[11px] uppercase tracking-[0.24em] text-foreground no-underline echo-fade">Thanks</Link>
        <Link to="/signup/listener" className="font-body text-[11px] uppercase tracking-[0.24em] text-foreground no-underline echo-fade">Listen</Link>
        <Link to="/login" className="font-body text-[11px] uppercase tracking-[0.24em] text-foreground no-underline echo-fade">Login</Link>
      </nav>
      <div className="flex items-center gap-3 md:hidden">
        <Link to="/" className="font-body text-[11px] uppercase tracking-[0.24em] text-foreground no-underline echo-fade">← Volver</Link>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="rounded-full border border-border/70 p-2 echo-fade" aria-label="More options">
              <MoreVertical size={16} strokeWidth={1.5} className="text-foreground" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="echo-paper min-w-[180px] rounded-[16px] border border-border/70 p-1">
            <DropdownMenuItem asChild className="rounded-[10px] font-body text-[12px] cursor-pointer"><Link to="/why">Why we exist</Link></DropdownMenuItem>
            <DropdownMenuItem asChild className="rounded-[10px] font-body text-[12px] cursor-pointer"><Link to="/about">About Cor ad Cor</Link></DropdownMenuItem>
            <DropdownMenuItem asChild className="rounded-[10px] font-body text-[12px] cursor-pointer"><Link to="/thanks">Thank you wall</Link></DropdownMenuItem>
            <DropdownMenuItem asChild className="rounded-[10px] font-body text-[12px] cursor-pointer"><Link to="/signup/listener">Become a Listener</Link></DropdownMenuItem>
            <DropdownMenuItem asChild className="rounded-[10px] font-body text-[12px] cursor-pointer"><Link to="/login">Login</Link></DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  </header>
);

const helpLines = [
  {
    name: "Línea Vida — Prevención del suicidio",
    detail: "24 hs · gratuita · Uruguay",
    numbers: [
      { label: "0800 0767", href: "tel:08000767" },
      { label: "*0767 (celular)", href: "tel:*0767" },
    ],
  },
  {
    name: "Línea de apoyo emocional",
    detail: "Ministerio de Salud Pública · Uruguay",
    numbers: [{ label: "0800 1920", href: "tel:08001920" }],
  },
  {
    name: "Contás Conmigo — Jóvenes",
    detail: "Intendencia de Montevideo · WhatsApp",
    numbers: [{ label: "099 019 500", href: "https://wa.me/59899019500" }],
  },
  {
    name: "Emergencias",
    detail: "24 hs · Uruguay",
    numbers: [
      { label: "911", href: "tel:911" },
      { label: "105", href: "tel:105" },
    ],
  },
];

const publications = [
  {
    to: "/informe-2026",
    kbLabel: "Informe · Julio 2026",
    title: "Día Nacional de Prevención del Suicidio en Uruguay",
    blurb:
      "Cifras del país, factores de riesgo y protección, señales de alerta y una lectura editorial de tres informes fuente.",
  },
];

const tools = [
  { to: "/dashboard/breathe", label: "Respirar", icon: Wind, blurb: "Un minuto de pausa guiada." },
  { to: "/dashboard/journal", label: "Escribir", icon: BookText, blurb: "Journaling en seis modos." },
  { to: "/aura", label: "Aura", icon: Sparkles, blurb: "Práctica con IA, sin sustituir a un humano." },
];

const Footer = () => (
  <footer className="border-t border-border/70 pb-10 pt-8">
    <div className="mx-auto flex w-full max-w-[860px] flex-wrap items-center justify-between gap-4 px-4 sm:px-6">
      <p className="font-display text-[18px] italic text-foreground">Cor ad Cor</p>
      <nav className="flex flex-wrap gap-4">
        <Link to="/" className="font-body text-[11px] uppercase tracking-[0.2em] text-foreground no-underline echo-fade">Home</Link>
        <Link to="/about" className="font-body text-[11px] uppercase tracking-[0.2em] text-foreground no-underline echo-fade">About</Link>
        <Link to="/why" className="font-body text-[11px] uppercase tracking-[0.2em] text-foreground no-underline echo-fade">Why</Link>
        <Link to="/thanks" className="font-body text-[11px] uppercase tracking-[0.2em] text-foreground no-underline echo-fade">Thanks</Link>
        <Link to="/privacy" className="font-body text-[11px] uppercase tracking-[0.2em] text-foreground no-underline echo-fade">Privacy</Link>
        <Link to="/terms" className="font-body text-[11px] uppercase tracking-[0.2em] text-foreground no-underline echo-fade">Terms</Link>
      </nav>
    </div>
  </footer>
);

const Resources = () => {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header />
      <main className="mx-auto w-full max-w-[860px] px-4 py-12 sm:px-6 sm:py-16">
        <p className="font-body text-[11px] uppercase tracking-[0.28em] text-muted-foreground">
          Recursos
        </p>
        <h1 className="mt-4 font-display text-[40px] italic leading-[1.05] text-foreground sm:text-[52px]">
          Un lugar tranquilo para encontrar ayuda, lecturas y herramientas.
        </h1>
        <p className="mt-5 max-w-[560px] font-body text-[13px] leading-7 text-muted-foreground sm:text-[14px]">
          Si necesitás hablar con alguien ahora, empezá por las líneas de ayuda.
          Si querés entender o acompañar, seguí bajando.
        </p>

        {/* Help lines */}
        <section className="mt-12">
          <div className="flex items-center gap-3">
            <Phone size={14} strokeWidth={1.6} className="text-destructive" />
            <h2 className="font-body text-[11px] uppercase tracking-[0.24em] text-destructive">
              Líneas de ayuda
            </h2>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {helpLines.map((line, idx) => (
              <article
                key={line.name}
                style={{ "--stagger": `${idx * 45}ms` } as React.CSSProperties}
                className="echo-paper echo-rise rounded-[var(--radius)] border border-destructive/25 bg-destructive/[0.03] px-5 py-4"
              >
                <p className="font-body text-[13px] leading-6 text-foreground">
                  <strong>{line.name}</strong>
                </p>
                <p className="mt-1 font-body text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
                  {line.detail}
                </p>
                <p className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 font-body text-[13px] leading-6 text-foreground tabular-nums">
                  {line.numbers.map((n) => (
                    <a
                      key={n.label}
                      href={n.href}
                      className="inline-flex items-center py-1 underline underline-offset-4 decoration-destructive/40 hover:decoration-destructive echo-fade"
                    >
                      {n.label}
                    </a>
                  ))}
                </p>
              </article>
            ))}
          </div>
        </section>

        {/* Publications */}
        <section className="mt-14">
          <div className="flex items-center gap-3">
            <BookOpen size={14} strokeWidth={1.6} className="text-muted-foreground" />
            <h2 className="font-body text-[11px] uppercase tracking-[0.24em] text-muted-foreground">
              Publicaciones
            </h2>
          </div>
          <div className="mt-4 flex flex-col gap-3">
            {publications.map((pub) => (
              <Link
                key={pub.to}
                to={pub.to}
                className="echo-paper group flex items-start justify-between gap-4 rounded-[var(--radius)] border border-border/70 bg-card/60 px-5 py-5 no-underline echo-fade sm:px-6 sm:py-6"
              >
                <div className="flex-1">
                  <p className="font-body text-[10px] uppercase tracking-[0.24em] text-muted-foreground">
                    {pub.kbLabel}
                  </p>
                  <p className="mt-2 font-display text-[22px] italic leading-[1.2] text-foreground sm:text-[24px]">
                    {pub.title}
                  </p>
                  <p className="mt-2 font-body text-[12px] leading-6 text-muted-foreground sm:text-[13px]">
                    {pub.blurb}
                  </p>
                </div>
                <ArrowUpRight
                  size={18}
                  strokeWidth={1.5}
                  className="mt-1 shrink-0 text-muted-foreground transition-transform duration-150 ease-echo-out [@media(hover:hover)_and_(pointer:fine)]:group-hover:-translate-y-0.5 [@media(hover:hover)_and_(pointer:fine)]:group-hover:translate-x-0.5 motion-reduce:transition-none motion-reduce:transform-none"
                />
              </Link>
            ))}
          </div>
        </section>

        {/* Tools inside Cor ad Cor */}
        <section className="mt-14">
          <div className="flex items-center gap-3">
            <Sparkles size={14} strokeWidth={1.6} className="text-muted-foreground" />
            <h2 className="font-body text-[11px] uppercase tracking-[0.24em] text-muted-foreground">
              Herramientas dentro de Cor ad Cor
            </h2>
          </div>
          <p className="mt-3 max-w-[520px] font-body text-[12px] leading-6 text-muted-foreground">
            Requieren una cuenta. Si no iniciaste sesión te vamos a pedir hacerlo antes.
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {tools.map(({ to, label, icon: Icon, blurb }) => (
              <Link
                key={to}
                to={to}
                className="rounded-[var(--radius)] border border-border/70 bg-card/40 px-4 py-4 no-underline echo-fade hover:bg-muted/60"
              >
                <div className="flex items-center gap-2">
                  <Icon size={14} strokeWidth={1.6} className="text-muted-foreground" />
                  <p className="font-body text-[13px] text-foreground">{label}</p>
                </div>
                <p className="mt-2 font-body text-[11px] leading-5 text-muted-foreground">
                  {blurb}
                </p>
              </Link>
            ))}
          </div>
        </section>

        <p className="mt-16 font-display text-[18px] italic text-muted-foreground">
          Si algo de acá te ayudó, compartilo con quien lo necesite.
        </p>
      </main>
      <Footer />
    </div>
  );
};

export default Resources;
