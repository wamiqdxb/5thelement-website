"use client";

import { useEffect, useId, useRef } from "react";

/**
 * The connected-system light path: one continuous line drawn with scroll
 * progress through its parent section. Discovery gathers on it, Engagement
 * branches, Conversion converges. SVG stroke-dashoffset + rAF; decorative.
 */
export function SystemPath() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const pathRef = useRef<SVGPathElement>(null);
  const gradientId = useId();

  useEffect(() => {
    const wrap = wrapRef.current;
    const path = pathRef.current;
    if (!wrap || !path) return;

    const len = path.getTotalLength();
    path.style.strokeDasharray = `${len}`;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      path.style.strokeDashoffset = "0";
      return;
    }
    path.style.strokeDashoffset = `${len}`;

    const section = wrap.closest("section");
    if (!section) return;

    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = section.getBoundingClientRect();
        const total = r.height - window.innerHeight * 0.5;
        const p = Math.min(Math.max((window.innerHeight * 0.7 - r.top) / total, 0), 1);
        path.style.strokeDashoffset = `${len * (1 - p)}`;
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div ref={wrapRef} aria-hidden className="h-full w-full">
      <svg
        viewBox="0 0 80 1000"
        preserveAspectRatio="none"
        className="h-full w-full"
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0194da" />
            <stop offset="55%" stopColor="#3fb6f5" />
            <stop offset="100%" stopColor="#e68400" />
          </linearGradient>
        </defs>
        {/* gathers → branches → converges */}
        <path
          ref={pathRef}
          d="M40 0 L40 260 C40 320 12 330 12 390 C12 450 40 460 40 520 C40 580 68 590 68 650 C68 710 40 720 40 780 L40 1000"
          fill="none"
          stroke={`url(#${gradientId})`}
          strokeWidth="1.5"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    </div>
  );
}
