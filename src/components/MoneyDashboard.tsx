import { useMemo } from "react";
import { PiggyBank, CreditCard, Wallet, ArrowUpRight, ArrowDownRight } from "lucide-react";
import type { FinancialType, Goal } from "@/lib/goals";

/* ─────────────────────────────────────────────────────────
   MONEY DASHBOARD — an in-depth, card-based view of your money
   objectives (inspired by a finance-dashboard reel): balance
   tiles with month-over-month trend, a card per objective, a
   "recent activity" ledger built from each goal's dated
   progress log, and an allocation donut. All from real data —
   no bank connection, no invented numbers.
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
const TYPE_ICON: Record<FinancialType, typeof PiggyBank> = {
  savings: PiggyBank,
  debt: CreditCard,
  budget: Wallet,
};
const verbOf = (t: FinancialType) => (t === "budget" ? "Spent" : t === "debt" ? "Paid" : "Saved");
const typeOf = (g: Goal): FinancialType => g.financialType ?? "savings";
const dollars = (n: number) => `$${Math.round(Math.abs(n)).toLocaleString()}`;

interface Txn {
  id: string;
  date: string;
  title: string;
  type: FinancialType;
  delta: number;
}

/** Day-over-day changes in each money goal's progressLog = a ledger of activity. */
function buildLedger(money: Goal[]): Txn[] {
  const txns: Txn[] = [];
  for (const g of money) {
    const log = g.progressLog;
    if (!log) continue;
    const dates = Object.keys(log).sort();
    for (let i = 1; i < dates.length; i++) {
      const delta = log[dates[i]] - log[dates[i - 1]];
      if (Math.abs(delta) < 0.005) continue;
      txns.push({ id: `${g.id}-${dates[i]}`, date: dates[i], title: g.title, type: typeOf(g), delta });
    }
  }
  return txns.sort((a, b) => (a.date < b.date ? 1 : -1));
}

/** A goal's `current` as of ~30 days ago (last log entry on/before the cutoff). */
function currentThen(g: Goal): number | null {
  const log = g.progressLog;
  if (!log) return null;
  const dates = Object.keys(log).sort();
  if (dates.length < 2) return null;
  const today = dates[dates.length - 1];
  const cutoff = new Date(today + "T00:00:00");
  cutoff.setDate(cutoff.getDate() - 30);
  const cutoffKey = cutoff.toISOString().slice(0, 10);
  let base = log[dates[0]];
  for (const d of dates) {
    if (d <= cutoffKey) base = log[d];
    else break;
  }
  return base;
}

/** 30-day trend of the amount a tile actually shows, with a good/bad verdict:
 *  saved up = good, debt-remaining down = good, budget-used down = good. */
function tileTrend(
  money: Goal[],
  type: FinancialType,
): { pct: number; good: boolean } | null {
  const goals = money.filter((g) => typeOf(g) === type && g.progressLog);
  if (goals.length === 0) return null;
  const valueOf = (g: Goal, cur: number) =>
    type === "debt" ? Math.max(0, (g.target ?? 0) - cur) : cur;
  let now = 0;
  let then = 0;
  let any = false;
  for (const g of goals) {
    const ct = currentThen(g);
    if (ct === null) continue;
    any = true;
    now += valueOf(g, g.current ?? 0);
    then += valueOf(g, ct);
  }
  if (!any || then === 0) return null;
  const pct = ((now - then) / Math.abs(then)) * 100;
  const good = type === "savings" ? pct >= 0 : pct <= 0;
  return { pct, good };
}

