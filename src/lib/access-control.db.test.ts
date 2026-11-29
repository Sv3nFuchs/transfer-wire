import { randomBytes } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

// Two throwaway, non-admin accounts try to build on each other's data against
// the real Supabase project. Everything they create is deleted afterwards.
// Opt in with: npm run test:db
const enabled = process.env["RUN_DB_TESTS"] === "1" && !!process.env["SUPABASE_SERVICE_ROLE_KEY"];

type Db = SupabaseClient<Database>;
type TestUser = { id: string; db: Db };

describe.skipIf(!enabled)("regular users can only build on what they own", () => {
  const url = process.env["SUPABASE_URL"]!;
  const publicKey = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
  const options = { auth: { persistSession: false, autoRefreshToken: false } };
  const admin = createClient<Database>(url, process.env["SUPABASE_SERVICE_ROLE_KEY"]!, options);
  const tag = randomBytes(4).toString("hex");
  const ids: string[] = [];

  let alice: TestUser;
  let bob: TestUser;
  let aliceClubId = "";
  let aliceTeamId = "";
  let alicePlayerId = "";
  let bobClubId = "";

  async function makeUser(name: string, asAdmin = false): Promise<TestUser> {
    const email = `zz-test-${name}-${tag}@example.com`;
    const password = randomBytes(18).toString("hex");
    const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
    if (error) throw error;
    ids.push(data.user.id);

    // The first account ever created becomes admin; a regular throwaway user must not be one.
    const { data: roles } = await admin.from("user_roles").select("role").eq("user_id", data.user.id);
    const isAdmin = (roles ?? []).some((r) => r.role === "admin");
    if (asAdmin && !isAdmin) {
      const { error: roleError } = await admin.from("user_roles").insert({ user_id: data.user.id, role: "admin" });
      if (roleError) throw roleError;
    } else if (!asAdmin && isAdmin) {
      throw new Error("The throwaway test user is an admin, so this test would prove nothing. Aborting.");
    }

    const db = createClient<Database>(url, publicKey, options);
    const { error: signInError } = await db.auth.signInWithPassword({ email, password });
    if (signInError) throw signInError;
    return { id: data.user.id, db };
  }

  beforeAll(async () => {
    alice = await makeUser("alice");
    bob = await makeUser("bob");

    const club = await alice.db
      .from("clubs")
      .insert({ name: `ZZ Test Alice Club ${tag}`, created_by: alice.id })
      .select("id")
      .single();
    if (club.error) throw club.error;
    aliceClubId = club.data.id;

    const team = await alice.db
      .from("teams")
      .insert({ name: `ZZ Test Alice Team ${tag}`, club_id: aliceClubId, created_by: alice.id })
      .select("id")
      .single();
    if (team.error) throw team.error;
    aliceTeamId = team.data.id;

    const player = await alice.db
      .from("players")
      .insert({ full_name: `ZZ Test Alice Player ${tag}`, club_id: aliceClubId, team_id: aliceTeamId, created_by: alice.id })
      .select("id")
      .single();
    if (player.error) throw player.error;
    alicePlayerId = player.data.id;

    const bobClub = await bob.db
      .from("clubs")
      .insert({ name: `ZZ Test Bob Club ${tag}`, created_by: bob.id })
      .select("id")
      .single();
    if (bobClub.error) throw bobClub.error;
    bobClubId = bobClub.data.id;
  });

  afterAll(async () => {
    if (ids.length === 0) return;
    await admin.from("transfers").delete().in("created_by", ids);
    await admin.from("team_memberships").delete().in("created_by", ids);
    await admin.from("matches").delete().in("created_by", ids);
    await admin.from("players").delete().in("created_by", ids);
    await admin.from("teams").delete().in("created_by", ids);
    await admin.from("clubs").delete().in("created_by", ids);
    await admin.from("user_roles").delete().in("user_id", ids);
    for (const id of ids) await admin.auth.admin.deleteUser(id);
  });

  // ---- what someone else must NOT be able to do to Alice's data

  it("another user cannot add a player to my club", async () => {
    const { error } = await bob.db
      .from("players")
      .insert({ full_name: `ZZ Test Fake Player ${tag}`, club_id: aliceClubId, created_by: bob.id });
    expect(error?.code).toBe("42501");
  });

  it("another user cannot add a player to my team", async () => {
    const { error } = await bob.db
      .from("players")
      .insert({ full_name: `ZZ Test Fake Player ${tag}`, team_id: aliceTeamId, created_by: bob.id });
    expect(error?.code).toBe("42501");
  });

  it("another user cannot put a team under my club", async () => {
    const { error } = await bob.db
      .from("teams")
      .insert({ name: `ZZ Test Fake Team ${tag}`, club_id: aliceClubId, created_by: bob.id });
    expect(error?.code).toBe("42501");
  });

  it("another user cannot log a match for my team", async () => {
    const { error } = await bob.db.from("matches").insert({
      team_id: aliceTeamId,
      opponent_name: "ZZ Test Fake Opponent",
      match_date: "2026-01-01",
      created_by: bob.id,
    });
    expect(error?.code).toBe("42501");
  });

  it("another user cannot add a transfer to my player", async () => {
    const { error } = await bob.db
      .from("transfers")
      .insert({ player_id: alicePlayerId, to_club_id: bobClubId, created_by: bob.id });
    expect(error?.code).toBe("42501");
  });

  it("another user cannot attach my player to a team's history", async () => {
    const { error } = await bob.db
      .from("team_memberships")
      .insert({ player_id: alicePlayerId, team_id: aliceTeamId, created_by: bob.id });
    expect(error?.code).toBe("42501");
  });

  // ---- what an owner must still be able to do

  it("the owner can still log a match, a transfer and a past team for their own things", async () => {
    const match = await alice.db.from("matches").insert({
      team_id: aliceTeamId,
      opponent_name: "ZZ Test Opponent",
      match_date: "2026-01-02",
      created_by: alice.id,
    });
    expect(match.error).toBeNull();

    // A transfer may point at anyone's club: history refers to other clubs.
    const transfer = await alice.db
      .from("transfers")
      .insert({ player_id: alicePlayerId, from_club_id: bobClubId, to_club_id: aliceClubId, created_by: alice.id });
    expect(transfer.error).toBeNull();

    const membership = await alice.db
      .from("team_memberships")
      .insert({ player_id: alicePlayerId, team_id: aliceTeamId, created_by: alice.id });
    expect(membership.error).toBeNull();
  });

  // ---- import keys and moving things around

  it("a regular user cannot claim an Everysport game id on a match", async () => {
    const { error } = await alice.db.from("matches").insert({
      team_id: aliceTeamId,
      opponent_name: "ZZ Test Opponent",
      match_date: "2026-01-03",
      external_source: "everysport",
      external_id: `zz-test-${tag}`,
      created_by: alice.id,
    });
    expect(error?.code).toBe("42501");
  });

  it("an owner cannot move their player into someone else's club", async () => {
    const { error } = await alice.db.from("players").update({ club_id: bobClubId }).eq("id", alicePlayerId);
    expect(error?.code).toBe("42501");
  });

  it("an owner can still edit their own player without touching the club", async () => {
    const { error } = await alice.db.from("players").update({ bio: "ZZ test bio" }).eq("id", alicePlayerId);
    expect(error).toBeNull();
  });

  // ---- admins must not be locked out by the new rules

  it("an admin can still manage anyone's data, including Everysport ids", async () => {
    const boss = await makeUser("admin", true);

    const player = await boss.db
      .from("players")
      .insert({ full_name: `ZZ Test Admin Player ${tag}`, club_id: aliceClubId, team_id: aliceTeamId, created_by: boss.id });
    expect(player.error).toBeNull();

    const match = await boss.db.from("matches").insert({
      team_id: aliceTeamId,
      opponent_name: "ZZ Test Opponent",
      match_date: "2026-01-04",
      external_source: "everysport",
      external_id: `zz-test-admin-${tag}`,
      created_by: boss.id,
    });
    expect(match.error).toBeNull();

    const transfer = await boss.db
      .from("transfers")
      .insert({ player_id: alicePlayerId, to_club_id: bobClubId, created_by: boss.id });
    expect(transfer.error).toBeNull();
  });

  // ---- per-account cap (clubs: 10)

  it("one account cannot create more clubs than the cap", async () => {
    // Alice already has 1 club; fill up to the cap of 10, then one more must fail.
    for (let i = 2; i <= 10; i++) {
      const { error } = await alice.db
        .from("clubs")
        .insert({ name: `ZZ Test Alice Club ${tag} #${i}`, created_by: alice.id });
      expect(error).toBeNull();
    }
    const { error } = await alice.db
      .from("clubs")
      .insert({ name: `ZZ Test Alice Club ${tag} #11`, created_by: alice.id });
    expect(error?.code).toBe("54000");
  });
});
