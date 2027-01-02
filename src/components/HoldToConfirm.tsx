import { useCallback, useEffect, useRef, useState } from "react";

/* HoldToConfirm — a destructive action guarded by press-and-hold instead of a
   native confirm() dialog. You hold the button; a fill sweeps across; at the end
   it fires onConfirm. Releasing early cancels. Works with pointer and keyboard
   (hold Space/Enter). No dark pattern: it's clearly labelled and easy to abort. */

export function HoldToConfirm({
  onConfirm,
  children,
  holdingLabel = "Keep holding…",
  duration = 900,
  className = "",
  fillColor = "hsl(0 70% 55% / 0.9)",
}: {
  onConfirm: () => void;
  children: React.ReactNode;
  holdingLabel?: string;
  duration?: number;
  className?: string;
  fillColor?: string;
}) {
  const [progress, setProgress] = useState(0);
  const [holding, setHolding] = useState(false);
  const raf = useRef<number | null>(null);
  const startedAt = useRef(0);
  const fired = useRef(false);

  const stop = useCallback(() => {
    if (raf.current !== null) cancelAnimationFrame(raf.current);
    raf.current = null;
    setHolding(false);
    setProgress(0);
  }, []);

  const tick = useCallback(() => {
    const p = Math.min(1, (performance.now() - startedAt.current) / duration);
    setProgress(p);
    if (p >= 1) {
      if (!fired.current) {
        fired.current = true;
        stop();
        onConfirm();
      }
      return;
    }
    raf.current = requestAnimationFrame(tick);
  }, [duration, onConfirm, stop]);

  const start = useCallback(() => {
    if (holding || fired.current) return;
    fired.current = false;
    setHolding(true);
    startedAt.current = performance.now();
    raf.current = requestAnimationFrame(tick);
  }, [holding, tick]);

  useEffect(() => () => { if (raf.current !== null) cancelAnimationFrame(raf.current); }, []);

  return (
    <button
      type="button"
      onPointerDown={(e) => { e.preventDefault(); start(); }}
      onPointerUp={() => !fired.current && stop()}
      onPointerLeave={() => !fired.current && stop()}
      onPointerCancel={() => !fired.current && stop()}
      onKeyDown={(e) => { if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); start(); } }}
      onKeyUp={(e) => { if (e.key === " " || e.key === "Enter") { fired.current = false; stop(); } }}
      aria-label={typeof children === "string" ? `${children} (press and hold to confirm)` : "Press and hold to confirm"}
      title="Press and hold to confirm"
      className={`relative overflow-hidden select-none touch-none ${className}`}
    >
      <span
        aria-hidden
        className="absolute inset-y-0 left-0 hold-fill"
        style={{ width: `${progress * 100}%`, background: fillColor, opacity: holding ? 1 : 0 }}
      />
      <span className="relative z-10 inline-flex items-center justify-center gap-1.5">
        {holding ? holdingLabel : children}
      </span>
    </button>
  );
}
