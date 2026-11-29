import { describe, expect, it } from "vitest";
import {
  ENTRY_FIELDS,
  METRICS,
  MIN_MINUTES,
  blankEntry,
  buildPizza,
  entryToColumns,
  formatRaw,
  metricValue,
  ordinal,
  parseEntry,
  percentileRank,
  sumTotals,
  type StatTotalsRow,
} from "./pizza";

function row(playerId: string, overrides: Partial<StatTotalsRow> = {}): StatTotalsRow {
  return {
    player_id: playerId,
    minutes: 270,
    goals: 0,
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
    ...overrides,
  };
}

const metric = (key: string) => METRICS.find((m) => m.key === key)!;

describe("the chart layout", () => {
  it("has twelve slices, four in each category", () => {
    expect(METRICS).toHaveLength(12);
    for (const category of ["attacking", "possession", "defending"]) {
      expect(METRICS.filter((m) => m.category === category)).toHaveLength(4);
    }
  });
});

describe("percentileRank", () => {
  it("ranks the best of four near the top and the worst near the bottom", () => {
    const values = [0, 1, 2, 3];
    expect(percentileRank(3, values)).toBe(88);
    expect(percentileRank(0, values)).toBe(13);
  });

  it("counts ties as half, so equal players get equal ranks", () => {
    const values = [5, 5, 5, 5];
    expect(percentileRank(5, values)).toBe(50);
  });

  it("is 50 for a lone value and 0 for nothing at all", () => {
    expect(percentileRank(7, [7])).toBe(50);
    expect(percentileRank(7, [])).toBe(0);
  });
});

describe("metricValue", () => {
  it("scales a count to 90 minutes", () => {
    // 4 goals in 180 minutes = 2 per 90
    expect(metricValue(metric("goals"), sumTotals([row("a", { minutes: 180, goals: 4 })]))).toBe(2);
  });

  it("works out pass accuracy as a percentage of attempted passes", () => {
    const totals = sumTotals([row("a", { passes_completed: 30, passes_attempted: 40 })]);
    expect(metricValue(metric("pass_accuracy"), totals)).toBe(75);
  });

  it("gives nothing for pass accuracy when no passes were logged, or per-90 with no minutes", () => {
    expect(metricValue(metric("pass_accuracy"), sumTotals([row("a")]))).toBeNull();
    expect(metricValue(metric("goals"), sumTotals([row("a", { minutes: 0, goals: 3 })]))).toBeNull();
  });
});

describe("sumTotals", () => {
  it("adds a player's rows together (e.g. two teams in one league)", () => {
    const total = sumTotals([row("a", { minutes: 90, goals: 1 }), row("a", { minutes: 180, goals: 2 })]);
    expect(total.minutes).toBe(270);
    expect(total.goals).toBe(3);
  });
});

describe("buildPizza", () => {
  const league = [
    row("a", { goals: 0, passes_completed: 20, passes_attempted: 40 }),
    row("b", { goals: 1, passes_completed: 30, passes_attempted: 40 }),
    row("c", { goals: 2, passes_completed: 10, passes_attempted: 40 }),
    row("d", { goals: 3, passes_completed: 40, passes_attempted: 40 }),
  ];

  it("ranks the player against their league and reports the raw numbers", () => {
    const result = buildPizza("d", league);
    if (result.status !== "ok") throw new Error(`expected ok, got ${result.status}`);
    expect(result.peers).toBe(4);
    expect(result.slices).toHaveLength(12);
    const goals = result.slices.find((s) => s.key === "goals")!;
    expect(goals.raw).toBeCloseTo(1, 5); // 3 goals in 270 minutes = 1 per 90
    expect(goals.percentile).toBe(88);
    const accuracy = result.slices.find((s) => s.key === "pass_accuracy")!;
    expect(accuracy.raw).toBe(100);
    expect(accuracy.percentile).toBe(88);
  });

  it("shows a percentile of nothing, not zero, for a stat with no data", () => {
    const withoutPasses = [row("a"), row("b", { goals: 1 }), row("c", { goals: 2 })];
    const result = buildPizza("a", withoutPasses);
    if (result.status !== "ok") throw new Error(`expected ok, got ${result.status}`);
    expect(result.slices.find((s) => s.key === "pass_accuracy")).toMatchObject({ raw: null, percentile: null });
  });

  it("says so when the player has no logged minutes", () => {
    expect(buildPizza("zzz", league)).toEqual({ status: "no_minutes" });
    expect(buildPizza("a", [row("a", { minutes: 0 }), ...league.slice(1)])).toEqual({ status: "no_minutes" });
  });

  it("will not rank a player with too few minutes", () => {
    const result = buildPizza("a", [row("a", { minutes: MIN_MINUTES - 1 }), ...league.slice(1)]);
    expect(result).toMatchObject({ status: "few_minutes", minutes: MIN_MINUTES - 1, minMinutes: MIN_MINUTES });
  });

  it("ignores players with too few minutes when counting peers", () => {
    const rows = [row("a"), row("b"), row("c", { minutes: 40 }), row("d", { minutes: 90 })];
    expect(buildPizza("a", rows)).toMatchObject({ status: "few_peers", peers: 2 });
  });

  it("adds a player's rows for different teams together before ranking", () => {
    const rows = [
      row("a", { minutes: 90, goals: 3 }),
      row("a", { minutes: 180, goals: 0 }),
      row("b", { goals: 1 }),
      row("c", { goals: 0 }),
    ];
    const result = buildPizza("a", rows);
    if (result.status !== "ok") throw new Error(`expected ok, got ${result.status}`);
    expect(result.peers).toBe(3);
    expect(result.minutes).toBe(270);
    expect(result.slices.find((s) => s.key === "goals")!.raw).toBeCloseTo(1, 5);
  });
});

