import { useEffect, useState } from "react";
import { CATEGORY_LABEL, formatRaw, ordinal, type Category, type PizzaSlice } from "@/lib/pizza";
import {
  animationLength,
  labelAnchor,
  polar,
  wedgeAngles,
  wedgePath,
  wedgeProgress,
} from "@/lib/pizza-geometry";

// A radial "pizza" chart in the style of FBref / Opta: one wedge per stat, the
// wedge's length is the player's percentile rank, the colour is the category.
// Wedges grow out from the centre when the chart appears; hovering (or tapping,
// or tabbing to) a wedge shows the raw per-90 number next to the percentile.

const SIZE = 560;
const CENTER = SIZE / 2;
const RADIUS = 168; // length of a 100th-percentile wedge
const LABEL_OFFSET = 18;
const BADGE_RADIUS = 12;

const CATEGORY_COLOR: Record<Category, string> = {
  attacking: "oklch(0.62 0.19 27)",
  possession: "oklch(0.68 0.14 150)",
  defending: "oklch(0.6 0.13 245)",
};

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
}

/** Milliseconds since the chart appeared, ticking each frame until every wedge has finished growing. */
function useElapsed(count: number, enabled: boolean) {
  const total = animationLength(count);
  const [elapsed, setElapsed] = useState(() => (enabled && !prefersReducedMotion() ? 0 : total));

  useEffect(() => {
    if (!enabled || prefersReducedMotion()) {
      setElapsed(total);
      return;
    }
    let frame = 0;
    let start: number | null = null;
    const tick = (now: number) => {
      start ??= now;
      const ms = now - start;
      setElapsed(Math.min(ms, total));
      if (ms < total) frame = requestAnimationFrame(tick);
    };
    setElapsed(0);
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [enabled, total]);

  return elapsed;
}

/** Splits a label over at most two lines so it stays inside the chart. */
function splitLabel(label: string): string[] {
  const words = label.split(" ");
  if (words.length < 2 || label.length <= 12) return [label];
  const half = Math.ceil(words.length / 2);
  return [words.slice(0, half).join(" "), words.slice(half).join(" ")];
}

function describe(slice: PizzaSlice, scope: string, peers: number) {
  const value = formatRaw(slice, slice.raw);
  const measure = slice.kind === "percent" ? value : `${value} per 90`;
  if (slice.percentile == null) return `${slice.label}: no data logged`;
  return `${slice.label}: ${measure}, ${ordinal(slice.percentile)} percentile among ${peers} players in ${scope}`;
}

export function PizzaChart({
  slices,
  scope,
  peers,
  animate = true,
}: {
  slices: readonly PizzaSlice[];
  /** What the percentiles are measured against, e.g. the league's name. */
  scope: string;
  /** How many players the percentiles are measured against. */
  peers: number;
  animate?: boolean;
}) {
  const elapsed = useElapsed(slices.length, animate);
  const [active, setActive] = useState<number | null>(null);

  const activeSlice = active != null ? slices[active] : null;
  let tooltipPosition: { left: string; top: string } | null = null;
  if (active != null && activeSlice) {
    const { mid } = wedgeAngles(active, slices.length);
    const tipRadius = Math.max(((activeSlice.percentile ?? 0) / 100) * RADIUS, 30);
    const tip = polar(CENTER, CENTER, tipRadius, mid);
    const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
    tooltipPosition = {
      left: `${clamp((tip.x / SIZE) * 100, 20, 80)}%`,
      top: `${clamp((tip.y / SIZE) * 100, 14, 96)}%`,
    };
  }

  return (
    <figure className="w-full">
      <div className="relative mx-auto w-full max-w-[560px]">
        <svg
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          role="group"
          aria-label={`Per-90 percentile profile against ${peers} players in ${scope}`}
          className="block h-auto w-full select-none"
          onPointerLeave={(e) => {
            if (e.pointerType === "mouse") setActive(null);
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setActive(null);
          }}
        >
          {/* guide rings at the 25th, 50th, 75th and 100th percentile */}
          {[100, 75, 50, 25].map((pct, i) => (
            <circle
              key={pct}
              cx={CENTER}
              cy={CENTER}
              r={(pct / 100) * RADIUS}
              style={{ fill: "var(--muted)", stroke: "var(--border)" }}
              fillOpacity={i % 2 === 0 ? 0.55 : 0.2}
              strokeWidth={1}
            />
          ))}
          {slices.map((_, i) => {
            const { start } = wedgeAngles(i, slices.length, 0);
            const edge = polar(CENTER, CENTER, RADIUS, start);
            return (
              <line key={i} x1={CENTER} y1={CENTER} x2={edge.x} y2={edge.y} style={{ stroke: "var(--border)" }} strokeWidth={1} />
            );
          })}

          {slices.map((slice, i) => {
            const { start, end, mid } = wedgeAngles(i, slices.length);
            const grown = wedgeProgress(elapsed, i);
            const color = CATEGORY_COLOR[slice.category];
            const isActive = active === i;
            const dimmed = active != null && !isActive;
            const hasData = slice.percentile != null;
            const targetR = hasData ? (slice.percentile! / 100) * RADIUS : 14;
            const r = targetR * grown + (isActive && grown >= 1 ? 4 : 0);
            const badgeR = Math.max(targetR - BADGE_RADIUS - 2, 46) * grown;
            const badge = polar(CENTER, CENTER, badgeR, mid);
            const lines = splitLabel(slice.label);
            const labelPos = polar(CENTER, CENTER, RADIUS + LABEL_OFFSET, mid);
            const anchor = labelAnchor(mid);

            return (
              <g
                key={slice.key}
                tabIndex={0}
                role="img"
                aria-label={describe(slice, scope, peers)}
                style={{ cursor: "pointer", outline: "none" }}
                onPointerEnter={(e) => {
                  if (e.pointerType === "mouse") setActive(i);
                }}
                onClick={() => setActive(i)}
                onFocus={() => setActive(i)}
                onBlur={() => setActive((current) => (current === i ? null : current))}
                data-slice={slice.key}
              >
                {/* a generous invisible target so thin wedges are easy to hover */}
                <path d={wedgePath(CENTER, CENTER, RADIUS, start, end)} fill="transparent" />
                <path
                  d={wedgePath(CENTER, CENTER, r, start, end)}
                  fill={hasData ? color : "none"}
                  fillOpacity={dimmed ? 0.4 : 0.92}
                  stroke={hasData ? "var(--background)" : color}
                  strokeWidth={hasData ? 1.5 : 1.25}
                  strokeDasharray={hasData ? undefined : "3 3"}
                  style={{ transition: "fill-opacity 120ms" }}
                />
                {hasData ? (
                  <g opacity={grown} style={{ pointerEvents: "none" }}>
                    <circle cx={badge.x} cy={badge.y} r={BADGE_RADIUS} fill={color} stroke="var(--background)" strokeWidth={1.5} />
                    <text
                      x={badge.x}
                      y={badge.y}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize={12}
                      fontWeight={700}
                      fill="white"
                    >
                      {slice.percentile}
                    </text>
                  </g>
                ) : null}
                <text
                  x={labelPos.x}
                  y={labelPos.y - ((lines.length - 1) * 8)}
                  textAnchor={anchor}
                  dominantBaseline="central"
                  fontSize={14}
                  fontWeight={isActive ? 700 : 600}
                  style={{ fill: "var(--foreground)", pointerEvents: "none" }}
                >
                  {lines.map((line, n) => (
                    <tspan key={n} x={labelPos.x} dy={n === 0 ? 0 : 16}>
                      {line}
                    </tspan>
                  ))}
                </text>
              </g>
            );
          })}
        </svg>

        {activeSlice && tooltipPosition ? (
          <div
            role="status"
            className="pointer-events-none absolute z-10 w-56 rounded-lg border border-border bg-card px-3 py-2 text-card-foreground shadow-lg"
            style={{ left: tooltipPosition.left, top: tooltipPosition.top, transform: "translate(-50%, calc(-100% - 14px))" }}
          >
            <p className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-muted-foreground">
              <span
                aria-hidden="true"
                className="inline-block size-2 rounded-full"
                style={{ background: CATEGORY_COLOR[activeSlice.category] }}
              />
              {CATEGORY_LABEL[activeSlice.category]}
            </p>
            <p className="mt-0.5 font-display text-lg leading-tight">{activeSlice.label}</p>
            <p className="mt-1 text-sm">
              <span className="font-semibold">{formatRaw(activeSlice, activeSlice.raw)}</span>
              <span className="text-muted-foreground">{activeSlice.kind === "percent" ? " of passes completed" : " per 90"}</span>
            </p>
            <p className="text-sm">
              {activeSlice.percentile != null ? (
                <>
                  <span className="font-semibold">{ordinal(activeSlice.percentile)}</span> percentile
                  <span className="text-muted-foreground">
                    {" "}
                    among {peers} players in {scope}
                  </span>
                </>
              ) : (
                <span className="text-muted-foreground">Nothing logged for this stat yet</span>
              )}
            </p>
          </div>
        ) : null}
      </div>

      <figcaption className="mt-3 flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-xs text-muted-foreground">
        {(Object.keys(CATEGORY_LABEL) as Category[]).map((category) => (
          <span key={category} className="inline-flex items-center gap-1.5">
            <span aria-hidden="true" className="inline-block size-2.5 rounded-sm" style={{ background: CATEGORY_COLOR[category] }} />
            {CATEGORY_LABEL[category]}
          </span>
        ))}
      </figcaption>
    </figure>
  );
}
