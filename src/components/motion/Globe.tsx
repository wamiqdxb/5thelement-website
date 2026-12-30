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
 * The Earth — realistic, slowly turning, pinned.
 *
 * A true orthographic globe rendered per-pixel from NASA's Blue Marble
 * satellite texture (public domain, self-hosted), so the geography is
 * accurate to the photograph. Google-Earth in spirit: deep-space panel,
 * sunlit sphere with atmosphere, one pin per country, and hovering a pin
 * raises its country label.
 *
 * Rendering: the heavy math (per-pixel latitude/longitude and lighting) is
 * precomputed once per size; each frame only offsets by the current rotation
 * and samples the texture, so a fully textured spinning Earth costs one
 * array pass — no WebGL, no library. Backing store is capped, rAF pauses
 * off-screen, and reduced-motion gets a still globe.
 */

const DEG = Math.PI / 180;
const TEXTURE = "/assets/earth/blue-marble.jpg";
const TW = 2048;
const TH = 1024;

const toVec = (lat: number, lon: number): [number, number, number] => {
  const phi = lat * DEG;
  const lam = lon * DEG;
  return [
    Math.cos(phi) * Math.sin(lam),
    Math.sin(phi),
    Math.cos(phi) * Math.cos(lam),
  ];
};

// shared texture pixels, decoded once per session
let TEX: Uint8ClampedArray | null = null;
let texWaiters: (() => void)[] = [];
const loadTexture = (cb: () => void) => {
  if (TEX) {
    cb();
    return;
  }
  texWaiters.push(cb);
  if (texWaiters.length > 1) return;
  const img = new Image();
  img.src = TEXTURE;
  img.onload = () => {
    const off = document.createElement("canvas");
    off.width = TW;
    off.height = TH;
    const octx = off.getContext("2d", { willReadFrequently: true });
    if (!octx) return;
    octx.drawImage(img, 0, 0, TW, TH);
    TEX = octx.getImageData(0, 0, TW, TH).data;
    texWaiters.forEach((w) => w());
    texWaiters = [];
  };
};

