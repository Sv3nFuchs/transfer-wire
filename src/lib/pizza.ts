// Per-90 player profile ("pizza chart"): turns season totals into per-90 values
// and ranks them against the other players in the same league and season.
// Pure functions only, so the maths can be tested without a database.

export type Category = "attacking" | "possession" | "defending";

export const CATEGORY_LABEL: Record<Category, string> = {
  attacking: "Attacking",
  possession: "Possession",
  defending: "Defending",
};

/** One player's stats added up over a season (matches with minutes logged). */
export type StatTotals = {
  minutes: number;
  goals: number;
  assists: number;
  shots: number;
  shots_on_target: number;
  passes_completed: number;
  passes_attempted: number;
  key_passes: number;
  dribbles_completed: number;
  tackles_won: number;
  interceptions: number;
  clearances: number;
  aerial_duels_won: number;
};
export type StatTotalsRow = StatTotals & { player_id: string };

type CountKey = Exclude<keyof StatTotals, "minutes" | "passes_attempted">;

export type Metric = {
  key: string;
  label: string;
  category: Category;
  /** "per90": a count scaled to 90 minutes. "percent": a share, shown as a percentage. */
  kind: "per90" | "percent";
  /** For per-90 metrics, which total is divided by minutes. */
  source?: CountKey;
};

/** Twelve slices, four per category, in the order they are drawn (clockwise from the top). */
export const METRICS: readonly Metric[] = [
  { key: "goals", label: "Goals", category: "attacking", kind: "per90", source: "goals" },
  { key: "assists", label: "Assists", category: "attacking", kind: "per90", source: "assists" },
  { key: "shots", label: "Shots", category: "attacking", kind: "per90", source: "shots" },
  { key: "shots_on_target", label: "Shots on target", category: "attacking", kind: "per90", source: "shots_on_target" },
  { key: "passes_completed", label: "Passes completed", category: "possession", kind: "per90", source: "passes_completed" },
  { key: "pass_accuracy", label: "Pass accuracy", category: "possession", kind: "percent" },
  { key: "key_passes", label: "Key passes", category: "possession", kind: "per90", source: "key_passes" },
  { key: "dribbles_completed", label: "Dribbles completed", category: "possession", kind: "per90", source: "dribbles_completed" },
  { key: "tackles_won", label: "Tackles won", category: "defending", kind: "per90", source: "tackles_won" },
  { key: "interceptions", label: "Interceptions", category: "defending", kind: "per90", source: "interceptions" },
  { key: "clearances", label: "Clearances", category: "defending", kind: "per90", source: "clearances" },
  { key: "aerial_duels_won", label: "Aerial duels won", category: "defending", kind: "per90", source: "aerial_duels_won" },
];

/** A player needs at least this many minutes (two full matches) to be ranked, or to count as a peer. */
export const MIN_MINUTES = 180;
/** Ranking against fewer players than this says very little, so no percentiles are shown. */
export const MIN_PEERS = 3;

const ZERO: StatTotals = {
  minutes: 0,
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
};

/** Adds up several rows (e.g. a player's rows for two teams in the same league). */
export function sumTotals(rows: readonly StatTotals[]): StatTotals {
  const total: StatTotals = { ...ZERO };
  for (const row of rows) {
    for (const key of Object.keys(ZERO) as (keyof StatTotals)[]) total[key] += row[key];
  }
  return total;
}

/** The raw number shown for one metric, or null when it cannot be worked out. */
export function metricValue(metric: Metric, totals: StatTotals): number | null {
  if (metric.kind === "percent") {
    return totals.passes_attempted > 0 ? (totals.passes_completed / totals.passes_attempted) * 100 : null;
  }
  if (totals.minutes <= 0 || !metric.source) return null;
  return (totals[metric.source] / totals.minutes) * 90;
}

/**
 * Mid-rank percentile: the share of the group this value beats, counting ties
 * as half. `values` must include the player's own value. Returns 0 to 100.
 */
export function percentileRank(value: number, values: readonly number[]): number {
  if (values.length === 0) return 0;
  const eps = 1e-9;
  const below = values.filter((v) => v < value - eps).length;
  const equal = values.filter((v) => Math.abs(v - value) <= eps).length;
  return Math.round(((below + equal / 2) / values.length) * 100);
}

export type PizzaSlice = Metric & {
  /** The player's own number: per 90 minutes, or a percentage. */
  raw: number | null;
  /** 0 to 100, or null when there is nothing to rank (e.g. no passes logged). */
  percentile: number | null;
};

export type PizzaResult =
  | { status: "no_minutes" }
  | { status: "few_minutes"; minutes: number; minMinutes: number }
  | { status: "few_peers"; minutes: number; peers: number; minPeers: number }
  | { status: "ok"; minutes: number; peers: number; slices: PizzaSlice[] };

/**
 * `rows` is everyone in the comparison group (the player included): one row per
 * player and team. Rows for the same player are added together first.
 */
