import { createFileRoute } from "@tanstack/react-router";
import { Thread } from "@/components/messages/Thread";
import { useLanguage } from "@/lib/i18n";
import { useConversations, useMessagingProfile } from "@/lib/messages";

export const Route = createFileRoute("/_authenticated/messages/$conversationId")({
  component: ConversationPage,
});

function ConversationPage() {
  const { conversationId } = Route.useParams();
  const { t } = useLanguage();
  const { data: me } = useMessagingProfile();
  const { data: conversations = [] } = useConversations();
  const conversation = conversations.find((item) => item.id === conversationId);
  if (!conversation || !me?.userId) {
    return (
      <p className="rounded-xl border border-dashed border-border p-8 text-sm text-muted-foreground">
        {t("messages.pick")}
      </p>
    );
  }
  return <Thread key={conversation.id} conversation={conversation} myId={me.userId} />;
}
