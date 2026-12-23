import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

async function currentUserId() {
  const { data } = await supabase.auth.getUser();
  return data.user?.id ?? null;
}

/** The signed-in user's messaging profile (exists only after confirming they are 18+). */
export function useMessagingProfile() {
  return useQuery({
    queryKey: ["messaging-profile"],
    queryFn: async () => {
      const userId = await currentUserId();
      if (!userId) return { userId: null, profile: null };
      const { data, error } = await supabase
        .from("messaging_profiles")
        .select("display_name")
        .eq("user_id", userId)
        .maybeSingle();
      if (error) throw new Error(error.message);
      return { userId, profile: data };
    },
    staleTime: 60_000,
    retry: false,
  });
}

export function useEnableMessaging() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (displayName: string) => {
      const userId = await currentUserId();
      if (!userId) throw new Error("Log in first");
      const { error } = await supabase
        .from("messaging_profiles")
        .insert({ user_id: userId, display_name: displayName.trim() });
      if (error) throw new Error(error.message);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["messaging-profile"] }),
  });
}

export function useUnreadMessages(enabled: boolean) {
  return useQuery({
    queryKey: ["unread-messages"],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("unread_message_count");
      if (error) throw new Error(error.message);
      return data ?? 0;
    },
    enabled,
    refetchInterval: 30_000,
    retry: false,
  });
}

export type ConversationSummary = {
  id: string;
  otherId: string;
  otherName: string;
  lastBody: string;
  lastAt: string;
  unread: number;
  blockedByMe: boolean;
};

export async function fetchConversations(): Promise<ConversationSummary[]> {
  const me = await currentUserId();
  if (!me) return [];
  const { data: mine, error } = await supabase
    .from("conversation_members")
    .select("conversation_id, last_read_at")
    .eq("user_id", me);
  if (error) throw new Error(error.message);
  const ids = (mine ?? []).map((m) => m.conversation_id);
  if (ids.length === 0) return [];

  const [others, blocks] = await Promise.all([
    supabase.from("conversation_members").select("conversation_id, user_id").in("conversation_id", ids).neq("user_id", me),
    supabase.from("user_blocks").select("blocked_id").eq("blocker_id", me),
  ]);
  for (const r of [others, blocks]) if (r.error) throw new Error(r.error.message);

  // Per conversation, ask for its newest message and its unread count. A single
  // shared "newest 400 messages" query would drop any chat with no recent message.
  const rows = await Promise.all(
    (mine ?? []).map(async (m) => {
      const other = (others.data ?? []).find((o) => o.conversation_id === m.conversation_id);
      if (!other) return null;
      const [last, unread] = await Promise.all([
        supabase
          .from("messages")
          .select("body, created_at")
          .eq("conversation_id", m.conversation_id)
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle(),
        supabase
          .from("messages")
          .select("id", { count: "exact", head: true })
          .eq("conversation_id", m.conversation_id)
          .neq("sender_id", me)
          .gt("created_at", m.last_read_at),
      ]);
      if (last.error) throw new Error(last.error.message);
      if (unread.error) throw new Error(unread.error.message);
      if (!last.data) return null;
      return { other, last: last.data, unread: unread.count ?? 0, conversationId: m.conversation_id };
    }),
  );

  const otherIds = [...new Set(rows.flatMap((r) => (r ? [r.other.user_id] : [])))];
  const names = otherIds.length
    ? await supabase.from("messaging_profiles").select("user_id, display_name").in("user_id", otherIds)
    : { data: [], error: null };
  if (names.error) throw new Error(names.error.message);
  const nameOf = new Map((names.data ?? []).map((n) => [n.user_id, n.display_name]));
  const blocked = new Set((blocks.data ?? []).map((b) => b.blocked_id));

  return rows
    .flatMap((r) =>
      r
        ? [
            {
              id: r.conversationId,
              otherId: r.other.user_id,
              otherName: nameOf.get(r.other.user_id) ?? "Member",
              lastBody: r.last.body,
              lastAt: r.last.created_at,
              unread: r.unread,
              blockedByMe: blocked.has(r.other.user_id),
            },
          ]
        : [],
    )
    .sort((a, b) => b.lastAt.localeCompare(a.lastAt));
}

export function useConversations() {
  return useQuery({
    queryKey: ["conversations"],
    queryFn: fetchConversations,
    refetchInterval: 15_000,
    retry: false,
  });
}

export type ThreadMessage = {
  id: string;
  sender_id: string;
  body: string;
  created_at: string;
  edited_at: string | null;
  unsent_at: string | null;
};

