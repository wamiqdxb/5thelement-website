# Design System

> **SUPERSEDED for public pages (2026-07-16):** the client approved the "Spectrum" redesign — white canvas + bright logo-derived palette. Canonical tokens live in `src/app/globals.css` `@theme`; the concept and palette table are in `homepage-redesign-concept.md`. Current system: paper `#FFFFFF` canvas, ink `#0E0E12` type, spectrum accents magenta `#E0158A` / violet `#7C3AED` / blue `#2563EB` / lime `#84CC16` / coral `#FF6B35`, mute `#5B5666` body text, Syne (display, wide — mobile clamps sized for ~0.78em/char) + DM Sans. Bright colours are fills/large type only, never small body text. The dark-magenta system below is retained for reference and for dark surfaces (footer, consent card).

## Brand

- **Name:** 5th Element (5th Element MEA)
- **Tagline:** Innovate. Inspire. Influence.
- **Voice:** confident, measurable, premium; "art meets algorithm".
- **Logo:** supplied mark (white-on-transparent variant for dark surfaces; gradient "5" mark from the master deck for light surfaces). Never redrawn, recoloured, or distorted. Minimum clear space = height of the mark's bar; minimum render size 24px.

## Colour tokens

Dark-first design. The page lives on `carbon`; sections alternate `carbon` → `graphite` → `bone` for rhythm.

| Token | Hex | Usage |
|---|---|---|
| `magenta` | `#C8437A` | Primary accent: CTAs, eyebrows, stat numbers, active/hover accents |
| `magenta-deep` | `#9E2F5E` | Button hover |
| `magenta-light` | `#D9678F` | Quote marks, arrows, subtle accents on dark |
| `violet` | `#6B3FA0` | CTA banner background, secondary accent |
| `violet-deep` | `#4E2D78` | Violet hover / gradients |
| `carbon` | `#0E0E12` | Base background (hero, footer) |
| `graphite` | `#18181F` | Alternate section background |
| `slate` | `#26262F` | Cards, pills on dark |
| `slate-light` | `#32323D` | Elevated/hover surfaces |
| `bone` | `#F4F2F7` | Light section background |
| `white` | `#FFFFFF` | Text on dark; cards on bone |
| `ash` | `#8A8595` | Muted text — see contrast rules |
| `ash-light` | `#A7A1B3` | Muted text on `panel` surfaces (AA at small sizes) |
| `dust` | `#DDDAE5` | Borders/dividers on light |
| `teal-deep` | `#0D3B38` | Testimonial section background |
| `gold` | `#C9A84C` | Reserved: premium client badges only |
| `success` | `#1E9E6A` | Form success |
| `warning` | `#B45309` | Warnings |
| `error` | `#F87171` (on dark) / `#DC2626` (on light) | Validation errors |

### Contrast rules (WCAG 2.2 AA — enforced, Lighthouse a11y = 100 on 2026-07-16)

- `white` on `carbon`/`graphite`/`panel`/`violet`/`teal-deep`/`magenta`: passes AA at all sizes. Stat-band labels on magenta use **full white** (opacity-reduced white fails at 12px).
- `ash` (#8A8595): body text on `carbon`/`graphite` only. On `panel` (#26262F) small text uses **`ash-light` (#A7A1B3)** — plain ash measures 4.19:1 there.
- **`magenta` is a fill/large-text colour only** (4.16:1 on carbon). Small labels, eyebrows, and column headings use `magenta-light` on dark surfaces and `magenta-deep` on light surfaces (`Eyebrow` component `tone` prop encodes this).
- Muted footer/legal text: minimum `ash` on carbon; never white below 40% opacity for real text. Logo-bar client names: white/55 resting, white/85 hover.
- Focus ring: 2px `magenta-light` outline + 2px offset (global `:focus-visible`).

## Typography

Self-hosted via `next/font/google` (zero external requests, zero CLS).

| Role | Font / weight | Size (fluid) |
|---|---|---|
| Hero display | Syne 800 | `clamp(2.4rem, 3.8vw + 1rem, 3.6rem)`, lh 1.08, ls -0.02em |
| H2 section | Syne 800 | `clamp(1.9rem, 3vw, 2.8rem)`, lh 1.1 |
| H3 card | Syne 700 | 1.05–1.2rem |
| Body | DM Sans 300/400 | 15–16px, lh 1.7 |
| Small/captions | DM Sans 400 | 12–13px, lh 1.5 |
| Eyebrow labels | DM Sans 700 | 10px, uppercase, ls 0.14em |
| Buttons/nav | Syne 700 | 12–13px, ls 0.02em |
| Stats | Syne 800 tabular-nums | 2–2.8rem |

Heading hierarchy is semantic: exactly one `h1` per page; sections use `h2`; cards `h3`. Visual size never dictates heading level.

## Spacing & layout

- Section padding: `py-24` desktop (96px), `py-16` mobile; horizontal gutter 48px desktop / 20px mobile (`px-5 md:px-12`).
- Max content width: 1440px, centered.
- Grid: services 3-col → 1-col below `lg`; hero 55/45 split → stacked below `lg`.
- Radius: 4px buttons/badges, 6px cards/pills, 8px large panels.
- Borders on dark: `rgba(255,255,255,.06–.1)`; on light: `dust`.

## Imagery

- Photography: real campaign/activation imagery from client decks, optimised (see asset pipeline). Dark-treated overlays where text sits on images.
- Icons: 1.8px-stroke line icons, inline SVG, `currentColor`.
- Ghost typography ("5E" watermark) at ≤ 3% white opacity — decorative, `aria-hidden`.

## Interactive states

Every interactive element defines: default / hover / focus-visible / active / disabled. Hover transforms ≤ 4px translate, 150–250ms ease. Buttons: magenta fill → magenta-deep hover + shadow lift; ghost: white 18% border → magenta border + text.
