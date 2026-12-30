"use client";

import { useEffect, useRef } from "react";

/**
 * The aether cursor — noth.in-level polish, our own behaviour.
 *
 * Reads data attributes from whatever it hovers:
 *   data-cursor="grow" | "label"
 *   data-cursor-label="CASE →"
 *   data-cursor-media="/path.png"   → media trails the cursor
 *   data-cursor-logo="/logo.png"    → brand chip rides beside the cursor
 *   data-magnetic                   → element leans toward the pointer
 *
 * Desktop pointer:fine only (CSS-gated). The native cursor is never hidden,
 * so keyboard, touch and reduced-motion users are untouched.
 */
export function AetherCursor() {
  const cursorRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);
  const mediaRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const chipRef = useRef<HTMLDivElement>(null);
  const chipImgRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (!window.matchMedia("(pointer: fine)").matches) return;
    const cursor = cursorRef.current;
    const label = labelRef.current;
    const media = mediaRef.current;
    const img = imgRef.current;
    const chip = chipRef.current;
    const chipImg = chipImgRef.current;
    if (!cursor || !label || !media || !img || !chip || !chipImg) return;

    let mx = -200;
    let my = -200;
    let cx = mx;
    let cy = my;
    let px = mx;
    let py = my;
    let raf = 0;
    let magnet: HTMLElement | null = null;

    const onMove = (e: PointerEvent) => {
      mx = e.clientX;
      my = e.clientY;

      const target = (e.target as Element | null)?.closest?.(
        "[data-cursor],[data-cursor-media],[data-magnetic],a,button,summary,input,textarea",
      ) as HTMLElement | null;

      const mode = target?.dataset.cursor ?? (target ? "grow" : "");
      cursor.dataset.state = mode;
      label.textContent = target?.dataset.cursorLabel ?? "";

      const src = target?.dataset.cursorMedia;
      if (src) {
        if (img.getAttribute("src") !== src) img.src = src;
        media.classList.add("is-active");
      } else {
        media.classList.remove("is-active");
      }

      const logo = target?.dataset.cursorLogo;
      if (logo) {
        if (chipImg.getAttribute("src") !== logo) chipImg.src = logo;
        chip.classList.add("is-active");
      } else {
        chip.classList.remove("is-active");
      }

      const nextMagnet = target?.hasAttribute("data-magnetic") ? target : null;
      if (magnet && magnet !== nextMagnet) magnet.style.transform = "";
      magnet = nextMagnet;
    };

    const tick = () => {
      cx += (mx - cx) * 0.2;
      cy += (my - cy) * 0.2;
      px += (mx - px) * 0.09;
      py += (my - py) * 0.09;
      cursor.style.transform = `translate3d(${cx}px, ${cy}px, 0) translate(-50%, -50%)`;
      media.style.transform = `translate3d(${px + 28}px, ${py - 80}px, 0)`;
      // the brand chip rides just above-right of the pointer, on the slower
      // spring so it trails with the same weight as the media card
      chip.style.transform = `translate3d(${px + 22}px, ${py - 58}px, 0)`;
      if (magnet) {
        const r = magnet.getBoundingClientRect();
        const dx = mx - (r.left + r.width / 2);
        const dy = my - (r.top + r.height / 2);
        magnet.style.transform = `translate(${dx * 0.16}px, ${dy * 0.16}px)`;
      }
      raf = requestAnimationFrame(tick);
    };

    const onLeave = () => {
      cursor.dataset.state = "";
      media.classList.remove("is-active");
      chip.classList.remove("is-active");
      if (magnet) {
        magnet.style.transform = "";
        magnet = null;
      }
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    raf = requestAnimationFrame(tick);
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      cancelAnimationFrame(raf);
      if (magnet) magnet.style.transform = "";
    };
  }, []);

  return (
    <>
      <div ref={cursorRef} aria-hidden className="aether-cursor">
        <span className="ring" />
        <span className="dot">
          <span ref={labelRef} className="label-text" />
        </span>
      </div>
      <div ref={mediaRef} aria-hidden className="cursor-media">
        {/* eslint-disable-next-line @next/next/no-img-element -- decorative,
            src swaps at pointer speed; next/image adds nothing here.
            Starts as a transparent pixel so no stray request is made. */}
        <img
          ref={imgRef}
          alt=""
          src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"
        />
      </div>
      <div ref={chipRef} aria-hidden className="cursor-logo">
        {/* eslint-disable-next-line @next/next/no-img-element -- same
            pointer-speed swap rationale as the media card above */}
        <img
          ref={chipImgRef}
          alt=""
          src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"
        />
      </div>
    </>
  );
}
