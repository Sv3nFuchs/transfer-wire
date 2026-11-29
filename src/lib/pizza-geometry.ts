// Geometry and timing helpers for the radial pizza chart. Angles are in degrees,
// 0 at twelve o'clock and increasing clockwise.

export function polar(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = (angleDeg * Math.PI) / 180;
  return { x: cx + r * Math.sin(rad), y: cy - r * Math.cos(rad) };
}

/** A pie wedge from the centre out to radius `r`, between two angles. */
export function wedgePath(cx: number, cy: number, r: number, startDeg: number, endDeg: number): string {
  if (r <= 0.5) return "";
  const a = polar(cx, cy, r, startDeg);
  const b = polar(cx, cy, r, endDeg);
  const largeArc = endDeg - startDeg > 180 ? 1 : 0;
  const f = (n: number) => Math.round(n * 100) / 100;
  return `M ${f(cx)} ${f(cy)} L ${f(a.x)} ${f(a.y)} A ${f(r)} ${f(r)} 0 ${largeArc} 1 ${f(b.x)} ${f(b.y)} Z`;
}

/** The slice of the circle for item `index` of `count`, with a small gap between neighbours. */
export function wedgeAngles(index: number, count: number, gapDeg = 1.2) {
  const step = 360 / count;
  const start = index * step + gapDeg / 2;
  const end = (index + 1) * step - gapDeg / 2;
  return { start, end, mid: (start + end) / 2 };
}

/** Which way a label placed at this angle should be anchored so it reads away from the centre. */
export function labelAnchor(midDeg: number): "start" | "middle" | "end" {
  const x = Math.sin((midDeg * Math.PI) / 180);
  if (x > 0.25) return "start";
  if (x < -0.25) return "end";
  return "middle";
}

export function easeOutCubic(t: number): number {
  const c = Math.min(1, Math.max(0, t));
  return 1 - Math.pow(1 - c, 3);
}

/** How far (0 to 1) wedge `index` has grown after `elapsedMs`; each wedge starts a little after the last. */
export function wedgeProgress(elapsedMs: number, index: number, staggerMs = 45, durationMs = 700): number {
  return easeOutCubic((elapsedMs - index * staggerMs) / durationMs);
}

/** Total time for every wedge to finish growing. */
export function animationLength(count: number, staggerMs = 45, durationMs = 700): number {
  return (Math.max(1, count) - 1) * staggerMs + durationMs;
}
