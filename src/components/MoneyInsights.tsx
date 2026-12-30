import { useMemo, useState } from "react";
import {
  Area,
  Bar,
  BarChart,
  Cell,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card } from "@/components/ui/card";
import type { FinancialType, Goal } from "@/lib/goals";

/* ─────────────────────────────────────────────────────────
   MONEY INSIGHTS — interactive charts for money objectives

   Three views over your Money goals, from their real data
   (target, current, dated progressLog):
     • Breakdown — how far each goal has come vs what's left.
     • Trajectory — progress over time vs the pace to the deadline.
     • Habits — your actual monthly contribution vs the monthly
       amount you need from here ("where it needs to be").
   Colorblind-safe palette, validated on the dark surface.
───────────────────────────────────────────────────────── */

const TYPE_COLOR: Record<FinancialType, string> = {
  savings: "#30b07e",
  debt: "#c98a2c",
  budget: "#5aa2f0",
};
const TYPE_LABEL: Record<FinancialType, string> = {
  savings: "Saving",
  debt: "Paying off",
  budget: "Budget",
};
const TRACK = "hsl(220 20% 30% / 0.5)";
const PACE = "hsl(var(--gold))";
const OVER = "hsl(0 70% 60%)";

const typeOf = (g: Goal): FinancialType => g.financialType ?? "savings";
const dollars = (n: number) => `$${Math.round(n).toLocaleString()}`;
const fmtDate = (ms: number) =>
  new Date(ms).toLocaleDateString(undefined, { month: "short", day: "numeric" });
const verbOf = (t: FinancialType) => (t === "budget" ? "Spent" : t === "debt" ? "Paid" : "Saved");

/* ---------- Breakdown ---------- */

function Breakdown({ money, onPick }: { money: Goal[]; onPick: (id: string) => void }) {
  const typesShown = (Object.keys(TYPE_LABEL) as FinancialType[]).filter((t) =>
    money.some((g) => typeOf(g) === t),
  );
  return (
    <div className="space-y-3.5">
      {money.map((g) => {
        const type = typeOf(g);
        const color = TYPE_COLOR[type];
        const total = Math.max(0, g.target ?? 0);
        const done = Math.max(0, g.current ?? 0);
        const pct = total > 0 ? Math.round((done / total) * 100) : 0;
        const over = type === "budget" && done > total;
        const fillPct = Math.max(2, Math.min(100, pct));
        return (
          <button
            key={g.id}
            type="button"
            onClick={() => onPick(g.id)}
            className="w-full text-left group"
            title="View trajectory"
          >
            <div className="flex items-baseline justify-between mb-1 gap-2">
              <span className="text-sm text-foreground truncate">{g.title}</span>
              <span className="font-mono text-[11px] text-muted-foreground shrink-0">
                {dollars(done)} <span className="opacity-50">/ {dollars(total)}</span>
              </span>
            </div>
            <div className="h-3 rounded-full overflow-hidden" style={{ background: TRACK }}>
              <div
                className="h-full rounded-full transition-[width] duration-700"
                style={{ width: `${fillPct}%`, background: over ? OVER : color }}
              />
            </div>
            <div className="flex justify-between items-center mt-1">
              <span
                className="font-mono text-[9px] tracking-wider uppercase"
                style={{ color: over ? OVER : color }}
              >
                {verbOf(type)} · {pct}%{over ? ` · over by ${dollars(done - total)}` : ""}
              </span>
              <span className="font-mono text-[9px] text-muted-foreground/60 opacity-0 group-hover:opacity-100 transition-opacity">
                trajectory →
              </span>
            </div>
          </button>
        );
      })}

      <div className="flex flex-wrap gap-x-4 gap-y-1 justify-center pt-1">
        {typesShown.map((t) => (
          <span key={t} className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm" style={{ background: TYPE_COLOR[t] }} />
            <span className="font-mono text-[9px] tracking-wider uppercase text-muted-foreground">
              {TYPE_LABEL[t]}
            </span>
          </span>
        ))}
      </div>
    </div>
  );
}

/* ---------- Trajectory ---------- */

function TrajectoryTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  const actual = payload.find((p: any) => p.dataKey === "value");
  const ideal = payload.find((p: any) => p.dataKey === "ideal");
  return (
    <div className="rounded-lg border border-border bg-popover/95 px-3 py-2 shadow-xl">
      <div className="font-mono text-[10px] text-muted-foreground">{fmtDate(label)}</div>
      {actual && actual.value != null && (
        <div className="text-xs font-medium text-foreground mt-0.5">{dollars(actual.value)}</div>
      )}
      {ideal && ideal.value != null && (
        <div className="font-mono text-[10px]" style={{ color: PACE }}>
          on pace: {dollars(ideal.value)}
        </div>
      )}
    </div>
  );
}

