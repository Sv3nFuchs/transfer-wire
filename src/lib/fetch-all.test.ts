import { describe, expect, it } from "vitest";
import { fetchAllRows } from "./fetch-all";

describe("fetchAllRows", () => {
  it("reads past the 1,000-row cap and stops at the last short page", async () => {
    const all = Array.from({ length: 2345 }, (_, i) => i);
    const calls: [number, number][] = [];
    const rows = await fetchAllRows(async (from, to) => {
      calls.push([from, to]);
      return { data: all.slice(from, to + 1), error: null };
    });
    expect(rows).toEqual(all);
    expect(calls).toEqual([[0, 999], [1000, 1999], [2000, 2999]]);
  });

  it("throws the database error instead of returning a partial list", async () => {
    await expect(fetchAllRows(async () => ({ data: null, error: { message: "boom" } }))).rejects.toThrow("boom");
  });
});
