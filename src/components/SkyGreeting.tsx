import { useRef } from "react";
import { Flame, Zap } from "lucide-react";
import { SkyScene, phaseOf, greetingFor } from "@/components/SkyScene";

/* ─────────────────────────────────────────────────────────
   SKY GREETING — a moody illustrated landscape behind a clean
   greeting. The scene (sun/moon, lake, cottage, flowers in
   bloom) tracks the real hour. Name-forward hero on the left;
   streak + XP in the top-right, like a planner banner.
───────────────────────────────────────────────────────── */

export function SkyGreeting({
  now,
  userName,
  streak = 0,
  xpToday = 0,
  bloomed = 0,
  bloomTotal = 0,
}: {
  now: Date;
  userName: string;
  streak?: number;
  xpToday?: number;
  bloomed?: number;
  bloomTotal?: number;
}) {
  const h = now.getHours() + now.getMinutes() / 60;
  const phase = phaseOf(h);
  const greet = greetingFor(phase);
  const dateStr = now.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });

  // Pointer-driven parallax — sets CSS vars the scene layers read (no re-render).
  const ref = useRef<HTMLDivElement>(null);
  const raf = useRef<number | undefined>(undefined);
  const onMove = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width - 0.5) * 2; // -1 … 1
    const y = ((e.clientY - r.top) / r.height - 0.5) * 2;
    if (raf.current) cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(() => {
      el.style.setProperty("--par-x", (x * 8).toFixed(2));
      el.style.setProperty("--par-y", (y * 8).toFixed(2));
    });
  };
  const resetParallax = () => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty("--par-x", "0");
    el.style.setProperty("--par-y", "0");
  };

  return (
    <div
      ref={ref}
      onPointerMove={onMove}
      onPointerLeave={resetParallax}
      className="relative overflow-hidden rounded-3xl border border-white/10 shadow-xl aspect-[16/11] sm:aspect-[21/9]"
    >
      {/* Illustrated landscape */}
      <SkyScene phase={phase} h={h} />

      {/* Legibility scrim behind the text (top-left + base) */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "linear-gradient(115deg, rgba(4,6,16,0.6) 0%, rgba(4,6,16,0.25) 42%, transparent 66%)",
        }}
      />

      {/* Content */}
      <div className="relative h-full flex flex-col justify-between p-5 sm:p-7">
        <div className="flex items-start justify-between gap-3">
          {/* hero */}
          <div className="min-w-0">
            <h1 className="font-display text-3xl sm:text-5xl leading-[1.04] text-white drop-shadow-[0_2px_14px_rgba(0,0,0,0.6)]">
              {greet},
              <span className="block italic text-gradient-gold">{userName}.</span>
            </h1>
            <p className="text-[11px] sm:text-sm text-white/70 mt-1.5">
              {dateStr}
              {bloomTotal > 0 && (
                <>
                  {" · "}
                  <span className="text-white/90">
                    {bloomed} of {bloomTotal} in bloom
                  </span>
                </>
              )}
            </p>
          </div>

          {/* streak + XP chips */}
          <div className="flex flex-col items-end gap-1.5 shrink-0">
            <span className="inline-flex items-center gap-1 rounded-full bg-black/35 backdrop-blur-sm border border-white/10 px-2.5 py-1">
              <Flame className="h-3.5 w-3.5 text-amber-400" />
              <span className="font-mono text-[11px] text-amber-100 tabular-nums">{streak}</span>
              <span className="font-mono text-[9px] text-white/50 uppercase tracking-wider">days</span>
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-black/35 backdrop-blur-sm border border-white/10 px-2.5 py-1">
              <Zap className="h-3.5 w-3.5 text-teal-300" />
              <span className="font-mono text-[11px] text-teal-100 tabular-nums">{xpToday}</span>
              <span className="font-mono text-[9px] text-white/50 uppercase tracking-wider">XP today</span>
            </span>
          </div>
        </div>

        <p className="font-mono text-[10px] sm:text-[11px] tracking-[0.16em] uppercase text-white/55">
          {now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} · at your service
        </p>
      </div>
    </div>
  );
}
