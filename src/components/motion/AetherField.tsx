"use client";

import { useEffect, useRef } from "react";

/**
 * AETHER — the signature hero animation.
 *
 * The particle field is SAMPLED FROM THE LOGO ITSELF: on load we read the
 * mark's pixels and seed every particle at its own position, in its own
 * colour. So the field literally *is* the logo, and when the mark dissolves
 * the particles that remain are the same light — they simply fly outward and
 * resolve into the orbital network. Nothing is pasted on top of anything;
 * mark and orbit are one continuous visual.
 *
 * Custom Canvas 2D, additive blending, no library.
 *
 * Phases
 *   1 ARRIVAL   0 → 2.2s on load   particles assemble the mark; image crossfades out
 *   2 EXPANSION scroll 0 → 60%     the field flies out and becomes the globe
 *   3 DAWN      scroll 60 → 100%   navy lifts to white, finishing exactly at the
 *                                  section edge so the next act begins seamlessly
 */

const NAVY = [8, 19, 39];
const IVORY = [247, 245, 240];
const WHITE = [255, 255, 255];
const BLUE = [1, 148, 218];
const BLUE_LIT = [63, 182, 245];
const COPPER = [230, 132, 0];

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const mixRgb = (a: readonly number[], b: readonly number[], t: number) =>
  [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)] as const;
const smooth = (t: number) => t * t * (3 - 2 * t);
// slow-in / slow-out, for the long scroll-linked moves
const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

type P = {
  // where this particle sits inside the mark (normalised, -0.5..0.5)
  lx: number;
  ly: number;
  // scatter origin it flies IN from on load (normalised viewport, -1..1)
  ox: number;
  oy: number;
  // its colour, taken from the mark
  cr: number;
  cg: number;
  cb: number;
  // its place on the sphere
  lat: number;
  lon: number;
  size: number;
  seed: number;
  node: boolean;
};

