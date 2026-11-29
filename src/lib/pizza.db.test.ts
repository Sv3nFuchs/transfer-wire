import { randomBytes } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { loadPlayerPizza } from "./pizza-data.server";

// Builds a throwaway league of four players with known stats in the real
// Supabase project, checks the per-90 profile comes out right, then deletes it
// all. Opt in with: npm run test:db
const enabled = process.env["RUN_DB_TESTS"] === "1" && !!process.env["SUPABASE_SERVICE_ROLE_KEY"];

describe.skipIf(!enabled)("per-90 profile against the database", () => {
  const url = process.env["SUPABASE_URL"]!;
  const publicKey = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
  const options = { auth: { persistSession: false, autoRefreshToken: false } };
  const admin = createClient<Database>(url, process.env["SUPABASE_SERVICE_ROLE_KEY"]!, options);
  const tag = randomBytes(4).toString("hex");
  const league = `ZZ Pizza League ${tag}`;

  let userId = "";
  let email = "";
  let password = "";
  let clubId = "";
  let teamId = "";
  let loneTeamId = "";
  const matchIds: string[] = [];
  const playerIds: string[] = [];

  // Four players, two matches of 90 minutes each. Goals 0, 1, 2, 3 and pass
  // accuracy 50, 60, 70, 80 per cent, so the best player ranks 88th of 4.
  const goals = [0, 1, 2, 3];
  const completed = [50, 60, 70, 80];

  beforeAll(async () => {
    email = `zz-test-pizza-${tag}@example.com`;
    password = randomBytes(18).toString("hex");
    const { data: user, error: userError } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
    if (userError) throw userError;
    userId = user.user.id;

    const club = await admin.from("clubs").insert({ name: `ZZ Pizza Club ${tag}`, created_by: userId }).select("id").single();
    if (club.error) throw club.error;
    clubId = club.data.id;

    const team = await admin
      .from("teams")
      .insert({ name: `ZZ Pizza Team ${tag}`, club_id: clubId, league, season: "2026", created_by: userId })
      .select("id")
      .single();
    if (team.error) throw team.error;
    teamId = team.data.id;

    const lone = await admin
      .from("teams")
      .insert({ name: `ZZ Pizza Lone Team ${tag}`, club_id: clubId, created_by: userId })
      .select("id")
      .single();
    if (lone.error) throw lone.error;
    loneTeamId = lone.data.id;

    for (const date of ["2026-03-01", "2026-03-08"]) {
      const match = await admin
        .from("matches")
        .insert({ team_id: teamId, opponent_name: "ZZ Pizza Opponent", match_date: date, created_by: userId })
        .select("id")
        .single();
      if (match.error) throw match.error;
      matchIds.push(match.data.id);
    }

    for (let i = 0; i < 4; i++) {
      const player = await admin
        .from("players")
        .insert({ full_name: `ZZ Pizza Player ${i} ${tag}`, club_id: clubId, team_id: teamId, created_by: userId })
        .select("id")
        .single();
      if (player.error) throw player.error;
      playerIds.push(player.data.id);

      for (const [n, matchId] of matchIds.entries()) {
        const { error } = await admin.from("match_player_ratings").insert({
          match_id: matchId,
          player_id: player.data.id,
          team_id: teamId,
          season: "2026",
          goals_scored: n === 0 ? goals[i]! : 0,
          minutes_played: 90,
          passes_completed: completed[i]! / 2,
          passes_attempted: 50,
          tackles_won: i,
        });
        if (error) throw error;
      }
    }
  });

  afterAll(async () => {
    await admin.from("match_player_ratings").delete().in("match_id", matchIds);
    await admin.from("matches").delete().in("id", matchIds);
    await admin.from("players").delete().in("id", playerIds);
    await admin.from("teams").delete().in("id", [teamId, loneTeamId].filter(Boolean));
    if (clubId) await admin.from("clubs").delete().eq("id", clubId);
    if (userId) {
      await admin.from("user_roles").delete().eq("user_id", userId);
      await admin.auth.admin.deleteUser(userId);
    }
  });

  it("ranks the best of four in the league 88th and reports the raw per-90 numbers", async () => {
    const pizza = await loadPlayerPizza(admin, playerIds[3]!);
    expect(pizza.scope).toBe(league);
    expect(pizza.season).toBe("2026");
    if (pizza.result.status !== "ok") throw new Error(`expected ok, got ${pizza.result.status}`);
    expect(pizza.result.peers).toBe(4);
    expect(pizza.result.minutes).toBe(180);

    const goalSlice = pizza.result.slices.find((s) => s.key === "goals")!;
    expect(goalSlice.raw).toBeCloseTo(1.5, 5); // 3 goals in 180 minutes
    expect(goalSlice.percentile).toBe(88);

    const accuracy = pizza.result.slices.find((s) => s.key === "pass_accuracy")!;
    expect(accuracy.raw).toBeCloseTo(80, 5);
    expect(accuracy.percentile).toBe(88);

    const tackles = pizza.result.slices.find((s) => s.key === "tackles_won")!;
    expect(tackles.raw).toBeCloseTo(3, 5); // 3 + 3 tackles in 180 minutes = 3 per 90
  });

  it("ranks the weakest near the bottom", async () => {
    const pizza = await loadPlayerPizza(admin, playerIds[0]!);
    if (pizza.result.status !== "ok") throw new Error(`expected ok, got ${pizza.result.status}`);
    expect(pizza.result.slices.find((s) => s.key === "goals")!.percentile).toBe(13);
  });

  it("says there is nothing to show for a player with no logged minutes", async () => {
    const stranger = await admin
      .from("players")
      .insert({ full_name: `ZZ Pizza Bench ${tag}`, club_id: clubId, team_id: teamId, created_by: userId })
      .select("id")
      .single();
    if (stranger.error) throw stranger.error;
    playerIds.push(stranger.data.id);
    const pizza = await loadPlayerPizza(admin, stranger.data.id);
    expect(pizza.result).toEqual({ status: "no_minutes" });
  });

  it("refuses impossible numbers at the database, whatever the app does", async () => {
    const base = { match_id: matchIds[0]!, player_id: playerIds[0]!, team_id: teamId, season: "2026" };
    for (const bad of [
      { minutes_played: 131 },
      { minutes_played: 90, tackles_won: -1 },
      { minutes_played: 90, passes_completed: 10, passes_attempted: 5 },
      { minutes_played: 90, shots: 1, shots_on_target: 2 },
    ]) {
      const { error } = await admin.from("match_player_ratings").upsert({ ...base, ...bad }, { onConflict: "match_id,player_id" });
      expect(error?.code, JSON.stringify(bad)).toBe("23514");
    }
  });

  it("keeps the totals private: refused for logged-out visitors, readable when signed in", async () => {
    const anon = createClient<Database>(url, publicKey, options);
    const refused = await anon.from("player_stat_totals").select("*").limit(1);
    expect(refused.error).not.toBeNull();
    expect(refused.data ?? []).toEqual([]);

    const user = createClient<Database>(url, publicKey, options);
    const { error: signInError } = await user.auth.signInWithPassword({ email, password });
    expect(signInError).toBeNull();
    const allowed = await user.from("player_stat_totals").select("*").eq("team_id", teamId);
    expect(allowed.error).toBeNull();
    expect(allowed.data?.length).toBe(4);
  });

  it("does not let a regular user write stats", async () => {
    const user = createClient<Database>(url, publicKey, options);
    await user.auth.signInWithPassword({ email, password });
    const { error } = await user
      .from("match_player_ratings")
      .update({ minutes_played: 1 })
      .eq("match_id", matchIds[0]!)
      .eq("player_id", playerIds[0]!)
      .select();
    // Either refused outright, or it matched no rows because the policy hides them from writes.
    const { data: after } = await admin
      .from("match_player_ratings")
      .select("minutes_played")
      .eq("match_id", matchIds[0]!)
      .eq("player_id", playerIds[0]!)
      .single();
    expect(after?.minutes_played).toBe(90);
    expect(error === null || error.code === "42501").toBe(true);
  });
});