/** The newest 500 messages, oldest first. Taking the oldest 500 would hide new messages in long chats. */
export async function fetchThread(conversationId: string): Promise<ThreadMessage[]> {
  const { data, error } = await supabase
    .from("messages")
    .select("id, sender_id, body, created_at, edited_at, unsent_at")
    .eq("conversation_id", conversationId)
    .order("created_at", { ascending: false })
    .limit(500);
  if (error) throw new Error(error.message);
  return (data ?? []).reverse();
}

export function useThread(conversationId: string | undefined) {
  return useQuery({
    queryKey: ["thread", conversationId],
    enabled: !!conversationId,
    queryFn: () => fetchThread(conversationId!),
    refetchInterval: 8_000,
    retry: false,
  });
}

function useRefreshMessages() {
  const queryClient = useQueryClient();
  return () => {
    void queryClient.invalidateQueries({ queryKey: ["conversations"] });
    void queryClient.invalidateQueries({ queryKey: ["thread"] });
    void queryClient.invalidateQueries({ queryKey: ["unread-messages"] });
  };
}

export function useSendMessage(conversationId: string) {
  const refresh = useRefreshMessages();
  return useMutation({
    mutationFn: async (body: string) => {
      const me = await currentUserId();
      if (!me) throw new Error("Log in first");
      const { error } = await supabase
        .from("messages")
        .insert({ conversation_id: conversationId, sender_id: me, body: body.trim() });
      if (error) throw new Error("This message could not be sent. You may have been blocked.");
    },
    onSuccess: refresh,
  });
}

/** Only the sender can edit, and the database rejects edits to unsent messages. */
export function useEditMessage(conversationId: string) {
  const refresh = useRefreshMessages();
  return useMutation({
    mutationFn: async ({ messageId, body }: { messageId: string; body: string }) => {
      const { error } = await supabase
        .from("messages")
        .update({ body: body.trim() })
        .eq("id", messageId)
        .eq("conversation_id", conversationId);
      if (error) throw new Error("This message could not be edited.");
    },
    onSuccess: refresh,
  });
}

/** Unsending keeps the row but the database replaces its text with a placeholder. */
export function useUnsendMessage(conversationId: string) {
  const refresh = useRefreshMessages();
  return useMutation({
    mutationFn: async (messageId: string) => {
      const { error } = await supabase
        .from("messages")
        .update({ unsent_at: new Date().toISOString() })
        .eq("id", messageId)
        .eq("conversation_id", conversationId);
      if (error) throw new Error("This message could not be unsent.");
    },
    onSuccess: refresh,
  });
}

export function useMarkRead() {
  const refresh = useRefreshMessages();
  return useMutation({
    mutationFn: async (conversationId: string) => {
      const me = await currentUserId();
      if (!me) return;
      await supabase
        .from("conversation_members")
        .update({ last_read_at: new Date().toISOString() })
        .eq("conversation_id", conversationId)
        .eq("user_id", me);
    },
    onSuccess: refresh,
  });
}

export function useStartConversation() {
  const refresh = useRefreshMessages();
  return useMutation({
    mutationFn: async (input: { recipientId: string; subjectType: "player" | "club"; subjectId: string; body: string }) => {
      const { data, error } = await supabase.rpc("start_conversation", {
        _recipient: input.recipientId,
        _subject_type: input.subjectType,
        _subject_id: input.subjectId,
        _body: input.body,
      });
      if (error) throw new Error(error.message);
      return data as string;
    },
    onSuccess: refresh,
  });
}

export function useBlock() {
  const refresh = useRefreshMessages();
  return useMutation({
    mutationFn: async ({ userId, block }: { userId: string; block: boolean }) => {
      const me = await currentUserId();
      if (!me) throw new Error("Log in first");
      const query = block
        ? supabase.from("user_blocks").insert({ blocker_id: me, blocked_id: userId })
        : supabase.from("user_blocks").delete().eq("blocker_id", me).eq("blocked_id", userId);
      const { error } = await query;
      if (error) throw new Error(error.message);
    },
    onSuccess: refresh,
  });
}

export function useReportMessage() {
  return useMutation({
    mutationFn: async ({ messageId, reason }: { messageId: string; reason: string }) => {
      const { error } = await supabase.rpc("report_message", { _message: messageId, _reason: reason });
      if (error) throw new Error(error.message);
    },
  });
}

/** Whether this account owner has turned messages on (decides if a Message button shows). */
export function useCanMessage(userId: string | null | undefined) {
  return useQuery({
    queryKey: ["can-message", userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("can_message", { _user: userId! });
      if (error) return false;
      return data === true;
    },
    staleTime: 60_000,
    retry: false,
  });
}
