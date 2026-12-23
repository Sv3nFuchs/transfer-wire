import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { GlobalSearch } from "@/components/GlobalSearch";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Logo } from "@/components/Logo";
import { InstallApp } from "@/components/InstallApp";
import { AlertsBell } from "@/components/AlertsBell";
import { MessagesLink } from "@/components/MessagesLink";
import { useLanguage } from "@/lib/i18n";
import type { Session } from "@supabase/supabase-js";

function NavItems() {
  const { t } = useLanguage();
  return (
    <>
      <Link to="/players" className="nav-link" activeProps={{ className: "is-active" }}>
        {t("nav.players")}
      </Link>
      <Link to="/clubs" className="nav-link" activeProps={{ className: "is-active" }}>
        {t("nav.clubs")}
      </Link>
      <Link to="/matches" className="nav-link" activeProps={{ className: "is-active" }}>
        {t("nav.matches")}
      </Link>
    </>
  );
}

export function SiteHeader() {
  const [session, setSession] = useState<Session | null>(null);
  const { t } = useLanguage();

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => sub.subscription.unsubscribe();
  }, []);

  // On phones the account button moves to the nav row so the top row fits 375px.
  const account = session
    ? { to: "/dashboard", label: t("nav.myPage") }
    : { to: "/auth", label: t("nav.login") };

  return (
    <header className="vt-header sticky top-0 z-40 border-b border-[oklch(0.72_0.1_150)] bg-pitch text-pitch-foreground">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3 sm:h-16 sm:flex-nowrap sm:gap-6 sm:py-0">
        <Logo />
        <nav className="hidden gap-6 sm:flex">
          <NavItems />
        </nav>
        <div className="ml-auto flex items-center gap-2 sm:gap-3">
          <GlobalSearch />
          {session ? <MessagesLink /> : null}
          {session ? <AlertsBell /> : null}
          <ThemeToggle />
          <Button asChild variant="accent" size="sm" className="hidden sm:inline-flex">
            <Link to={account.to}>{account.label}</Link>
          </Button>
        </div>
      </div>
      <nav className="flex items-center justify-between gap-4 border-t border-pitch-foreground/15 px-4 py-2 sm:hidden">
        <div className="flex gap-5">
          <NavItems />
        </div>
        <Button asChild variant="accent" size="sm">
          <Link to={account.to}>{account.label}</Link>
        </Button>
      </nav>
    </header>
  );
}

export function SiteFooter() {
  const { t } = useLanguage();
  return (
    <footer className="mt-20 border-t border-border bg-card">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-10 text-sm text-muted-foreground">
        <Logo boxed className="w-fit text-foreground" />
        <p>{t("footer.text")}</p>
        <p className="text-xs">
          {t("footer.sources")}{" "}
          <a
            href="https://www.everysport.com"
            target="_blank"
            rel="noopener noreferrer"
            className="underline hover:text-foreground"
          >
            everysport.com
          </a>
        </p>
        <nav className="flex gap-4 text-xs">
          <Link to="/terms" className="underline hover:text-foreground">
            {t("footer.terms")}
          </Link>
          <Link to="/privacy" className="underline hover:text-foreground">
            {t("footer.privacy")}
          </Link>
        </nav>
        <InstallApp />
      </div>
    </footer>
  );
}
