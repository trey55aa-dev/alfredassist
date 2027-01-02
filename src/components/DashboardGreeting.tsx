import { SkyScene, phaseOf, greetingFor } from "@/components/SkyScene";

/* DashboardGreeting — a clean, premium header (admin-dashboard style) with a
   *subtle* illustrated sky behind it: the scene tracks the real hour but sits
   faded under a strong scrim, so the "Good afternoon, <name>." text leads and
   Alfred's personality still shows through. */

export function DashboardGreeting({
  now,
  userName,
  bloomed = 0,
  bloomTotal = 0,
}: {
  now: Date;
  userName: string;
  bloomed?: number;
  bloomTotal?: number;
}) {
  const h = now.getHours() + now.getMinutes() / 60;
  const phase = phaseOf(h);
  const greet = greetingFor(phase);
  const dateStr = now.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });
  const remaining = Math.max(0, bloomTotal - bloomed);
  const status =
    bloomTotal === 0
      ? "Let's set today in motion."
      : remaining === 0
        ? "Everything's in bloom today — beautifully done."
        : `${remaining} ${remaining === 1 ? "thing" : "things"} left to bloom today.`;

  return (
    <div className="relative overflow-hidden rounded-3xl border border-white/10">
      {/* subtle illustrated sky */}
      <div className="absolute inset-0 opacity-45 pointer-events-none" aria-hidden>
        <SkyScene phase={phase} h={h} />
      </div>
      {/* scrim for legibility */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "linear-gradient(110deg, hsl(220 35% 6% / 0.92) 0%, hsl(220 35% 6% / 0.75) 45%, hsl(220 35% 6% / 0.55) 100%)",
        }}
      />

      <header className="relative flex items-end justify-between gap-4 p-5 sm:p-6">
        <div className="min-w-0">
          <p className="flex items-center gap-2 font-mono text-[10px] tracking-[0.28em] uppercase text-gold/80 mb-2">
            <span className="h-1 w-1 rounded-full bg-gold inline-block" />
            {dateStr}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl leading-[1.05] text-foreground">
            {greet}, <span className="italic text-gradient-gold">{userName}.</span>
          </h1>
          <p className="text-sm text-muted-foreground mt-2">{status}</p>
        </div>
        <p className="hidden sm:block font-mono text-[10px] tracking-[0.16em] uppercase text-muted-foreground/60 shrink-0 pb-1">
          {now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} · at your service
        </p>
      </header>
    </div>
  );
}