export function Globe({
  cities,
  activeRegion = null,
  className = "",
}: {
  cities: City[];
  activeRegion?: string | null;
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [hover, setHover] = useState<{ name: string; x: number; y: number } | null>(
    null,
  );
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

    // ── one pin per country, at the centroid of its cities ──
    const byCountry = new Map<
      string,
      { lat: number; lon: number; n: number; r: string; hub: boolean }
    >();
    for (const c of cities) {
      const g = byCountry.get(c.c) ?? { lat: 0, lon: 0, n: 0, r: c.r, hub: false };
      g.lat += c.lat;
      g.lon += c.lon;
      g.n += 1;
      g.hub = g.hub || !!c.hub;
      byCountry.set(c.c, g);
    }
    const pins = [...byCountry.entries()].map(([name, g]) => ({
      name,
      region: g.r,
      hub: g.hub,
      lon: g.lon / g.n,
      v: toVec(g.lat / g.n, g.lon / g.n),
    }));

    const TILT = -16 * DEG;
    const tsin = Math.sin(TILT);
    const tcos = Math.cos(TILT);
    // sunlight from the viewer's upper-left
    const LX = -0.45;
    const LY = 0.42;
    const LZ = 0.79;

    let w = 0;
    let h = 0;
    let R = 0;
    let cx = 0;
    let cy = 0;

    let img: ImageData | null = null;
    let px32: Uint32Array | null = null;
    let Ai: Float32Array | null = null; // base texture column
    let rowIdx: Int32Array | null = null; // texture row * TW
    let shade: Float32Array | null = null;
    let W = 0;
    let H = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      const maxB = 620;
      const scale = Math.min(dpr, maxB / Math.max(w, h, 1));
      W = Math.round(w * scale);
      H = Math.round(h * scale);
      canvas.width = W;
      canvas.height = H;
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      cx = w / 2;
      cy = h / 2;
      R = Math.min(w, h) * 0.42;

      const cxD = W / 2;
      const cyD = H / 2;
      const RD = Math.min(W, H) * 0.42;
      img = ctx.createImageData(W, H);
      px32 = new Uint32Array(img.data.buffer);
      Ai = new Float32Array(W * H);
      rowIdx = new Int32Array(W * H);
      shade = new Float32Array(W * H);

      for (let py = 0; py < H; py++) {
        for (let pxi = 0; pxi < W; pxi++) {
          const idx = py * W + pxi;
          const X = (pxi - cxD) / RD;
          const Y = -(py - cyD) / RD;
          const r2 = X * X + Y * Y;
          if (r2 > 1) {
            shade[idx] = 0;
            continue;
          }
          const Z = Math.sqrt(1 - r2);
          // undo the view tilt to recover sphere coordinates
          const y2 = Y * tcos + Z * tsin;
          const z2 = -Y * tsin + Z * tcos;
          const lat = Math.asin(Math.max(-1, Math.min(1, y2)));
          const a = Math.atan2(X, z2);
          Ai[idx] = ((a + Math.PI) / (2 * Math.PI)) * TW;
          const row = Math.min(
            TH - 1,
            Math.max(0, ((0.5 - lat / Math.PI) * TH) | 0),
          );
          rowIdx[idx] = row * TW;
          // daytime lighting: high ambient with a soft sun accent, so the
          // whole visible face reads as daylight satellite imagery on the
          // light page — no night side, only gentle limb shading
          const lamb = Math.max(0, X * LX + Y * LY + Z * LZ);
          shade[idx] = (0.68 + 0.38 * lamb) * (0.84 + 0.16 * Z);
        }
      }
    };
    resize();

    let rot = -0.95; // open facing the Gulf
    let raf = 0;
    let t0 = 0;
    let hoverIdx = -1;

    const rotateY = (
      v: [number, number, number],
      s: number,
      c: number,
    ): [number, number, number] => [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c];
    const tiltX = (v: [number, number, number]): [number, number, number] => [
      v[0],
      v[1] * tcos - v[2] * tsin,
      v[1] * tsin + v[2] * tcos,
    ];

    const regionTarget = () => {
      const id = activeRef.current;
      if (!id) return null;
      let sx = 0;
      let sy = 0;
      let n = 0;
      for (const p of pins) {
        if (p.region !== id) continue;
        sx += Math.cos(p.lon * DEG);
        sy += Math.sin(p.lon * DEG);
        n++;
      }
      return n ? -Math.atan2(sy, sx) : null;
    };

    const pinXY = (p: (typeof pins)[number], s: number, c: number) => {
      const rv = tiltX(rotateY(p.v, s, c));
      return { x: cx + rv[0] * R, y: cy - rv[1] * R, z: rv[2] };
    };

    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      const mx = e.clientX - r.left;
      const my = e.clientY - r.top;
      const s = Math.sin(rot);
      const c = Math.cos(rot);
      let best = -1;
      let bestD = 17 * 17;
      pins.forEach((p, i) => {
        const q = pinXY(p, s, c);
        if (q.z <= 0.08) return;
        const d = (q.x - mx) ** 2 + (q.y - my) ** 2;
        if (d < bestD) {
          bestD = d;
          best = i;
        }
      });
      if (best !== hoverIdx) {
        hoverIdx = best;
        if (best >= 0) {
          const q = pinXY(pins[best], s, c);
          setHover({ name: pins[best].name, x: q.x, y: q.y });
        } else {
          setHover(null);
        }
        if (reduced) draw(performance.now()); // still globe: refresh pin state
      }
    };
    const onLeave = () => {
      hoverIdx = -1;
      setHover(null);
      if (reduced) draw(performance.now());
    };

    const draw = (now: number) => {
      if (!t0) t0 = now;
      const time = (now - t0) / 1000;

      // slow, continuous drift; ease round to a selected region
      const target = regionTarget();
      if (target !== null) {
        let d = target - rot;
        d = Math.atan2(Math.sin(d), Math.cos(d));
        rot += d * (reduced ? 1 : 0.055);
      } else if (!reduced) {
        rot += 0.0012;
      }
      const s = Math.sin(rot);
      const c = Math.cos(rot);

      ctx.clearRect(0, 0, w, h);

      // ── the textured Earth ──
      if (img && px32 && Ai && rowIdx && shade && TEX) {
        const tex = TEX;
        const data = px32;
        const rotCols = ((rot / (2 * Math.PI)) * TW) % TW;
        for (let i = 0, n = W * H; i < n; i++) {
          const sh = shade[i];
          if (sh === 0) {
            data[i] = 0;
            continue;
          }
          let col = Ai[i] - rotCols;
          col = col - Math.floor(col / TW) * TW;
          const ti = (rowIdx[i] + (col | 0)) << 2;
          // daylight tone: neutral colour straight from the satellite
          // photograph, with the faintest warm lift — no cool night bias
          let r = tex[ti] * sh * 1.04;
          let g = tex[ti + 1] * sh * 1.02;
          let b = tex[ti + 2] * sh;
          if (r > 255) r = 255;
          if (g > 255) g = 255;
          if (b > 255) b = 255;
          data[i] = (255 << 24) | ((b & 255) << 16) | ((g & 255) << 8) | (r & 255);
        }
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.putImageData(img, 0, 0);
        ctx.restore();
      } else {
        // texture still decoding — hold a quiet daylight-blue sphere
        ctx.fillStyle = "#cfe2f4";
        ctx.beginPath();
        ctx.arc(cx, cy, R, 0, Math.PI * 2);
        ctx.fill();
      }

      // ── atmosphere: a soft blue halo that reads on the light page ──
      ctx.save();
      const atmo = ctx.createRadialGradient(cx, cy, R * 0.9, cx, cy, R * 1.14);
      atmo.addColorStop(0, "rgba(1,148,218,0)");
      atmo.addColorStop(0.7, "rgba(1,148,218,0.1)");
      atmo.addColorStop(0.88, "rgba(1,148,218,0.16)");
      atmo.addColorStop(1, "rgba(1,148,218,0)");
      ctx.fillStyle = atmo;
      ctx.beginPath();
      ctx.arc(cx, cy, R * 1.14, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // ── country pins ──
      const id = activeRef.current;
      const order = pins
        .map((p, i) => ({ p, i, q: pinXY(p, s, c) }))
        .filter(({ q }) => q.z > 0.08)
        .sort((a, b) => a.q.z - b.q.z); // far pins first, near on top

      for (const { p, i, q } of order) {
        const inRegion = id == null || p.region === id;
        const depth = 0.55 + q.z * 0.45;
        const a = (inRegion ? 1 : 0.28) * depth;
        // slightly finer pins — the globe is half its former size
        const rad = (p.hub ? 4.4 : 3) * (0.75 + q.z * 0.35);

        if (p.hub && !reduced) {
          const pulse = (Math.sin(time * 1.8) + 1) / 2;
          const g = ctx.createRadialGradient(q.x, q.y, 0, q.x, q.y, rad * (2.6 + pulse));
          g.addColorStop(0, `rgba(230,132,0,${0.5 * a})`);
          g.addColorStop(1, "rgba(230,132,0,0)");
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(q.x, q.y, rad * (2.6 + pulse), 0, Math.PI * 2);
          ctx.fill();
        }

        // the pin: bright head with a dark keyline so it reads on any terrain
        ctx.fillStyle = p.hub
          ? `rgba(255,166,60,${a})`
          : i === hoverIdx
            ? `rgba(255,255,255,${a})`
            : `rgba(255,244,224,${0.95 * a})`;
        ctx.strokeStyle = `rgba(6,12,24,${0.75 * a})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(q.x, q.y, i === hoverIdx ? rad * 1.45 : rad, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      if (!reduced) raf = requestAnimationFrame(draw);
    };

    const onResize = () => {
      resize();
      if (reduced) draw(performance.now());
    };

    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerleave", onLeave);
    window.addEventListener("resize", onResize);

    let started = false;
    const start = () => {
      if (started) return;
      started = true;
      if (reduced) {
        draw(performance.now());
      } else if (!raf) {
        raf = requestAnimationFrame(draw);
      }
    };
    // placeholder sphere until the texture is needed
    if (!TEX) draw(performance.now());

    // The 2048×1024 texture decode is real main-thread work — defer it until
    // the globe approaches the viewport so it never competes with first load.
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          loadTexture(start);
          if (!reduced && started && !raf) raf = requestAnimationFrame(draw);
        } else if (!reduced) {
          cancelAnimationFrame(raf);
          raf = 0;
        }
      },
      { rootMargin: "400px" },
    );
    io.observe(canvas);

    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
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
        aria-label={`Rotating Earth pinned with the ${
          new Set(cities.map((c) => c.c)).size
        } countries of the 5th Element network`}
      />
      {/* Google-Earth-style country label, floated above the hovered pin */}
      {hover && (
        <div
          className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-full border border-line bg-white px-3.5 py-1.5 font-sans text-[13px] font-semibold text-[#0a1220] shadow-[0_10px_30px_rgba(8,19,39,0.16)]"
          style={{ left: hover.x, top: hover.y - 12 }}
        >
          {hover.name}
        </div>
      )}
      <span className="sr-only" aria-live="polite">
        {hover?.name ?? ""}
      </span>
    </div>
  );
}
