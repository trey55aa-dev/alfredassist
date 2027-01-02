/* CheckBurst — a one-shot celebratory burst (ripple ring + radiating sparks)
   rendered over a habit's check control the moment it's completed. Purely
   decorative and pointer-transparent; honors reduced-motion via CSS. */

const SPARKS = Array.from({ length: 6 }, (_, i) => {
  const angle = (i / 6) * Math.PI * 2 - Math.PI / 2;
  const dist = 16;
  return {
    x: `${Math.round(Math.cos(angle) * dist)}px`,
    y: `${Math.round(Math.sin(angle) * dist)}px`,
  };
});

export function CheckBurst({ show, color }: { show: boolean; color?: string }) {
  if (!show) return null;
  const c = color ?? "hsl(var(--gold))";
  return (
    <span className="absolute inset-0 pointer-events-none" style={{ ["--burst-c" as string]: c }}>
      <span className="check-ripple" />
      {SPARKS.map((s, i) => (
        <span key={i} className="check-spark" style={{ ["--sx" as string]: s.x, ["--sy" as string]: s.y }} />
      ))}
    </span>
  );
}
