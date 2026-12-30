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

  // "The week in numbers" — total blocks, hours planned across the week, busiest day.
  const stats = useMemo(() => {
    const perDay = Array(7).fill(0);
    let totalMin = 0;
    for (const t of enabled) {
      const dur = endMinOf(t) - toMin(t.startTime);
      for (const c of COLS)
        if (appliesToDow(t, c.dow)) {
          totalMin += dur;
          perDay[c.dow] += dur;
        }
    }
    const busiestDow = perDay.indexOf(Math.max(...perDay));
    return {
      blocks: enabled.length,
      hours: totalMin / 60,
      busiestLabel: COLS.find((c) => c.dow === busiestDow)?.label ?? "—",
      busiestH: perDay[busiestDow] / 60,
    };
  }, [enabled]);

  const GREEN = "hsl(145 70% 52%)";

  return (
    <div
      className="rounded-2xl p-3 sm:p-4 border"
      style={{
        background: "linear-gradient(180deg, #080c0b 0%, #05080b 100%)",
        borderColor: "hsl(145 40% 30% / 0.35)",
        boxShadow: "0 0 40px -16px hsl(145 70% 45% / 0.25), inset 0 1px 0 rgba(255,255,255,0.03)",
      }}
    >
      <div className="flex items-center justify-between mb-3 px-1">
        <div className="flex items-center gap-2">
          <span
            className="h-2 w-2 rounded-full"
            style={{ background: GREEN, boxShadow: `0 0 8px ${GREEN}` }}
          />
          <span className="font-mono text-[10px] tracking-[0.25em] uppercase text-muted-foreground">
            Your week, time-blocked
          </span>
        </div>
        {anyBlocks && (
          <span className="font-mono text-[9px] tracking-wider" style={{ color: GREEN }}>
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
                      className="font-mono text-[10px] tracking-[0.12em] uppercase"
                      style={{ color: isToday ? GREEN : undefined }}
                    >
                      {c.label}
                    </div>
                    {isToday && (
                      <div
                        className="mx-auto mt-1 h-1 w-1 rounded-full"
                        style={{ background: GREEN, boxShadow: `0 0 6px ${GREEN}` }}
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
                    className="relative"
                    style={{
                      borderLeft: "1px solid hsl(145 30% 40% / 0.12)",
                      background: isToday ? "hsl(145 70% 50% / 0.06)" : undefined,
                    }}
                  >
                    {/* hour gridlines */}
                    {hours.map((h, i) => (
                      <div
                        key={h}
                        className="absolute left-0 right-0"
                        style={{ top: i * ROW_H, borderTop: "1px solid hsl(145 25% 45% / 0.08)" }}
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
                      // Is this block happening right now (today's column)?
                      const live =
                        isToday && nowMin >= toMin(t.startTime) && nowMin < endMinOf(t);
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
                            background: live
                              ? `color-mix(in srgb, ${col} 34%, #06080a)`
                              : `color-mix(in srgb, ${col} 15%, #06080a)`,
                            border: `1px solid color-mix(in srgb, ${col} ${live ? 95 : 60}%, transparent)`,
                            boxShadow: live
                              ? `0 0 16px -2px ${col}, 0 0 4px 0 ${col}, inset 0 0 12px -6px ${col}`
                              : `0 0 10px -5px ${col}, inset 0 0 10px -7px ${col}`,
                          }}
                        >
                          <div className="flex items-start gap-0.5 leading-tight">
                            {t.emoji && (
                              <span className="text-[9px] shrink-0">{t.emoji}</span>
                            )}
                            <span
                              className="text-[9px] font-semibold truncate"
                              style={{ color: `color-mix(in srgb, ${col} 25%, #ffffff)` }}
                            >
                              {t.title}
                            </span>
                          </div>
                          {tall && (
                            <div
                              className="font-mono text-[8px] mt-0.5"
                              style={{ color: `color-mix(in srgb, ${col} 55%, #ffffff)` }}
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

      {anyBlocks && (
        <div
          className="mt-3 pt-3 flex items-stretch justify-between gap-2"
          style={{ borderTop: "1px solid hsl(145 30% 40% / 0.15)" }}
        >
          <div className="flex items-center gap-1.5 pr-1">
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{ background: GREEN, boxShadow: `0 0 6px ${GREEN}` }}
            />
            <span className="font-mono text-[8px] tracking-[0.2em] uppercase text-muted-foreground/70">
              The week in numbers
            </span>
          </div>
          <div className="flex gap-4">
            {[
              { v: `${stats.blocks}`, l: "blocks" },
              { v: `${stats.hours % 1 === 0 ? stats.hours : stats.hours.toFixed(1)}h`, l: "planned" },
              { v: stats.busiestLabel, l: "busiest" },
            ].map((s) => (
              <div key={s.l} className="text-right leading-none">
                <div className="font-display text-sm tabular-nums" style={{ color: GREEN }}>
                  {s.v}
                </div>
                <div className="font-mono text-[7px] tracking-[0.15em] uppercase text-muted-foreground/60 mt-0.5">
                  {s.l}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <p className="font-mono text-[9px] tracking-wider text-muted-foreground/60 text-center mt-3">
        The gold line is right now. Tap any block to edit it.
      </p>
    </div>
  );
}
