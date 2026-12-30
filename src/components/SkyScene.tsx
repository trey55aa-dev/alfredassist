import { useMemo } from "react";

/* ─────────────────────────────────────────────────────────
   SKY SCENE — an illustrated landscape that shifts with the
   real hour: sunrise → day → sunset → night. Layered hills, a
   lake that catches the light, a cottage whose windows glow
   after dark, pines, and neon wildflowers. Rendered as one
   SVG so it stays crisp at any width. Motion honors
   prefers-reduced-motion (see .scene-* in index.css).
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
  blooms: [string, string, string];
  orb: [string, string]; // center → edge
  orbGlow: string;
  haze: string;
}

const PH: Record<Phase, Pal> = {
  night: {
    sky: ["#070617", "#0d0b28", "#15113c"],
    hillA: "#211f44", hillB: "#17162f", hillC: "#0e0f24",
    lake: "#0f1030", lakeHi: "#39407a", tree: "#0b0f22",
    house: "#1a1630", roof: "#2a2040", winLit: true, ground: "#0b0a1c",
    blooms: ["#8a6cf0", "#d57ac8", "#5aa2f0"],
    orb: ["#fdfbf0", "#c9cbe6"], orbGlow: "rgba(210,218,255,0.45)",
    haze: "rgba(20,16,48,0.0)",
  },
  dawn: {
    sky: ["#191646", "#4a3360", "#a65a63"],
    hillA: "#5a4a70", hillB: "#3d3a5e", hillC: "#2a2b48",
    lake: "#6b4a60", lakeHi: "#e0a07a", tree: "#241f3e",
    house: "#2c2444", roof: "#3a2a44", winLit: true, ground: "#241e3a",
    blooms: ["#ff9ec4", "#c08af0", "#ffd27a"],
    orb: ["#ffe7b8", "#ff9d5c"], orbGlow: "rgba(255,150,90,0.4)",
    haze: "rgba(200,110,90,0.18)",
  },
  morning: {
    sky: ["#1d5c8a", "#4a93b8", "#a6dced"],
    hillA: "#4a9a74", hillB: "#368062", hillC: "#245440",
    lake: "#4f9ec4", lakeHi: "#bfeaf2", tree: "#1f4a34",
    house: "#d8c6a8", roof: "#b06a4a", winLit: false, ground: "#245038",
    blooms: ["#ff85b4", "#9b6cf0", "#ffcf6a"],
    orb: ["#fff6d8", "#ffd27a"], orbGlow: "rgba(255,220,130,0.5)",
    haze: "rgba(180,220,235,0.14)",
  },
  midday: {
    sky: ["#2472b0", "#59a6d6", "#bdeaf4"],
    hillA: "#55aa7e", hillB: "#3f8c68", hillC: "#2a6a4a",
    lake: "#5aaad8", lakeHi: "#d2f2fa", tree: "#215036",
    house: "#e2d2b4", roof: "#bd7250", winLit: false, ground: "#2a5c3e",
    blooms: ["#ff79ab", "#8f6cf0", "#ffc85e"],
    orb: ["#fffbe8", "#ffde8a"], orbGlow: "rgba(255,230,150,0.55)",
    haze: "rgba(190,230,244,0.12)",
  },
  afternoon: {
    sky: ["#2a5e8a", "#6a6e9a", "#d0a878"],
    hillA: "#4e9676", hillB: "#3a7a5a", hillC: "#285440",
    lake: "#7a86a0", lakeHi: "#e8c698", tree: "#1f4a34",
    house: "#ddc8a4", roof: "#b2683f", winLit: false, ground: "#255038",
    blooms: ["#ff8ab0", "#9b6cf0", "#ffc25e"],
    orb: ["#fff0cc", "#ffb063"], orbGlow: "rgba(255,180,100,0.5)",
    haze: "rgba(210,170,120,0.16)",
  },
  dusk: {
    sky: ["#231c4a", "#6e3a58", "#d2743f"],
    hillA: "#54466a", hillB: "#3d3a5c", hillC: "#2a2b46",
    lake: "#7a4a56", lakeHi: "#e89a5a", tree: "#231f3c",
    house: "#2e2642", roof: "#7a4a44", winLit: true, ground: "#241e38",
    blooms: ["#ff8ec0", "#b47af0", "#ffbe6a"],
    orb: ["#ffe3a8", "#ff8a4c"], orbGlow: "rgba(255,130,70,0.42)",
    haze: "rgba(210,110,60,0.2)",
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

// Foreground wildflowers (x along the base, height, bloom-color index).
const FLOWERS = [
  [26, 44, 0], [40, 30, 1], [60, 52, 2], [338, 40, 1], [356, 30, 0], [374, 48, 2],
] as const;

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
  const orbR = night ? 15 : 19;
  // Lake reflection sits under the orb when it's over the water.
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
      </defs>

      {/* sky */}
      <rect x="0" y="0" width="400" height="240" fill="url(#sc-sky)" />

      {/* stars */}
      {showStars && stars}

      {/* orb glow + body */}
      <circle cx={orbX} cy={orbY} r={orbR * 3.2} fill="url(#sc-glow)" className="scene-pulse" />
      <circle cx={orbX} cy={orbY} r={orbR} fill="url(#sc-orb)" />
      {night && (
        // moon crescent shadow
        <circle cx={orbX + orbR * 0.5} cy={orbY - orbR * 0.35} r={orbR * 0.82} fill={p.sky[0]} opacity="0.9" />
      )}

      {/* clouds */}
      {showClouds && (
        <g className="scene-drift" opacity="0.85">
          <g fill="#ffffff" opacity="0.5">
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
        {/* door */}
        <rect x="-4" y="8" width="8" height="12" rx="1" fill={p.roof} />
        {/* windows */}
        <rect
          x="-13" y="4" width="7" height="7" rx="1"
          fill={p.winLit ? "#ffd27a" : "#9fb8c4"}
          className={p.winLit ? "scene-window" : undefined}
        />
        <rect
          x="7" y="4" width="6" height="7" rx="1"
          fill={p.winLit ? "#ffd27a" : "#9fb8c4"}
          className={p.winLit ? "scene-window" : undefined}
        />
        {p.winLit && (
          <ellipse cx="0" cy="9" rx="30" ry="15" fill="#ffd27a" opacity="0.18" />
        )}
      </g>

      {/* ground strip */}
      <rect x="0" y="224" width="400" height="16" fill={p.ground} />

      {/* foreground wildflowers */}
      <g strokeLinecap="round">
        {FLOWERS.map(([x, hgt, c], i) => (
          <g key={i} className="scene-sway" style={{ transformOrigin: `${x}px 232px`, animationDelay: `${i * 0.6}s` }}>
            <line x1={x} y1="232" x2={x} y2={232 - hgt} stroke={p.hillC} strokeWidth="1.6" />
            <circle cx={x} cy={232 - hgt} r="4.5" fill={p.blooms[c]} />
            <circle cx={x} cy={232 - hgt} r="1.8" fill="#fff6d8" opacity="0.85" />
          </g>
        ))}
      </g>
    </svg>
  );
}
