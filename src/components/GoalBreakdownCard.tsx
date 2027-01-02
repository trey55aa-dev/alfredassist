import { useMemo } from "react";
import { PieChart as PieIcon } from "lucide-react";
import type { Goal, GoalCategory } from "@/lib/goals";

/* GoalBreakdownCard — a glass breakdown card (admin-dashboard style): how your
   active goals split across focus areas, as labelled bars. Real counts only. */

const CAT_COLOR: Record<GoalCategory, string> = {
  Body: "hsl(172 60% 48%)",
  Career: "hsl(45 90% 58%)",
  Money: "hsl(152 55% 52%)",
  Skills: "hsl(205 80% 60%)",
  Life: "hsl(340 70% 66%)",
};

const ORDER: GoalCategory[] = ["Body", "Career", "Money", "Skills", "Life"];

export function GoalBreakdownCard({ goals }: { goals: Goal[] }) {
  const { rows, total } = useMemo(() => {
    const active = goals.filter((g) => !g.done);
    const counts = new Map<GoalCategory, number>();
    for (const g of active) {
      const c = (g.category as GoalCategory) ?? "Life";
      if (ORDER.includes(c)) counts.set(c, (counts.get(c) ?? 0) + 1);
    }
    const rows = ORDER.filter((c) => (counts.get(c) ?? 0) > 0).map((c) => ({
      cat: c,
      count: counts.get(c) ?? 0,
      color: CAT_COLOR[c],
    }));
    return { rows, total: active.length };
  }, [goals]);

  const max = rows.reduce((m, r) => Math.max(m, r.count), 1);

  return (
    <div className="glass-card rounded-2xl p-4 sm:p-5 h-full">
      <div className="flex items-center gap-2 mb-3">
        <span className="h-8 w-8 rounded-xl flex items-center justify-center" style={{ background: "hsl(var(--gold) / 0.12)", border: "1px solid hsl(var(--gold) / 0.3)" }}>
          <PieIcon className="h-4 w-4 text-gold" />
        </span>
        <div>
          <h3 className="font-display text-lg leading-tight text-foreground">Goals by focus</h3>
          <p className="font-mono text-[9px] tracking-[0.18em] uppercase text-muted-foreground">{total} in motion</p>
        </div>
      </div>

      {rows.length === 0 ? (
        <p className="text-sm text-muted-foreground/60 py-8 text-center">Set a goal to see your focus areas.</p>
      ) : (
        <div className="space-y-2.5 mt-1">
          {rows.map((r) => (
            <div key={r.cat} className="flex items-center gap-3">
              <span className="w-14 shrink-0 font-mono text-[10px] tracking-wider uppercase text-muted-foreground">{r.cat}</span>
              <div className="flex-1 h-2 rounded-full bg-background/50 overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-700"
                  style={{ width: `${Math.max(8, (r.count / max) * 100)}%`, background: r.color }}
                />
              </div>
              <span className="w-5 text-right font-mono text-xs tabular-nums" style={{ color: r.color }}>
                {r.count}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
