"use client";

import { useEffect, useRef, useState } from "react";
import { LAND } from "@/components/motion/world-land";
import type { City } from "@/components/motion/Globe";

/**
 * The global footprint as a vivid flat world map — built to the client's
 * reference: dark ground, every region's landmass in its own bold colour,
 * the city constellation on top.
 *
 * Regions map 1:1 to the explorer's filter taxonomy. The active region holds
 * full colour while the rest fall to a low-alpha ghost, so selection reads
 * instantly. Signal arcs fire from the Dubai hub with travelling light
 * pulses — the same motion language as the hero orbit. Canvas 2D, rAF paused
 * off-screen, static under reduced motion, hover surfaces the city name.
 */

const LON_MIN = -170;
const LON_MAX = 182;
const LAT_MIN = -56;
const LAT_MAX = 80;

// which taxonomy region each LAND ring belongs to (see world-land.ts order);
// Eurasia (index 4) is two-toned europe/asia via a clip split below
const RING_REGION: (string | "eurasia")[] = [
  "americas", // North America
  "americas", // Greenland
  "americas", // South America
  "mena", // Africa
  "eurasia", // Europe + Asia, split when painting
  "mena", // Arabian peninsula
  "asia", // India
  "asia", // Australia
  "asia", // Japan
  "europe", // British Isles
  "mena", // Madagascar
  "asia", // New Zealand
];

const REGION_COLOR: Record<string, string> = {
  americas: "#8B5CF6",
  europe: "#FFC94A",
  mena: "#FF5A5F",
  asia: "#2BC8C4",
};

// Eurasia paints asia-teal, then everything west of the split repaints
// europe-yellow inside the same landmass
const EURASIA_SPLIT_LON = 45;
const EURASIA_SPLIT_LAT = 35;

