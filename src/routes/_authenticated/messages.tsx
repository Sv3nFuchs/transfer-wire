import { createFileRoute, Outlet, useRouterState } from "@tanstack/react-router";
import { AdultGate } from "@/components/AdultGate";
import { ConversationList } from "@/components/messages/ConversationList";
import { MessagesHeader } from "@/components/messages/MessagesHeader";
import { useLanguage } from "@/lib/i18n";
import { useConversations, useMessagingProfile } from "@/lib/messages";

/** The messages area: its own header, a conversation list, and the open conversation beside it. */
export const Route = createFileRoute("/_authenticated/messages")({
  head: () => ({ meta: [{ title: "Messages — TransferWire" }, { name: "robots", content: "noindex" }] }),
  component: MessagesLayout,
});

function MessagesLayout() {
  const { t } = useLanguage();
  const { data: me, isLoading } = useMessagingProfile();
  const { data: conversations = [] } = useConversations();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const openId = pathname.match(/^\/messages\/([^/]+)/)?.[1];
  const open = openId !== undefined;

  return (
    <div className="min-h-screen bg-background">
      <MessagesHeader />
      <main className="mx-auto max-w-6xl px-4 py-8">
        {import.meta.env.DEV ? (
          // Development only: opens the local sample conversation (src/routes/zz-preview-messages.tsx).
          <a href="/zz-preview-messages" className="mb-4 inline-block text-xs text-muted-foreground underline">
            Sample conversation (dev only)
          </a>
        ) : null}
        {isLoading ? null : !me?.profile ? (
          <div className="max-w-md rounded-xl border border-border bg-card p-6 shadow-card">
            <AdultGate />
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-[18rem_1fr]">
            <aside className={open ? "hidden md:block" : ""}>
              <p className="mb-3 font-display text-2xl uppercase tracking-wide">{t("messages.conversations")}</p>
              <ConversationList conversations={conversations} activeId={openId} />
            </aside>
            <div className={open ? "" : "hidden md:block"}>
              <Outlet />
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
