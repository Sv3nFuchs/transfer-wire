import { defineTask } from "nitro/task";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { syncTeamFixtures } from "@/lib/everysport-sync.server";
import { isEverysportFetchEnabled } from "@/lib/everysport-fetch.server";
import { FOLLOWED_SERIES, syncLeagueMatches } from "@/lib/league-matches.server";

// Keeps fixtures and results current without an admin manually clicking
// "Sync fixtures" — runs on the Cloudflare Cron Trigger set up in
// vite.config.ts's scheduledTasks. Covers every team with an
// everysport_url set, not just the ones synced by hand so far.
export default defineTask<unknown>({
  meta: {
    name: "fixtures:sync",
    description: "Re-sync every team's fixtures/results from Everysport",
  },
  async run() {
    // Switched off until Everysport gives permission: no database reads, no requests.
    if (!isEverysportFetchEnabled()) return { result: "skipped: Everysport fetching is switched off" };

    // Everysport only gave permission for grassroots divisions 4–6; other leagues are not fetched.
    const { data: teams, error } = await supabaseAdmin
      .from("teams")
      .select("id, league, everysport_url")
      .not("everysport_url", "is", null)
      .or("league.ilike.Division 4%,league.ilike.Division 5%,league.ilike.Division 6%");
    if (error) throw new Error(error.message);

    const results: { teamId: string; imported?: number; tableRows?: number; error?: string }[] = [];
    for (const team of teams ?? []) {
      try {
        const { imported, tableRows } = await syncTeamFixtures(supabaseAdmin, team);
        results.push({ teamId: team.id, imported, tableRows });
      } catch (err) {
        results.push({ teamId: team.id, error: err instanceof Error ? err.message : String(err) });
      }
    }

    const leagues: { league: string; games?: number; error?: string }[] = [];
    for (const series of FOLLOWED_SERIES) {
      try {
        leagues.push({ league: series.league, games: await syncLeagueMatches(supabaseAdmin, series) });
      } catch (err) {
        leagues.push({ league: series.league, error: err instanceof Error ? err.message : String(err) });
      }
    }

    return { result: results, leagues };
  },
});
