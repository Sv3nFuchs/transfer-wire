import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PizzaChart } from "./PizzaChart";
import { buildPizza, METRICS, type StatTotalsRow } from "@/lib/pizza";

function row(playerId: string, goals: number): StatTotalsRow {
  return {
    player_id: playerId,
    minutes: 270,
    goals,
    assists: 0,
    shots: 0,
    shots_on_target: 0,
    passes_completed: 0,
    passes_attempted: 0,
    key_passes: 0,
    dribbles_completed: 0,
    tackles_won: 0,
    interceptions: 0,
    clearances: 0,
    aerial_duels_won: 0,
  };
}

function slicesFor(playerId: string) {
  const result = buildPizza(playerId, [row("a", 0), row("b", 1), row("c", 2), row("d", 3)]);
  if (result.status !== "ok") throw new Error("expected a ranked player");
  return result.slices;
}

describe("PizzaChart", () => {
  const html = renderToStaticMarkup(<PizzaChart slices={slicesFor("d")} scope="Division 5" peers={4} animate={false} />);

  it("draws one wedge for every stat", () => {
    const wedges = html.match(/data-slice="/g) ?? [];
    expect(wedges).toHaveLength(METRICS.length);
    for (const metric of METRICS) expect(html).toContain(`data-slice="${metric.key}"`);
  });

  it("describes each wedge in words for screen readers, with the raw number and the percentile", () => {
    expect(html).toContain("Goals: 1.00 per 90, 88th percentile among 4 players in Division 5");
  });

  it("explains what the chart is measured against", () => {
    expect(html).toContain("Per-90 percentile profile against 4 players in Division 5");
  });

  it("shows a legend for the three categories", () => {
    for (const label of ["Attacking", "Possession", "Defending"]) expect(html).toContain(label);
  });

  it("makes every wedge reachable with the keyboard", () => {
    expect((html.match(/tabindex="0"/g) ?? []).length).toBe(METRICS.length);
  });

  it("marks a stat with nothing logged instead of drawing a misleading bar", () => {
    expect(html).toContain("Pass accuracy: no data logged");
  });

  it("starts with the coloured wedges at zero length when it is going to animate", () => {
    const animated = renderToStaticMarkup(<PizzaChart slices={slicesFor("d")} scope="Division 5" peers={4} />);
    // (Each wedge also has an invisible full-size hover target; the coloured ones are what grow.)
    expect(animated).not.toMatch(/<path d="M[^"]+" fill="oklch/);
    expect(animated).toMatch(/<path d="" fill="oklch/);
  });

  it("draws the coloured wedges at full length once finished (or with animation off)", () => {
    expect(html).toMatch(/<path d="M[^"]+" fill="oklch/);
    expect(html).not.toMatch(/<path d="" fill="oklch/);
  });
});
