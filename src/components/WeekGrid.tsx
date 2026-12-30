import { useEffect, useMemo, useState } from "react";
import {
  isApplicableToDate,
  tocssColor,
  type RecurringTemplate,
} from "@/lib/recurring";

/* ─────────────────────────────────────────────────────────
   WEEK GRID — a time-blocked view of the week

   Renders recurring schedule blocks as glowing neon tiles on a
   Mon–Sun × hours canvas. This is the "planner look": you see the
   whole week at a glance, where you *should* be, and a live now-line
   so time stays concrete. Tap a block to edit it.
───────────────────────────────────────────────────────── */

const COLS: { dow: number; label: string }[] = [
  { dow: 1, label: "Mon" },
  { dow: 2, label: "Tue" },
  { dow: 3, label: "Wed" },
  { dow: 4, label: "Thu" },
  { dow: 5, label: "Fri" },
  { dow: 6, label: "Sat" },
  { dow: 0, label: "Sun" },
];

const ROW_H = 52; // px per hour
const GUTTER = 38; // px for the hour labels

const toMin = (hhmm: string): number => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};

const endMinOf = (t: RecurringTemplate): number => {
  const s = toMin(t.startTime);
  let e = toMin(t.endTime);
  if (e <= s) e = 24 * 60; // wraps past midnight → clamp to end of day
  return e;
};

/** Does a template land on a given day-of-week? (enabled blocks only) */
function appliesToDow(t: RecurringTemplate, dow: number): boolean {
  if (!t.enabled) return false;
  switch (t.recurrence) {
    case "daily":
      return true;
    case "weekdays":
      return dow >= 1 && dow <= 5;
    case "weekends":
      return dow === 0 || dow === 6;
    case "custom":
      return (t.days ?? []).includes(dow);
  }
}

function hourLabel(h: number): string {
  const hr = h % 24;
  const ampm = hr < 12 ? "a" : "p";
  const h12 = hr % 12 === 0 ? 12 : hr % 12;
  return `${h12}${ampm}`;
}

