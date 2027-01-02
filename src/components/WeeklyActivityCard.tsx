import { useMemo } from "react";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, Cell } from "recharts";
import { Activity } from "lucide-react";

/* WeeklyActivityCard — a glass chart card (admin-dashboard style): XP earned
   per day over the last 7 days ("momentum"), from the real XP log. One hue
   (magnitude), today highlighted. Captures all activity, not just habits. */

const ACCENT = "hsl(45 90% 58%)";
const DIM = "hsl(45 40% 34%)";

interface XpEntry {
  at: number;
  delta: number;
  kind: string;
}

function ymd(d: Date) {
  return d.toISOString().slice(0, 10);
}

export function WeeklyActivityCard({ xpLog }: { xpLog: XpEntry[] }) {
  const { data, total } = useMemo(() => {
    const byDate = new Map<string, number>();
    for (const e of xpLog) {
      if (e.delta <= 0) continue; // momentum = XP earned, not decay/penalties
      const key = ymd(new Date(e.at));
      byDate.set(key, (byDate.get(key) ?? 0) + e.delta);
    }
    const today = ymd(new Date());
    const out: { day: string; date: string; xp: number; isToday: boolean }[] = [];
    let total = 0;
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = ymd(d);
      const xp = byDate.get(key) ?? 0;
      total += xp;
      out.push({
        day: d.toLocaleDateString(undefined, { weekday: "short" }).slice(0, 2),
        date: key,
        xp,
        isToday: key === today,
      });
    }
    return { data: out, total };
  }, [xpLog]);

  const hasData = total > 0;

  return (
    <div className="glass-card rounded-2xl p-4 sm:p-5 h-full">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="h-8 w-8 rounded-xl flex items-center justify-center" style={{ background: `${ACCENT}1f`, border: `1px solid ${ACCENT}40` }}>
            <Activity className="h-4 w-4" style={{ color: ACCENT }} />
          </span>
          <div>
            <h3 className="font-display text-lg leading-tight text-foreground">This week</h3>
            <p className="font-mono text-[9px] tracking-[0.18em] uppercase text-muted-foreground">momentum</p>
          </div>
        </div>
        <div className="text-right">
          <div className="font-display text-2xl tabular-nums text-foreground leading-none">{total}</div>
          <div className="font-mono text-[9px] tracking-wider uppercase text-muted-foreground/60 mt-0.5">XP · 7 days</div>
        </div>
      </div>

      {!hasData ? (
        <p className="text-sm text-muted-foreground/60 py-8 text-center">Log a habit or goal to build momentum this week.</p>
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
                formatter={(v: number) => [`${v} XP`, ""]}
              />
              <Bar dataKey="xp" radius={[4, 4, 0, 0]} maxBarSize={30}>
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