function buildTrajectory(g: Goal) {
  const log = g.progressLog ?? {};
  const target = g.target ?? 0;
  const startMs = g.planStartDate ? +new Date(g.planStartDate) : g.createdAt;
  const deadlineMs = g.deadline ? +new Date(g.deadline) : undefined;
  const dayMs = (d: string) => +new Date(d + "T00:00:00");
  const idealAt = (t: number) =>
    deadlineMs && deadlineMs > startMs
      ? Math.round(target * Math.min(1, Math.max(0, (t - startMs) / (deadlineMs - startMs))))
      : null;

  const pts = new Map<number, { t: number; value: number | null; ideal: number | null }>();
  pts.set(startMs, { t: startMs, value: 0, ideal: idealAt(startMs) });
  for (const [d, v] of Object.entries(log)) {
    const t = dayMs(d);
    pts.set(t, { t, value: v, ideal: idealAt(t) });
  }
  const now = Date.now();
  pts.set(now, { t: now, value: g.current ?? 0, ideal: idealAt(now) });
  if (deadlineMs) pts.set(deadlineMs, { t: deadlineMs, value: null, ideal: target });
  return Array.from(pts.values()).sort((a, b) => a.t - b.t);
}

function Trajectory({ goal }: { goal: Goal }) {
  const data = useMemo(() => buildTrajectory(goal), [goal]);
  const type = typeOf(goal);
  const color = TYPE_COLOR[type];
  const target = goal.target ?? 0;
  const domainT = [data[0].t, data[data.length - 1].t];
  const maxV = Math.max(target, ...data.map((d) => Math.max(d.value ?? 0, d.ideal ?? 0)));
  const yMax = Math.ceil((maxV * 1.08) / 100) * 100;

  return (
    <div>
      <ResponsiveContainer width="100%" height={220}>
        <ComposedChart data={data} margin={{ top: 10, right: 14, bottom: 4, left: 4 }}>
          <defs>
            <linearGradient id="traj-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.4} />
              <stop offset="100%" stopColor={color} stopOpacity={0.03} />
            </linearGradient>
          </defs>
          <XAxis
            dataKey="t"
            type="number"
            scale="time"
            domain={domainT}
            tickFormatter={fmtDate}
            tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 10 }}
            tickLine={false}
            axisLine={{ stroke: "hsl(var(--border))" }}
            minTickGap={44}
          />
          <YAxis
            domain={[0, yMax]}
            tickFormatter={(v) => dollars(v)}
            tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 10 }}
            tickLine={false}
            axisLine={false}
            width={54}
          />
          <Tooltip content={<TrajectoryTooltip />} />
          {target > 0 && (
            <ReferenceLine
              y={target}
              stroke={color}
              strokeDasharray="4 4"
              strokeOpacity={0.55}
              label={{ value: `Target ${dollars(target)}`, position: "insideTopRight", fill: color, fontSize: 10 }}
            />
          )}
          <Area
            type="monotone"
            dataKey="value"
            stroke={color}
            strokeWidth={2.5}
            fill="url(#traj-fill)"
            connectNulls
            dot={{ r: 2.5, fill: color, strokeWidth: 0 }}
            activeDot={{ r: 4 }}
            isAnimationActive
          />
          <Line
            type="monotone"
            dataKey="ideal"
            stroke={PACE}
            strokeWidth={1.5}
            strokeDasharray="5 5"
            dot={false}
            connectNulls
            isAnimationActive={false}
          />
        </ComposedChart>
      </ResponsiveContainer>

      <div className="flex flex-wrap gap-x-4 gap-y-1 justify-center mt-1">
        <span className="flex items-center gap-1.5">
          <span className="h-0.5 w-4 rounded-full" style={{ background: color }} />
          <span className="font-mono text-[9px] tracking-wider uppercase text-muted-foreground">
            {TYPE_LABEL[type]}
          </span>
        </span>
        {goal.deadline && (
          <span className="flex items-center gap-1.5">
            <span className="h-0.5 w-4 rounded-full" style={{ background: PACE }} />
            <span className="font-mono text-[9px] tracking-wider uppercase text-muted-foreground">
              Pace to hit {fmtDate(+new Date(goal.deadline))}
            </span>
          </span>
        )}
      </div>
    </div>
  );
}

/* ---------- Habits: monthly contribution vs what's needed ---------- */

const monthLabel = (m: string) =>
  new Date(m + "-01T00:00:00").toLocaleDateString(undefined, { month: "short" });

