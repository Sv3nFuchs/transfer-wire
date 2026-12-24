import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { fetchEverysportHtml } from "./everysport-fetch.server";

/** The leagues the app follows, each with its Everysport series page. */
export const FOLLOWED_SERIES = [
  {
    league: "Division 4 Småland Sydvästra Men",
    url: "https://www.everysport.com/fotboll-herr/2026/serie/division-4-smaland-sydvastra/144588",
  },
  {
    league: "Division 5 Men Skåne Västra",
    url: "https://www.everysport.com/fotboll-herr/2026/serie/division-5-skane-vastra/145231",
  },
  {
    league: "Division 6 Men Sydvästra A Skåne",
    url: "https://www.everysport.com/fotboll-herr/2026/serie/division-6-skane-sydvastra-a/144524",
  },
] as const;

type TeamRef = { id: string; name: string; logo?: string | null };
type SeriesGame = {
  id: string;
  startDate: string;
  homeTeam: TeamRef;
  awayTeam: TeamRef;
  score: { homeTeam: number; awayTeam: number } | null;
};

/**
 * A series page lists games in two windows: `gamesResult` (the latest finished
 * round) and `games` (the coming round). Both are read; a game in both is kept once.
 */
export function parseSeriesGames(html: string): SeriesGame[] {
  const match = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
  if (!match?.[1]) {
    throw new Error("Could not find match data on the Everysport page — its layout may have changed.");
  }
  const json = JSON.parse(match[1]) as {
    props?: { pageProps?: { games?: { games?: SeriesGame[] }; gamesResult?: { games?: SeriesGame[] } } };
  };
  const pageProps = json.props?.pageProps;
  const games = [...(pageProps?.gamesResult?.games ?? []), ...(pageProps?.games?.games ?? [])];
  return [...new Map(games.map((game) => [game.id, game])).values()];
}

/** Stores every game of one series, one row per game. Returns how many were saved. */
export async function syncLeagueMatches(
  supabase: SupabaseClient<Database>,
  series: { league: string; url: string },
) {
  const games = parseSeriesGames(await fetchEverysportHtml(series.url)).filter((game) => game.startDate);
  if (games.length === 0) return 0;

  const { error } = await supabase.from("league_matches").upsert(
    games.map((game) => ({
      league: series.league,
      external_id: game.id,
      match_date: game.startDate.slice(0, 10),
      home_name: game.homeTeam.name,
      home_logo_url: game.homeTeam.logo ?? null,
      away_name: game.awayTeam.name,
      away_logo_url: game.awayTeam.logo ?? null,
      home_score: game.score?.homeTeam ?? null,
      away_score: game.score?.awayTeam ?? null,
      updated_at: new Date().toISOString(),
    })),
    { onConflict: "league,external_id" },
  );
  if (error) throw new Error(`Could not save ${series.league} results: ${error.message}`);
  return games.length;
}
