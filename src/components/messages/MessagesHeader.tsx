import { Logo } from "@/components/Logo";
import { useLanguage } from "@/lib/i18n";

/** Header for the messages area: the same green bar as the main site, with the logo back to the home page. */
export function MessagesHeader() {
  const { t } = useLanguage();
  return (
    <header className="sticky top-0 z-40 border-b border-[oklch(0.72_0.1_150)] bg-pitch text-pitch-foreground">
      <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3 sm:h-16">
        <Logo />
        <span className="font-display text-lg uppercase tracking-wide">{t("messages.title")}</span>
      </div>
    </header>
  );
}