export function buildPizza(
  playerId: string,
  rows: readonly StatTotalsRow[],
  options: { minMinutes?: number; minPeers?: number } = {},
): PizzaResult {
  const minMinutes = options.minMinutes ?? MIN_MINUTES;
  const minPeers = options.minPeers ?? MIN_PEERS;

  const byPlayer = new Map<string, StatTotals[]>();
  for (const row of rows) {
    const list = byPlayer.get(row.player_id) ?? [];
    list.push(row);
    byPlayer.set(row.player_id, list);
  }
  const own = byPlayer.get(playerId);
  if (!own) return { status: "no_minutes" };

  const ownTotals = sumTotals(own);
  if (ownTotals.minutes <= 0) return { status: "no_minutes" };
  if (ownTotals.minutes < minMinutes) {
    return { status: "few_minutes", minutes: ownTotals.minutes, minMinutes };
  }

  const group = [...byPlayer.values()].map(sumTotals).filter((totals) => totals.minutes >= minMinutes);
  if (group.length < minPeers) {
    return { status: "few_peers", minutes: ownTotals.minutes, peers: group.length, minPeers };
  }

  const slices = METRICS.map((metric): PizzaSlice => {
    const raw = metricValue(metric, ownTotals);
    const values = group.map((totals) => metricValue(metric, totals)).filter((v): v is number => v != null);
    return { ...metric, raw, percentile: raw == null ? null : percentileRank(raw, values) };
  });
  return { status: "ok", minutes: ownTotals.minutes, peers: group.length, slices };
}

export function formatRaw(metric: Pick<Metric, "kind">, raw: number | null): string {
  if (raw == null) return "—";
  return metric.kind === "percent" ? `${Math.round(raw)}%` : raw.toFixed(2);
}

/** 1 -> "1st", 22 -> "22nd", 11 -> "11th". */
export function ordinal(n: number): string {
  const rem100 = n % 100;
  if (rem100 >= 11 && rem100 <= 13) return `${n}th`;
  switch (n % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
}

// ---------------------------------------------------------------- data entry

/** The per-match numbers an admin types in for each player (goals have their own field). */
export const ENTRY_FIELDS = [
  { key: "minutes_played", label: "Minutes played" },
  { key: "assists", label: "Assists" },
  { key: "shots", label: "Shots" },
  { key: "shots_on_target", label: "On target" },
  { key: "passes_completed", label: "Passes completed" },
  { key: "passes_attempted", label: "Passes attempted" },
  { key: "key_passes", label: "Key passes" },
  { key: "dribbles_completed", label: "Dribbles won" },
  { key: "tackles_won", label: "Tackles won" },
  { key: "interceptions", label: "Interceptions" },
  { key: "clearances", label: "Clearances" },
  { key: "aerial_duels_won", label: "Aerial duels won" },
] as const;

export type EntryKey = (typeof ENTRY_FIELDS)[number]["key"];
export type EntryStrings = Record<EntryKey, string>;
export type EntryValues = Record<EntryKey, number | null>;

export const MAX_MINUTES = 130;

export function blankEntry(): EntryStrings {
  return Object.fromEntries(ENTRY_FIELDS.map((f) => [f.key, ""])) as EntryStrings;
}

/**
 * Turns what was typed into numbers and checks it makes sense. Blank means "not
 * entered". Returns a message to show the user instead of values when something
 * is wrong; the database enforces the same rules as a backstop.
 */
export function parseEntry(input: EntryStrings): { values: EntryValues; error: null } | { values: null; error: string } {
  const values = {} as EntryValues;
  for (const field of ENTRY_FIELDS) {
    const text = input[field.key].trim();
    if (text === "") {
      values[field.key] = null;
      continue;
    }
    const n = Number(text);
    if (!Number.isInteger(n) || n < 0) {
      return { values: null, error: `${field.label} must be a whole number, 0 or more.` };
    }
    values[field.key] = n;
  }

  const anyStat = ENTRY_FIELDS.some((f) => values[f.key] != null);
  if (anyStat && values.minutes_played == null) {
    return { values: null, error: "Enter minutes played to save match stats (leave every stat blank to skip them)." };
  }
  if (values.minutes_played != null && values.minutes_played > MAX_MINUTES) {
    return { values: null, error: `Minutes played cannot be more than ${MAX_MINUTES}.` };
  }
  if (values.passes_completed != null && values.passes_attempted != null && values.passes_completed > values.passes_attempted) {
    return { values: null, error: "Passes completed cannot be more than passes attempted." };
  }
  if (values.shots_on_target != null && values.shots != null && values.shots_on_target > values.shots) {
    return { values: null, error: "Shots on target cannot be more than shots." };
  }
  return { values, error: null };
}

/**
 * What gets saved. With minutes entered, any blank stat counts as 0; without
 * minutes the match is left out of per-90 numbers, so every column stays empty.
 */
export function entryToColumns(values: EntryValues): EntryValues {
  const out = {} as EntryValues;
  const hasMinutes = values.minutes_played != null;
  for (const field of ENTRY_FIELDS) out[field.key] = hasMinutes ? (values[field.key] ?? 0) : null;
  return out;
}
