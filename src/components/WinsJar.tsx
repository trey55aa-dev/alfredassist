import { useMemo, useState } from "react";
import { Sparkles, Plus } from "lucide-react";
import { addWin, removeWin, useWins, type Win } from "@/lib/wins";

/* Jar geometry (SVG user units). Tokens pile up inside the body, bottom-first. */
const VB_W = 240;
const VB_H = 300;
const BODY = { x: 40, y: 46, w: 160, h: 236, rx: 28 };
const PAD = 14;
const TOKEN = 20; // diameter
const ROW_STEP = TOKEN * 0.82; // vertical overlap for an organic pile
const INNER_X = BODY.x + PAD;
const INNER_W = BODY.w - PAD * 2;
const BOTTOM = BODY.y + BODY.h - PAD;
const TOP = BODY.y + PAD;
const PER_ROW = Math.max(1, Math.floor(INNER_W / TOKEN));
const MAX_ROWS = Math.max(1, Math.floor((BOTTOM - TOP) / ROW_STEP));
const MAX_VISIBLE = PER_ROW * MAX_ROWS;

/** Deterministic small jitter from a win id so tokens don't jump between renders. */
function jitter(id: string, salt: number, range: number): number {
  let h = salt;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) & 0xffff;
  return ((h % 1000) / 1000 - 0.5) * 2 * range;
}

interface PlacedToken {
  win: Win;
  cx: number;
  cy: number;
  rot: number;
}

function placeTokens(wins: Win[]): PlacedToken[] {
  // Show the most recent MAX_VISIBLE; oldest of those sits at the bottom.
  const visible = wins.slice(-MAX_VISIBLE);
  return visible.map((win, i) => {
    const row = Math.floor(i / PER_ROW);
    const col = i % PER_ROW;
    // Offset alternate rows half a token for a tighter, bead-like pack.
    const rowOffset = (row % 2) * (TOKEN / 2);
    const cx = INNER_X + col * TOKEN + TOKEN / 2 + rowOffset + jitter(win.id, 7, 2.5);
    const cy = BOTTOM - row * ROW_STEP - TOKEN / 2 + jitter(win.id, 13, 1.5);
    return { win, cx: Math.min(INNER_X + INNER_W - 4, cx), cy, rot: jitter(win.id, 3, 18) };
  });
}

