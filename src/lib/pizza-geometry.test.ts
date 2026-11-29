import { describe, expect, it } from "vitest";
import {
  animationLength,
  easeOutCubic,
  labelAnchor,
  polar,
  wedgeAngles,
  wedgePath,
  wedgeProgress,
} from "./pizza-geometry";

describe("polar", () => {
  it("puts 0 degrees at the top and 90 degrees on the right", () => {
    const top = polar(100, 100, 50, 0);
    expect(top.x).toBeCloseTo(100);
    expect(top.y).toBeCloseTo(50);
    const right = polar(100, 100, 50, 90);
    expect(right.x).toBeCloseTo(150);
    expect(right.y).toBeCloseTo(100);
  });
});

describe("wedgePath", () => {
  it("draws nothing at zero radius", () => {
    expect(wedgePath(100, 100, 0, 0, 30)).toBe("");
  });

  it("is a closed wedge from the centre", () => {
    const d = wedgePath(100, 100, 50, 0, 30);
    expect(d.startsWith("M 100 100 L")).toBe(true);
    expect(d.endsWith("Z")).toBe(true);
    expect(d).toContain("A 50 50 0 0 1");
  });

  it("flags arcs wider than half a circle", () => {
    expect(wedgePath(100, 100, 50, 0, 200)).toContain("A 50 50 0 1 1");
  });
});

describe("wedgeAngles", () => {
  it("splits the circle evenly with a small gap", () => {
    const first = wedgeAngles(0, 12, 1.2);
    expect(first.start).toBeCloseTo(0.6);
    expect(first.end).toBeCloseTo(29.4);
    expect(first.mid).toBeCloseTo(15);
    expect(wedgeAngles(11, 12, 1.2).end).toBeCloseTo(359.4);
  });
});

describe("labelAnchor", () => {
  it("anchors labels away from the centre", () => {
    expect(labelAnchor(90)).toBe("start");
    expect(labelAnchor(270)).toBe("end");
    expect(labelAnchor(0)).toBe("middle");
    expect(labelAnchor(180)).toBe("middle");
  });
});

describe("animation timing", () => {
  it("eases from 0 to 1 and stays within bounds", () => {
    expect(easeOutCubic(-1)).toBe(0);
    expect(easeOutCubic(0)).toBe(0);
    expect(easeOutCubic(1)).toBe(1);
    expect(easeOutCubic(5)).toBe(1);
    expect(easeOutCubic(0.5)).toBeGreaterThan(0.5); // fast start, slow finish
  });

  it("starts each wedge a little after the one before it", () => {
    expect(wedgeProgress(0, 0)).toBe(0);
    // Wedge 3 only starts growing at 3 x 45 = 135 ms.
    expect(wedgeProgress(100, 3, 45, 700)).toBe(0);
    expect(wedgeProgress(100, 1, 45, 700)).toBeGreaterThan(0);
    expect(wedgeProgress(100, 1, 45, 700)).toBeLessThan(wedgeProgress(100, 0, 45, 700));
    expect(wedgeProgress(1000, 3, 45, 700)).toBe(1);
  });

  it("knows when the whole chart has finished growing", () => {
    expect(animationLength(12)).toBe(11 * 45 + 700);
    expect(wedgeProgress(animationLength(12), 11)).toBe(1);
  });
});
