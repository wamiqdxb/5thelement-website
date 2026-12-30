# Architecture

> Living document — update whenever a structural decision changes. Last updated: 2026-07-24 (v1.10 production pass).

## Current state (v1.10) — deltas from Phase 1

- **Motion is custom Canvas 2D + CSS, no Framer Motion.** The hero (logo → orbit particle field, `motion/AetherField.tsx`), the realistic Earth globe (`motion/Globe.tsx`, per-pixel NASA Blue Marble texture with country pins), and the scroll-pinned **Work That Moved** reel (`motion/WorkReel.tsx`) are hand-rolled with zero per-frame allocation. Native scrolling is never hijacked — a JS smooth-scroll layer was tried and removed (compositor-thread scrolling beats it on canvas-heavy pages).
- **Routes**: `/` (homepage), `/case-studies` (the primary portfolio showcase — three buckets: Media Products, OOH/DOOH, Brand Activations), `/work/[slug]` (deep-dive case pages), `/[locale]` and `/[locale]/case-studies` for `ar`, `zh`, `ru`, `es`. `zh`/`ar`/`es`/`ru` render the full homepage structure from `content/homepage.<code>.json`; a compact template remains as the fallback for future locales without one. Arabic is RTL.
- **Fonts**: Archivo (wdth axis) + Inter + JetBrains Mono via next/font; Noto Sans Arabic on `/ar`. Chinese deliberately uses platform CJK faces — Google slices Noto Sans SC into 101 files, an unreliable cold-build dependency (see the note in `src/app/[locale]/page.tsx`).
- **Assistant**: `/api/chat`, grounded exclusively on `/content` facts, per-IP rate limited, graceful fallback without `ANTHROPIC_API_KEY`. Collects enquiries. See `docs/assistant/`.
- **Media pipeline**: 30 activation films cut to site-spec loops (1600×900, CRF 23, muted, faststart) in `public/assets/reel/` — see `scripts/cut-montage.ps1` heritage and the deploy docs.
- **Deploy kit**: `scripts/deploy.sh` + `ecosystem.config.js` + `deploy/nginx.conf.example` (see `deployment.md`).
- **Internal review portal** (`/review`, pre-launch only): password-gated, `noindex`, not linked from navigation. Team browses the real site with a Review Mode toggle and leaves Figma-style comments; a shared dashboard filters/exports them. See `docs/review-portal.md` for the full architecture and how to remove it later.

## Overview

Production website for 5th Element (5thelementmea.com), built as a statically-generated Next.js application with a file-based content layer designed for later migration to headless WordPress. Deployed on a Hostinger VPS.

## Stack

| Layer | Choice | Why |
|---|---|---|
| Framework | Next.js 15+ (App Router) | Static generation per page, React Server Components (less client JS), file-based routing that mirrors the sitemap, first-class image/font optimisation |
| Language | TypeScript (strict) | Maintainability for future developers; content schemas are typed end-to-end |
| Styling | Tailwind CSS v4 | Design tokens declared once in `@theme`; utility classes keep CSS bundle minimal and consistent |
| Motion | Framer Motion (LazyMotion) + CSS keyframes | See `animation-guidelines.md` |
| Content validation | Zod | Every content file is parsed and validated at build time — a malformed content file fails the build, never ships |
| Charts (case studies, later phase) | Recharts, dynamically imported | Only loads on pages that chart |
| Email | Nodemailer via Hostinger SMTP | See `deployment.md` |

## Rendering model

- **Every public page is statically generated at build time** (`generateStaticParams` for dynamic routes). No page fetches data at request time.
- **Two API routes require the Node runtime**: `/api/contact` (form → SMTP) and `/api/chat` (chatbot, later phase). This is why deployment is `next start` (standalone) rather than static export.
- Client components are leaves only (motion wrappers, mobile nav, consent banner, counters). Sections are server components fed validated content.

## Directory layout

```
5thelement-website/
├─ docs/                    # this documentation suite (keep updated)
├─ content/                 # ALL editable content — JSON per type (see cms-structure.md)
├─ public/assets/           # optimised media: logos/ clients/ cases/ team/ og/
├─ assets-src/              # raw extracted deck media + manifest (not served; gitignore large)
├─ scripts/
│  ├─ extract-pptx-assets.py   # PPTX → assets-src with dedupe + manifest
│  └─ optimize-images.mjs      # sharp → public/assets responsive derivatives
├─ src/
│  ├─ app/                  # routes, metadata, sitemap.ts, robots.ts, not-found.tsx, api/
│  ├─ components/
│  │  ├─ ui/                # Button, Eyebrow, SectionHeading… (pure, content-agnostic)
│  │  ├─ layout/            # Header, Footer, SkipLink
│  │  ├─ sections/          # Homepage/section blocks (server components, take typed props)
│  │  ├─ motion/            # Reveal, CountUp, MotionProvider (client)
│  │  └─ analytics/         # Analytics.tsx (GA4 + Clarity), CookieConsent.tsx
│  └─ lib/
│     ├─ schemas.ts         # Zod schemas — single source of truth for content shape
│     ├─ content.ts         # loaders: read /content, validate, return typed data
│     ├─ seo.ts             # metadata helpers (canonical, OG, twitter)
│     └─ schema-org.ts      # JSON-LD builders (Organization, Breadcrumb, FAQ, Article)
```

