import { useEffect, useMemo, useRef, useState } from "react";
import { Check, Minus, Pencil, Plus, X } from "lucide-react";
import {
  addIntake,
  countOn,
  removeIntake,
  setGoal,
  setReward,
  useIntake,
  useIntakeGoals,
  useIntakeRewards,
  type IntakeKind,
  type IntakeReward,
} from "@/lib/intake";

/* ─────────────────────────────────────────────────────────
   INTAKE TRACKERS — water + protein shakes

   A real daily need, kept in one place. Tap the vessel to add a
   glass / a shake; it fills toward today's goal and resets with the
   day. Tactile like the wins jar — the liquid rises as you go.
───────────────────────────────────────────────────────── */

const PALETTE: Record<
  IntakeKind,
  { liquid: [string, string]; surface: string; glow: string; unit: string }
> = {
  water: {
    liquid: ["#5cc3f5", "#2b8fd6"],
    surface: "#a9ddf9",
    glow: "#4db6f0",
    unit: "glasses",
  },
  protein: {
    liquid: ["#d9b48a", "#a9764a"],
    surface: "#ecd3ad",
    glow: "#c79a63",
    unit: "shakes",
  },
};

/* ---- vessel shapes (viewBox 0 0 80 112) ---- */

function GlassShape() {
  return (
    <path
      d="M20 12 L60 12 L54 100 C54 103 52 104 49 104 L31 104 C28 104 26 103 26 100 Z"
      fill="none"
    />
  );
}
function glassClipPath() {
  return "M22 15 L58 15 L52.5 99 C52.5 101 51 101.5 49 101.5 L31 101.5 C29 101.5 27.5 101 27.5 99 Z";
}

function ShakerShape() {
  return (
    <>
      {/* cap */}
      <path d="M29 6 h22 a3 3 0 0 1 3 3 v7 h-28 v-7 a3 3 0 0 1 3 -3 z" fill="none" />
      {/* body */}
      <path
        d="M24 20 h32 a6 6 0 0 1 6 6 v66 a10 10 0 0 1 -10 10 h-24 a10 10 0 0 1 -10 -10 v-66 a6 6 0 0 1 6 -6 z"
        fill="none"
      />
    </>
  );
}
function shakerClipPath() {
  return "M26 23 h28 a5 5 0 0 1 5 5 v64 a8 8 0 0 1 -8 8 h-22 a8 8 0 0 1 -8 -8 v-64 a5 5 0 0 1 5 -5 z";
}

/** A seamless wavy surface: a filled body under an undulating top edge.
 *  Spans x −80…80 (double width) so a −40px loop repeats seamlessly. */
function wavePaths(baseY: number): { fill: string; top: string } {
  const A = 2.6; // amplitude
  const W = 20; // half-period
  let top = `M -80 ${baseY}`;
  let up = true;
  for (let x = -80; x < 80; x += W) {
    const cx = x + W / 2;
    const cy = up ? baseY - A : baseY + A;
    top += ` Q ${cx} ${cy} ${x + W} ${baseY}`;
    up = !up;
  }
  return { top, fill: `${top} L 80 ${baseY + 24} L -80 ${baseY + 24} Z` };
}

