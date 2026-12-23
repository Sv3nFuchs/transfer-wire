import { beforeEach, describe, expect, it, vi } from "vitest";

// A tiny in-memory stand-in for the Supabase query builder: it understands only
// the filters, ordering, limit and count that messages.ts uses.
const fake = vi.hoisted(() => {
  const state: { me: string; tables: Record<string, Record<string, unknown>[]> } = { me: "me", tables: {} };
  type Row = Record<string, any>;
  function builder(table: string) {
    const q = {
      filters: [] as ((r: Row) => boolean)[],
      order: null as null | { col: string; asc: boolean },
      limit: null as null | number,
      single: false,
      head: false,
    };
    const api = {
      select(_cols: string, opts?: { head?: boolean }) {
        q.head = !!opts?.head;
        return api;
      },
      eq(col: string, v: unknown) {
        q.filters.push((r) => r[col] === v);
        return api;
      },
      neq(col: string, v: unknown) {
        q.filters.push((r) => r[col] !== v);
        return api;
      },
      gt(col: string, v: string) {
        q.filters.push((r) => r[col] > v);
        return api;
      },
      in(col: string, vs: unknown[]) {
        q.filters.push((r) => vs.includes(r[col]));
        return api;
      },
      order(col: string, opts?: { ascending?: boolean }) {
        q.order = { col, asc: opts?.ascending ?? true };
        return api;
      },
      limit(n: number) {
        q.limit = n;
        return api;
      },
      maybeSingle() {
        q.limit = 1;
        q.single = true;
        return api;
      },
      then(resolve: (v: unknown) => unknown, reject: (e: unknown) => unknown) {
        let rows = (state.tables[table] ?? []).filter((r) => q.filters.every((f) => f(r as Row)));
        if (q.order) {
          const { col, asc } = q.order;
          rows = [...rows].sort((a, b) => {
            const x = (a as Row)[col];
            const y = (b as Row)[col];
            return (x < y ? -1 : x > y ? 1 : 0) * (asc ? 1 : -1);
          });
        }
        const count = rows.length;
        if (q.limit !== null) rows = rows.slice(0, q.limit);
        const result = q.head
          ? { data: null, error: null, count }
          : { data: q.single ? (rows[0] ?? null) : rows, error: null, count };
        return Promise.resolve(result).then(resolve, reject);
      },
    };
    return api;
  }
  return { state, builder };
});

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: (table: string) => fake.builder(table),
    auth: { getUser: async () => ({ data: { user: { id: fake.state.me } } }) },
  },
}));

import { fetchConversations, fetchThread } from "./messages";

const at = (minutes: number) => new Date(Date.UTC(2026, 0, 1, 0, minutes)).toISOString();

beforeEach(() => {
  fake.state.me = "me";
  fake.state.tables = {};
});

describe("fetchThread", () => {
  it("returns the newest 500 messages in oldest-first order, so new messages in long chats show", async () => {
    fake.state.tables["messages"] = Array.from({ length: 600 }, (_, i) => ({
      id: `m${i}`,
      conversation_id: "c1",
      sender_id: "me",
      body: `m${i}`,
      created_at: at(i),
    }));
    const thread = await fetchThread("c1");
    expect(thread).toHaveLength(500);
    expect(thread[0]?.body).toBe("m100");
    expect(thread.at(-1)?.body).toBe("m599");
    const times = thread.map((m) => m.created_at);
    expect([...times].sort()).toEqual(times);
  });
});

describe("fetchConversations", () => {
  it("keeps a chat even when its messages are old, and counts only unread messages from the other person", async () => {
    fake.state.tables["conversation_members"] = [
      { conversation_id: "old", user_id: "me", last_read_at: at(0) },
      { conversation_id: "old", user_id: "alice", last_read_at: at(0) },
      { conversation_id: "new", user_id: "me", last_read_at: at(0) },
      { conversation_id: "new", user_id: "bob", last_read_at: at(0) },
    ];
    fake.state.tables["messages"] = [
      { conversation_id: "old", sender_id: "alice", body: "hi from long ago", created_at: at(-5000) },
      { conversation_id: "new", sender_id: "bob", body: "unread 1", created_at: at(10) },
      { conversation_id: "new", sender_id: "bob", body: "unread 2", created_at: at(20) },
      { conversation_id: "new", sender_id: "me", body: "my reply", created_at: at(30) },
    ];
    fake.state.tables["messaging_profiles"] = [
      { user_id: "alice", display_name: "Alice" },
      { user_id: "bob", display_name: "Bob" },
    ];

    const list = await fetchConversations();
    expect(list.map((c) => c.id)).toEqual(["new", "old"]);
    expect(list[0]).toMatchObject({ otherName: "Bob", lastBody: "my reply", unread: 2 });
    expect(list[1]).toMatchObject({ otherName: "Alice", lastBody: "hi from long ago", unread: 0 });
  });

  it("leaves out a chat that has no messages yet", async () => {
    fake.state.tables["conversation_members"] = [
      { conversation_id: "empty", user_id: "me", last_read_at: at(0) },
      { conversation_id: "empty", user_id: "carl", last_read_at: at(0) },
    ];
    fake.state.tables["messages"] = [];
    expect(await fetchConversations()).toEqual([]);
  });
});
