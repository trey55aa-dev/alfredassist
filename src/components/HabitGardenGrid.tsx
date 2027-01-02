import { useState } from "react";
import { Link } from "react-router-dom";
import { Check, Plus, ArrowRight } from "lucide-react";
import { Habit, HabitLog, currentStreakFor, isCompleteForPeriod } from "@/lib/habits";
import { habitHue, plantStage, HabitPlant } from "@/components/habitVisual";
import { TiltCard } from "@/components/TiltCard";
import { CheckBurst } from "@/components/CheckBurst";

/* ─────────────────────────────────────────────────────────
   HABIT GARDEN GRID — the dashboard's "Habits" panel, a grid
   of plant cards that grow with each streak. Mirrors the
   Habits page so the whole app reads as one garden.
───────────────────────────────────────────────────────── */

function HabitMini({
  habit,
  logs,
  onToggle,
}: {
  habit: Habit;
  logs: HabitLog[];
  onToggle: (h: Habit) => void;
}) {
  const done = isCompleteForPeriod(habit, logs);
  const streak = currentStreakFor(habit, logs);
  const hue = habitHue(habit.id || habit.title);
  const accent = `hsl(${hue} 58% 60%)`;
  const [burst, setBurst] = useState(false);

  const handleClick = () => {
    if (!done) {
      setBurst(false);
      requestAnimationFrame(() => setBurst(true));
      window.setTimeout(() => setBurst(false), 650);
    }
    onToggle(habit);
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-pressed={done}
      className="relative flex flex-col justify-between text-left rounded-2xl border p-3 min-h-[116px] w-full h-full transition-colors active:scale-[0.98]"
      style={{
        background: done
          ? `linear-gradient(160deg, hsl(${hue} 45% 13%), hsl(${hue} 40% 9%))`
          : `linear-gradient(160deg, hsl(${hue} 32% 11%), hsl(${hue} 28% 8%))`,
        borderColor: done ? `hsl(${hue} 60% 45% / 0.6)` : `hsl(${hue} 40% 30% / 0.45)`,
        boxShadow: done ? `0 0 20px -8px hsl(${hue} 70% 50% / 0.6)` : undefined,
      }}
    >
      <div className="flex items-start justify-between">
        <span className="relative shrink-0">
          <span
            className={`h-6 w-6 rounded-full border-2 flex items-center justify-center transition-all ${burst ? "check-pop" : ""}`}
            style={{ borderColor: accent, background: done ? accent : "transparent" }}
          >
            {done && <Check className="h-3.5 w-3.5 text-black/80" strokeWidth={3} />}
          </span>
          <CheckBurst show={burst} color={accent} />
        </span>
        {streak > 0 && (
          <span className="font-mono text-[10px] tabular-nums" style={{ color: accent }}>
            🔥 {streak}
          </span>
        )}
      </div>

      <div className="flex items-end justify-between gap-1 mt-1">
        <div className="min-w-0">
          <div className="text-sm font-medium text-foreground/90 truncate">{habit.title}</div>
          <div className="font-mono text-[9px] tracking-wider uppercase text-muted-foreground/70 mt-0.5">
            {streak > 0 ? `${streak}-day streak` : "start today"}
          </div>
        </div>
        <div className="shrink-0 -mb-1 -mr-1 pointer-events-none">
          <HabitPlant stage={plantStage(streak)} color={accent} watered={done} />
        </div>
      </div>
    </button>
  );
}

export function HabitGardenGrid({
  habits,
  logs,
  onToggle,
  done,
  total,
  max = 6,
}: {
  habits: Habit[];
  logs: HabitLog[];
  onToggle: (h: Habit) => void;
  done: number;
  total: number;
  max?: number;
}) {
  const shown = habits.slice(0, max);

  return (
    <div className="rounded-3xl border border-white/10 bg-background/30 p-4 sm:p-5 h-full">
      <div className="flex items-center justify-between mb-3 px-1">
        <div>
          <h2 className="font-display text-xl text-foreground leading-tight">Habits</h2>
          <p className="font-mono text-[10px] tracking-[0.2em] uppercase text-muted-foreground mt-0.5">
            {done} of {total} in bloom
          </p>
        </div>
        <Link
          to="/checklist"
          aria-label="Open all habits"
          className="h-8 w-8 rounded-full border border-border/60 flex items-center justify-center text-muted-foreground hover:text-foreground hover:border-foreground/40 transition-colors"
        >
          <Plus className="h-4 w-4" />
        </Link>
      </div>

      {shown.length === 0 ? (
        <p className="text-sm text-muted-foreground/70 px-1 py-6 text-center">
          No daily habits yet. Add one to start your garden.
        </p>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {shown.map((h) => (
            <TiltCard key={h.id}>
              <HabitMini habit={h} logs={logs} onToggle={onToggle} />
            </TiltCard>
          ))}
        </div>
      )}

      {habits.length > max && (
        <div className="mt-3 text-right">
          <Link
            to="/checklist"
            className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.22em] text-muted-foreground hover:text-foreground transition-colors"
          >
            +{habits.length - max} more · all habits <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      )}
    </div>
  );
}
