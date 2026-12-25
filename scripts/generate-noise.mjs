// Pre-rasterizes the hero noise texture (fractal-noise SVG filters are expensive
// to evaluate at paint time — a repeated PNG tile is effectively free).
// Run: node scripts/generate-noise.mjs
import { mkdirSync } from "node:fs";
import sharp from "sharp";

const size = 128;
const channels = 3;
const buf = Buffer.alloc(size * size * channels);
for (let i = 0; i < buf.length; i += channels) {
  const v = Math.floor(Math.random() * 256);
  buf[i] = v;
  buf[i + 1] = v;
  buf[i + 2] = v;
}

mkdirSync("public/assets/textures", { recursive: true });
await sharp(buf, { raw: { width: size, height: size, channels } })
  .png({ compressionLevel: 9 })
  .toFile("public/assets/textures/noise.png");
console.log("wrote public/assets/textures/noise.png");
