import { useRef, type CSSProperties, type ReactNode } from "react";

/* ─────────────────────────────────────────────────────────
   TILT CARD — a light 2.5D effect: the card leans toward the
   pointer and lifts a little, giving depth without a 3D engine.
   Pointer-only (no jitter on touch), and fully disabled under
   prefers-reduced-motion.
───────────────────────────────────────────────────────── */

const reduceMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/** Reusable tilt behaviour for any element (e.g. an <li>). Returns a ref,
 *  pointer handlers and the base transform style to spread onto the element. */
export function useTilt<T extends HTMLElement>({ max = 8, scale = 1.02 } = {}) {
  const ref = useRef<T | null>(null);
  const raf = useRef<number | undefined>(undefined);

  const onPointerMove = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || reduceMotion()) return;
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    if (raf.current) cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(() => {
      el.style.setProperty("--rx", `${(-py * max).toFixed(2)}deg`);
      el.style.setProperty("--ry", `${(px * max).toFixed(2)}deg`);
      el.style.setProperty("--sc", String(scale));
      el.style.setProperty("--lift", "-4px");
    });
  };
  const onPointerLeave = () => {
    const el = ref.current;
    if (!el) return;
    if (raf.current) cancelAnimationFrame(raf.current);
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--ry", "0deg");
    el.style.setProperty("--sc", "1");
    el.style.setProperty("--lift", "0px");
  };

  const style: CSSProperties = {
    transform:
      "perspective(800px) translateY(var(--lift,0px)) rotateX(var(--rx,0deg)) rotateY(var(--ry,0deg)) scale(var(--sc,1))",
    transformStyle: "preserve-3d",
    transition: "transform 0.25s cubic-bezier(.2,.7,.3,1)",
    willChange: "transform",
  };

  return { ref, onPointerMove, onPointerLeave, style };
}

export function TiltCard({
  children,
  className,
  style,
  max = 8,
  scale = 1.02,
}: {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  max?: number; // max tilt in degrees
  scale?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const raf = useRef<number | undefined>(undefined);

  const onMove = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || reduceMotion()) return;
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5; // -0.5 … 0.5
    const py = (e.clientY - r.top) / r.height - 0.5;
    if (raf.current) cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(() => {
      el.style.setProperty("--rx", `${(-py * max).toFixed(2)}deg`);
      el.style.setProperty("--ry", `${(px * max).toFixed(2)}deg`);
      el.style.setProperty("--sc", String(scale));
      el.style.setProperty("--lift", "-4px");
    });
  };

  const reset = () => {
    const el = ref.current;
    if (!el) return;
    if (raf.current) cancelAnimationFrame(raf.current);
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--ry", "0deg");
    el.style.setProperty("--sc", "1");
    el.style.setProperty("--lift", "0px");
  };

  return (
    <div
      ref={ref}
      onPointerMove={onMove}
      onPointerLeave={reset}
      className={className}
      style={{
        transform:
          "perspective(800px) translateY(var(--lift,0px)) rotateX(var(--rx,0deg)) rotateY(var(--ry,0deg)) scale(var(--sc,1))",
        transformStyle: "preserve-3d",
        transition: "transform 0.25s cubic-bezier(.2,.7,.3,1)",
        willChange: "transform",
        ...style,
      }}
    >
      {children}
    </div>
  );
}
