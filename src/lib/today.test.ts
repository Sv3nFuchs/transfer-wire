import { describe, expect, it } from "vitest";
import { todayIso } from "./today";

describe("todayIso", () => {
  it("uses the Swedish date just after midnight, when UTC is still the day before", () => {
    // 23:30 UTC on 22 Dec is 00:30 on 23 Dec in Stockholm (CET).
    expect(todayIso(new Date("2026-12-22T23:30:00Z"))).toBe("2026-12-23");
  });
});
