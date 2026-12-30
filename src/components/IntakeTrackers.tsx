import { Minus, Plus } from "lucide-react";
import {
  addIntake,
  countOn,
  removeIntake,
  setGoal,
  useIntake,
  useIntakeGoals,
  type IntakeKind,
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

function Vessel({
  kind,
  count,
  goal,
}: {
  kind: IntakeKind;
  count: number;
  goal: number;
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

  return (
    <svg
      viewBox="0 0 80 112"
      className="w-[72px] h-[100px]"
      style={met ? { filter: `drop-shadow(0 0 10px ${p.glow}88)` } : undefined}
    >
      <defs>
        <clipPath id={clipId}>
          <path d={kind === "water" ? glassClipPath() : shakerClipPath()} />
        </clipPath>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={p.liquid[0]} />
          <stop offset="100%" stopColor={p.liquid[1]} />
        </linearGradient>
      </defs>

      {/* empty vessel fill (faint) */}
      <g clipPath={`url(#${clipId})`}>
        <rect x="0" y="0" width="80" height="112" fill={p.liquid[1]} opacity="0.1" />
        {/* liquid — a full-height rect translated down to reveal only pct */}
        <g
          style={{
            transform: `translateY(${translate}px)`,
            transition: "transform 0.5s cubic-bezier(.3,.8,.3,1)",
          }}
        >
          <rect x="0" y={topY} width="80" height={range + 12} fill={`url(#${gradId})`} />
          {/* surface highlight */}
          <rect x="0" y={topY} width="80" height="3" fill={p.surface} opacity="0.9" />
        </g>
      </g>

      {/* vessel outline on top */}
      <g
        stroke="hsl(var(--neon) / 0.55)"
        strokeWidth="2.2"
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        {kind === "water" ? <GlassShape /> : <ShakerShape />}
      </g>
    </svg>
  );
}

function IntakeCard({
  kind,
  title,
  emoji,
  count,
  goal,
}: {
  kind: IntakeKind;
  title: string;
  emoji: string;
  count: number;
  goal: number;
}) {
  const p = PALETTE[kind];
  const met = count >= goal && goal > 0;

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
        <Vessel kind={kind} count={count} goal={goal} />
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
      <div className="font-mono text-[9px] tracking-[0.15em] uppercase text-muted-foreground/70">
        {met ? "goal reached" : `${p.unit}`}
      </div>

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
          <Plus className="h-4 w-4" /> Add
        </button>
      </div>

      {/* goal stepper */}
      <div className="flex items-center gap-2 mt-3 opacity-70">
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
    </div>
  );
}

export function IntakeTrackers() {
  const entries = useIntake();
  const goals = useIntakeGoals();
  const water = countOn(entries, "water");
  const protein = countOn(entries, "protein");

  return (
    <div className="neon-panel rounded-2xl p-4">
      <div className="flex items-center gap-2 mb-3 px-1">
        <span
          className="h-2 w-2 rounded-full"
          style={{ background: "hsl(var(--neon))", boxShadow: "0 0 8px hsl(var(--neon))" }}
        />
        <span className="font-mono text-[10px] tracking-[0.25em] uppercase text-muted-foreground">
          Today's intake
        </span>
      </div>
      <div className="flex gap-3">
        <IntakeCard kind="water" title="Water" emoji="💧" count={water} goal={goals.water} />
        <IntakeCard kind="protein" title="Protein" emoji="🥤" count={protein} goal={goals.protein} />
      </div>
    </div>
  );
}
