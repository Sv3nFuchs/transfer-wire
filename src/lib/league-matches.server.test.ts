import { describe, expect, it } from "vitest";
import { parseSeriesGames } from "./league-matches.server";

const page = (pageProps: unknown) =>
  `<html><script id="__NEXT_DATA__" type="application/json">${JSON.stringify({ props: { pageProps } })}</script></html>`;
const game = (id: string, home: number | null) => ({
  id,
  startDate: "2026-09-27T13:00:00.000Z",
  homeTeam: { id: "1", name: "Home FC" },
  awayTeam: { id: "2", name: "Away IF" },
  score: home === null ? null : { homeTeam: home, awayTeam: 0 },
});

describe("parseSeriesGames", () => {
  it("reads both the finished and the coming round, keeping a game listed twice once", () => {
    const html = page({
      gamesResult: { games: [game("a", 2), game("b", 1)] },
      games: { games: [game("b", 1), game("c", null)] },
    });
    expect(parseSeriesGames(html).map((g) => g.id)).toEqual(["a", "b", "c"]);
  });

  it("returns no games when the page has none", () => {
    expect(parseSeriesGames(page({ games: { games: [] } }))).toEqual([]);
  });

  it("refuses a page without match data", () => {
    expect(() => parseSeriesGames("<html></html>")).toThrow(/match data/);
  });
});
