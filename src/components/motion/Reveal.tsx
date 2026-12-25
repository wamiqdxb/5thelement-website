"use client";

import { useEffect, useRef } from "react";
import type { CSSProperties, ReactNode } from "react";

/**
 * In-view reveal — CSS transitions driven by ONE shared IntersectionObserver
 * (globals.css `.reveal` / `.reveal-tilt`). CSS-first per
 * docs/animation-guidelines.md; ~50 instances share a single observer.
 * `tilt` lands reel tiles from a rotation; `restTilt` keeps a resting angle.
 */

let sharedObserver: IntersectionObserver | undefined;

function observe(el: Element): () => void {
  sharedObserver ??= new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-revealed");
          sharedObserver?.unobserve(entry.target);
        }
      }
    },
    { threshold: 0.15 },
  );
  sharedObserver.observe(el);
  return () => sharedObserver?.unobserve(el);
}

export function Reveal({
  children,
  delay = 0,
  tilt,
  restTilt,
  className = "",
}: {
  children: ReactNode;
  delay?: number;
  tilt?: number;
  restTilt?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.classList.add("is-revealed");
      return;
    }
    return observe(el);
  }, []);

  const style: CSSProperties = {};
  if (delay) style.transitionDelay = `${delay}s`;
  if (tilt !== undefined) {
    style["--tilt" as never] = `${tilt}deg` as never;
    style["--tilt-rest" as never] = `${restTilt ?? 0}deg` as never;
  }

  return (
    <div
      ref={ref}
      className={`${tilt !== undefined ? "reveal-tilt" : "reveal"} ${className}`}
      style={style}
    >
      {children}
    </div>
  );
}