function buildHabits(g: Goal) {
  const log = g.progressLog ?? {};
  const nowMonth = new Date().toISOString().slice(0, 7);
  // month → latest cumulative value in that month
  const byMonth = new Map<string, number>();
  for (const [d, v] of Object.entries(log).sort(([a], [b]) => a.localeCompare(b))) {
    byMonth.set(d.slice(0, 7), v);
  }
  byMonth.set(nowMonth, g.current ?? byMonth.get(nowMonth) ?? 0);

  const months = Array.from(byMonth.keys()).sort();
  const bars: { month: string; amount: number }[] = [];
  let prev = 0;
  for (const m of months) {
    const cur = byMonth.get(m) ?? prev;
    bars.push({ month: m, amount: Math.max(0, cur - prev) });
    prev = cur;
  }
  const recent = bars.slice(-6);

  // required per month from here to the deadline
  const target = g.target ?? 0;
  const current = g.current ?? 0;
  const remaining = Math.max(0, target - current);
  let required: number | null = null;
  if (g.deadline) {
    const now = new Date();
    const dl = new Date(g.deadline);
    const monthsLeft = Math.max(
      1,
      (dl.getFullYear() - now.getFullYear()) * 12 + (dl.getMonth() - now.getMonth()),
    );
    required = Math.round(remaining / monthsLeft);
  }

  const contribMonths = recent.filter((b) => b.amount > 0);
  const avg =
    contribMonths.length > 0
      ? Math.round(contribMonths.reduce((n, b) => n + b.amount, 0) / contribMonths.length)
      : 0;

  return { bars: recent, required, avg };
}

function HabitsTooltip({ active, payload, label, color }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-border bg-popover/95 px-3 py-2 shadow-xl">
      <div className="font-mono text-[10px] text-muted-foreground">{monthLabel(label)}</div>
      <div className="text-xs font-medium" style={{ color }}>
        {dollars(payload[0].value)}
      </div>
    </div>
  );
}

