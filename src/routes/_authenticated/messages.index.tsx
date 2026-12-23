import { createFileRoute } from "@tanstack/react-router";
import { useLanguage } from "@/lib/i18n";
import { useConversations } from "@/lib/messages";

export const Route = createFileRoute("/_authenticated/messages/")({
  component: MessagesIndex,
});

function MessagesIndex() {
  const { t } = useLanguage();
  const { data: conversations = [] } = useConversations();
  return (
    <p className="rounded-xl border border-dashed border-border p-8 text-sm text-muted-foreground">
      {conversations.length === 0 ? t("messages.empty") : t("messages.pick")}
    </p>
  );
}
