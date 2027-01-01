import { useMemo } from "react";

/* ─────────────────────────────────────────────────────────
   SKY SCENE — an illustrated landscape that shifts with the
   real hour: sunrise → day → sunset → night. Deep, moody
   palette (navy / teal nights, forest hills, bronze blooms).
   Layered hills, a lake that catches the light, a cottage
   whose windows glow after dark, pines, and a row of flowers
   that "bloom" along the base. One SVG, crisp at any width.
   Motion honors prefers-reduced-motion (see .scene-* in CSS).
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
  aurora: string | null;
  hillA: string;
  hillB: string;
  hillC: string;
  lake: string;
  lakeHi: string;
  tree: string;
  house: string;
  roof: string;
  winLit: boolean;
  ground: string;
  blooms: [string, string, string, string];
  leaf: string;
  orb: [string, string]; // center → edge
  orbGlow: string;
  fullMoon: boolean;
}

/* Deep, masculine palette — jewel tones over navy/forest, no candy pastels. */
const PH: Record<Phase, Pal> = {
  night: {
    sky: ["#05060f", "#0a0d20", "#121a38"],
    aurora: "hsl(165 60% 40%)",
    hillA: "#17203c", hillB: "#101728", hillC: "#0a0f1e",
    lake: "#0b1226", lakeHi: "#2f4a84", tree: "#070c1a",
    house: "#161d32", roof: "#242c46", winLit: true, ground: "#070a16",
    blooms: ["#c98a2c", "#2a9d8f", "#b5543f", "#5a7fbe"], leaf: "#2f6a4a",
    orb: ["#eef2fa", "#b6c0d8"], orbGlow: "rgba(170,190,235,0.4)", fullMoon: true,
  },
  dawn: {
    sky: ["#0d1030", "#39294e", "#8a4a4e"],
    aurora: null,
    hillA: "#3a3352", hillB: "#282640", hillC: "#1b1a2e",
    lake: "#4a3a54", lakeHi: "#c87a54", tree: "#191830",
    house: "#241f38", roof: "#322640", winLit: true, ground: "#191530",
    blooms: ["#d49a46", "#b0657e", "#c07a44", "#6a6ab0"], leaf: "#3a5a52",
    orb: ["#ffe2b4", "#e0864c"], orbGlow: "rgba(230,140,80,0.4)", fullMoon: false,
  },
  morning: {
    sky: ["#123244", "#2a6276", "#6aa6b6"],
    aurora: null,
    hillA: "#2f6a50", hillB: "#235240", hillC: "#17382a",
    lake: "#2a6276", lakeHi: "#9fcfda", tree: "#123624",
    house: "#b6a688", roof: "#8a5236", winLit: false, ground: "#194030",
    blooms: ["#c98a2c", "#2f8a6a", "#b5543f", "#4a7fae"], leaf: "#2f7a52",
    orb: ["#fff2d6", "#f0c470"], orbGlow: "rgba(255,215,130,0.5)", fullMoon: false,
  },
  midday: {
    sky: ["#164058", "#2e7490", "#7ab6c6"],
    aurora: null,
    hillA: "#2f7456", hillB: "#246046", hillC: "#184030",
    lake: "#2e7490", lakeHi: "#a8dae4", tree: "#143624",
    house: "#c0b090", roof: "#9a5a3c", winLit: false, ground: "#1e4634",
    blooms: ["#cf902e", "#2f946e", "#c05a44", "#4a86b8"], leaf: "#2f8056",
    orb: ["#fffae8", "#ffd980"], orbGlow: "rgba(255,228,150,0.55)", fullMoon: false,
  },
  afternoon: {
    sky: ["#1a3a56", "#4a5676", "#a0684a"],
    aurora: null,
    hillA: "#2e6e52", hillB: "#235240", hillC: "#18382a",
    lake: "#5a6886", lakeHi: "#d8a470", tree: "#133624",
    house: "#bcab86", roof: "#9a5636", winLit: false, ground: "#1d4432",
    blooms: ["#cb8a2c", "#2f8a66", "#bc5a40", "#52709e"], leaf: "#2f7a52",
    orb: ["#fff0cc", "#e89450"], orbGlow: "rgba(240,160,90,0.5)", fullMoon: false,
  },
  dusk: {
    sky: ["#14163a", "#452a48", "#a0502e"],
    aurora: null,
    hillA: "#3a3356", hillB: "#282644", hillC: "#1b1a30",
    lake: "#5a3a48", lakeHi: "#c06a3a", tree: "#1a1830",
    house: "#2c2440", roof: "#6a3f38", winLit: true, ground: "#1a1530",
    blooms: ["#d49246", "#b0607a", "#c06a3c", "#6666a8"], leaf: "#3a5a4a",
    orb: ["#ffd8a4", "#e0602e"], orbGlow: "rgba(230,100,50,0.42)", fullMoon: false,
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

// Fixed star field (viewBox coords, sky region only).
const STARS = [
  [24, 26], [58, 18], [96, 34], [130, 22], [168, 40], [206, 16], [250, 30],
  [292, 20], [330, 42], [360, 26], [384, 48], [44, 54], [150, 60], [272, 52],
  [338, 64], [78, 72], [210, 70], [300, 78], [18, 44], [122, 86],
] as const;

// Flowers along the base: [x, stemHeight, bloom-color index, petal radius].
const FLOWERS = [
  [22, 46, 0, 5], [46, 32, 1, 4], [70, 50, 2, 4.5], [98, 36, 3, 4],
  [150, 30, 0, 4], [210, 34, 2, 4.5],
  [300, 38, 3, 4], [330, 50, 1, 5], [356, 34, 0, 4], [380, 44, 2, 4.5],
] as const;

/** A small five-petal bloom in the habit's colour. */
function Bloom({ x, y, r, color, leaf }: { x: number; y: number; r: number; color: string; leaf: string }) {
  return (
    <g>
      {[0, 72, 144, 216, 288].map((a) => (
        <ellipse
          key={a}
          cx={x}
          cy={y - r * 0.9}
          rx={r * 0.5}
          ry={r * 0.95}
          fill={color}
          transform={`rotate(${a} ${x} ${y})`}
        />
      ))}
      <circle cx={x} cy={y} r={r * 0.5} fill={leaf === "none" ? color : "#f2d58a"} />
    </g>
  );
}

export function SkyScene({ phase, h }: { phase: Phase; h: number }) {
  const p = PH[phase];
  const night = phase === "night";
  const showStars = night || phase === "dusk" || phase === "dawn";
  const showClouds = phase === "morning" || phase === "midday" || phase === "afternoon";

  // Orb arc across the sky. Sun: 6→18h. Moon: 21→5h. Kept in the upper band.
  let orbX: number, orbY: number;
  if (night) {
    const mh = h >= 21 ? h : h + 24;
    const t = Math.min(1, Math.max(0, (mh - 21) / 8));
    orbX = 70 + t * 290;
    orbY = 70 - Math.sin(t * Math.PI) * 34;
  } else {
    const t = Math.min(1, Math.max(0, (h - 6) / 12));
    orbX = 60 + t * 300;
    orbY = 78 - Math.sin(t * Math.PI) * 44;
  }
  const orbR = night ? 16 : 19;
  const reflectX = Math.min(250, Math.max(40, orbX));

  const stars = useMemo(
    () =>
      STARS.map(([x, y], i) => (
        <circle
          key={i}
          className="scene-twinkle"
          cx={x}
          cy={y}
          r={i % 4 === 0 ? 1.3 : 0.8}
          fill="#fdfcff"
          style={{ animationDelay: `${(i % 6) * 0.5}s`, opacity: night ? 0.9 : 0.5 }}
        />
      )),
    [night],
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
          <stop offset="65%" stopColor={p.orb[1]} />
          <stop offset="100%" stopColor={p.orb[1]} stopOpacity="0.85" />
        </radialGradient>
        <radialGradient id="sc-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={p.orbGlow} />
          <stop offset="100%" stopColor={p.orbGlow} stopOpacity="0" />
        </radialGradient>
        <linearGradient id="sc-lake" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={p.lakeHi} stopOpacity="0.55" />
          <stop offset="40%" stopColor={p.lake} />
          <stop offset="100%" stopColor={p.lake} />
        </linearGradient>
        {p.aurora && (
          <linearGradient id="sc-aurora" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={p.aurora} stopOpacity="0" />
            <stop offset="55%" stopColor={p.aurora} stopOpacity="0.22" />
            <stop offset="100%" stopColor={p.aurora} stopOpacity="0" />
          </linearGradient>
        )}
      </defs>

      {/* sky */}
      <rect x="0" y="0" width="400" height="240" fill="url(#sc-sky)" />

      {/* aurora band (night) */}
      {p.aurora && (
        <path
          className="scene-drift"
          d="M-40 96 Q 120 60 260 96 T 460 90 L460 150 Q 300 120 160 150 T -40 140 Z"
          fill="url(#sc-aurora)"
          opacity="0.9"
        />
      )}

      {/* stars */}
      {showStars && stars}

      {/* orb glow + body (parallax: far depth, drifts against the pointer) */}
      <g className="sc-orb">
        <circle cx={orbX} cy={orbY} r={orbR * 3.4} fill="url(#sc-glow)" className="scene-pulse" />
        <circle cx={orbX} cy={orbY} r={orbR} fill="url(#sc-orb)" />
        {p.fullMoon && (
          <g opacity="0.14" fill={p.orb[1]}>
            <circle cx={orbX - orbR * 0.3} cy={orbY - orbR * 0.2} r={orbR * 0.22} />
            <circle cx={orbX + orbR * 0.35} cy={orbY + orbR * 0.1} r={orbR * 0.16} />
            <circle cx={orbX + orbR * 0.05} cy={orbY + orbR * 0.4} r={orbR * 0.12} />
          </g>
        )}
      </g>

      {/* clouds */}
      {showClouds && (
        <g className="scene-drift" opacity="0.7">
          <g fill="#ffffff" opacity="0.4">
            <ellipse cx="90" cy="54" rx="26" ry="9" />
            <ellipse cx="110" cy="50" rx="18" ry="8" />
            <ellipse cx="250" cy="40" rx="30" ry="10" />
            <ellipse cx="274" cy="44" rx="18" ry="7" />
          </g>
        </g>
      )}

      {/* far hills */}
      <path d="M0 150 Q 100 120 200 140 T 400 132 L400 240 L0 240 Z" fill={p.hillA} />
      {/* lake nestled in the mid-ground */}
      <ellipse cx="150" cy="196" rx="120" ry="20" fill="url(#sc-lake)" />
      <ellipse cx={reflectX} cy="196" rx="10" ry="14" fill={p.orb[0]} opacity={night ? 0.35 : 0.5} className="scene-shimmer" />
      {/* mid hills */}
      <path d="M0 168 Q 120 150 240 168 T 400 160 L400 240 L0 240 Z" fill={p.hillB} />
      {/* near hill (front) */}
      <path d="M0 196 Q 140 182 280 198 T 400 194 L400 240 L0 240 Z" fill={p.hillC} />

      {/* pines + cottage (parallax: mid depth) */}
      <g className="sc-mid">
      {/* pines on the mid hill */}
      <g fill={p.tree}>
        {[70, 88, 104].map((x, i) => (
          <g key={i} transform={`translate(${x} ${166 - (i === 1 ? 6 : 0)})`}>
            <rect x="-1.2" y="8" width="2.4" height="6" fill={p.tree} />
            <path d="M0 -10 L7 10 L-7 10 Z" />
            <path d="M0 -4 L6 12 L-6 12 Z" />
          </g>
        ))}
      </g>

      {/* cottage on the right rise */}
      <g transform="translate(316 176)">
        <rect x="-16" y="0" width="32" height="20" rx="1.5" fill={p.house} />
        <path d="M-20 0 L0 -15 L20 0 Z" fill={p.roof} />
        <rect x="-4" y="8" width="8" height="12" rx="1" fill={p.roof} />
        <rect
          x="-13" y="4" width="7" height="7" rx="1"
          fill={p.winLit ? "#ffcf7a" : "#9fb8c4"}
          className={p.winLit ? "scene-window" : undefined}
        />
        <rect
          x="7" y="4" width="6" height="7" rx="1"
          fill={p.winLit ? "#ffcf7a" : "#9fb8c4"}
          className={p.winLit ? "scene-window" : undefined}
        />
        {p.winLit && <ellipse cx="0" cy="9" rx="30" ry="15" fill="#ffcf7a" opacity="0.18" />}
      </g>
      </g>

      {/* ground strip */}
      <rect x="0" y="224" width="400" height="16" fill={p.ground} />

      {/* foreground flowers that "bloom" along the base (parallax: near depth) */}
      <g strokeLinecap="round" className="sc-near">
        {FLOWERS.map(([x, hgt, c, r], i) => {
          const topY = 232 - hgt;
          return (
            <g key={i} className="scene-sway" style={{ transformOrigin: `${x}px 232px`, animationDelay: `${i * 0.5}s` }}>
              <line x1={x} y1="232" x2={x} y2={topY + r} stroke={p.leaf} strokeWidth="1.6" />
              {/* a leaf on the stem */}
              <path d={`M${x} ${topY + hgt * 0.5} q 7 -3 10 -9 q -8 0 -10 7`} fill={p.leaf} opacity="0.9" />
              <Bloom x={x} y={topY + r} r={r} color={p.blooms[c]} leaf={p.leaf} />
            </g>
          );
        })}
      </g>
    </svg>
  );
}