function Vessel({
  kind,
  count,
  goal,
  pouring = false,
}: {
  kind: IntakeKind;
  count: number;
  goal: number;
  pouring?: boolean;
}) {
  const pct = Math.min(1, goal > 0 ? count / goal : 0);
  const topY = kind === "water" ? 15 : 23;
  const bottomY = 101;
  const range = bottomY - topY;
  const translate = (1 - pct) * range; // push liquid down when not full
  const met = count >= goal && goal > 0;
  const p = PALETTE[kind];
  const clipId = `clip-${kind}`;
  const gradId = `grad-${kind}`;
  const wave = wavePaths(topY);
  const surfaceY = topY + translate; // absolute y of the liquid surface
  const isWater = kind === "water";

  return (
    <svg
      viewBox="0 0 80 112"
      className={`w-[72px] h-[100px] ${met ? "intake-glow" : ""}`}
      style={
        met
          ? ({ filter: `drop-shadow(0 0 10px ${p.glow}88)`, "--glow": `${p.glow}99` } as React.CSSProperties)
          : undefined
      }
    >
      <defs>
        <clipPath id={clipId}>
          <path d={kind === "water" ? glassClipPath() : shakerClipPath()} />
        </clipPath>
        <linearGradient id={gradId} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="112">
          <stop offset="0%" stopColor={p.liquid[0]} />
          <stop offset="100%" stopColor={p.liquid[1]} />
        </linearGradient>
      </defs>

      {/* empty vessel fill (faint) */}
      <g clipPath={`url(#${clipId})`}>
        <rect x="0" y="0" width="80" height="112" fill={p.liquid[1]} opacity="0.1" />
        {/* liquid — a full-height body translated down to reveal only pct */}
        <g
          style={{
            transform: `translateY(${translate}px)`,
            transition: "transform 0.5s cubic-bezier(.3,.8,.3,1)",
          }}
        >
          <rect x="0" y={topY + 1} width="80" height={range + 24} fill={`url(#${gradId})`} />
          {/* living surface — an undulating wave that drifts sideways */}
          <g className="intake-wave">
            <path d={wave.fill} fill={`url(#${gradId})`} />
            <path
              d={wave.top}
              fill="none"
              stroke={p.surface}
              strokeWidth="2"
              strokeLinecap="round"
              opacity="0.85"
            />
          </g>
          {/* rising bubbles (water only) */}
          {isWater && pct > 0.12 &&
            [
              { cx: 30, delay: 0, r: 1.8 },
              { cx: 45, delay: 900, r: 1.3 },
              { cx: 52, delay: 1700, r: 2.1 },
              { cx: 38, delay: 2500, r: 1.5 },
            ].map((b, i) => (
              <circle
                key={i}
                className="intake-bubble"
                cx={b.cx}
                cy={topY + 34}
                r={b.r}
                fill={p.surface}
                style={{ animationDelay: `${b.delay}ms` }}
              />
            ))}
          {/* ice cubes riding the surface (water only) */}
          {isWater && pct > 0.06 &&
            [
              { x: 30, y: topY + 3, s: 9, rot: -14 },
              { x: 44, y: topY + 8, s: 7, rot: 12 },
              { x: 36, y: topY + 11, s: 6, rot: 24 },
            ].map((c, i) => (
              <rect
                key={i}
                x={c.x}
                y={c.y}
                width={c.s}
                height={c.s}
                rx="1.6"
                transform={`rotate(${c.rot} ${c.x + c.s / 2} ${c.y + c.s / 2})`}
                fill="#eaf7ff"
                opacity="0.32"
                stroke="#ffffff"
                strokeOpacity="0.4"
                strokeWidth="0.6"
              />
            ))}
        </g>
      </g>

      {/* pour stream — a column of liquid falling in when you add one */}
      {pouring && (
        <g className="intake-pour" style={{ transformOrigin: `40px 0px` }}>
          <rect x="37" y="-2" width="6" height={Math.max(6, surfaceY)} rx="3" fill={`url(#${gradId})`} />
          <rect x="38.5" y="-2" width="1.6" height={Math.max(6, surfaceY)} fill="#ffffff" opacity="0.5" />
          <circle className="intake-splash" cx="40" cy={surfaceY} r="3" fill={p.surface} opacity="0.8" />
        </g>
      )}

      {/* glass highlights (two soft streaks) + a clean glass rim */}
      <g clipPath={`url(#${clipId})`}>
        <rect x="27" y="0" width="5" height="112" fill="#ffffff" opacity="0.16" />
        <rect x="47" y="0" width="2.5" height="112" fill="#ffffff" opacity="0.08" />
      </g>
      <g
        stroke={p.surface}
        strokeOpacity={met ? 0.85 : 0.5}
        strokeWidth="2"
        strokeLinejoin="round"
        strokeLinecap="round"
        style={met ? { filter: `drop-shadow(0 0 5px ${p.glow}55)` } : undefined}
      >
        {isWater ? <GlassShape /> : <ShakerShape />}
      </g>
    </svg>
  );
}

// Fixed burst geometry so particles fly outward evenly.
const BURST = Array.from({ length: 12 }, (_, i) => {
  const ang = (Math.PI * 2 * i) / 12 + (i % 2 ? 0.26 : 0);
  const dist = 40 + (i % 3) * 14;
  return { dx: Math.cos(ang) * dist, dy: Math.sin(ang) * dist - 8, big: i % 4 === 0 };
});