export function AetherField({ className = "" }: { className?: string }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const mobile = window.matchMedia("(max-width: 768px)").matches;
    const COUNT = mobile ? 700 : 1700;

    let w = 0;
    let h = 0;
    let dpr = 1;
    // measured top of the H1 inside the sticky hero veil — the hard floor
    // the mark may never cross, whatever the viewport, zoom or language
    let h1Top = 0;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      w = wrap.clientWidth;
      // sticky canvas is one viewport tall; the wrapper is taller only to
      // give the scroll phases room
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";

      // offsetTop is layout-based (ignores the veil's scroll transform) and
      // measures against the sticky container = viewport when pinned
      const h1 = wrap.closest("section")?.querySelector("h1");
      h1Top = h1 instanceof HTMLElement ? h1.offsetTop : h * 0.55;
    };
    resize();
    // display fonts shift the headline's metrics when they arrive — re-measure
    document.fonts?.ready.then(resize).catch(() => {});

    const parts: P[] = [];
    let nodes: P[] = [];
    let ready = false;
    const logo = new Image();
    logo.src = "/assets/logos/5e-mark.png";

    logo.onload = () => {
      // read the mark's pixels EXACTLY as authored — the field inherits the
      // brand gradients untouched, no saturation or brightness processing
      const SW = 130;
      const SH = Math.round((logo.height / logo.width) * SW);
      const off = document.createElement("canvas");
      off.width = SW;
      off.height = SH;
      const octx = off.getContext("2d", { willReadFrequently: true });
      if (!octx) return;
      octx.drawImage(logo, 0, 0, SW, SH);
      const data = octx.getImageData(0, 0, SW, SH).data;

      const solid: { x: number; y: number; r: number; g: number; b: number }[] = [];
      for (let y = 0; y < SH; y++) {
        for (let x = 0; x < SW; x++) {
          const i = (y * SW + x) * 4;
          if (data[i + 3] > 140) {
            solid.push({
              x: x / SW - 0.5,
              y: y / SH - 0.5,
              r: data[i],
              g: data[i + 1],
              b: data[i + 2],
            });
          }
        }
      }
      if (!solid.length) return;

      const golden = Math.PI * (3 - Math.sqrt(5));
      for (let i = 0; i < COUNT; i++) {
        const s = solid[(Math.random() * solid.length) | 0];
        const yy = 1 - (i / (COUNT - 1)) * 2;
        // scatter origin: a wide ring so particles sweep IN to form the mark
        const ang = Math.random() * Math.PI * 2;
        const rad = 0.7 + Math.random() * 0.7;
        parts.push({
          lx: s.x,
          ly: s.y,
          ox: Math.cos(ang) * rad,
          oy: Math.sin(ang) * rad,
          cr: s.r,
          cg: s.g,
          cb: s.b,
          lat: Math.asin(yy),
          lon: golden * i,
          size: 0.6 + Math.random() * 1.5,
          seed: Math.random() * Math.PI * 2,
          node: i % Math.floor(COUNT / (mobile ? 40 : 90)) === 0,
        });
      }
      nodes = parts.filter((p) => p.node);
      ready = true;
    };

    let mouse = { x: -9999, y: -9999, on: false };
    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      mouse = { x: e.clientX - r.left, y: e.clientY - r.top, on: true };
    };
    const onLeave = () => (mouse.on = false);

    let start = 0;
    let raf = 0;
    let scrollP = 0;
    let covered = false;

    /**
     * The phases run over a fixed 80vh of scroll, not over the wrapper's own
     * travel. The wrapper is deliberately taller than that: the extra height
     * keeps the canvas pinned while the next section slides up over it, so
     * the field never has to scroll away as a blank frame.
     */
    const readScroll = () => {
      const r = wrap.getBoundingClientRect();
      const travel = window.innerHeight * 0.8;
      scrollP = clamp01(-r.top / travel);
      covered = -r.top > window.innerHeight * 1.85;
    };

    const draw = (now: number) => {
      // fully hidden behind the sections above it — stop burning frames
      if (covered && !reduced) {
        raf = 0;
        return;
      }
      if (!start) start = now;
      const t = (now - start) / 1000;

      const arrival = reduced ? 1 : clamp01(t / 2.2);
      // eased convergence of the scattered particles into the mark — the
      // cinematic "emergence". Slow-out so it settles gently.
      const assemble = reduced ? 1 : 1 - (1 - clamp01(t / 1.6)) ** 3;
      // the field flies out slowly, and the dawn finishes exactly at the
      // section edge so there is never a blank white tail
      const expand = ease(clamp01(scrollP / 0.6));
      // the navy is held as long as possible — the orbit is the brand moment
      // — then daylight arrives in one decisive beat that lands exactly on
      // the section edge, so the next act begins with no white pause
      const dawn = smooth(clamp01((scrollP - 0.72) / 0.28));

      const bg =
        dawn < 0.62
          ? mixRgb(NAVY, IVORY, dawn / 0.62)
          : mixRgb(IVORY, WHITE, (dawn - 0.62) / 0.38);
      ctx.fillStyle = `rgb(${bg[0]},${bg[1]},${bg[2]})`;
      ctx.fillRect(0, 0, w, h);

      if (!ready) {
        raf = requestAnimationFrame(draw);
        return;
      }

      const base = Math.min(w, h);
      const cx = w / 2;

      // ── the mark is FITTED into a safe band ─────────────────────────
      // Top edge clears the floating tagline; the bottom edge is the H1's
      // MEASURED position (offsetTop) minus breathing room — so the mark
      // physically cannot reach the headline at any viewport, zoom level or
      // language. Falls back to mid-viewport if the H1 is ever absent.
      const bandTop = mobile ? 122 : 150;
      const bandBottom = Math.min(h * 0.5, (h1Top || h * 0.55) - 52);
      const logoHMax = Math.min(base * 0.3, Math.max(bandBottom - bandTop, 100));
      const cy = bandTop + logoHMax / 2;

      const logoH = logoHMax * (1 - 0.22 * expand) * (0.7 + 0.3 * arrival);
      const logoW = logoH * (logo.width / logo.height);

      // ── the globe it becomes: bigger, and it stays big ───────────────
      const sphereR = base * (0.2 + 0.28 * expand);
      const rot = t * 0.045;

      // particles assemble the mark, then fly out into the orbit
      const flight = smooth(clamp01((expand - 0.05) / 0.7));
      // the mark crystallises as the particles finish converging and STAYS
      // crisp at rest — the smooth asset is the resting state. Only scroll
      // dissolves it back into the particle field.
      const imgAlpha = assemble * clamp01(1 - expand * 2.2);

      ctx.save();
      ctx.globalCompositeOperation = dawn > 0.55 ? "source-over" : "lighter";

      // hoist constants out of the hot loop
      const dawnFlat = 1 - dawn * 0.42;
      const dawnRad = 1 - dawn * 0.2;
      const flightMix = flight * 0.85;
      const dawnMix = dawn * 0.85;
      const born = clamp01((arrival - 0.12) / 0.5);
      // assembly happens INSIDE the mark's own zone: particles gather from a
      // halo around the logo box, never from over the headline below
      const scatterX = logoW * 1.5;
      const scatterY = logoH * 0.95;

      // The loop runs thousands of times per frame, so it does ZERO heap
      // allocation: colours are mixed as scalars, positions written to locals,
      // and particles are drawn with fillRect (much cheaper than arc). This is
      // what keeps the emergence perfectly smooth.
      for (let pi = 0; pi < parts.length; pi++) {
        const p = parts[pi];

        // where it sits in the mark, and where it flew in from
        const mx = cx + p.lx * logoW;
        const my = cy + p.ly * logoH;
        const startX = cx + p.ox * scatterX;
        // hard floor: even the widest halo particle stays above the headline
        const startY = Math.min(cy + p.oy * scatterY, bandBottom - 6);
        // assemble: scatter → mark; then flight: mark → globe
        const ax = startX + (mx - startX) * assemble;
        const ay = startY + (my - startY) * assemble;

        // where it sits on the globe
        const lon = p.lon + rot;
        const cosLat = Math.cos(p.lat);
        const z3 = cosLat * Math.sin(lon);
        if (flight > 0.7 && z3 < -0.35) continue;
        const x3 = cosLat * Math.cos(lon);
        const y3 = Math.sin(p.lat);
        const gx = cx + x3 * sphereR;
        const gy = cy - y3 * sphereR;

        // gentle drift while it is still the mark, so it breathes
        const drift = (1 - flight) * 3 * Math.sin(t * 0.8 + p.seed);
        const px = ax + drift + (gx - ax - drift) * flight;
        const py = ay + drift * 0.6 + (gy - ay - drift * 0.6) * flight;

        const depth = 1 + ((z3 + 1) / 2 - 1) * flight;

        let boost = 0;
        if (mouse.on && !reduced) {
          const dx = px - mouse.x;
          const dy = py - mouse.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < 26000) boost = (1 - d2 / 26000) * 0.9;
        }

        // orbit target colour (scalars, no array)
        let or: number;
        let og: number;
        let ob: number;
        if (p.node || p.seed > 4) {
          or = COPPER[0];
          og = COPPER[1];
          ob = COPPER[2];
        } else if (depth > 0.6) {
          or = BLUE_LIT[0];
          og = BLUE_LIT[1];
          ob = BLUE_LIT[2];
        } else {
          or = BLUE[0];
          og = BLUE[1];
          ob = BLUE[2];
        }
        // own colour → orbit → resolve to brand blue on the white ground
        let cr = p.cr + (or - p.cr) * flightMix;
        let cg = p.cg + (og - p.cg) * flightMix;
        let cb = p.cb + (ob - p.cb) * flightMix;
        cr += (BLUE[0] - cr) * dawnMix;
        cg += (BLUE[1] - cg) * dawnMix;
        cb += (BLUE[2] - cb) * dawnMix;

        // while the crisp mark is showing, the particles recede to a faint
        // shimmer — they return as the mark dissolves on scroll
        const a =
          (0.24 + depth * 0.7) * born * dawnFlat * (0.6 + boost) * (1 - imgAlpha * 0.82);
        ctx.fillStyle = `rgba(${cr | 0},${cg | 0},${cb | 0},${a})`;
        const rad = (p.size * (0.55 + depth * 0.95) + boost * 1.8) * dawnRad;
        const d = rad * 2;
        ctx.fillRect(px - rad, py - rad, d, d);
      }

      // orbit rings — appear as the field opens, persist through the dawn
      if (expand > 0.06) {
        const oa = clamp01((expand - 0.06) / 0.4) * (1 - dawn * 0.3);
        ctx.strokeStyle = `rgba(${BLUE_LIT[0]},${BLUE_LIT[1]},${BLUE_LIT[2]},${oa * 0.3})`;
        ctx.lineWidth = 1;
        for (let k = 0; k < 3; k++) {
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate((k * Math.PI) / 3 + t * 0.035);
          ctx.beginPath();
          ctx.ellipse(0, 0, sphereR * 1.3, sphereR * (0.32 + k * 0.18), 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }

      // data arcs between nodes (node list precomputed once, not per frame)
      if (flight > 0.45) {
        const arcA = clamp01((flight - 0.45) / 0.35) * (1 - dawn * 0.3);
        ctx.lineWidth = 0.7;
        for (let i = 0; i < nodes.length; i += 2) {
          const a1 = nodes[i];
          const a2 = nodes[(i * 7 + 3) % nodes.length];
          const l1 = a1.lon + rot;
          const l2 = a2.lon + rot;
          if (Math.cos(a1.lat) * Math.sin(l1) < 0) continue;
          if (Math.cos(a2.lat) * Math.sin(l2) < 0) continue;
          const x1 = cx + Math.cos(a1.lat) * Math.cos(l1) * sphereR;
          const y1 = cy - Math.sin(a1.lat) * sphereR;
          const x2 = cx + Math.cos(a2.lat) * Math.cos(l2) * sphereR;
          const y2 = cy - Math.sin(a2.lat) * sphereR;
          const pulse = (Math.sin(t * 0.8 + i) + 1) / 2;
          const cc = mixRgb(i % 3 === 0 ? COPPER : BLUE_LIT, BLUE, dawn * 0.85);
          ctx.strokeStyle = `rgba(${cc[0] | 0},${cc[1] | 0},${cc[2] | 0},${arcA * (0.05 + pulse * 0.2)})`;
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          const mmx = (x1 + x2) / 2;
          const mmy = (y1 + y2) / 2;
          ctx.quadraticCurveTo(cx + (mmx - cx) * 1.2, cy + (mmy - cy) * 1.2, x2, y2);
          ctx.stroke();
        }
      }
      ctx.restore();

      // ── the mark image, crossfading against its own particles ────────
      if (imgAlpha > 0.004) {
        ctx.save();
        ctx.globalAlpha = imgAlpha;
        const aura = ctx.createRadialGradient(cx, cy, logoH * 0.1, cx, cy, logoH * 0.9);
        aura.addColorStop(0, "rgba(63,182,245,0.14)");
        aura.addColorStop(1, "rgba(63,182,245,0)");
        ctx.fillStyle = aura;
        ctx.fillRect(cx - logoH, cy - logoH, logoH * 2, logoH * 2);
        ctx.drawImage(logo, cx - logoW / 2, cy - logoH / 2, logoW, logoH);
        ctx.restore();
      }

      if (!reduced) raf = requestAnimationFrame(draw);
    };

    const onScroll = () => {
      readScroll();
      if (!raf && !covered && !reduced) raf = requestAnimationFrame(draw);
    };

    readScroll();
    if (reduced) {
      scrollP = 0.9;
      const kick = () => draw(0);
      logo.addEventListener("load", kick);
      draw(0);
    } else {
      raf = requestAnimationFrame(draw);
      window.addEventListener("scroll", onScroll, { passive: true });
      window.addEventListener("pointermove", onMove, { passive: true });
      window.addEventListener("pointerleave", onLeave);
    }
    window.addEventListener("resize", resize);

    const io = new IntersectionObserver((entries) => {
      if (reduced) return;
      if (entries[0].isIntersecting) {
        if (!raf) raf = requestAnimationFrame(draw);
      } else {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    });
    io.observe(wrap);

    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <div ref={wrapRef} className={`relative ${className}`}>
      <canvas
        ref={canvasRef}
        className="sticky top-0 block h-screen w-full"
        role="img"
        aria-label="The 5th Element mark opening into a global network of light"
      />
    </div>
  );
}
