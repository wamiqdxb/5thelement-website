// Generates the default Open Graph image (1200x630) — Spectrum brand direction.
// Run: node scripts/generate-og.mjs
import { mkdirSync } from "node:fs";
import sharp from "sharp";

const svg = `<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="spectrum" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#E0158A"/>
      <stop offset="35%" stop-color="#7C3AED"/>
      <stop offset="65%" stop-color="#2563EB"/>
      <stop offset="100%" stop-color="#FF6B35"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="#FFFFFF"/>
  <rect x="0" y="0" width="1200" height="14" fill="url(#spectrum)"/>
  <text x="90" y="180" font-family="Arial, sans-serif" font-size="24" font-weight="bold" letter-spacing="7" fill="#0E0E12">5TH ELEMENT · INTEGRATED MEDIA AGENCY · DUBAI</text>
  <text x="86" y="310" font-family="Arial, sans-serif" font-size="88" font-weight="800" fill="#0E0E12">Where art meets</text>
  <text x="86" y="415" font-family="Arial, sans-serif" font-size="88" font-weight="800" fill="url(#spectrum)">algorithm.</text>
  <text x="90" y="520" font-family="Arial, sans-serif" font-size="26" fill="#5B5666">Innovate. Inspire. Influence.</text>
  <rect x="0" y="616" width="1200" height="14" fill="url(#spectrum)"/>
</svg>`;

mkdirSync("public/assets/og", { recursive: true });
await sharp(Buffer.from(svg)).png().toFile("public/assets/og/home.png");
console.log("wrote public/assets/og/home.png");
