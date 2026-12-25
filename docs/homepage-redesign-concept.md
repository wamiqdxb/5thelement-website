# Homepage Concept v3 — "THE SIGNAL"

> Status: awaiting client approval. No code until approved. Supersedes v2 "Spectrum" (built 2026-07-16, retired by client direction: "too structured and corporate — I want a digital experience").
> References studied live with full-page captures: **noth.in** (typography + cursor + inversion rhythm), **rga.com** (type-as-hero confidence), **ryanritzenthaler.com** (playful media windows), **fortvega.com** (persistent motif + numbered index, Awwwards nominee).

## What each reference actually taught us

| Reference | Lesson taken (never copied) |
|---|---|
| noth.in | Extreme scale contrast (tiny mono labels vs colossal statements) · white→black **inversion rhythm** between chapters · cursor as a character (morphs, labels, previews) · one-line editorial captions · "( parenthetical )" section labels |
| R/GA | The headline IS the hero; no decoration needed when type has conviction |
| Ritzenthaler | Media windows that feel alive and touchable |
| Fort Vega | One persistent motif travelling the whole page + a numbered editorial index for services |

## The big idea

**5th Element moves brands through a funnel. The page IS the funnel.**
A single thin gradient line — **the Signal** — is born under the H1, threads through every chapter, becomes the Discovery→Engagement→Conversion pathway in the funnel scene, and terminates at the contact CTA. One connected system, literally drawn as one connected line. Everything else is monochrome editorial: white canvas, ink type, black chapters for inversion — brand colour appears only in the Signal, one accent per chapter, and CTAs.

## Typography (noth.in philosophy, production-ready fonts)

| Role | Font (Google Fonts, self-hosted) | Why |
|---|---|---|
| Display / H1–H2 | **Bricolage Grotesque** 800 (SemiExpanded for the H1) | Heavy, characterful grotesque with editorial personality — the closest legally available voice to noth.in's confidence without imitating it |
| Body / UI | **Instrument Sans** 400/500 | Clean neo-grotesque (Helvetica feeling), excellent at small sizes |
| Labels / eyebrows / data | **Space Mono** 400/700 | Mono "( SECTION )" labels, KPI tags, captions — the technical/editorial counterpoint |

Scale system: labels 11px mono · body 15–16px · captions 20px · H2 clamp(2.2rem→6rem) · H1 clamp(2.8rem→11rem) nearly edge-to-edge. Generous negative space everywhere (noth.in breathes; we breathe).

## Cursor system (desktop, pointer:fine only)

A small ink dot (mix-blend-difference so it stays visible on any surface) that:
- **grows** over links/buttons · **magnetic pull** on primary CTAs (button leans toward cursor ≤6px)
- **morphs into a labelled pill**: `PLAY` over hero video, `VIEW` over case rows, `DRAG` over testimonials
- **carries media**: over discipline rows and client names, a small live preview card chases the cursor (the noth.in signature, reinterpreted)
Native cursor never hidden for keyboard/touch/reduced-motion users; every cursor behaviour has a non-cursor equivalent (focus states, tap).

## Section flow + wireframe