function fmtDate(iso: string) {
  return new Date(iso + "T00:00:00").toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

/* ---------- allocation donut ---------- */

function Donut({ slices }: { slices: { label: string; value: number; color: string }[] }) {
  const total = slices.reduce((n, s) => n + s.value, 0);
  const R = 42;
  const C = 2 * Math.PI * R;
  let offset = 0;
  return (
    <div className="flex items-center gap-4">
      <svg viewBox="0 0 110 110" className="h-28 w-28 shrink-0 -rotate-90">
        <circle cx="55" cy="55" r={R} fill="none" stroke="hsl(220 20% 20%)" strokeWidth="12" />
        {total > 0 &&
          slices.map((s) => {
            const frac = s.value / total;
            const len = frac * C;
            const el = (
              <circle
                key={s.label}
                cx="55"
                cy="55"
                r={R}
                fill="none"
                stroke={s.color}
                strokeWidth="12"
                strokeDasharray={`${len} ${C - len}`}
                strokeDashoffset={-offset}
                strokeLinecap="butt"
              />
            );
            offset += len;
            return el;
          })}
      </svg>
      <div className="space-y-1.5 min-w-0">
        {slices.map((s) => (
          <div key={s.label} className="flex items-center gap-2 text-sm">
            <span className="h-2.5 w-2.5 rounded-full shrink-0" style={{ background: s.color }} />
            <span className="text-muted-foreground truncate">{s.label}</span>
            <span className="ml-auto font-mono text-foreground tabular-nums">{dollars(s.value)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function MoneyDashboard({ goals }: { goals: Goal[] }) {
  const money = useMemo(() => goals.filter((g) => g.category === "Money"), [goals]);
  const ledger = useMemo(() => buildLedger(money).slice(0, 6), [money]);

  const { tiles, slices } = useMemo(() => {
    const sum = (t: FinancialType, pick: (g: Goal) => number) =>
      money.filter((g) => typeOf(g) === t).reduce((n, g) => n + pick(g), 0);
    const saved = sum("savings", (g) => g.current ?? 0);
    const debtLeft = sum("debt", (g) => Math.max(0, (g.target ?? 0) - (g.current ?? 0)));
    const budgetUsed = sum("budget", (g) => g.current ?? 0);

    const tiles: { label: string; value: number; color: string; type: FinancialType }[] = [];
    if (money.some((g) => typeOf(g) === "savings"))
      tiles.push({ label: "Total saved", value: saved, color: TYPE_COLOR.savings, type: "savings" });
    if (money.some((g) => typeOf(g) === "debt"))
      tiles.push({ label: "Debt remaining", value: debtLeft, color: TYPE_COLOR.debt, type: "debt" });
    if (money.some((g) => typeOf(g) === "budget"))
      tiles.push({ label: "Budget used", value: budgetUsed, color: TYPE_COLOR.budget, type: "budget" });

    const slices = [
      { label: "Saved", value: saved, color: TYPE_COLOR.savings },
      { label: "Spent", value: budgetUsed, color: TYPE_COLOR.budget },
      { label: "Debt left", value: debtLeft, color: TYPE_COLOR.debt },
    ].filter((s) => s.value > 0);

    return { tiles, slices };
  }, [money]);

  if (money.length === 0) return null;

  return (
    <div className="neon-panel rounded-2xl p-4 sm:p-5 space-y-5">
      <div className="flex items-center gap-2 px-1">
        <span className="h-2 w-2 rounded-full" style={{ background: "hsl(var(--gold))", boxShadow: "0 0 8px hsl(var(--gold))" }} />
        <span className="font-mono text-[10px] tracking-[0.25em] uppercase text-muted-foreground">
          Financial snapshot
        </span>
      </div>

      {/* balance tiles with month trend */}
      {tiles.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {tiles.map((t) => {
            const trend = tileTrend(money, t.type);
            const rising = (trend?.pct ?? 0) >= 0;
            return (
              <div key={t.label} className="rounded-xl border border-white/10 bg-background/40 p-3">
                <div className="font-mono text-[9px] tracking-wider uppercase text-muted-foreground/70">{t.label}</div>
                <div className="font-display text-xl sm:text-2xl mt-1 tabular-nums" style={{ color: t.color }}>
                  {dollars(t.value)}
                </div>
                {trend !== null && (
                  <div className={`flex items-center gap-0.5 mt-0.5 font-mono text-[10px] ${trend.good ? "text-emerald-400" : "text-rose-400"}`}>
                    {rising ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
                    {Math.abs(trend.pct).toFixed(1)}% <span className="text-muted-foreground/60">· 30d</span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* a card per money objective */}
      <div className="grid sm:grid-cols-2 gap-2.5">
        {money.map((g) => {
          const type = typeOf(g);
          const color = TYPE_COLOR[type];
          const Icon = TYPE_ICON[type];
          const cur = g.current ?? 0;
          const tgt = g.target ?? 0;
          const pct = tgt > 0 ? Math.min(100, Math.round((cur / tgt) * 100)) : 0;
          return (
            <div
              key={g.id}
              className="relative overflow-hidden rounded-2xl border p-4"
              style={{
                borderColor: `${color}55`,
                background: `linear-gradient(145deg, ${color}22, hsl(220 30% 8% / 0.6))`,
              }}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <Icon className="h-3.5 w-3.5" style={{ color }} />
                    <span className="font-mono text-[9px] tracking-wider uppercase" style={{ color }}>
                      {TYPE_LABEL[type]}
                    </span>
                  </div>
                  <div className="text-sm font-medium text-foreground/90 truncate mt-1">{g.title}</div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-display text-lg tabular-nums text-foreground">{dollars(cur)}</div>
                  {tgt > 0 && <div className="font-mono text-[9px] text-muted-foreground">of {dollars(tgt)}</div>}
                </div>
              </div>
              {tgt > 0 && (
                <div className="mt-3">
                  <div className="h-1.5 rounded-full bg-background/60 overflow-hidden">
                    <div className="h-full rounded-full transition-all duration-700" style={{ width: `${Math.max(3, pct)}%`, background: color }} />
                  </div>
                  <div className="font-mono text-[9px] text-muted-foreground mt-1">{pct}% {type === "debt" ? "paid off" : type === "budget" ? "used" : "saved"}</div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        {/* recent activity (ledger) */}
        <div>
          <div className="font-mono text-[10px] tracking-[0.2em] uppercase text-muted-foreground mb-2 px-1">
            Recent activity
          </div>
          {ledger.length === 0 ? (
            <p className="text-sm text-muted-foreground/60 px-1 py-4">
              Log progress on a money goal and it shows up here.
            </p>
          ) : (
            <ul className="space-y-1.5">
              {ledger.map((t) => {
                const color = TYPE_COLOR[t.type];
                const Icon = TYPE_ICON[t.type];
                const positive = t.delta > 0;
                return (
                  <li key={t.id} className="flex items-center gap-3 rounded-lg bg-background/30 px-2.5 py-2">
                    <span className="h-7 w-7 rounded-full flex items-center justify-center shrink-0" style={{ background: `${color}22` }}>
                      <Icon className="h-3.5 w-3.5" style={{ color }} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm text-foreground/90 truncate">{t.title}</div>
                      <div className="font-mono text-[9px] tracking-wider uppercase text-muted-foreground/60">
                        {verbOf(t.type)} · {fmtDate(t.date)}
                      </div>
                    </div>
                    <span className="font-mono text-sm tabular-nums shrink-0" style={{ color }}>
                      {positive ? "+" : "−"}{dollars(t.delta)}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* allocation donut */}
        {slices.length > 0 && (
          <div>
            <div className="font-mono text-[10px] tracking-[0.2em] uppercase text-muted-foreground mb-2 px-1">
              Where it stands
            </div>
            <div className="rounded-xl bg-background/30 p-4">
              <Donut slices={slices} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