export function WorldMapVivid({
  cities,
  activeRegion = null,
  className = "",
}: {
  cities: City[];
  activeRegion?: string | null;
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [hover, setHover] = useState<City | null>(null);
  const activeRef = useRef<string | null>(activeRegion);
  useEffect(() => {
    activeRef.current = activeRegion;
  }, [activeRegion]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let w = 0;
    let h = 0;

    const px = (lon: number) => ((lon - LON_MIN) / (LON_MAX - LON_MIN)) * w;
    const py = (lat: number) => (1 - (lat - LAT_MIN) / (LAT_MAX - LAT_MIN)) * h;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const pts = cities.map((c) => ({
      city: c,
      x: 0,
      y: 0,
      seed: Math.random() * Math.PI * 2,
    }));
    const place = () => {
      for (const p of pts) {
        p.x = px(p.city.lon);
        p.y = py(p.city.lat);
      }
    };
    place();

    let raf = 0;
    let t0 = 0;
    let hoverIdx = -1;

    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      const mx = e.clientX - r.left;
      const my = e.clientY - r.top;
      let best = -1;
      let bestD = 18 * 18;
      pts.forEach((p, i) => {
        const d = (p.x - mx) ** 2 + (p.y - my) ** 2;
        if (d < bestD) {
          bestD = d;
          best = i;
        }
      });
      if (best !== hoverIdx) {
        hoverIdx = best;
        setHover(best >= 0 ? pts[best].city : null);
      }
    };
    const onLeave = () => {
      hoverIdx = -1;
      setHover(null);
    };

    const tracePath = (ring: [number, number][]) => {
      ctx.beginPath();
      ring.forEach(([lon, lat], i) => {
        if (i === 0) ctx.moveTo(px(lon), py(lat));
        else ctx.lineTo(px(lon), py(lat));
      });
      ctx.closePath();
    };

    const draw = (now: number) => {
      if (!t0) t0 = now;
      const t = (now - t0) / 1000;
      const id = activeRef.current;
      const rev = reduced ? 1 : Math.min(t / 1.2, 1);
      const revE = 1 - (1 - rev) ** 3;

      ctx.clearRect(0, 0, w, h);

      // ── the continents, region-coloured ──
      const alphaFor = (region: string) =>
        id == null ? 0.92 : region === id ? 1 : 0.14;

      LAND.forEach((ring, i) => {
        const region = RING_REGION[i];
        if (region === "eurasia") {
          // asia body…
          ctx.globalAlpha = alphaFor("asia") * revE;
          ctx.fillStyle = REGION_COLOR.asia;
          tracePath(ring);
          ctx.fill();
          // …then the european west repainted inside the same landmass
          ctx.save();
          tracePath(ring);
          ctx.clip();
          ctx.globalAlpha = alphaFor("europe") * revE;
          ctx.fillStyle = REGION_COLOR.europe;
          ctx.fillRect(
            0,
            0,
            px(EURASIA_SPLIT_LON),
            py(EURASIA_SPLIT_LAT),
          );
          ctx.restore();
        } else {
          ctx.globalAlpha = alphaFor(region) * revE;
          ctx.fillStyle = REGION_COLOR[region];
          tracePath(ring);
          ctx.fill();
        }
      });
      ctx.globalAlpha = 1;

      // ── signal arcs from the Dubai hub ──
      const hub = pts.find((p) => p.city.hub);
      if (hub && rev > 0.5) {
        const seen = new Set<string>();
        const targets = pts.filter((p) => {
          if (p.city.hub) return false;
          if (id != null && p.city.r !== id) return false;
          // when everything is lit, one arc per country keeps the web legible
          if (id == null) {
            if (seen.has(p.city.c)) return false;
            seen.add(p.city.c);
          }
          return true;
        });
        targets.forEach((p, i) => {
          const mx = (hub.x + p.x) / 2;
          const my = (hub.y + p.y) / 2 - Math.abs(p.x - hub.x) * 0.18 - 12;
          ctx.strokeStyle = `rgba(255,255,255,${0.16 * revE})`;
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.moveTo(hub.x, hub.y);
          ctx.quadraticCurveTo(mx, my, p.x, p.y);
          ctx.stroke();

          if (!reduced) {
            const u = (t * 0.32 + i * 0.11) % 1;
            const iu = 1 - u;
            const bx = iu * iu * hub.x + 2 * iu * u * mx + u * u * p.x;
            const by = iu * iu * hub.y + 2 * iu * u * my + u * u * p.y;
            const g = ctx.createRadialGradient(bx, by, 0, bx, by, 5);
            g.addColorStop(0, "rgba(255,196,120,0.9)");
            g.addColorStop(1, "rgba(255,196,120,0)");
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(bx, by, 5, 0, Math.PI * 2);
            ctx.fill();
          }
        });
      }

      // ── the city constellation ──
      pts.forEach((p, i) => {
        const isActive = id == null || p.city.r === id;
        const isHover = i === hoverIdx;
        const pulse = reduced ? 0.5 : (Math.sin(t * 1.7 + p.seed) + 1) / 2;
        const a = (isActive ? 0.95 : 0.25) * revE;

        if (p.city.hub) {
          const rr = 10 + pulse * 6;
          const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, rr * 2.4);
          g.addColorStop(0, `rgba(230,132,0,${0.6 * revE})`);
          g.addColorStop(1, "rgba(230,132,0,0)");
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(p.x, p.y, rr * 2.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#ffb454";
          ctx.fillRect(p.x - 4, p.y - 4, 8, 8);
          ctx.strokeStyle = `rgba(255,255,255,${0.9 * revE})`;
          ctx.lineWidth = 1.2;
          ctx.strokeRect(p.x - 4, p.y - 4, 8, 8);
        } else {
          const sz = isHover ? 7 : 4.4;
          ctx.fillStyle = `rgba(255,255,255,${a})`;
          ctx.fillRect(p.x - sz / 2, p.y - sz / 2, sz, sz);
          ctx.strokeStyle = `rgba(3,10,22,${0.5 * a})`;
          ctx.lineWidth = 1;
          ctx.strokeRect(p.x - sz / 2, p.y - sz / 2, sz, sz);
        }
      });

      // hovered label
      if (hoverIdx >= 0) {
        const p = pts[hoverIdx];
        const text = `${p.city.n} · ${p.city.c}`;
        ctx.font = "600 12px ui-monospace, monospace";
        const tw = ctx.measureText(text).width;
        const bx = Math.min(Math.max(p.x - tw / 2 - 9, 6), w - tw - 24);
        const by = Math.max(p.y - 34, 6);
        ctx.fillStyle = "rgba(255,255,255,0.96)";
        ctx.beginPath();
        ctx.roundRect(bx, by, tw + 18, 23, 12);
        ctx.fill();
        ctx.fillStyle = "#0a0a0c";
        ctx.fillText(text, bx + 9, by + 16);
      }

      if (!reduced) raf = requestAnimationFrame(draw);
    };

    const onResize = () => {
      resize();
      place();
      if (reduced) draw(0);
    };

    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerleave", onLeave);
    window.addEventListener("resize", onResize);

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
      return () => {
        io.disconnect();
        cancelAnimationFrame(raf);
        canvas.removeEventListener("pointermove", onMove);
        canvas.removeEventListener("pointerleave", onLeave);
        window.removeEventListener("resize", onResize);
      };
    }
    return () => {
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("resize", onResize);
    };
  }, [cities]);

  return (
    <div className={`relative ${className}`}>
      <canvas
        ref={canvasRef}
        className="block h-full w-full"
        role="img"
        aria-label={`World map plotting ${cities.length} cities across the 5th Element network`}
      />
      <span className="sr-only" aria-live="polite">
        {hover ? `${hover.n}, ${hover.c}` : ""}
      </span>
    </div>
  );
}