export function WeekGrid({
  templates,
  onEditBlock,
}: {
  templates: RecurringTemplate[];
  onEditBlock?: (t: RecurringTemplate) => void;
}) {
  // Live now-line: re-tick every minute.
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(id);
  }, []);

  const todayDow = now.getDay();

  // Time range: anchor to a 7a–10p day, expand to fit anything outside it.
  const { startMin, endMin } = useMemo(() => {
    let s = 7 * 60;
    let e = 22 * 60;
    for (const t of templates) {
      if (!t.enabled) continue;
      s = Math.min(s, Math.floor(toMin(t.startTime) / 60) * 60);
      e = Math.max(e, Math.ceil(endMinOf(t) / 60) * 60);
    }
    return { startMin: Math.max(0, s), endMin: Math.min(24 * 60, e) };
  }, [templates]);

  const hours: number[] = [];
  for (let m = startMin; m < endMin; m += 60) hours.push(m / 60);
  const bodyH = ((endMin - startMin) / 60) * ROW_H;

  const nowMin = now.getHours() * 60 + now.getMinutes();
  const nowInRange = nowMin >= startMin && nowMin <= endMin;
  const nowTop = ((nowMin - startMin) / 60) * ROW_H;

  const enabled = templates.filter((t) => t.enabled);
  const anyBlocks = enabled.length > 0;

  return (
    <div className="neon-panel rounded-2xl p-3 sm:p-4">
      <div className="flex items-center justify-between mb-3 px-1">
        <div className="flex items-center gap-2">
          <span
            className="h-2 w-2 rounded-full"
            style={{ background: "hsl(var(--neon))", boxShadow: "0 0 8px hsl(var(--neon))" }}
          />
          <span className="font-mono text-[10px] tracking-[0.25em] uppercase text-muted-foreground">
            Your week, time-blocked
          </span>
        </div>
        {anyBlocks && (
          <span className="font-mono text-[9px] tracking-wider text-muted-foreground/70">
            {enabled.length} block{enabled.length !== 1 ? "s" : ""}
          </span>
        )}
      </div>

      {!anyBlocks ? (
        <div className="py-10 text-center">
          <div className="text-3xl mb-2">🗓️</div>
          <p className="text-sm text-muted-foreground max-w-xs mx-auto">
            No blocks yet. Add a routine block below and it'll light up here across
            the week.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto -mx-1 px-1">
          <div style={{ minWidth: GUTTER + COLS.length * 46 }}>
            {/* Day header row */}
            <div
              className="grid"
              style={{ gridTemplateColumns: `${GUTTER}px repeat(${COLS.length}, 1fr)` }}
            >
              <div />
              {COLS.map((c) => {
                const isToday = c.dow === todayDow;
                return (
                  <div key={c.dow} className="text-center pb-2">
                    <div
                      className={`font-mono text-[10px] tracking-[0.12em] uppercase ${
                        isToday ? "text-[hsl(var(--neon))]" : "text-muted-foreground"
                      }`}
                    >
                      {c.label}
                    </div>
                    {isToday && (
                      <div
                        className="mx-auto mt-1 h-1 w-1 rounded-full"
                        style={{
                          background: "hsl(var(--neon))",
                          boxShadow: "0 0 6px hsl(var(--neon))",
                        }}
                      />
                    )}
                  </div>
                );
              })}
            </div>

            {/* Body: hour gutter + day columns */}
            <div
              className="grid relative"
              style={{
                gridTemplateColumns: `${GUTTER}px repeat(${COLS.length}, 1fr)`,
                height: bodyH,
              }}
            >
              {/* Hour labels + gridlines */}
              <div className="relative">
                {hours.map((h, i) => (
                  <div
                    key={h}
                    className="absolute left-0 right-1 font-mono text-[9px] text-muted-foreground/60 text-right pr-1"
                    style={{ top: i * ROW_H - 5 }}
                  >
                    {hourLabel(h)}
                  </div>
                ))}
              </div>

              {COLS.map((c) => {
                const isToday = c.dow === todayDow;
                const blocks = enabled
                  .filter((t) => appliesToDow(t, c.dow))
                  .sort((a, b) => toMin(a.startTime) - toMin(b.startTime));
                return (
                  <div
                    key={c.dow}
                    className="relative border-l border-border/30"
                    style={
                      isToday
                        ? { background: "hsl(var(--neon) / 0.05)" }
                        : undefined
                    }
                  >
                    {/* hour gridlines */}
                    {hours.map((h, i) => (
                      <div
                        key={h}
                        className="absolute left-0 right-0 border-t border-border/20"
                        style={{ top: i * ROW_H }}
                      />
                    ))}

                    {/* blocks */}
                    {blocks.map((t) => {
                      const top = ((toMin(t.startTime) - startMin) / 60) * ROW_H;
                      const h = Math.max(
                        16,
                        ((endMinOf(t) - toMin(t.startTime)) / 60) * ROW_H - 2,
                      );
                      const col = tocssColor(t.color);
                      const tall = h >= 34;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => onEditBlock?.(t)}
                          title={`${t.title} · ${t.startTime}–${t.endTime}`}
                          className="absolute left-0.5 right-0.5 rounded-md px-1 py-0.5 text-left overflow-hidden transition-transform active:scale-[0.97]"
                          style={{
                            top,
                            height: h,
                            background: `linear-gradient(150deg, ${col}, ${col})`,
                            opacity: 0.92,
                            border: `1px solid ${col}`,
                            boxShadow: `0 0 10px -2px ${col}, inset 0 1px 0 rgba(255,255,255,0.15)`,
                          }}
                        >
                          <div className="flex items-start gap-0.5 leading-tight">
                            {t.emoji && (
                              <span className="text-[9px] shrink-0">{t.emoji}</span>
                            )}
                            <span
                              className="text-[9px] font-medium text-white/95 truncate"
                              style={{ textShadow: "0 1px 2px rgba(0,0,0,0.5)" }}
                            >
                              {t.title}
                            </span>
                          </div>
                          {tall && (
                            <div
                              className="font-mono text-[8px] text-white/70 mt-0.5"
                              style={{ textShadow: "0 1px 2px rgba(0,0,0,0.5)" }}
                            >
                              {t.startTime}
                            </div>
                          )}
                        </button>
                      );
                    })}

                    {/* now-line on today's column */}
                    {isToday && nowInRange && (
                      <div
                        className="absolute left-0 right-0 z-10 pointer-events-none"
                        style={{ top: nowTop }}
                      >
                        <div
                          className="h-[2px] w-full"
                          style={{
                            background: "hsl(var(--gold))",
                            boxShadow: "0 0 8px hsl(var(--gold))",
                          }}
                        />
                        <div
                          className="absolute -left-[3px] -top-[3px] h-2 w-2 rounded-full"
                          style={{
                            background: "hsl(var(--gold))",
                            boxShadow: "0 0 6px hsl(var(--gold))",
                          }}
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <p className="font-mono text-[9px] tracking-wider text-muted-foreground/60 text-center mt-3">
        The gold line is right now. Tap any block to edit it.
      </p>
    </div>
  );
}
