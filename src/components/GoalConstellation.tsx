import { useMemo, useState } from "react";
import { CATEGORIES, progressPct, type Goal, type GoalCategory } from "@/lib/goals";

/**
 * Goal Constellation — every goal as a glowing node orbiting a central "year"
 * hub, grouped into category sectors, connected by neon threads. Tap a node to
 * light up its sub-steps. Inspired by the video-2 planner; violet neon on dark.
 */

const VB = 400;
const CENTER = VB / 2;
const GOAL_RING = 138;
const LABEL_RING = 184;

/** A neon hue per category — all in the violet/magenta/blue family (no green). */
const CAT_HUE: Record<GoalCategory, number> = {
  Body: 330,
  Career: 268,
  Money: 205,
  Skills: 292,
  Life: 242,
};

const rad = (deg: number) => (deg * Math.PI) / 180;

interface Node {
  goal: Goal;
  x: number;
  y: number;
  angle: number;
  hue: number;
  r: number;
  pct: number;
}

export function GoalConstellation({ goals, year = "2026" }: { goals: Goal[]; year?: string }) {
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const { nodes, catLabels } = useMemo(() => {
    const present = CATEGORIES.filter((c) => goals.some((g) => g.category === c));
    const K = Math.max(1, present.length);
    const nodes: Node[] = [];
    const catLabels: { cat: GoalCategory; x: number; y: number }[] = [];

    present.forEach((cat, k) => {
      const sectorCenter = -90 + (360 / K) * k;
      const inCat = goals.filter((g) => g.category === cat);
      const M = inCat.length;
      // spread goals within the sector, capped so dense categories stay tidy
      const span = Math.min((360 / K) * 0.8, M * 15);
      inCat.forEach((goal, j) => {
        const angle = M === 1 ? sectorCenter : sectorCenter - span / 2 + (span / (M - 1)) * j;
        const pct = goal.done ? 100 : progressPct(goal);
        const r = goal.done ? 15 : 7 + (pct / 100) * 7;
        nodes.push({
          goal,
          angle,
          hue: CAT_HUE[cat],
          pct,
          r,
          x: CENTER + GOAL_RING * Math.cos(rad(angle)),
          y: CENTER + GOAL_RING * Math.sin(rad(angle)),
        });
      });
      catLabels.push({
        cat,
        x: CENTER + LABEL_RING * Math.cos(rad(sectorCenter)),
        y: CENTER + LABEL_RING * Math.sin(rad(sectorCenter)),
      });
    });
    return { nodes, catLabels };
  }, [goals]);

  const selected = nodes.find((n) => n.goal.id === selectedId) ?? null;
  const subSteps = selected?.goal.subSteps ?? [];

  if (goals.length === 0) {
    return (
      <div className="neon-panel rounded-3xl p-10 text-center">
        <p className="font-mono text-[11px] tracking-[0.3em] uppercase text-violet-300/70">
          The Constellation
        </p>
        <p className="mt-2 text-sm text-violet-100/50">
          Add a few goals and they'll light up here as a map of your year.
        </p>
      </div>
    );
  }

  return (
    <div className="neon-panel rounded-3xl p-5 sm:p-6 overflow-hidden">
      <div className="flex items-center justify-between gap-3 mb-1">
        <p className="font-mono text-[10px] tracking-[0.3em] uppercase text-violet-300/70">
          The Constellation
        </p>
        <p className="font-mono text-[10px] tracking-[0.2em] uppercase text-violet-200/40">
          {goals.length} goal{goals.length === 1 ? "" : "s"}
        </p>
      </div>

      <svg viewBox={`0 0 ${VB} ${VB}`} className="w-full max-w-[520px] mx-auto block" role="img" aria-label="A constellation of your goals">
        <defs>
          <filter id="cns-glow" x="-60%" y="-60%" width="220%" height="220%">
            <feGaussianBlur stdDeviation="4" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <radialGradient id="cns-hub" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="hsl(275 95% 85%)" />
            <stop offset="100%" stopColor="hsl(275 85% 60%)" />
          </radialGradient>
        </defs>

        {/* threads from hub to each goal */}
        {nodes.map((n) => (
          <line
            key={`l-${n.goal.id}`}
            x1={CENTER}
            y1={CENTER}
            x2={n.x}
            y2={n.y}
            stroke={`hsl(${n.hue} 80% 65%)`}
            strokeOpacity={selected && selected.goal.id !== n.goal.id ? 0.1 : 0.28}
            strokeWidth={1}
          />
        ))}

        {/* sub-step satellites for the selected goal */}
        {selected &&
          subSteps.slice(0, 10).map((s, i) => {
            const a = selected.angle + (i - (Math.min(subSteps.length, 10) - 1) / 2) * 16;
            const sr = 30;
            const sx = selected.x + sr * Math.cos(rad(a + 90));
            const sy = selected.y + sr * Math.sin(rad(a + 90));
            return (
              <g key={`s-${i}`}>
                <line x1={selected.x} y1={selected.y} x2={sx} y2={sy} stroke={`hsl(${selected.hue} 80% 70%)`} strokeOpacity={0.5} strokeWidth={0.8} />
                <circle cx={sx} cy={sy} r={3.2} fill={s.done ? `hsl(${selected.hue} 90% 72%)` : "hsl(260 20% 30%)"} stroke={`hsl(${selected.hue} 85% 75%)`} strokeWidth={0.8} filter="url(#cns-glow)" />
              </g>
            );
          })}

        {/* category labels */}
        {catLabels.map((c) => (
          <text
            key={c.cat}
            x={c.x}
            y={c.y}
            textAnchor="middle"
            dominantBaseline="middle"
            className="font-mono"
            fontSize={9}
            letterSpacing="2"
            fill={`hsl(${CAT_HUE[c.cat]} 70% 72%)`}
            opacity={0.65}
          >
            {c.cat.toUpperCase()}
          </text>
        ))}

        {/* central hub */}
        <circle cx={CENTER} cy={CENTER} r={26} fill="url(#cns-hub)" filter="url(#cns-glow)" className="neon-pulse" />
        <text x={CENTER} y={CENTER} textAnchor="middle" dominantBaseline="middle" className="font-display" fontSize={18} fill="hsl(275 30% 12%)" fontWeight="700">
          {year}
        </text>

        {/* goal nodes */}
        {nodes.map((n) => {
          const isSel = selected?.goal.id === n.goal.id;
          const dim = selected && !isSel;
          return (
            <g
              key={n.goal.id}
              style={{ cursor: "pointer" }}
              onClick={() => setSelectedId(isSel ? null : n.goal.id)}
              opacity={dim ? 0.4 : 1}
            >
              <circle
                cx={n.x}
                cy={n.y}
                r={isSel ? n.r + 4 : n.r}
                fill={`hsl(${n.hue} ${n.goal.done ? 90 : 70}% ${n.goal.done ? 70 : 60}%)`}
                stroke={`hsl(${n.hue} 95% 85%)`}
                strokeWidth={n.goal.done ? 2 : 1}
                filter="url(#cns-glow)"
              />
              {/* faint hit target so small nodes are easy to tap */}
              <circle cx={n.x} cy={n.y} r={Math.max(16, n.r + 6)} fill="transparent" />
            </g>
          );
        })}
      </svg>

      {/* detail readout */}
      <div className="mt-2 min-h-[3.5rem] rounded-2xl border border-violet-400/15 bg-black/20 px-4 py-3">
        {selected ? (
          <>
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ background: `hsl(${selected.hue} 85% 65%)`, boxShadow: `0 0 8px hsl(${selected.hue} 85% 65%)` }} />
              <span className="text-sm text-violet-50 font-medium truncate">{selected.goal.title}</span>
              <span className="ml-auto font-mono text-[11px] text-violet-200/60 shrink-0">{selected.pct}%</span>
            </div>
            <p className="mt-1 font-mono text-[10px] tracking-wider uppercase text-violet-200/45">
              {selected.goal.category}
              {subSteps.length > 0
                ? ` · ${subSteps.filter((s) => s.done).length}/${subSteps.length} steps lit`
                : " · no plan yet"}
            </p>
          </>
        ) : (
          <p className="text-sm text-violet-100/45 flex items-center h-full">
            Tap a star to light up its plan.
          </p>
        )}
      </div>
    </div>
  );
}
