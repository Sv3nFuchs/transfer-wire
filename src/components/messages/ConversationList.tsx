import { Link } from "@tanstack/react-router";
import type { ConversationSummary } from "@/lib/messages";

/** Every conversation, newest first. Each one opens its own route inside the messages area. */
export function ConversationList({
  conversations,
  activeId,
}: {
  conversations: ConversationSummary[];
  activeId: string | undefined;
}) {
  return (
    <ul className="grid content-start gap-2">
      {conversations.map((conversation) => (
        <li key={conversation.id}>
          <Link
            to="/messages/$conversationId"
            params={{ conversationId: conversation.id }}
            className={`block rounded-xl border px-4 py-3 transition ${
              conversation.id === activeId
                ? "border-pitch bg-pitch/10"
                : "border-border bg-card hover:border-pitch/60"
            }`}
          >
            <span className="flex items-center gap-2">
              <span className="min-w-0 flex-1 truncate font-display text-lg leading-tight">{conversation.otherName}</span>
              {conversation.unread > 0 ? (
                <span className="rounded-full bg-accent px-2 text-xs font-medium leading-5 text-accent-foreground">
                  {conversation.unread}
                </span>
              ) : null}
            </span>
            <span className="mt-0.5 block truncate text-sm text-muted-foreground">{conversation.lastBody}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
