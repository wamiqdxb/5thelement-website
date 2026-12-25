# Component Library

> Update when components are added/changed. Props are typed in each component file; this is the catalogue and usage contract.

## Conventions

- `ui/` components are pure and content-agnostic (never import content).
- `sections/` components are **server components** that receive validated content objects as props — one section per homepage/section block. They never fetch.
- `motion/` components are client leaves wrapping children (`Reveal`, `CountUp`).
- Every component: keyboard accessible, focus-visible ring, honours `prefers-reduced-motion`.

## ui/

| Component | Purpose / notes |
|---|---|
| `Button` | Variants: `primary` (magenta), `ghost`, `light` (for violet/bone surfaces). Renders `<a>` or `<button>` via `href` presence. |
| `Eyebrow` | Uppercase label with accent line/dot. `tone="dark"\|"light"` picks the AA-safe magenta variant for the surface. |
| `SectionHeading` | Eyebrow + h2 + optional description, alignment variants. |
| `Container` | Max-width 1440 + responsive gutters. |
| `Chip` | Client-name pill (hero trust row). |
| `Tag` | Small bordered capability tag (service cards). |

## layout/

| Component | Purpose / notes |
|---|---|
| `SkipLink` | First focusable element, jumps to `#main`. |
| `Header` | Fixed, blurred, bordered. Desktop links + CTA; mobile disclosure menu (client component, focus-trapped, `aria-expanded`). Nav data from `content/navigation.json`. |
| `Footer` | Brand blurb, link columns, contact, copyright. Data-driven. |

## sections/ (Homepage set)

| Component | Content key (`homepage.json`) | Notes |
|---|---|---|
| `Hero` | `hero` | 55/45 split; left: eyebrow, h1 (accent span), body, CTAs, stat row; right: service pills, trusted-by chips, ghost mark, drifting orb (CSS, `aria-hidden`). |
| `LogoBar` | `clients` (via `clients.json`) | Marquee-free name row (logo images when supplied). |
| `Services` | `services` | 3 numbered cards, top accent line on hover, tags. |
| `Process` | `process` | Steps list + funnel panel with animated blocks. |
| `CaseHighlights` | `cases` | Bone section; 3 cards with badge, copy, link. Links go to `/work/[slug]` once built (anchor placeholders until then). |
| `StatsBar` | `stats` | Full-magenta band, `CountUp` numbers. |
| `Testimonial` | `testimonial` | Teal band, quote mark, source. |
| `CtaBanner` | `cta` | Violet band, split heading/body, buttons, contact line. |

## motion/

| Component | Purpose |
|---|---|
| `Reveal` | In-view fade-up (once) via IntersectionObserver + `.reveal`/`.is-revealed` CSS classes; staggerable via `delay`. Static under reduced-motion and no-JS (noscript + `scripting: none` fallbacks). No animation library. |
| `CountUp` | rAF-based stat counter, triggers in view; server-renders the final value (SEO / no-JS / reduced-motion all see real numbers). |

## analytics/

| Component | Purpose |
|---|---|
| `CookieConsent` | Banner, localStorage persistence (`5e-consent`), accept/decline, accessible dialog semantics. Declining loads nothing. |
| `Analytics` | Injects GA4 + Clarity `<Script>` only when env IDs exist **and** consent granted. Exposes `track(event, params)` helper. |

## Adding a component — checklist

1. Decide layer (`ui`/`sections`/`motion`). Server by default.
2. Type props; no content literals.
3. States: hover/focus-visible/active/disabled; reduced-motion path.
4. Add row to this file.