## Key invariants (enforced in review)

1. **No user-facing string literals inside components.** All copy flows from `/content` through `lib/content.ts`. This is the WordPress-migration guarantee.
2. **Components take typed props; loaders are called only in route files** (`page.tsx`/`layout.tsx`), so swapping the data source (filesystem → WPGraphQL) touches `lib/content.ts` only.
3. **Client components are minimal leaves.** Adding `"use client"` to a section requires a reason documented in the PR/commit.
4. **Every image goes through `next/image`** with explicit `sizes`; every icon is inline SVG with `aria-hidden` unless meaningful.
5. **Build must be clean**: zero TypeScript errors, zero ESLint warnings-as-errors, zero console errors at runtime, zero hydration warnings.

## Environment variables

Declared in `.env.example` (never commit `.env*` with real values):

| Var | Purpose |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | Canonical origin, used by metadata/sitemap |
| `NEXT_PUBLIC_GA4_ID` | GA4 measurement ID (analytics load only when set + consent given) |
| `NEXT_PUBLIC_CLARITY_ID` | Microsoft Clarity project ID (same gating) |
| `NEXT_PUBLIC_GSC_VERIFICATION` | Google Search Console meta verification token |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASS` | Hostinger SMTP for contact form |
| `CONTACT_TO_EMAIL` | Enquiry inbox |
| `ANTHROPIC_API_KEY` | Chatbot (later phase) |

## Decision log

- **2026-07-15** — Scaffolded with create-next-app → **Next.js 16.2** (Turbopack builds, no `next lint`, async request APIs). Node 24 LTS installed via winget on the dev machine.
- **2026-07-15** — Palette/typography locked from client reference HTML (see `design-system.md`); Hostinger VPS confirmed (see `deployment.md`).
- **2026-07-15** — Nav links on the Homepage anchor to in-page sections until the corresponding routes exist (no broken links rule). Replace with real routes as pages ship.
- **2026-07-16** — **framer-motion dropped from the homepage** in favour of IntersectionObserver + CSS transitions: −70KB JS, TBT best-run 550ms→51ms. Dependency kept for future pages that genuinely need it.
- **2026-07-16** — `experimental.inlineCss` enabled (Tailwind output ~8KB; removes the render-blocking stylesheet request). Revisit if CSS grows past ~20KB.
- **2026-07-16** — Hero noise texture pre-rasterized to a 128px PNG tile (`scripts/generate-noise.mjs`) — inline SVG `feTurbulence` was costing ~800ms Style & Layout under 4x CPU throttle.
- **2026-07-16** — Fonts loaded as **variable** files (Syne + DM Sans, one woff2 each, ~71KB total) instead of per-weight files.
- **2026-07-16** — Homepage v1 verification: build/TS/ESLint clean, console clean, a11y 100 / best-practices 100 / SEO 100 (Lighthouse). Desktop perf 100 (LCP 673ms). Mobile perf 78–94 across runs on the dev machine (unstable due to background load); the ≥95 gate is enforced on staging (deployment.md).
- **2026-07-17 (Signal v3)** — Client retired Spectrum; approved concept v3 "The Signal" (see `homepage-redesign-concept.md`). Rebuilt: monochrome editorial (white canvas / ink chapters), fonts **Bricolage Grotesque + Instrument Sans + Space Mono**, bespoke cursor system (`SignalCursor` — dot, PLAY/VIEW/DRAG labels, magnetic CTAs, cursor-chasing previews via data attributes), Signal gradient-line motif (hero draw + scroll-progress line + terminus underline), sticky-column funnel storytelling (no scroll hijack, no GSAP — rAF/IO/CSS achieve the concept's motion at lower cost), `/work/[slug]` interim case pages (SSG from the same content layer; keeps gallery links real until the Work phase). HD transcodes (`*-hd.mp4`, CRF 23 1280w) for large surfaces. Verified: build/lint/console clean, a11y 100 / BP 100 / SEO 100, desktop perf 98 (LCP 1.1s, TBT 14ms, CLS 0). Mobile validated for overflow/stacking; throttled mobile score deferred to staging per previous note.
- **2026-07-16 (Spectrum redesign, retired)** — Client rejected v1 design direction; approved "The Spectrum" concept (see `homepage-redesign-concept.md`). Homepage rebuilt: white canvas, spectrum palette, 9 real campaign videos (ffmpeg pipeline `scripts/transcode-videos.ps1`, poster-first, deferred until window load), 35 sliced client logos (`scripts/slice-logo-wall.py`), velocity-reactive marquees, `<details>` capability index. Verification: build/lint/console clean, a11y 100 / BP 100 / SEO 100, desktop perf 98 (LCP 1.1s), observed unthrottled LCP 319 ms, CLS 0, total weight 1.4 MB. Mobile *simulated* perf noisy/low on the loaded dev machine (Lantern extrapolation disagrees with observed by >10x) — final mobile number must come from staging. Ready levers if staging <95: subset display font, inline hero poster, prune Reveal instances.
