import { useMemo } from "react";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, Cell } from "recharts";
import { Activity } from "lucide-react";
import type { Habit, HabitLog } from "@/lib/habits";

/* WeeklyActivityCard — a glass chart card (admin-dashboard style): habit
   completions per day over the last 7 days, from real logs. One hue
   (magnitude), today highlighted. */

const ACCENT = "hsl(172 60% 48%)";
const DIM = "hsl(172 30% 30%)";

function ymd(d: Date) {
  return d.toISOString().slice(0, 10);
}

export function WeeklyActivityCard({ habits, logs }: { habits: Habit[]; logs: HabitLog[] }) {
  const { data, total } = useMemo(() => {
    const byDate = new Map<string, number>();
    for (const l of logs) byDate.set(l.date, (byDate.get(l.date) ?? 0) + 1);
    const today = ymd(new Date());
    const out: { day: string; date: string; count: number; isToday: boolean }[] = [];
    let total = 0;
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = ymd(d);
      const count = byDate.get(key) ?? 0;
      total += count;
      out.push({
        day: d.toLocaleDateString(undefined, { weekday: "short" }).slice(0, 2),
        date: key,
        count,
        isToday: key === today,
      });
    }
    return { data: out, total };
  }, [logs]);

  return (
    <div className="glass-card rounded-2xl p-4 sm:p-5 h-full">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="h-8 w-8 rounded-xl flex items-center justify-center" style={{ background: `${ACCENT}1f`, border: `1px solid ${ACCENT}40` }}>
            <Activity className="h-4 w-4" style={{ color: ACCENT }} />
          </span>
          <div>
            <h3 className="font-display text-lg leading-tight text-foreground">This week</h3>
            <p className="font-mono text-[9px] tracking-[0.18em] uppercase text-muted-foreground">habit check-ins</p>
          </div>
        </div>
        <div className="text-right">
          <div className="font-display text-2xl tabular-nums text-foreground leading-none">{total}</div>
          <div className="font-mono text-[9px] tracking-wider uppercase text-muted-foreground/60 mt-0.5">in 7 days</div>
        </div>
      </div>

      {habits.length === 0 ? (
        <p className="text-sm text-muted-foreground/60 py-8 text-center">Add a habit to start tracking your week.</p>
      ) : (
        <div className="h-[150px] -mx-1">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 8, right: 4, left: 4, bottom: 0 }}>
              <XAxis
                dataKey="day"
                tickLine={false}
                axisLine={false}
                tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 10, fontFamily: "monospace" }}
                dy={4}
              />
              <Tooltip
                cursor={{ fill: "hsl(var(--muted) / 0.3)" }}
                contentStyle={{
                  background: "hsl(220 30% 10%)",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: 10,
                  fontSize: 12,
                }}
                labelStyle={{ color: "hsl(var(--muted-foreground))" }}
                formatter={(v: number) => [`${v} check-in${v === 1 ? "" : "s"}`, ""]}
              />
              <Bar dataKey="count" radius={[4, 4, 0, 0]} maxBarSize={30}>
                {data.map((d) => (
                  <Cell key={d.date} fill={d.isToday ? ACCENT : DIM} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
