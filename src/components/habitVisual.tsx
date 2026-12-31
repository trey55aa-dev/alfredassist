/* Shared habit visuals — a stable moody tint per habit, a streak→growth stage,
   and the little plant that grows and blooms. Used by the Habits page and the
   dashboard habit grid so both look identical. */

// A stable, earthy/moody hue per habit so each card has its own tint.
export function habitHue(seed: string): number {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) % 360;
  // steel, rust, forest, bronze, ocean, teal, brick — earthy, no purples/pastels
  return [210, 18, 150, 35, 200, 180, 6][h % 7];
}

// Streak → growth stage (0 seed … 4 bloom).
export function plantStage(streak: number): number {
  if (streak <= 0) return 0;
  if (streak < 3) return 1;
  if (streak < 7) return 2;
  if (streak < 21) return 3;
  return 4;
}

/** A little plant that grows with the streak and blooms in the habit's colour. */
export function HabitPlant({ stage, color, watered }: { stage: number; color: string; watered: boolean }) {
  const leaf = "#4f9a68";
  const stemTop = 30 - stage * 4; // taller as it grows
  return (
    <svg viewBox="0 0 48 44" className="h-12 w-12" aria-hidden="true">
      {/* pot */}
      <path d="M15 34 L33 34 L31 43 L17 43 Z" fill={watered ? "#7a5a40" : "#54432f"} />
      <rect x="13" y="31" width="22" height="4" rx="1.5" fill={watered ? "#8c6a48" : "#614c35"} />
      {/* soil */}
      <ellipse cx="24" cy="32" rx="9" ry="2" fill="#2f241a" />
      {stage === 0 ? (
        <circle cx="24" cy="30" r="2" fill={leaf} opacity="0.8" />
      ) : (
        <>
          {/* stem */}
          <path d={`M24 32 L24 ${stemTop}`} stroke={leaf} strokeWidth="2" strokeLinecap="round" />
          {/* leaves */}
          {stage >= 1 && (
            <>
              <path d={`M24 ${stemTop + 6} q -8 -2 -10 -8 q 7 -1 10 6`} fill={leaf} />
              <path d={`M24 ${stemTop + 10} q 8 -2 10 -8 q -7 -1 -10 6`} fill={leaf} opacity="0.9" />
            </>
          )}
          {/* bud / bloom */}
          {stage === 3 && <circle cx="24" cy={stemTop} r="3.5" fill={color} opacity="0.85" />}
          {stage >= 4 && (
            <g>
              {[0, 72, 144, 216, 288].map((a) => (
                <ellipse
                  key={a}
                  cx="24"
                  cy={stemTop - 4}
                  rx="2.4"
                  ry="4.2"
                  fill={color}
                  transform={`rotate(${a} 24 ${stemTop})`}
                />
              ))}
              <circle cx="24" cy={stemTop} r="2.4" fill="#f2d078" />
            </g>
          )}
        </>
      )}
    </svg>
  );
}
