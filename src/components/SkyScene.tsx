import { useMemo } from "react";

/* ─────────────────────────────────────────────────────────
   SKY SCENE — a dark, tactical horizon that tracks the real
   hour: the orb (sun/moon) rises and sets, the sky shifts from
   ember dawn to deep night, neon ridge-lines mark the terrain,
   a comms tower blinks, and a faint HUD grid overlays the sky.
   One SVG, crisp at any width. Motion honors reduced-motion.
───────────────────────────────────────────────────────── */

export type Phase = "night" | "dawn" | "morning" | "midday" | "afternoon" | "dusk";

export function phaseOf(h: number): Phase {
  if (h < 5 || h >= 21) return "night";
  if (h < 7) return "dawn";
  if (h < 11) return "morning";
  if (h < 15) return "midday";
  if (h < 18) return "afternoon";
  return "dusk";
}

interface Pal {
  sky: [string, string, string];
  rFar: string;
  rMid: string;
  rNear: string;
  ridge: string; // neon ridge line
  accent: string; // beacons / grid tint
  orb: [string, string];
  orbGlow: string;
  stars: boolean;
}

const PH: Record<Phase, Pal> = {
  night: {
    sky: ["#04060a", "#070c14", "#0a111c"],
    rFar: "#0c1824", rMid: "#0a131d", rNear: "#060d14",
    ridge: "hsl(165 80% 45%)", accent: "hsl(185 85% 55%)",
    orb: ["#e6eef2", "#9fb6c2"], orbGlow: "rgba(120,200,220,0.38)", stars: true,
  },
  dawn: {
    sky: ["#070a11", "#15101f", "#301820"],
    rFar: "#1a141f", rMid: "#140f1a", rNear: "#0d0a12",
    ridge: "hsl(28 90% 55%)", accent: "hsl(35 90% 58%)",
    orb: ["#ffd9a0", "#ff9a4c"], orbGlow: "rgba(255,150,80,0.4)", stars: true,
  },
  morning: {
    sky: ["#07101a", "#0c1f28", "#123036"],
    rFar: "#103028", rMid: "#0c261f", rNear: "#081a16",
    ridge: "hsl(150 82% 48%)", accent: "hsl(150 82% 52%)",
    orb: ["#dfffe8", "#7fe0b0"], orbGlow: "rgba(90,220,150,0.4)", stars: false,
  },
  midday: {
    sky: ["#08141f", "#10262f", "#16343f"],
    rFar: "#12342c", rMid: "#0d2a22", rNear: "#091e18",
    ridge: "hsl(185 85% 52%)", accent: "hsl(185 85% 55%)",
    orb: ["#eafdff", "#8fe4f0"], orbGlow: "rgba(100,220,240,0.42)", stars: false,
  },
  afternoon: {
    sky: ["#0a1017", "#161f28", "#2a2230"],
    rFar: "#1c2a24", rMid: "#16221d", rNear: "#101913",
    ridge: "hsl(42 85% 55%)", accent: "hsl(42 85% 58%)",
    orb: ["#fff0cc", "#ffbf7a"], orbGlow: "rgba(255,185,110,0.4)", stars: false,
  },
  dusk: {
    sky: ["#05070c", "#190f18", "#3a1820"],
    rFar: "#241620", rMid: "#1a1018", rNear: "#100a10",
    ridge: "hsl(16 90% 55%)", accent: "hsl(20 90% 58%)",
    orb: ["#ffcf8a", "#ff6a3c"], orbGlow: "rgba(255,110,60,0.42)", stars: true,
  },
};

const GREETING: Record<Phase, string> = {
  night: "Good evening",
  dawn: "Good morning",
  morning: "Good morning",
  midday: "Good afternoon",
  afternoon: "Good afternoon",
  dusk: "Good evening",
};
export const greetingFor = (p: Phase) => GREETING[p];

const STARS = [
  [24, 26], [58, 18], [96, 34], [130, 22], [168, 40], [206, 16], [250, 30],
  [292, 20], [330, 42], [360, 26], [384, 48], [44, 54], [150, 60], [272, 52],
  [338, 64], [78, 72], [210, 70], [300, 78], [18, 44], [122, 86],
] as const;

// Ridge curves (shared by fill + neon stroke).
const FAR_TOP = "M0 150 Q 100 124 200 142 T 400 134";
const MID_TOP = "M0 170 Q 120 152 240 170 T 400 160";
const NEAR_TOP = "M0 198 Q 140 182 280 200 T 400 194";
const close = (top: string) => `${top} L400 240 L0 240 Z`;

// Beacon markers on the near ridge (x, height).
const BEACONS = [
  [52, 16],
  [168, 20],
  [250, 14],
] as const;