function IntakeCard({
  kind,
  title,
  emoji,
  count,
  goal,
  reward,
}: {
  kind: IntakeKind;
  title: string;
  emoji: string;
  count: number;
  goal: number;
  reward: IntakeReward;
}) {
  const p = PALETTE[kind];
  const met = count >= goal && goal > 0;

  const [celebrate, setCelebrate] = useState(false);
  const [pouring, setPouring] = useState(false);
  const prev = useRef(count);
  const pourPrev = useRef(count);
  const [editing, setEditing] = useState(false);
  const [msgDraft, setMsgDraft] = useState(reward.message);
  const [emojiDraft, setEmojiDraft] = useState(reward.emoji);

  // Fire a short pour animation whenever the count ticks up.
  useEffect(() => {
    if (count > pourPrev.current) {
      setPouring(true);
      const t = setTimeout(() => setPouring(false), 650);
      pourPrev.current = count;
      return () => clearTimeout(t);
    }
    pourPrev.current = count;
  }, [count]);

  // Fire a one-shot celebration when the count crosses up into the goal.
  useEffect(() => {
    if (goal > 0 && prev.current < goal && count >= goal) {
      setCelebrate(true);
      const t = setTimeout(() => setCelebrate(false), 1700);
      prev.current = count;
      return () => clearTimeout(t);
    }
    prev.current = count;
  }, [count, goal]);

  const startEdit = () => {
    setMsgDraft(reward.message);
    setEmojiDraft(reward.emoji);
    setEditing(true);
  };
  const saveEdit = () => {
    setReward(kind, { message: msgDraft, emoji: emojiDraft });
    setEditing(false);
  };

  const burst = useMemo(
    () =>
      BURST.map((b, i) => (
        <span
          key={i}
          className="intake-burst"
          style={
            {
              "--dx": `${b.dx}px`,
              "--dy": `${b.dy}px`,
              width: b.big ? 12 : 8,
              height: b.big ? 12 : 8,
              background: i % 3 === 0 ? p.surface : p.liquid[0],
              animationDelay: `${(i % 4) * 40}ms`,
            } as React.CSSProperties
          }
        />
      )),
    [p],
  );

  return (
    <div className="flex-1 rounded-2xl border border-white/10 bg-background/30 p-4 flex flex-col items-center">
      <div className="flex items-center gap-1.5 mb-1">
        <span className="text-sm">{emoji}</span>
        <span className="font-display text-base text-foreground">{title}</span>
      </div>

      {/* tap the vessel to add one */}
      <button
        type="button"
        onClick={() => addIntake(kind)}
        aria-label={`Add one ${title.toLowerCase()}`}
        className="relative my-1 rounded-xl px-2 py-1 transition-transform active:scale-95"
      >
        <Vessel kind={kind} count={count} goal={goal} pouring={pouring} />
        {celebrate && (
          <span className="pointer-events-none absolute inset-0" style={{ color: p.glow }}>
            <span className="intake-ring" />
            {burst}
          </span>
        )}
      </button>

      <div className="flex items-baseline gap-1">
        <span
          className="font-display text-2xl tabular-nums"
          style={{ color: met ? p.glow : "hsl(var(--foreground))" }}
        >
          {count}
        </span>
        <span className="font-mono text-[11px] text-muted-foreground">/ {goal}</span>
      </div>

      {/* status line — custom reward when the goal is met */}
      {met ? (
        <button
          type="button"
          onClick={startEdit}
          title="Customize this celebration"
          className={`${celebrate ? "intake-banner" : ""} group mt-0.5 inline-flex items-center gap-1 rounded-full px-2 py-0.5`}
          style={{ background: `${p.glow}22` }}
        >
          <span className="text-sm">{reward.emoji}</span>
          <span className="text-[11px] font-medium" style={{ color: p.glow }}>
            {reward.message}
          </span>
          <Pencil className="h-2.5 w-2.5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
        </button>
      ) : (
        <div className="font-mono text-[9px] tracking-[0.15em] uppercase text-muted-foreground/70">
          {p.unit}
        </div>
      )}

      {/* add / remove */}
      <div className="flex items-center gap-2 mt-3">
        <button
          type="button"
          onClick={() => removeIntake(kind)}
          disabled={count === 0}
          aria-label={`Remove one ${title.toLowerCase()}`}
          className="h-9 w-9 rounded-full border border-border flex items-center justify-center text-muted-foreground enabled:hover:text-foreground enabled:hover:border-foreground/40 disabled:opacity-30 transition-colors"
        >
          <Minus className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => addIntake(kind)}
          aria-label={`Add one ${title.toLowerCase()}`}
          className="h-9 px-4 rounded-full text-primary-foreground font-medium text-sm flex items-center gap-1 transition-transform active:scale-95"
          style={{ background: `linear-gradient(135deg, ${p.liquid[0]}, ${p.liquid[1]})` }}
        >
          <Plus className="h-4 w-4" /> {kind === "water" ? "Pour" : "Add"}
        </button>
      </div>

      {/* reward editor */}
      {editing ? (
        <div className="mt-3 w-full space-y-2 rounded-xl border border-border/60 bg-background/40 p-2">
          <div className="font-mono text-[9px] tracking-[0.15em] uppercase text-muted-foreground">
            When goal is reached
          </div>
          <div className="flex items-center gap-2">
            <input
              value={emojiDraft}
              onChange={(e) => setEmojiDraft(e.target.value)}
              aria-label="Celebration emoji"
              className="h-9 w-10 shrink-0 rounded-lg border border-border bg-background/60 text-center text-lg"
            />
            <input
              value={msgDraft}
              onChange={(e) => setMsgDraft(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") saveEdit(); if (e.key === "Escape") setEditing(false); }}
              maxLength={40}
              placeholder="Hydrated!"
              aria-label="Celebration message"
              autoFocus
              className="h-9 flex-1 min-w-0 rounded-lg border border-border bg-background/60 px-2 text-sm text-foreground focus:outline-none focus:border-foreground/40"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={saveEdit}
              className="flex-1 h-8 rounded-lg bg-gradient-gold text-primary-foreground text-xs font-medium flex items-center justify-center gap-1"
            >
              <Check className="h-3.5 w-3.5" /> Save
            </button>
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="h-8 w-9 rounded-lg border border-border text-muted-foreground flex items-center justify-center"
              aria-label="Cancel"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      ) : (
        <div className="flex items-center gap-3 mt-3">
          {/* goal stepper */}
          <div className="flex items-center gap-2 opacity-70">
            <span className="font-mono text-[9px] tracking-wider uppercase text-muted-foreground">Goal</span>
            <button
              type="button"
              onClick={() => setGoal(kind, goal - 1)}
              aria-label={`Lower ${title.toLowerCase()} goal`}
              className="h-5 w-5 rounded-md border border-border text-muted-foreground hover:text-foreground flex items-center justify-center"
            >
              <Minus className="h-3 w-3" />
            </button>
            <span className="font-mono text-[11px] text-foreground w-4 text-center tabular-nums">{goal}</span>
            <button
              type="button"
              onClick={() => setGoal(kind, goal + 1)}
              aria-label={`Raise ${title.toLowerCase()} goal`}
              className="h-5 w-5 rounded-md border border-border text-muted-foreground hover:text-foreground flex items-center justify-center"
            >
              <Plus className="h-3 w-3" />
            </button>
          </div>
          {/* customize reward */}
          <button
            type="button"
            onClick={startEdit}
            title="Customize the goal-reached celebration"
            aria-label={`Customize ${title.toLowerCase()} celebration`}
            className="flex items-center gap-1 font-mono text-[9px] tracking-wider uppercase text-muted-foreground/70 hover:text-foreground transition-colors"
          >
            <Pencil className="h-3 w-3" /> Reward
          </button>
        </div>
      )}
    </div>
  );
}

export function IntakeTrackers({ stacked = false }: { stacked?: boolean }) {
  const entries = useIntake();
  const goals = useIntakeGoals();
  const rewards = useIntakeRewards();
  const water = countOn(entries, "water");
  const protein = countOn(entries, "protein");

  return (
    <div
      className="rounded-2xl p-4 border h-full"
      style={{
        background: "linear-gradient(180deg, #0b0d10 0%, #06080b 100%)",
        borderColor: "hsl(210 25% 28% / 0.4)",
      }}
    >
      <div className="flex items-center gap-2 mb-3 px-1">
        <span
          className="h-2 w-2 rounded-full"
          style={{ background: "#5cc3f5", boxShadow: "0 0 8px #5cc3f5" }}
        />
        <span className="font-mono text-[10px] tracking-[0.25em] uppercase text-muted-foreground">
          Today's intake
        </span>
      </div>
      <div className={stacked ? "flex flex-col gap-3" : "flex gap-3"}>
        <IntakeCard kind="water" title="Water" emoji="💧" count={water} goal={goals.water} reward={rewards.water} />
        <IntakeCard kind="protein" title="Protein" emoji="🥤" count={protein} goal={goals.protein} reward={rewards.protein} />
      </div>
    </div>
  );
}
