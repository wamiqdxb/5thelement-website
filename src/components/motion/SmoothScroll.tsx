"use client";

import { useEffect } from "react";

/**
 * Momentum scrolling.
 *
 * Wheel input is captured and eased into the *native* scroll position rather
 * than transformed on a wrapper — so `position: sticky`, IntersectionObserver
 * reveals, anchor links and the browser's own scrollbar all keep working
 * exactly as they do without it. That is the whole reason this is ~60 lines
 * instead of a library.
 *
 * Off for touch (native momentum is already better), for reduced motion, and
 * inside any scrollable panel such as the assistant.
 */

const EASE = 0.115;
const MAX_STEP = 1400;

export function SmoothScroll() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (window.matchMedia("(pointer: coarse)").matches) return;

    let target = window.scrollY;
    let raf = 0;

    const limit = () =>
      document.documentElement.scrollHeight - window.innerHeight;

    const tick = () => {
      const current = window.scrollY;
      const delta = target - current;
      if (Math.abs(delta) < 0.5) {
        raf = 0;
        return;
      }
      window.scrollTo(0, current + delta * EASE);
      raf = requestAnimationFrame(tick);
    };

    // does the pointer sit inside something that scrolls on its own?
    const inPanel = (node: EventTarget | null) => {
      let el = node as HTMLElement | null;
      while (el && el !== document.body) {
        if (el.scrollHeight > el.clientHeight + 2) {
          const oy = getComputedStyle(el).overflowY;
          if (oy === "auto" || oy === "scroll") return true;
        }
        el = el.parentElement;
      }
      return false;
    };

    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.defaultPrevented) return;
      if (inPanel(e.target)) return;
      e.preventDefault();

      // re-sync whenever we are not already animating, so keyboard, anchor
      // and scrollbar movement never fight the easing
      if (!raf) target = window.scrollY;

      const unit = e.deltaMode === 1 ? 18 : e.deltaMode === 2 ? window.innerHeight : 1;
      const step = Math.max(-MAX_STEP, Math.min(MAX_STEP, e.deltaY * unit));
      target = Math.max(0, Math.min(limit(), target + step));
      if (!raf) raf = requestAnimationFrame(tick);
    };

    window.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("wheel", onWheel);
    };
  }, []);

  return null;
}
