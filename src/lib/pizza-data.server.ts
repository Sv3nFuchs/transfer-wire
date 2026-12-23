import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { buildPizza, type PizzaResult, type StatTotalsRow } from "./pizza";
import { fetchAllRows } from "./fetch-all";

type TotalsRow = Database["public"]["Views"]["player_stat_totals"]["Row"];

export type PlayerPizza = {
  result: PizzaResult;
  /** The season the profile covers (the player's most recent one with minutes logged). */
  season: string | null;
  /** What the percentiles are measured against: the league, or the team if it has no league. */
  scope: string | null;
};

function toStatTotalsRow(row: TotalsRow): StatTotalsRow {
  return {
    player_id: row.player_id ?? "",
    minutes: row.minutes ?? 0,
    goals: row.goals ?? 0,
    assists: row.assists ?? 0,
    shots: row.shots ?? 0,
    shots_on_target: row.shots_on_target ?? 0,
    passes_completed: row.passes_completed ?? 0,
    passes_attempted: row.passes_attempted ?? 0,
    key_passes: row.key_passes ?? 0,
    dribbles_completed: row.dribbles_completed ?? 0,
    tackles_won: row.tackles_won ?? 0,
    interceptions: row.interceptions ?? 0,
    clearances: row.clearances ?? 0,
    aerial_duels_won: row.aerial_duels_won ?? 0,
  };
}

/**
 * A player's per-90 profile for their latest season, ranked against everyone
 * in the same league that season (or the same team, if it has no league).
 * Reads go through the caller's own client, so row level security applies.
 */
export async function loadPlayerPizza(supabase: SupabaseClient<Database>, playerId: string): Promise<PlayerPizza> {
  const { data: own, error: ownError } = await supabase
    .from("player_stat_totals")
    .select("*")
    .eq("player_id", playerId);
  if (ownError) throw new Error(ownError.message);
  if (!own || own.length === 0) return { result: { status: "no_minutes" }, season: null, scope: null };

  const season = own.map((row) => row.season ?? "").reduce((latest, s) => (s > latest ? s : latest), "");
  const inSeason = own.filter((row) => (row.season ?? "") === season);
  const primary = inSeason.reduce((best, row) => ((row.minutes ?? 0) > (best.minutes ?? 0) ? row : best));

  let peersQuery = supabase.from("player_stat_totals").select("*").eq("season", season);
  peersQuery = primary.league ? peersQuery.eq("league", primary.league) : peersQuery.eq("team_id", primary.team_id ?? "");
  // Every peer, not just the first 1,000: a bigger league would skew the percentiles.
  const peerRows = await fetchAllRows((from, to) =>
    peersQuery.order("player_id").order("team_id").range(from, to),
  );

  let scope = primary.league;
  if (!scope) {
    const { data: team } = await supabase.from("teams").select("name").eq("id", primary.team_id ?? "").maybeSingle();
    scope = team?.name ?? "their team";
  }

  return {
    result: buildPizza(playerId, peerRows.map(toStatTotalsRow)),
    season,
    scope,
  };
}
