# Animation Guidelines

**Principle: motion supports the story — never decoration for its own sake.** Every animation must answer "what does this help the visitor understand or feel?"

## System

| Tool | Used for | Loaded |
|---|---|---|
| CSS keyframes/transitions | Entrance fades, hovers, ambient drift (orb), pulse dots, in-view reveals | Always (bytes, GPU-cheap) |
| IntersectionObserver + rAF (30-line client components) | `Reveal` (adds `.is-revealed`), `CountUp` | Tiny client leaves |
| Framer Motion | **Not used on the homepage** — measured +70KB JS and tripled TBT for effects CSS covers. Reach for it only when a future page needs orchestrated/gesture animation | Per-route, only if justified |
| GSAP + ScrollTrigger | Reserved for later cinematic scenes (case-study charts, pinned narratives) | Dynamically imported per-route, never global |

## Motion vocabulary (keep consistent)

- **Reveal:** fade + 28px rise, `cubic-bezier(.16,1,.3,1)`, 600–700ms, staggered 80–120ms, triggers once at 20% in-view.
- **Hover:** ≤ 4px translate / 250ms; cards lift with shadow; service cards draw a 3px top accent line (scaleX from left, 350ms).
- **Counters:** count up over ~1.2s when the stats band enters view; SSR renders the final value so no-JS/reduced-motion users see real numbers.
- **Ambient:** hero orb drifts on a 12s loop at ≤ 0.12 opacity; eyebrow dot pulses 2s. Both `aria-hidden`, both pause under reduced motion.
- **Page transitions:** none in Phase 1 (fastest LCP); revisit after more pages exist.

## Hard rules

1. `prefers-reduced-motion: reduce` → all transforms/loops collapse to simple opacity or nothing. Implemented globally in CSS **and** via `useReducedMotion` in motion components.
2. Never animate the LCP element's opacity from 0 via JS — hero h1 animates with CSS only (content visible immediately if JS fails).
3. Animate only `transform` and `opacity` (compositor-friendly). No layout-affecting properties.
4. Scroll is never hijacked. Pinned scenes (future) cap at ~600ms equivalent and must be skippable.
5. 60fps verified on a mid-range Android before any phase approval.
6. No autoplaying video on mobile; ambient canvas/video assets pause off-screen.

## Adding motion — checklist

- [ ] Serves comprehension or brand feel (write down which)
- [ ] transform/opacity only
- [ ] Reduced-motion fallback
- [ ] No CLS introduced (reserve space before animating)
- [ ] Bundle impact assessed (GSAP stays route-local)
