import { Link } from "react-router-dom";
import { Phone, BookOpen, Wind, BookText, Sparkles, ArrowUpRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import SiteHeader, { SiteFooter } from "@/components/echo/SiteHeader";

const helpLines = [
  {
    name: "lineVida",
    detail: "lineVidaD",
    numbers: [
      { label: "0800 0767", href: "tel:08000767" },
      { label: "*0767", href: "tel:*0767" },
    ],
  },
  {
    name: "lineMsp",
    detail: "lineMspD",
    numbers: [{ label: "0800 1920", href: "tel:08001920" }],
  },
  {
    name: "lineYouth",
    detail: "lineYouthD",
    numbers: [{ label: "099 019 500", href: "https://wa.me/59899019500" }],
  },
  {
    name: "emergencies",
    detail: "emergenciesD",
    numbers: [
      { label: "911", href: "tel:911" },
      { label: "105", href: "tel:105" },
    ],
  },
];

const publications = [
  {
    to: "/informe-2026",
    kbLabel: "pubLabel",
    title: "pubTitle",
    blurb: "pubBlurb",
  },
];

const tools = [
  { to: "/dashboard/breathe", label: "breathe", icon: Wind, blurb: "breatheD" },
  { to: "/dashboard/journal", label: "write", icon: BookText, blurb: "writeD" },
  { to: "/aura", label: "aura", icon: Sparkles, blurb: "auraD" },
];

const Resources = () => {
  const { t } = useTranslation();
  const r = (k: string) => (k.includes(" ") || k.startsWith("*") || /^\d/.test(k) ? k : k === "aura" ? "Aura" : t(`site.resources.${k}`));
  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteHeader maxWidth="max-w-[860px]" />
      <main className="mx-auto w-full max-w-[860px] px-4 py-12 sm:px-6 sm:py-16">
        <p className="font-body text-[11px] uppercase tracking-[0.28em] text-muted-foreground">
          {r("eyebrow")}
        </p>
        <h1 className="mt-4 font-display text-[40px] italic leading-[1.05] text-foreground sm:text-[52px]">
          {r("title")}
        </h1>
        <p className="mt-5 max-w-[560px] font-body text-[13px] leading-7 text-muted-foreground sm:text-[14px]">
          {r("sub")}
        </p>

        {/* Help lines */}
        <section className="mt-12">
          <div className="flex items-center gap-3">
            <Phone size={14} strokeWidth={1.6} className="text-destructive" />
            <h2 className="font-body text-[11px] uppercase tracking-[0.24em] text-destructive">
              {r("helpLines")}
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
                  <strong>{r(line.name)}</strong>
                </p>
                <p className="mt-1 font-body text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
                  {r(line.detail)}
                </p>
                <p className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 font-body text-[13px] leading-6 text-foreground tabular-nums">
                  {line.numbers.map((n) => (
                    <a
                      key={n.label === "*0767" ? `*0767 ${r("mobile")}` : n.label}
                      href={n.href}
                      className="inline-flex items-center py-1 underline underline-offset-4 decoration-destructive/40 hover:decoration-destructive echo-fade"
                    >
                      {n.label === "*0767" ? `*0767 ${r("mobile")}` : n.label}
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
              {r("publications")}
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
                    {r(pub.kbLabel)}
                  </p>
                  <p className="mt-2 font-display text-[22px] italic leading-[1.2] text-foreground sm:text-[24px]">
                    {r(pub.title)}
                  </p>
                  <p className="mt-2 font-body text-[12px] leading-6 text-muted-foreground sm:text-[13px]">
                    {r(pub.blurb)}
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
              {r("tools")}
            </h2>
          </div>
          <p className="mt-3 max-w-[520px] font-body text-[12px] leading-6 text-muted-foreground">
            {r("toolsNote")}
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
                  <p className="font-body text-[13px] text-foreground">{r(label)}</p>
                </div>
                <p className="mt-2 font-body text-[11px] leading-5 text-muted-foreground">
                  {r(blurb)}
                </p>
              </Link>
            ))}
          </div>
        </section>

        <p className="mt-16 font-display text-[18px] italic text-muted-foreground">
          {r("closing")}
        </p>
      </main>
      <SiteFooter />
    </div>
  );
};

export default Resources;
