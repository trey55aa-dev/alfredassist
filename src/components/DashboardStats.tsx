import { Sprout, Flame, Zap, Target, type LucideIcon } from "lucide-react";

/* DashboardStats — a premium glass stat-card row (admin-dashboard style):
   each card is a frosted glass tile with an icon chip, a big value, a label,
   and a short real sub-line; it lifts on hover. All values come from live
   state — no invented percentages. */

interface Stat {
  label: string;
  value: string;
  sub: string;
  icon: LucideIcon;
  accent: string; // hsl() color
  badge?: string;
}

function StatCard({ s }: { s: Stat }) {
  return (
    <div className="glass-card rounded-2xl p-4 sm:p-5 transition-transform duration-300 ease-out hover:-translate-y-1 motion-reduce:transition-none motion-reduce:hover:translate-y-0">
      <div className="flex items-center justify-between">
        <span
          className="h-9 w-9 rounded-xl flex items-center justify-center shrink-0"
          style={{ background: `${s.accent}1f`, border: `1px solid ${s.accent}40` }}
        >
          <s.icon className="h-4.5 w-4.5" style={{ color: s.accent }} />
        </span>
        {s.badge && (
          <span
            className="font-mono text-[10px] px-1.5 py-0.5 rounded-full"
            style={{ color: s.accent, background: `${s.accent}1a` }}
          >
            {s.badge}
          </span>
        )}
      </div>
      <div className="font-display text-2xl sm:text-3xl mt-3 leading-none tabular-nums text-foreground">
        {s.value}
      </div>
      <div className="font-mono text-[10px] tracking-[0.18em] uppercase text-muted-foreground mt-1.5">
        {s.label}
      </div>
      <div className="text-[11px] text-muted-foreground/60 mt-0.5 truncate">{s.sub}</div>
    </div>
  );
}

export function DashboardStats({
  done,
  total,
  streak,
  xpToday,
  goalsActive,
}: {
  done: number;
  total: number;
  streak: number;
  xpToday: number;
  goalsActive: number;
}) {
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;
  const stats: Stat[] = [
    {
      label: "Habits today",
      value: total > 0 ? `${done}/${total}` : "—",
      sub: total > 0 ? `${pct}% in bloom` : "add a habit to start",
      icon: Sprout,
      accent: "hsl(152 55% 52%)",
      badge: total > 0 ? `${pct}%` : undefined,
    },
    {
      label: "Day streak",
      value: `${streak}`,
      sub: streak > 0 ? "keep it lit" : "start today",
      icon: Flame,
      accent: "hsl(28 85% 58%)",
    },
    {
      label: "XP today",
      value: xpToday > 0 ? `+${xpToday}` : "0",
      sub: xpToday > 0 ? "earned today" : "log something to earn",
      icon: Zap,
      accent: "hsl(45 90% 58%)",
    },
    {
      label: "Active goals",
      value: `${goalsActive}`,
      sub: goalsActive > 0 ? "in motion" : "set a goal",
      icon: Target,
      accent: "hsl(205 80% 60%)",
    },
  ];

  return (
    <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      {stats.map((s) => (
        <StatCard key={s.label} s={s} />
      ))}
    </section>
  );
}