```
┌──────────────────────────────────────────────────────────────┐
│ HEADER — INK, always sticky                    [dark #0E0E12] │
│ ⬢ 5th Element (white logo + name) · Work Disciplines Clients │
│   Contact · [Start a project →] pill · white text, AA        │
├──────────────────────────────────────────────────────────────┤
│ 01 THE STATEMENT                                    [white]   │
│  ( INTEGRATED MEDIA AGENCY — DUBAI )        ← mono label      │
│                                                              │
│  WHERE ART                                                   │
│  MEETS                    ← true H1, Bricolage 800,          │
│  ALGORITHM.                 clamp → 11rem, ink; the          │
│  ────────────✦              Signal line draws out from       │
│                             the final period                  │
│  [Start a project →] [Watch the reel]                        │
│  ┌────────────────────────────────────────────┐              │
│  │  cinematic showreel band (edge-to-edge,    │ cursor: PLAY │
│  │  scales 94%→100% as you scroll into it)    │              │
│  └────────────────────────────────────────────┘              │
├──────────────────────────────────────────────────────────────┤
│ 02 THE INDEX — disciplines            [INVERTS TO INK]        │
│  ( 01 — WHAT WE DO )                    ← parked top-right   │
│                                                              │
│  ① MEDIA PRODUCTS          ← colossal white type rows;       │
│  ② OOH / DOOH                hover → live campaign clip      │
│  ③ BRAND ACTIVATIONS         chases the cursor; mono         │
│                              sub-list types itself out:      │
│     Performance Marketing / DSP / YouTube Contextual /       │
│     Retail Media / CTV  (per row, real sub-services)         │
│  mobile: tap-to-expand accordion, inline clip                │
├──────────────────────────────────────────────────────────────┤
│ 03 ONE CONNECTED SYSTEM — the funnel   [ink → white]          │
│  pinned scroll scene (~2.5 viewports):                        │
│  the Signal line draws across three stations as you scroll — │
│  DISCOVERY   audience data points gather onto the line       │
│  ENGAGEMENT  the line splits into channels; real campaign    │
│              frames (CTV / social / OOH / live) snap on      │
│  CONVERSION  lines reconverge into live counters:            │
│              250K+ installs · 440 leads · 65 campaigns       │
│  reduced-motion/mobile: elegant 3-panel editorial spread     │
├──────────────────────────────────────────────────────────────┤
│ 04 SELECTED TRANSMISSIONS — work           [white]            │
│  editorial gallery, alternating rhythm:                       │
│  ┌──────────────────────────────┐                            │
│  │ TUMI — full-bleed video      │  ( TUMI )                  │
│  └──────────────────────────────┘  "One launch. Every        │
│  ┌────────────┐  ┌─────────────┐   screen."                  │
│  │ AL HILAL   │  │ G-20        │  KPI tags in mono:          │
│  │ 250K+ inst.│  │ world stage │  cursor: VIEW               │
│  └────────────┘  └─────────────┘                             │
│  + Five Guys DXB · Talabat · Sensodyne (second row rhythm)   │
│  each row → /work/[slug] detail page (routes prepared,       │
│  activated in the Work phase)                                │
├──────────────────────────────────────────────────────────────┤
│ 05 IN GOOD COMPANY — clients               [white]            │
│  NOT a logo wall: an editorial type index —                   │
│  client names set in grotesque columns (Emirates, McDonald's,│
│  Amazon, stc, FAB, Binance, Talabat, Toyota, …45+);          │
│  hovering a NAME summons its real logo tile chasing the      │
│  cursor + sector tag; names dim, hovered name inks solid     │
│  mobile: compact tile grid (the 35 sliced logos)             │
├──────────────────────────────────────────────────────────────┤
│ 06 FIELD NOTES — testimonials              [white]            │
│  one quote at a time at editorial scale (Bricolage light),   │
│  mono attribution, horizontal drag (cursor: DRAG) with a     │
│  progress line; 1 real quote now, placeholders marked        │
├──────────────────────────────────────────────────────────────┤
│ 07 TERMINUS — contact + footer         [INVERTS TO INK]       │
│  the Signal line arrives and underlines:                      │
│  "Start something." + magnetic CTA pill                       │
│  contact block · footer (nav, legal, © ) — bookends the      │
│  dark header                                                  │
└──────────────────────────────────────────────────────────────┘
```

## Motion strategy

| Layer | Tool | Notes |
|---|---|---|
| Smooth scroll | Lenis (desktop, disabled touch/reduced-motion) | The editorial glide |
| Funnel pin + Signal line draw + hero video scale | GSAP ScrollTrigger, dynamically imported on this route only | The two moments that genuinely earn GSAP |
| Cursor + magnetic + chasing previews | Bespoke ~120-line rAF module (lerped transforms) | No library needed |
| Reveals, inversion fades, type-out sub-lists | Shared IntersectionObserver + CSS (existing system) | Proven fast |
| Video | Poster-first, deferred until window load, IO play/pause (existing `CampaignVideo`) | LCP stays text |

Hard rules carried forward: LCP element is the H1 (transform-only entrance), all motion transform/opacity, reduced-motion collapses everything to static editorial layouts, no-JS sees full content, CLS 0. Perf gate: desktop ≥95 locally; mobile validated on staging (dev machine simulation unreliable — documented in architecture.md).

## Asset integration (everything already extracted + optimized)

| Section | Assets |
|---|---|
| Hero reel | `showreel.mp4` loop (upgrade: re-transcode at CRF 23 1280w for HD sharpness; hero band is large) |
| Disciplines previews | Media Products → ICC clip + performance screenshots · OOH/DOOH → Five Guys DXB airport + G-20 · Activations → TUMI + Talabat + Christmas build |
| Funnel frames | campaign screenshots (performance deck) + real KPIs (Al Hilal 250K+/15K accounts, Western Union 440 leads, SCB 160/165 leads) |
| Work gallery | 6 campaign videos + posters, KPI data from the master deck case library |
| Clients | the 35 sliced logo tiles (names typeset; tiles as cursor previews) |
| Testimonial | 1 verified quote; 2-3 more requested from client |

Video quality pass: re-transcode the four largest-surface clips at higher bitrate (CRF 23–24, 1280w) with `scripts/transcode-videos.ps1` so full-bleed placements are sharp; small preview variants stay light.

## Colour discipline

Header/footer/index/terminus: ink `#0E0E12`, white type. Main canvas: white, ink type, `#5B5666` support text. Accent: brand magenta `#E0158A` strictly for the Signal line (as a magenta→violet gradient), link hovers, and primary CTAs. Nothing else is coloured. WCAG 2.2 AA everywhere, verified per pairing as before.
