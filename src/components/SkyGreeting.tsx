import { BackupRestore } from "@/components/BackupRestore";
import { SkyScene, phaseOf, greetingFor } from "@/components/SkyScene";

/* ─────────────────────────────────────────────────────────
   SKY GREETING — an illustrated day/night landscape behind a
   clean, modern greeting. The scene (sun/moon, sky, cottage
   lights, wildflowers) tracks the real hour; the header just
   says the time of day and your name.
───────────────────────────────────────────────────────── */

export function SkyGreeting({ now, userName }: { now: Date; userName: string }) {
  const h = now.getHours() + now.getMinutes() / 60;
  const phase = phaseOf(h);
  const greet = greetingFor(phase);

  return (
    <div className="space-y-1">
      <div className="relative overflow-hidden rounded-3xl border border-white/10 shadow-xl aspect-[16/10] sm:aspect-[2/1]">
        {/* Illustrated landscape */}
        <SkyScene phase={phase} h={h} />

        {/* Legibility scrim behind the text (top-left) */}
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              "linear-gradient(105deg, rgba(5,6,20,0.55) 0%, rgba(5,6,20,0.28) 38%, transparent 62%)",
          }}
        />

        {/* Content */}
        <div className="relative h-full flex flex-col justify-between p-5 sm:p-7">
          <div className="flex items-center gap-2">
            <span className="font-mono text-[10px] sm:text-[11px] tracking-[0.28em] uppercase text-white/85">
              {now.toLocaleDateString(undefined, { weekday: "long" })}
            </span>
            <span className="h-1 w-1 rounded-full bg-white/50" />
            <span className="font-mono text-[10px] sm:text-[11px] tracking-[0.18em] text-white/65">
              {now.toLocaleDateString(undefined, { month: "long", day: "numeric" })}
            </span>
          </div>

          <div>
            <h1 className="font-display text-4xl sm:text-5xl leading-[1.05] text-white drop-shadow-[0_2px_14px_rgba(0,0,0,0.55)]">
              {greet},
              <span className="block italic text-gradient-gold">{userName}.</span>
            </h1>
            <p className="font-mono text-[10px] sm:text-[11px] tracking-[0.16em] uppercase text-white/60 mt-2">
              {now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} · at your service
            </p>
          </div>
        </div>
      </div>

      <div className="divider-gold mt-5" />
      <div className="mt-4">
        <BackupRestore />
      </div>
    </div>
  );
}