export function SkyScene({ phase, h }: { phase: Phase; h: number }) {
  const p = PH[phase];
  const night = phase === "night";

  let orbX: number, orbY: number;
  if (night) {
    const mh = h >= 21 ? h : h + 24;
    const t = Math.min(1, Math.max(0, (mh - 21) / 8));
    orbX = 70 + t * 290;
    orbY = 66 - Math.sin(t * Math.PI) * 32;
  } else {
    const t = Math.min(1, Math.max(0, (h - 6) / 12));
    orbX = 60 + t * 300;
    orbY = 74 - Math.sin(t * Math.PI) * 42;
  }
  const orbR = night ? 14 : 18;

  const stars = useMemo(
    () =>
      STARS.map(([x, y], i) => (
        <circle
          key={i}
          className="scene-twinkle"
          cx={x}
          cy={y}
          r={i % 5 === 0 ? 1.2 : 0.7}
          fill={p.accent}
          style={{ animationDelay: `${(i % 6) * 0.5}s`, opacity: 0.8 }}
        />
      )),
    [p.accent],
  );

  return (
    <svg
      viewBox="0 0 400 240"
      preserveAspectRatio="xMidYMid slice"
      className="absolute inset-0 h-full w-full"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="sc-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={p.sky[0]} />
          <stop offset="55%" stopColor={p.sky[1]} />
          <stop offset="100%" stopColor={p.sky[2]} />
        </linearGradient>
        <radialGradient id="sc-orb" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={p.orb[0]} />
          <stop offset="70%" stopColor={p.orb[1]} />
          <stop offset="100%" stopColor={p.orb[1]} stopOpacity="0.85" />
        </radialGradient>
        <radialGradient id="sc-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={p.orbGlow} />
          <stop offset="100%" stopColor={p.orbGlow} stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* sky */}
      <rect x="0" y="0" width="400" height="240" fill="url(#sc-sky)" />

      {/* HUD grid */}
      <g stroke={p.accent} strokeWidth="0.5" opacity="0.07">
        {[50, 100, 150, 200, 250, 300, 350].map((x) => (
          <line key={`v${x}`} x1={x} y1="0" x2={x} y2="240" />
        ))}
        {[40, 80, 120, 160].map((y) => (
          <line key={`h${y}`} x1="0" y1={y} x2="400" y2={y} />
        ))}
      </g>

      {/* stars */}
      {p.stars && stars}

      {/* orb with a faint reticle */}
      <circle cx={orbX} cy={orbY} r={orbR * 3.2} fill="url(#sc-glow)" className="scene-pulse" />
      <circle
        cx={orbX}
        cy={orbY}
        r={orbR + 6}
        fill="none"
        stroke={p.orb[1]}
        strokeWidth="0.6"
        strokeDasharray="2 4"
        opacity="0.5"
      />
      <circle cx={orbX} cy={orbY} r={orbR} fill="url(#sc-orb)" />
      {night && (
        <circle cx={orbX + orbR * 0.5} cy={orbY - orbR * 0.35} r={orbR * 0.82} fill={p.sky[0]} opacity="0.92" />
      )}

      {/* ridges (dark fills + neon edge lines) */}
      <path d={close(FAR_TOP)} fill={p.rFar} />
      <path d={FAR_TOP} fill="none" stroke={p.ridge} strokeWidth="1" opacity="0.3" />
      <path d={close(MID_TOP)} fill={p.rMid} />
      <path d={MID_TOP} fill="none" stroke={p.ridge} strokeWidth="1.2" opacity="0.5" />
      <path d={close(NEAR_TOP)} fill={p.rNear} />
      <path
        d={NEAR_TOP}
        fill="none"
        stroke={p.ridge}
        strokeWidth="1.6"
        opacity="0.85"
        style={{ filter: `drop-shadow(0 0 3px ${p.ridge})` }}
      />

      {/* comms tower with a blinking beacon */}
      <g stroke={p.ridge} strokeWidth="1" opacity="0.8" fill="none">
        <path d="M322 196 L330 150 L338 196" />
        <path d="M325 178 L335 178 M323 166 L337 166" />
      </g>
      <circle cx="330" cy="148" r="2.6" fill={p.accent} className="scene-window" />
      <circle cx="330" cy="148" r="6" fill={p.accent} opacity="0.2" className="scene-pulse" />

      {/* beacon markers on the near ridge */}
      {BEACONS.map(([x, hgt], i) => (
        <g key={i} className="scene-pulse" style={{ animationDelay: `${i * 0.7}s` }}>
          <line x1={x} y1="206" x2={x} y2={206 - hgt} stroke={p.accent} strokeWidth="1" opacity="0.5" />
          <circle cx={x} cy={206 - hgt} r="2.2" fill={p.accent} />
          <circle cx={x} cy={206 - hgt} r="5" fill={p.accent} opacity="0.22" />
        </g>
      ))}

      {/* scanning sweep line for a live HUD feel */}
      <line
        className="scene-sweep"
        x1="0"
        y1="0"
        x2="400"
        y2="0"
        stroke={p.accent}
        strokeWidth="1"
        opacity="0.12"
      />
    </svg>
  );
}
