"use client";

import { useEffect, useRef } from "react";

type Market = { name: string; code: string; note: string };

/**
 * The flattened aether: our markets as light nodes with data arcs firing
 * between them and Dubai. Same visual family as the hero field — canvas,
 * additive blending, IO-paused. Approximate lon/lat, plotted equirectangular.
 */
const COORDS: Record<string, [number, number]> = {
  AE: [55.3, 25.2], // Dubai
  SA: [46.7, 24.7], // Riyadh
  QA: [51.5, 25.3], // Doha
  KW: [47.9, 29.4], // Kuwait City
  OM: [58.4, 23.6], // Muscat
  IQ: [44.4, 33.3], // Baghdad
  IN: [77.2, 28.6], // New Delhi
};

export function GlobalMap({ markets }: { markets: Market[] }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0;
    let h = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    // frame the region: lon 40→80, lat 18→36
    const project = (lon: number, lat: number): [number, number] => [
      ((lon - 40) / 40) * w * 0.86 + w * 0.07,
      (1 - (lat - 18) / 18) * h * 0.8 + h * 0.1,
    ];

    const pts = markets
      .filter((m) => COORDS[m.code])
      .map((m) => {
        const [lon, lat] = COORDS[m.code];
        const [x, y] = project(lon, lat);
        return { ...m, x, y, hub: m.code === "AE" };
      });
    const hub = pts.find((p) => p.hub) ?? pts[0];

    // ambient field points
    const field = Array.from({ length: 220 }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: Math.random() * 1.1 + 0.2,
      s: Math.random() * Math.PI * 2,
    }));

    let raf = 0;
    let t = 0;

    const draw = () => {
      t += 0.008;
      ctx.clearRect(0, 0, w, h);
      ctx.save();
      ctx.globalCompositeOperation = "lighter";

      for (const f of field) {
        const a = 0.1 + 0.14 * (Math.sin(t * 2 + f.s) + 1) * 0.5;
        ctx.fillStyle = `rgba(63,182,245,${a})`;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      }

      pts.forEach((p, i) => {
        if (p.hub) return;
        // pulse travelling from Dubai out to each market, staggered
        const cycle = (t * 0.5 + i * 0.16) % 1;
        const mx = (hub.x + p.x) / 2;
        const my = (hub.y + p.y) / 2 - Math.abs(p.x - hub.x) * 0.32 - 18;

        ctx.strokeStyle = "rgba(1,148,218,0.28)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(hub.x, hub.y);
        ctx.quadraticCurveTo(mx, my, p.x, p.y);
        ctx.stroke();

        // quadratic bezier point at `cycle`
        const u = 1 - cycle;
        const bx = u * u * hub.x + 2 * u * cycle * mx + cycle * cycle * p.x;
        const by = u * u * hub.y + 2 * u * cycle * my + cycle * cycle * p.y;
        const g = ctx.createRadialGradient(bx, by, 0, bx, by, 7);
        g.addColorStop(0, "rgba(230,132,0,0.95)");
        g.addColorStop(1, "rgba(230,132,0,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(bx, by, 7, 0, Math.PI * 2);
        ctx.fill();
      });

      for (const p of pts) {
        const pulse = p.hub ? (Math.sin(t * 3) + 1) * 0.5 : 0.4;
        const rad = p.hub ? 5 + pulse * 3 : 3.2;
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, rad * 4);
        g.addColorStop(0, p.hub ? "rgba(230,132,0,0.95)" : "rgba(63,182,245,0.9)");
        g.addColorStop(1, "rgba(63,182,245,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y, rad * 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = p.hub ? "#e68400" : "#ffffff";
        ctx.beginPath();
        ctx.arc(p.x, p.y, rad * 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // market codes
      ctx.font = "500 10px ui-monospace, monospace";
      ctx.fillStyle = "rgba(255,255,255,0.55)";
      for (const p of pts) ctx.fillText(p.code, p.x + 9, p.y + 3);

      if (!reduced) raf = requestAnimationFrame(draw);
    };

    if (reduced) {
      draw();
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
      window.addEventListener("resize", resize);
      return () => {
        io.disconnect();
        cancelAnimationFrame(raf);
        window.removeEventListener("resize", resize);
      };
    }
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, [markets]);

  return (
    <canvas
      ref={canvasRef}
      className="aspect-[4/3] w-full md:aspect-[16/10]"
      role="img"
      aria-label={`Campaign network across ${markets.map((m) => m.name).join(", ")}`}
    />
  );
}