function Habits({ goal }: { goal: Goal }) {
  const type = typeOf(goal);
  const color = TYPE_COLOR[type];
  const { bars, required, avg } = useMemo(() => buildHabits(goal), [goal]);
  const isBudget = type === "budget";

  if (bars.length === 0) {
    return (
      <p className="text-sm text-muted-foreground text-center py-8">
        No monthly history yet — check in on this goal to build it.
      </p>
    );
  }

  // For a budget, "need" is the cap (stay under); for savings/debt it's the amount to put in.
  const needLine = isBudget ? goal.target ?? 0 : required;
  const onTrack =
    needLine == null
      ? null
      : isBudget
        ? avg <= needLine
        : avg >= needLine * 0.95;

  const maxV = Math.max(...bars.map((b) => b.amount), needLine ?? 0);
  const yMax = Math.ceil((maxV * 1.15) / 50) * 50 || 50;

  const meets = (amt: number) =>
    needLine == null ? true : isBudget ? amt <= needLine : amt >= needLine * 0.95;

  return (
    <div>
      {/* headline — current habit vs what's needed */}
      <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
        <div className="text-sm text-foreground">
          <span className="text-muted-foreground">
            {isBudget ? "Spending" : "Putting in"} lately:{" "}
          </span>
          <span className="font-semibold" style={{ color }}>
            {dollars(avg)}/mo
          </span>
        </div>
        {needLine != null && (
          <div className="flex items-center gap-2">
            <span className="font-mono text-[11px]" style={{ color: PACE }}>
              {isBudget ? "Cap" : "Need"} {dollars(needLine)}/mo
            </span>
            {onTrack != null && (
              <span
                className="font-mono text-[9px] tracking-wider uppercase px-1.5 py-0.5 rounded"
                style={{
                  color: onTrack ? TYPE_COLOR.savings : OVER,
                  background: `${onTrack ? TYPE_COLOR.savings : OVER}22`,
                }}
              >
                {onTrack ? "on track" : isBudget ? "over" : "behind"}
              </span>
            )}
          </div>
        )}
      </div>

      <ResponsiveContainer width="100%" height={190}>
        <BarChart data={bars} margin={{ top: 8, right: 8, bottom: 4, left: 4 }} barCategoryGap="22%">
          <XAxis
            dataKey="month"
            tickFormatter={monthLabel}
            tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 10 }}
            tickLine={false}
            axisLine={{ stroke: "hsl(var(--border))" }}
          />
          <YAxis
            domain={[0, yMax]}
            tickFormatter={(v) => dollars(v)}
            tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 10 }}
            tickLine={false}
            axisLine={false}
            width={54}
          />
          <Tooltip cursor={{ fill: "hsl(var(--foreground) / 0.05)" }} content={<HabitsTooltip color={color} />} />
          {needLine != null && (
            <ReferenceLine
              y={needLine}
              stroke={PACE}
              strokeDasharray="5 5"
              label={{
                value: `${isBudget ? "Cap" : "Need"} ${dollars(needLine)}`,
                position: "insideTopRight",
                fill: PACE,
                fontSize: 10,
              }}
            />
          )}
          <Bar dataKey="amount" radius={[4, 4, 0, 0]} isAnimationActive>
            {bars.map((b, i) => (
              <Cell key={i} fill={meets(b.amount) ? color : `${color}66`} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>

      <p className="font-mono text-[9px] tracking-wider text-muted-foreground/70 text-center mt-1">
        {isBudget
          ? "Bars are your monthly spend. The gold line is your cap."
          : "Bars are what you put in each month. The gold line is where it needs to be."}
      </p>
    </div>
  );
}

/* ---------- Stat tiles ---------- */

function StatTiles({ money }: { money: Goal[] }) {
  const sum = (t: FinancialType, pick: (g: Goal) => number) =>
    money.filter((g) => typeOf(g) === t).reduce((n, g) => n + pick(g), 0);

  const tiles: { label: string; value: string; color: string }[] = [];
  if (money.some((g) => typeOf(g) === "savings"))
    tiles.push({ label: "Saved", value: dollars(sum("savings", (g) => g.current ?? 0)), color: TYPE_COLOR.savings });
  if (money.some((g) => typeOf(g) === "debt"))
    tiles.push({
      label: "Debt left",
      value: dollars(sum("debt", (g) => Math.max(0, (g.target ?? 0) - (g.current ?? 0)))),
      color: TYPE_COLOR.debt,
    });
  if (money.some((g) => typeOf(g) === "budget"))
    tiles.push({
      label: "Budget used",
      value: `${dollars(sum("budget", (g) => g.current ?? 0))} / ${dollars(sum("budget", (g) => g.target ?? 0))}`,
      color: TYPE_COLOR.budget,
    });

  if (!tiles.length) return null;
  return (
    <div className="grid gap-2 mb-4" style={{ gridTemplateColumns: `repeat(${tiles.length}, minmax(0,1fr))` }}>
      {tiles.map((t) => (
        <div key={t.label} className="rounded-xl border border-white/10 bg-background/30 p-3 text-center">
          <div className="font-display text-xl tabular-nums" style={{ color: t.color }}>
            {t.value}
          </div>
          <div className="font-mono text-[9px] tracking-[0.15em] uppercase text-muted-foreground mt-0.5">
            {t.label}
          </div>
        </div>
      ))}
    </div>
  );
}

/* ---------- Main ---------- */

type View = "breakdown" | "trajectory" | "habits";

export function MoneyInsights({ goals }: { goals: Goal[] }) {
  const money = goals.filter((g) => g.category === "Money");
  const withData = money.filter((g) => (g.target ?? 0) > 0);
  const [view, setView] = useState<View>("breakdown");
  const [selId, setSelId] = useState<string | undefined>(undefined);

  if (money.length === 0) return null;

  const goal = withData.find((g) => g.id === selId) ?? withData[0];
  const pick = (id: string) => {
    setSelId(id);
    setView("trajectory");
  };
  const needsGoal = view === "trajectory" || view === "habits";

  return (
    <Card className="neon-panel float-card rounded-2xl p-4">
      <div className="flex items-center justify-between mb-3 gap-2">
        <div className="flex items-center gap-2">
          <span className="text-base">💰</span>
          <span className="font-display text-base text-foreground">Money objectives</span>
        </div>
        <div className="flex rounded-lg border border-border overflow-hidden">
          {(["breakdown", "trajectory", "habits"] as const).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => setView(v)}
              className={`px-2.5 py-1 text-xs font-medium capitalize transition-colors ${
                view === v ? "bg-gold/20 text-gold" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      <StatTiles money={money} />

      {/* shared goal selector for the per-goal views */}
      {needsGoal && withData.length > 1 && (
        <div className="flex gap-1.5 overflow-x-auto pb-2 mb-1">
          {withData.map((g) => {
            const active = g.id === goal?.id;
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => setSelId(g.id)}
                className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium border transition-colors ${
                  active ? "text-background border-transparent" : "border-border text-muted-foreground hover:text-foreground"
                }`}
                style={active ? { background: TYPE_COLOR[typeOf(g)] } : undefined}
              >
                {g.title}
              </button>
            );
          })}
        </div>
      )}

      {view === "breakdown" && <Breakdown money={money} onPick={pick} />}
      {needsGoal && !goal && (
        <p className="text-sm text-muted-foreground text-center py-8">
          Add a target to a money goal to see this.
        </p>
      )}
      {view === "trajectory" && goal && <Trajectory goal={goal} />}
      {view === "habits" && goal && <Habits goal={goal} />}
    </Card>
  );
}