export function WinsJar({ newestId }: { newestId?: string }) {
  const wins = useWins();
  const [draft, setDraft] = useState("");
  const [lastAdded, setLastAdded] = useState<string | undefined>(newestId);

  const placed = useMemo(() => placeTokens(wins), [wins]);
  const overflow = Math.max(0, wins.length - MAX_VISIBLE);
  const latest = wins[wins.length - 1];

  const submit = () => {
    const id = addWin(draft);
    if (id) {
      setLastAdded(id);
      setDraft("");
    }
  };

  return (
    <div className="neon-panel relative overflow-hidden rounded-3xl p-6 sm:p-7">
      <div className="relative flex items-start justify-between gap-4">
        <div>
          <p className="flex items-center gap-1.5 font-mono text-[10px] tracking-[0.3em] uppercase text-violet-300/70 mb-2">
            <Sparkles className="h-3 w-3" /> The Wins Jar
          </p>
          <h2 className="font-display text-2xl sm:text-3xl text-violet-50 leading-tight">
            {wins.length === 0 ? "Drop your first win" : "Look how far you've come"}
          </h2>
          <p className="text-sm text-violet-100/55 mt-1">
            {wins.length === 0
              ? "Every win — big or small — earns a glowing bead."
              : `${wins.length} win${wins.length === 1 ? "" : "s"} and counting${
                  latest ? ` · latest: “${latest.label}”` : ""
                }`}
          </p>
        </div>
      </div>

      {/* The jar */}
      <div className="relative mt-4 flex justify-center">
        <svg
          viewBox={`0 0 ${VB_W} ${VB_H}`}
          className="w-full max-w-[260px]"
          role="img"
          aria-label={`A jar holding ${wins.length} wins`}
        >
          <defs>
            <clipPath id="jar-body">
              <rect x={BODY.x} y={BODY.y} width={BODY.w} height={BODY.h} rx={BODY.rx} />
            </clipPath>
            <linearGradient id="jar-glass" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="hsl(275 50% 35% / 0.3)" />
              <stop offset="100%" stopColor="hsl(260 45% 18% / 0.25)" />
            </linearGradient>
            <filter id="win-glow" x="-60%" y="-60%" width="220%" height="220%">
              <feGaussianBlur stdDeviation="2.4" result="b" />
              <feMerge>
                <feMergeNode in="b" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* lid */}
          <rect x={64} y={16} width={112} height={24} rx={9} fill="hsl(275 45% 58%)" />
          <rect x={78} y={34} width={84} height={12} rx={4} fill="hsl(275 40% 48%)" />

          {/* glass body */}
          <rect
            x={BODY.x}
            y={BODY.y}
            width={BODY.w}
            height={BODY.h}
            rx={BODY.rx}
            fill="url(#jar-glass)"
            stroke="hsl(var(--neon))"
            strokeOpacity={0.6}
            strokeWidth={2.5}
            filter="url(#win-glow)"
          />

          {/* tokens, clipped inside the jar */}
          <g clipPath="url(#jar-body)">
            {placed.map(({ win, cx, cy, rot }) => {
              const isNew = win.id === lastAdded;
              return (
                <g
                  key={win.id}
                  transform={`rotate(${rot} ${cx} ${cy})`}
                  style={isNew ? { animation: "win-drop 0.6s cubic-bezier(0.34,1.56,0.64,1) both" } : undefined}
                  filter="url(#win-glow)"
                >
                  <title>{win.label}</title>
                  <circle cx={cx} cy={cy} r={TOKEN / 2 - 1} fill={win.color} />
                  <circle cx={cx - 3} cy={cy - 3} r={2.4} fill="hsl(0 0% 100% / 0.8)" />
                </g>
              );
            })}
          </g>

          {/* glass highlight sweep */}
          <rect x={BODY.x + 10} y={BODY.y + 8} width={9} height={BODY.h - 24} rx={5} fill="hsl(0 0% 100% / 0.14)" />
        </svg>
      </div>

      {overflow > 0 && (
        <p className="relative text-center font-mono text-[10px] tracking-[0.2em] uppercase text-violet-200/45 -mt-2 mb-1">
          + {overflow} more glowing below
        </p>
      )}

      {/* Add a win */}
      <div className="relative mt-3 flex items-center gap-2">
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") submit();
          }}
          maxLength={80}
          placeholder="What did you win today?"
          aria-label="Describe your win"
          className="flex-1 min-w-0 rounded-full border border-violet-400/25 bg-black/30 px-4 py-2.5 text-sm text-violet-50 placeholder:text-violet-200/35 outline-none transition focus:border-[hsl(var(--neon))] focus:bg-black/40"
        />
        <button
          type="button"
          onClick={submit}
          disabled={!draft.trim()}
          className="shrink-0 inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-sm font-medium text-violet-50 transition disabled:opacity-40"
          style={{ background: "linear-gradient(135deg, hsl(var(--neon)) 0%, hsl(var(--neon-2)) 100%)" }}
        >
          <Plus className="h-4 w-4" /> Add
        </button>
      </div>

      {/* Recent wins — tap to remove a mistake */}
      {wins.length > 0 && (
        <div className="relative mt-3 flex flex-wrap gap-1.5">
          {wins.slice(-4).reverse().map((w) => (
            <button
              key={w.id}
              type="button"
              onClick={() => removeWin(w.id)}
              title="Tap to remove this win"
              className="group inline-flex items-center gap-1.5 rounded-full border border-violet-400/15 bg-white/[0.04] px-2.5 py-1 text-[11px] text-violet-100/80 transition hover:bg-white/[0.08]"
            >
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: w.color, boxShadow: `0 0 6px ${w.color}` }} />
              <span className="max-w-[140px] truncate">{w.label}</span>
              <span className="text-violet-200/30 group-hover:text-violet-100/70">×</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
