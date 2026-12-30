import { useMemo } from "react";
import { BackupRestore } from "@/components/BackupRestore";

/* ─────────────────────────────────────────────────────────
   SKY GREETING — an animated sunrise→sunset sky behind the
   greeting. The gradient, the sun/moon's position on its arc,
   and the stars all track the real time of day, so the header
   feels like the actual hour you opened Alfred.
───────────────────────────────────────────────────────── */

type Phase = "night" | "dawn" | "morning" | "midday" | "afternoon" | "dusk";

function phaseOf(h: number): Phase {
  if (h < 5 || h >= 21) return "night";
  if (h < 7) return "dawn";
  if (h < 11) return "morning";
  if (h < 15) return "midday";
  if (h < 18) return "afternoon";
  return "dusk";
}

// Deep, text-friendly sky gradients (top → horizon).
const SKY: Record<Phase, string> = {
  night: "linear-gradient(180deg, #080816 0%, #10102e 55%, #181038 100%)",
  dawn: "linear-gradient(180deg, #171545 0%, #3a2a58 55%, #7a3f5e 100%)",
  morning: "linear-gradient(180deg, #123059 0%, #1d4d79 60%, #2b6f93 100%)",
  midday: "linear-gradient(180deg, #164777 0%, #2566a0 55%, #3a86b8 100%)",
  afternoon: "linear-gradient(180deg, #1d3d68 0%, #4a4578 55%, #8a566c 100%)",
  dusk: "linear-gradient(180deg, #221c48 0%, #6e3a52 50%, #c05d3c 100%)",
};

const GREETING_WORD: Record<Phase, string> = {
  night: "Burning the midnight oil",
  dawn: "An early start",
  morning: "Good morning",
  midday: "Good afternoon",
  afternoon: "Good afternoon",
  dusk: "Good evening",
};

// A fixed star field (percentages) — stable across renders so they don't jump.
const STARS = [
  [8, 22], [17, 12], [26, 30], [34, 16], [43, 26], [52, 10], [61, 22],
  [70, 14], [78, 30], [86, 18], [92, 34], [13, 40], [48, 40], [66, 38],
  [82, 44], [22, 48], [38, 52], [74, 50], [5, 34], [57, 46],
] as const;

export function SkyGreeting({ now, userName }: { now: Date; userName: string }) {
  const h = now.getHours() + now.getMinutes() / 60;
  const phase = phaseOf(h);
  const isNight = phase === "night";
  const showStars = isNight || phase === "dusk" || phase === "dawn";

  // Sun arc: 6am → 6pm, kept to the top-right band so it never crosses the
  // left-aligned greeting; it still rises (higher at noon) and tracks across.
  const sunP = Math.min(1, Math.max(0, (h - 6) / 12));
  const sunX = 56 + sunP * 34;
  const sunY = 26 - Math.sin(sunP * Math.PI) * 13;

  // Moon arc: 9pm → 5am, same top-right band.
  const moonH = h >= 21 ? h : h + 24;
  const moonP = Math.min(1, Math.max(0, (moonH - 21) / 8));
  const moonX = 58 + moonP * 30;
  const moonY = 24 - Math.sin(moonP * Math.PI) * 11;

  const starNodes = useMemo(
    () =>
      STARS.map(([x, y], i) => (
        <span
          key={i}
          className="sky-star"
          style={{
            left: `${x}%`,
            top: `${y}%`,
            animationDelay: `${(i % 7) * 0.4}s`,
            opacity: isNight ? 0.9 : 0.5,
          }}
        />
      )),
    [isNight],
  );

  return (
    <div className="space-y-1">
      <div className="relative overflow-hidden rounded-3xl border border-white/10 shadow-xl">
        {/* Sky layer */}
        <div
          className="absolute inset-0 transition-[background] duration-1000"
          style={{ background: SKY[phase] }}
        />

        {/* Stars */}
        {showStars && <div className="absolute inset-0 pointer-events-none">{starNodes}</div>}

        {/* Sun or moon */}
        {isNight ? (
          <div
            className="absolute pointer-events-none sky-bob"
            style={{ left: `${moonX}%`, top: `${moonY}%`, transform: "translate(-50%, -50%)" }}
          >
            <div
              className="h-12 w-12 rounded-full"
              style={{
                background: "radial-gradient(circle at 38% 38%, #fdfbf0, #d8d6e8 70%, #b9b7d6)",
                boxShadow: "0 0 30px 6px rgba(220,225,255,0.35)",
              }}
            />
          </div>
        ) : (
          <div
            className="absolute pointer-events-none sky-bob"
            style={{ left: `${sunX}%`, top: `${sunY}%`, transform: "translate(-50%, -50%)" }}
          >
            <div
              className="h-16 w-16 rounded-full sky-glow"
              style={{
                background:
                  phase === "dawn" || phase === "dusk"
                    ? "radial-gradient(circle at 50% 50%, #ffe7b0, #ff9d5c 60%, #ff7a3c)"
                    : "radial-gradient(circle at 50% 50%, #fff6d8, #ffd27a 60%, #ffb347)",
              }}
            />
          </div>
        )}

        {/* Horizon haze for depth */}
        <div
          className="absolute inset-x-0 bottom-0 h-1/2 pointer-events-none"
          style={{
            background:
              "linear-gradient(180deg, transparent, hsl(var(--background) / 0.35) 55%, hsl(var(--background) / 0.9))",
          }}
        />

        {/* Content */}
        <div className="relative px-5 pt-5 pb-6 sm:px-7 sm:pt-7">
          <div className="flex items-center gap-3 mb-4">
            <div className="h-11 w-11 rounded-2xl bg-gradient-gold flex flex-col items-center justify-center shadow-gold shrink-0">
              <span className="font-mono text-[7px] uppercase tracking-widest text-primary-foreground/80 leading-none">
                {now.toLocaleDateString(undefined, { month: "short" })}
              </span>
              <span className="font-display text-2xl text-primary-foreground leading-none font-bold">
                {now.getDate()}
              </span>
            </div>
            <div>
              <div className="font-mono text-[11px] tracking-[0.28em] uppercase text-white/85">
                {now.toLocaleDateString(undefined, { weekday: "long" })} ·{" "}
                {now.toLocaleDateString(undefined, { month: "long", day: "numeric" })}
              </div>
              <div className="font-mono text-[10px] tracking-[0.18em] text-white/55">
                {now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
              </div>
            </div>
          </div>

          <div className="font-mono text-[10px] tracking-[0.3em] uppercase text-white/70 mb-1">
            {GREETING_WORD[phase]}
          </div>
          <h1 className="font-display text-5xl sm:text-6xl leading-[1.05] text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.5)]">
            Welcome back,
            <span className="block italic text-gradient-gold">{userName}.</span>
          </h1>
          <p className="text-white/70 text-sm max-w-xl mt-2">
            At your service. The agenda is set, the timer primed, the journal open.
          </p>
        </div>
      </div>

      <div className="divider-gold mt-5" />
      <div className="mt-4">
        <BackupRestore />
      </div>
    </div>
  );
}
