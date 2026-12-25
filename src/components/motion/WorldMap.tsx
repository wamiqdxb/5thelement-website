"use client";

import { useEffect, useRef, useState } from "react";

export type City = {
  n: string;
  c: string;
  lat: number;
  lon: number;
  r: string;
  hub?: boolean;
};

/**
 * The global footprint, as live data visualisation.
 *
 * Every city from the supplied footprint map is plotted on a true
 * equirectangular projection, with signal arcs firing outward from the Dubai
 * hub and region labels anchored to each cluster's centroid. Canvas 2D,
 * rAF paused off-screen, hover surfaces the city name.
 *
 * Deliberately no drawn landmass: hand-traced continent outlines rasterised
 * into noise rather than recognisable geography. The 70 real locations
 * describe the world far more accurately — and more ownably — than an
 * approximated map would.
 */

const LON_MIN = -168;
const LON_MAX = 152;
const LAT_MIN = -32;
const LAT_MAX = 64;

export function WorldMap({
  cities,
  regionLabels = {},
}: {
  cities: City[];
  regionLabels?: Record<string, string>;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [active, setActive] = useState<City | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0;
    let h = 0;

    const project = (lon: number, lat: number): [number, number] => [
      ((lon - LON_MIN) / (LON_MAX - LON_MIN)) * w,
      (1 - (lat - LAT_MIN) / (LAT_MAX - LAT_MIN)) * h,
    ];


    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const pts = cities.map((c) => {
      const [x, y] = project(c.lon, c.lat);
      return { ...c, x, y, seed: Math.random() * Math.PI * 2 };
    });
    const hub = pts.find((p) => p.hub) ?? pts[0];
    // arc targets: one per country, so the web reads clearly
    const seen = new Set<string>();
    const targets = pts.filter((p) => {
      if (p.hub || seen.has(p.c)) return false;
      seen.add(p.c);
      return true;
    });

    let raf = 0;
    let t0 = 0;
    let hoverIdx = -1;

    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      const mx = e.clientX - r.left;
      const my = e.clientY - r.top;
      let best = -1;
      let bestD = 22 * 22;
      pts.forEach((p, i) => {
        const d = (p.x - mx) ** 2 + (p.y - my) ** 2;
        if (d < bestD) {
          bestD = d;
          best = i;
        }
      });
      if (best !== hoverIdx) {
        hoverIdx = best;
        setActive(best >= 0 ? cities[best] : null);
      }
    };
    const onLeave = () => {
      hoverIdx = -1;
      setActive(null);
    };

    const draw = (now: number) => {
      if (!t0) t0 = now;
      const t = (now - t0) / 1000;
      // reveal: land washes in, then cities, then arcs
      const rev = reduced ? 1 : Math.min(t / 1.6, 1);
      const cityRev = reduced ? 1 : Math.min(Math.max((t - 0.7) / 1.4, 0), 1);
      const arcRev = reduced ? 1 : Math.min(Math.max((t - 1.5) / 1.6, 0), 1);

      ctx.clearRect(0, 0, w, h);

      // ── graticule: a quiet coordinate field for the constellation ──
      ctx.strokeStyle = "rgba(8,19,39,0.06)";
      ctx.lineWidth = 1;
      for (let lon = -150; lon <= 150; lon += 30) {
        const [x] = project(lon, 0);
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h * rev);
        ctx.stroke();
      }
      for (let lat = -30; lat <= 60; lat += 30) {
        const [, y] = project(0, lat);
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w * rev, y);
        ctx.stroke();
      }
      // the equator reads a touch stronger
      {
        const [, y] = project(0, 0);
        ctx.strokeStyle = "rgba(8,19,39,0.12)";
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w * rev, y);
        ctx.stroke();
      }

      ctx.save();
      ctx.globalCompositeOperation = "multiply";

      // ── arcs from the hub ──
      targets.forEach((p, i) => {
        const appear = Math.min(Math.max(arcRev * targets.length - i * 0.55, 0), 1);
        if (appear <= 0) return;
        const mx = (hub.x + p.x) / 2;
        const my = (hub.y + p.y) / 2 - Math.abs(p.x - hub.x) * 0.22 - 14;

        ctx.strokeStyle = `rgba(1,148,218,${0.16 * appear})`;
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(hub.x, hub.y);
        ctx.quadraticCurveTo(mx, my, p.x, p.y);
        ctx.stroke();

        if (!reduced) {
          const cyc = (t * 0.22 + i * 0.13) % 1;
          const u = 1 - cyc;
          const bx = u * u * hub.x + 2 * u * cyc * mx + cyc * cyc * p.x;
          const by = u * u * hub.y + 2 * u * cyc * my + cyc * cyc * p.y;
          const g = ctx.createRadialGradient(bx, by, 0, bx, by, 6);
          g.addColorStop(0, `rgba(230,132,0,${0.85 * appear})`);
          g.addColorStop(1, "rgba(230,132,0,0)");
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(bx, by, 6, 0, Math.PI * 2);
          ctx.fill();
        }
      });
      ctx.restore();

      // ── cities ──
      pts.forEach((p, i) => {
        const appear = Math.min(Math.max(cityRev * pts.length - i * 0.35, 0), 1);
        if (appear <= 0) return;
        const isHover = i === hoverIdx;
        const pulse = reduced ? 0.5 : (Math.sin(t * 1.6 + p.seed) + 1) / 2;

        if (p.hub) {
          const rr = 7 + pulse * 4;
          const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, rr * 3.4);
          g.addColorStop(0, "rgba(230,132,0,0.55)");
          g.addColorStop(1, "rgba(230,132,0,0)");
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(p.x, p.y, rr * 3.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = `rgba(230,132,0,${0.5 - pulse * 0.35})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(p.x, p.y, rr + pulse * 12, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = "#e68400";
          ctx.beginPath();
          ctx.arc(p.x, p.y, 4.2, 0, Math.PI * 2);
          ctx.fill();
        } else {
          const rr = isHover ? 5 : 2.6;
          const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, rr * 3.2);
          g.addColorStop(0, `rgba(1,148,218,${(isHover ? 0.5 : 0.28) * appear})`);
          g.addColorStop(1, "rgba(1,148,218,0)");
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(p.x, p.y, rr * 3.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = isHover
            ? "#0a0a0c"
            : `rgba(1,148,218,${(0.6 + pulse * 0.4) * appear})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, rr, 0, Math.PI * 2);
          ctx.fill();
        }
      });

      // ── region labels, anchored to each cluster's centroid ──
      if (cityRev > 0.6) {
        const groups = new Map<
          string,
          { x: number; n: number; top: number }
        >();
        for (const p of pts) {
          const g = groups.get(p.r) ?? { x: 0, n: 0, top: Infinity };
          g.x += p.x;
          g.n += 1;
          g.top = Math.min(g.top, p.y);
          groups.set(p.r, g);
        }
        ctx.font = "500 10px ui-monospace, monospace";
        ctx.fillStyle = `rgba(90,90,99,${0.75 * (cityRev - 0.6) / 0.4})`;
        for (const [id, g] of groups) {
          const label = (regionLabels[id] ?? id).toUpperCase();
          const tw = ctx.measureText(label).width;
          ctx.fillText(label, g.x / g.n - tw / 2, g.top - 18);
        }
      }

      // ── hovered label ──
      if (hoverIdx >= 0) {
        const p = pts[hoverIdx];
        const text = `${p.n}, ${p.c}`;
        ctx.font = "500 12px ui-monospace, monospace";
        const tw = ctx.measureText(text).width;
        const bx = Math.min(Math.max(p.x - tw / 2 - 8, 4), w - tw - 20);
        const by = p.y - 30;
        ctx.fillStyle = "rgba(8,19,39,0.94)";
        ctx.beginPath();
        ctx.roundRect(bx, by, tw + 16, 22, 11);
        ctx.fill();
        ctx.fillStyle = "#fff";
        ctx.fillText(text, bx + 8, by + 15);
      }

      if (!reduced) raf = requestAnimationFrame(draw);
    };

    if (reduced) {
      draw(0);
    } else {
      const io = new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting) {
          if (!raf) raf = requestAnimationFrame(draw);
        } else {
          cancelAnimationFrame(raf);
          raf = 0;
        }
      });
      io.observe(canvas);
      canvas.addEventListener("pointermove", onMove);
      canvas.addEventListener("pointerleave", onLeave);
      window.addEventListener("resize", resize);
      return () => {
        io.disconnect();
        cancelAnimationFrame(raf);
        canvas.removeEventListener("pointermove", onMove);
        canvas.removeEventListener("pointerleave", onLeave);
        window.removeEventListener("resize", resize);
      };
    }
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, [cities, regionLabels]);

  return (
    <div className="relative">
      <canvas
        ref={canvasRef}
        className="aspect-[16/9] w-full"
        role="img"
        aria-label={`Global footprint: ${cities.length} cities including ${cities
          .slice(0, 8)
          .map((c) => c.n)
          .join(", ")}`}
      />
      <p
        aria-live="polite"
        className="label pointer-events-none absolute bottom-0 left-0 text-mute"
      >
        {active ? `${active.n} · ${active.c}` : "( Hover the map )"}
      </p>
    </div>
  );
}