describe("formatting", () => {
  it("shows per-90 numbers to two places and percentages as whole numbers", () => {
    expect(formatRaw({ kind: "per90" }, 2.3456)).toBe("2.35");
    expect(formatRaw({ kind: "percent" }, 78.4)).toBe("78%");
    expect(formatRaw({ kind: "per90" }, null)).toBe("—");
  });

  it("writes ordinals correctly, including 11th to 13th", () => {
    expect([1, 2, 3, 4, 11, 12, 13, 21, 22, 23, 88, 100].map(ordinal)).toEqual([
      "1st",
      "2nd",
      "3rd",
      "4th",
      "11th",
      "12th",
      "13th",
      "21st",
      "22nd",
      "23rd",
      "88th",
      "100th",
    ]);
  });
});

describe("entering match stats", () => {
  const typed = (values: Record<string, string>) => ({ ...blankEntry(), ...values });

  it("treats a blank form as nothing entered", () => {
    const parsed = parseEntry(blankEntry());
    expect(parsed.error).toBeNull();
    expect(Object.values(parsed.values ?? {}).every((v) => v === null)).toBe(true);
  });

  it("reads numbers and rejects anything that is not a whole number, 0 or more", () => {
    expect(parseEntry(typed({ minutes_played: "90", shots: " 4 " })).values).toMatchObject({ minutes_played: 90, shots: 4 });
    for (const bad of ["-1", "2.5", "abc", "1e2x"]) {
      expect(parseEntry(typed({ minutes_played: "90", tackles_won: bad })).error).toMatch(/whole number/);
    }
  });

  it("asks for minutes when a stat is entered without them, so nothing is silently dropped", () => {
    expect(parseEntry(typed({ shots: "3" })).error).toMatch(/minutes played/i);
  });

  it("refuses impossible numbers", () => {
    expect(parseEntry(typed({ minutes_played: "131" })).error).toMatch(/more than 130/);
    expect(parseEntry(typed({ minutes_played: "90", passes_completed: "20", passes_attempted: "10" })).error).toMatch(/Passes completed/);
    expect(parseEntry(typed({ minutes_played: "90", shots: "2", shots_on_target: "3" })).error).toMatch(/on target/i);
  });

  it("counts blank stats as 0 once minutes are entered, and skips the match without minutes", () => {
    const withMinutes = parseEntry(typed({ minutes_played: "90", shots: "3" })).values!;
    const saved = entryToColumns(withMinutes);
    expect(saved.minutes_played).toBe(90);
    expect(saved.shots).toBe(3);
    expect(saved.tackles_won).toBe(0);

    const skipped = entryToColumns(parseEntry(blankEntry()).values!);
    expect(Object.values(skipped).every((v) => v === null)).toBe(true);
  });

  it("has an entry field for every stored stat column (and minutes)", () => {
    expect(ENTRY_FIELDS.map((f) => f.key).sort()).toEqual(
      [
        "aerial_duels_won",
        "assists",
        "clearances",
        "dribbles_completed",
        "interceptions",
        "key_passes",
        "minutes_played",
        "passes_attempted",
        "passes_completed",
        "shots",
        "shots_on_target",
        "tackles_won",
      ].sort(),
    );
  });
});
