import { Link, useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Globe, MoreVertical, UserRound } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { supabase } from "@/integrations/supabase/client";
import { LANGUAGE_OPTIONS, changeLanguage } from "@/lib/i18n";
import { useSiteUser } from "@/hooks/use-site-user";

const NAV = [
  { to: "/why", key: "why", long: "whyLong" },
  { to: "/about", key: "about", long: "aboutLong" },
  { to: "/recursos", key: "resources", long: "resources" },
  { to: "/philosophy", key: "philosophy", long: "philosophy" },
  { to: "/thanks", key: "thanks", long: "thanksLong" },
] as const;

const linkCls = "whitespace-nowrap font-body text-[11px] uppercase tracking-[0.24em] no-underline echo-fade";
const itemCls = "rounded-[10px] font-body text-[12px] text-foreground cursor-pointer";

const LanguageMenu = () => {
  const { t, i18n } = useTranslation();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className="flex items-center gap-1 rounded-full border border-border/70 px-2.5 py-1.5 echo-fade" aria-label={t("site.nav.language")}>
          <Globe size={13} strokeWidth={1.5} className="text-foreground" />
          <span className="font-body text-[10px] uppercase tracking-[0.18em] text-foreground">{i18n.language.slice(0, 2)}</span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="echo-paper min-w-[150px] rounded-[16px] border border-border/70 p-1">
        {LANGUAGE_OPTIONS.map((l) => (
          <DropdownMenuItem key={l.code} className={itemCls} onClick={() => changeLanguage(l.code)}>
            {l.label}{i18n.language.startsWith(l.code) ? " ✓" : ""}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

/** Shared header for public pages: nav, language, and a signed-in indicator. */
const SiteHeader = ({ maxWidth = "max-w-[980px]" }: { maxWidth?: string }) => {
  const { t } = useTranslation();
  const { user } = useSiteUser();
  const { pathname } = useLocation();
  const navigate = useNavigate();

  const signOut = async () => {
    await supabase.auth.signOut();
    navigate("/");
  };

  const accountMenu = user && (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className="flex max-w-[160px] items-center gap-2 rounded-full border border-primary/40 bg-primary/10 py-1 pl-1 pr-3 echo-fade" aria-label={t("site.nav.myDashboard")}>
          {user.avatarUrl ? (
            <img src={user.avatarUrl} alt="" className="h-6 w-6 rounded-full object-cover" />
          ) : (
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary text-primary-foreground">
              <UserRound size={13} strokeWidth={1.6} />
            </span>
          )}
          <span className="truncate font-body text-[12px] text-foreground">{user.username}</span>
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="echo-paper min-w-[190px] rounded-[16px] border border-border/70 p-1">
        <DropdownMenuLabel className="font-body text-[10px] font-normal uppercase tracking-[0.18em] text-muted-foreground">
          {t("site.nav.signedInAs")} {user.username}
        </DropdownMenuLabel>
        <DropdownMenuItem asChild className={itemCls}><Link to="/dashboard">{t("site.nav.myDashboard")}</Link></DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem className={itemCls} onClick={signOut}>{t("site.nav.signOut")}</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );

  return (
    <header className="sticky top-0 z-20 border-b border-border/70 bg-background/85 backdrop-blur">
      <div className={`mx-auto flex w-full ${maxWidth} items-center justify-between gap-4 px-4 py-3 sm:px-6`}>
        <Link to="/" className="shrink-0 font-display text-[24px] italic text-foreground no-underline echo-fade">
          <span className="mr-1">●</span>Cor ad Cor
        </Link>
        <nav className="hidden items-center gap-4 lg:flex">
          {NAV.map((n) => (
            <Link key={n.to} to={n.to} className={`${linkCls} ${pathname === n.to ? "text-primary underline underline-offset-4" : "text-foreground"}`}>
              {t(`site.nav.${n.key}`)}
            </Link>
          ))}
          {!user && (
            <>
              <Link to="/signup/listener" className={`${linkCls} text-foreground`}>{t("site.nav.listen")}</Link>
              <Link to="/login" className={`${linkCls} text-foreground`}>{t("site.nav.login")}</Link>
            </>
          )}
          <LanguageMenu />
          {accountMenu}
        </nav>
        <div className="flex items-center gap-2 lg:hidden">
          {accountMenu || <Link to="/login" className={`${linkCls} text-foreground`}>{t("site.nav.login")}</Link>}
          <LanguageMenu />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="rounded-full border border-border/70 p-2 echo-fade" aria-label={t("site.nav.more")}>
                <MoreVertical size={16} strokeWidth={1.5} className="text-foreground" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="echo-paper min-w-[190px] rounded-[16px] border border-border/70 p-1">
              {NAV.map((n) => (
                <DropdownMenuItem key={n.to} asChild className={itemCls}><Link to={n.to}>{t(`site.nav.${n.long}`)}</Link></DropdownMenuItem>
              ))}
              {!user && <DropdownMenuItem asChild className={itemCls}><Link to="/signup/listener">{t("site.nav.becomeListener")}</Link></DropdownMenuItem>}
              <DropdownMenuItem asChild className={itemCls}><Link to="/privacy">{t("site.nav.privacyLong")}</Link></DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
};

export const SiteFooter = ({ maxWidth = "max-w-[860px]" }: { maxWidth?: string }) => {
  const { t } = useTranslation();
  const links = [["/", "home"], ["/about", "about"], ["/why", "why"], ["/recursos", "resources"], ["/philosophy", "philosophy"], ["/thanks", "thanks"], ["/privacy", "privacy"], ["/terms", "terms"]];
  return (
    <footer className="border-t border-border/70 pb-10 pt-8">
      <div className={`mx-auto flex w-full ${maxWidth} flex-wrap items-center justify-between gap-4 px-4 sm:px-6`}>
        <p className="font-display text-[18px] italic text-foreground">Cor ad Cor</p>
        <nav className="flex flex-wrap gap-4">
          {links.map(([to, k]) => (
            <Link key={to} to={to} className="font-body text-[11px] uppercase tracking-[0.2em] text-foreground no-underline echo-fade">{t(`site.nav.${k}`)}</Link>
          ))}
        </nav>
      </div>
    </footer>
  );
};

export default SiteHeader;
