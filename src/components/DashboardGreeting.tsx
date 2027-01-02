import { phaseOf, greetingFor } from "@/components/SkyScene";

/* DashboardGreeting — a clean, premium text header (admin-dashboard style):
   "Good afternoon, <name>." over a date + status line. Replaces the
   illustrated banner on the dashboard; the glass stat row sits beneath it. */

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
  const greet = greetingFor(phaseOf(h));
  const dateStr = now.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });
  const remaining = Math.max(0, bloomTotal - bloomed);
  const status =
    bloomTotal === 0
      ? "Let's set today in motion."
      : remaining === 0
        ? "Everything's in bloom today — beautifully done."
        : `${remaining} ${remaining === 1 ? "thing" : "things"} left to bloom today.`;

  return (
    <header className="flex items-end justify-between gap-4 pt-1">
      <div className="min-w-0">
        <p className="flex items-center gap-2 font-mono text-[10px] tracking-[0.28em] uppercase text-gold/80 mb-2">
          <span className="h-1 w-1 rounded-full bg-gold inline-block" />
          {dateStr}
        </p>
        <h1 className="font-display text-3xl sm:text-4xl leading-[1.05] text-foreground">
          {greet},{" "}
          <span className="italic text-gradient-gold">{userName}.</span>
        </h1>
        <p className="text-sm text-muted-foreground mt-2">{status}</p>
      </div>
      <p className="hidden sm:block font-mono text-[10px] tracking-[0.16em] uppercase text-muted-foreground/50 shrink-0 pb-1">
        {now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} · at your service
      </p>
    </header>
  );
}
