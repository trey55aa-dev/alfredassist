import { useMemo, useState } from "react";
import { CATEGORIES, progressPct, type Goal, type GoalCategory } from "@/lib/goals";

/**
 * Life Wheel — a radar of the five life areas, each axis driven by the average
 * progress of that area's goals. Watch the shape fill out as the year moves.
 * Violet neon on dark, to match the Constellation.
 */

const VB = 300;
const C = VB / 2;
const MAXR = 112;

const CAT_HUE: Record<GoalCategory, number> = {
  Body: 330,
  Career: 268,
  Money: 205,
  Skills: 292,
  Life: 242,
};

const rad = (deg: number) => (deg * Math.PI) / 180;

function axisPoint(i: number, n: number, r: number): [number, number] {
  const a = -90 + (360 / n) * i;
  return [C + r * Math.cos(rad(a)), C + r * Math.sin(rad(a))];
}

export function LifeWheel({ goals }: { goals: Goal[] }) {
  const [active, setActive] = useState<number | null>(null);

  const areas = useMemo(() => {
    return CATEGORIES.map((cat) => {
      const inCat = goals.filter((g) => g.category === cat);
      const value = inCat.length
        ? Math.round(inCat.reduce((s, g) => s + (g.done ? 100 : progressPct(g)), 0) / inCat.length)
        : 0;
      return { cat, value, count: inCat.length };
    });
  }, [goals]);

  const n = areas.length;
  const dataPts = areas.map((a, i) => axisPoint(i, n, (a.value / 100) * MAXR));
  const polygon = dataPts.map((p) => p.join(",")).join(" ");
  const avg = Math.round(areas.reduce((s, a) => s + a.value, 0) / n);

  return (
    <div className="neon-panel rounded-3xl p-5 sm:p-6">
      <div className="flex items-center justify-between gap-3 mb-1">
        <p className="font-mono text-[10px] tracking-[0.3em] uppercase text-violet-300/70">The Life Wheel</p>
        <p className="font-mono text-[10px] tracking-[0.2em] uppercase text-violet-200/40">{avg}% balanced</p>
      </div>

      <svg viewBox={`0 0 ${VB} ${VB}`} className="w-full max-w-[360px] mx-auto block" role="img" aria-label="Life wheel radar">
        <defs>
          <filter id="lw-glow" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="3" result="b" />
            <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
        </defs>

        {/* grid rings */}
        {[0.25, 0.5, 0.75, 1].map((f) => (
          <polygon
            key={f}
            points={areas.map((_, i) => axisPoint(i, n, MAXR * f).join(",")).join(" ")}
            fill="none"
            stroke="hsl(275 40% 55% / 0.14)"
            strokeWidth={1}
          />
        ))}

        {/* spokes + labels */}
        {areas.map((a, i) => {
          const [ex, ey] = axisPoint(i, n, MAXR);
          const [lx, ly] = axisPoint(i, n, MAXR + 22);
          const on = active === i;
          return (
            <g key={a.cat}>
              <line x1={C} y1={C} x2={ex} y2={ey} stroke="hsl(275 40% 55% / 0.18)" strokeWidth={1} />
              <text
                x={lx}
                y={ly}
                textAnchor="middle"
                dominantBaseline="middle"
                fontSize={10}
                letterSpacing="1.5"
                className="font-mono"
                fill={`hsl(${CAT_HUE[a.cat]} 70% ${on ? 80 : 68}%)`}
                opacity={on ? 1 : 0.8}
              >
                {a.cat}
              </text>
              <text x={lx} y={ly + 12} textAnchor="middle" fontSize={8} className="font-mono" fill="hsl(275 30% 65% / 0.6)">
                {a.value}%
              </text>
            </g>
          );
        })}

        {/* data polygon */}
        <polygon points={polygon} fill="hsl(275 85% 65% / 0.18)" stroke="hsl(275 90% 72%)" strokeWidth={2} filter="url(#lw-glow)" />

        {/* vertices (tap for focus) */}
        {dataPts.map((p, i) => (
          <circle
            key={i}
            cx={p[0]}
            cy={p[1]}
            r={active === i ? 6 : 4}
            fill={`hsl(${CAT_HUE[areas[i].cat]} 90% 72%)`}
            stroke="hsl(275 95% 88%)"
            strokeWidth={1}
            filter="url(#lw-glow)"
            style={{ cursor: "pointer" }}
            onClick={() => setActive(active === i ? null : i)}
          />
        ))}
      </svg>

      <div className="mt-1 min-h-[2.5rem] rounded-2xl border border-violet-400/15 bg-black/20 px-4 py-2.5 text-center">
        {active !== null ? (
          <p className="text-sm text-violet-50">
            <span className="font-medium">{areas[active].cat}</span>
            <span className="text-violet-200/50"> · {areas[active].count} goal{areas[active].count === 1 ? "" : "s"} · {areas[active].value}% average</span>
          </p>
        ) : (
          <p className="text-sm text-violet-100/45">Tap a point to inspect that area.</p>
        )}
      </div>
    </div>
  );
}
