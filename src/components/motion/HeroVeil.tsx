"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * Holds the hero copy over the field and retires it exactly as the field
 * lifts to daylight — the words dissolve upward while the orbit keeps
 * growing behind them, so the two acts overlap instead of cutting.
 *
 * Scroll progress is read from the enclosing section, matching AetherField's
 * own phase clock, and written straight to style on a rAF tick.
 */
export function HeroVeil({
  className = "",
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    const section = el?.closest("section");
    if (!el || !section) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let raf = 0;
    const apply = () => {
      raf = 0;
      const r = section.getBoundingClientRect();
      // same 80vh phase clock as AetherField
      const p = Math.min(Math.max(-r.top / (window.innerHeight * 0.8), 0), 1);
      // retire early: the copy starts leaving the moment the mark begins to
      // dissolve, so flying particles never cross live text
      const out = Math.min(Math.max((p - 0.08) / 0.22, 0), 1);
      el.style.opacity = `${1 - out}`;
      el.style.transform = `translate3d(0,${-out * 56}px,0)`;
      el.style.filter = out > 0.02 ? `blur(${out * 5}px)` : "none";
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(apply);
    };
    apply();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
