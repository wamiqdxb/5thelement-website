# 5th Element — Flagship Website: Master Plan

**Client:** 5th Element (5thelementmea.com) — Integrated Media Agency, Dubai Media City, UAE
**Tagline:** Innovate. Inspire. Influence.
**Status:** Planning Mode — awaiting approval before any production code.

---

## 0. Asset Audit (what we actually have)

Extracted from the three credential decks supplied:

| Source | Contents |
|---|---|
| `5th Element - Master Solutions Deck 2026 rev3.pptx` (105 slides) | Current 2026 brand system, logo light/dark variants, ~65 documented case studies across 8 verticals (Banking ×19, Crypto & Trading ×9, Telecom & Mobility ×9, Automotive ×7, Retail & QSR ×6, Finance & Fintech ×6, Gaming ×4, Travel & Real Estate ×5), agency stats, product suite (Engage, Amplify Surround, Amplify 360, YouTube Performance Engine), certifications wall, contact details |
| `5th element - Creds - Brand Activation - Global.pptx` (101 slides) | Activation portfolio: Otrivin launch, RAKBANK Red Lounge, RTA stands, Talabat MOTB, Atlantis Asateer Tent, Emaar Property Expo, Van Cleef pop-up, Porsche Centre, Etisalat fit-out, Perfetti Spin & Win, Kinder Bueno Rock My Room, Mirchi Neon Run, food-truck activations; team disciplines; partner logos |
| `5TH Element Creds - Perfromance Marketing.pptx` (71 slides) | Performance case studies (Crypto & Trading, Retail & QSR, Finance & Fintech, Messaging & Travel, Service Aggregators, Telecom & Mobility), full-funnel solutions, data solutions, certifications, partner logos |
| `Projects/` folder | Bio-Oil campaign summaries (Beauty/FMCG), Zoud campaign reports, SIB data (Banking), Epson media plan (Technology), 5th Element LinkedIn performance data |

**Logo (do not redesign):** geometric "5" mark composed of gradient blocks — magenta bar, blue→purple square, green quarter-circle, orange→red quarter-circle. Light and dark variants exist in the master deck (`logo_light.png`, `logo_dark.png`). We will extract the highest-resolution copies and produce an SVG trace *only if the client can't supply the original vector* (flagged as an open item).

**Verified agency facts (for copy):** 25+ years combined experience · offices in 10+ countries · 600+ publishers, 95% direct · 45+ clients · 1B data points · 65 documented campaigns across UAE, KSA, Qatar, Kuwait, Oman, Iraq · certified across Google, Meta, TikTok, Snapchat, Amazon, HubSpot, Shopify · results verified by Neurons, Nielsen, Meta, Google, MRC-accredited measurement.

**Contact:** Enquiry@5thelementmea.com · +971 50 552 96020 · Dubai Media City, UAE.

**Positioning note honoured:** Travel & Real Estate case studies will appear in the Work library but never lead any page; hero verticals are Government, Banking, Automotive, Retail, Healthcare, Beauty, FMCG, Technology, Education, Enterprise.

---

## 1. Project Architecture

**Stack decision (with reasoning):**

- **Next.js 15 (App Router) + TypeScript** — server components for fast first paint, file-based routing matching the sitemap, first-class image/font optimisation, static generation for every content page (case studies, services) so the site is CDN-cacheable, and a clean path to headless-WordPress data fetching later.
- **Tailwind CSS v4** — design tokens (colours, type scale, spacing) declared once as CSS variables; enforces the design system and keeps bundle size minimal.
- **Framer Motion** — component-level motion (reveals, hovers, page transitions) with built-in `useReducedMotion` support.
- **GSAP + ScrollTrigger** (only where needed) — the cinematic homepage scroll scenes and case-study chart reveals. GSAP is loaded lazily on routes that use it, never in the global bundle.
- **Lenis** — smooth scroll on desktop only, disabled for touch devices and `prefers-reduced-motion`.
- **Content layer: typed JSON/MDX in `/content`** — every word on the site lives in structured content files validated by Zod schemas, never hardcoded in components. This is the WordPress-migration insurance: each content type maps 1:1 to a WP custom post type + ACF field group (see §8).
- **Recharts (lazy-loaded)** — interactive campaign charts in case studies.

**Rendering model:** everything statically generated at build time except two API routes (`/api/contact`, `/api/chat`), which require a Node runtime. Deployment implications in §12.

---

## 2. Sitemap

```
/                       Home (cinematic)
/about                  Story, philosophy ("Where Art Meets Algorithm"), certifications, global reach
/services               Vertical overview hub
/services/media-products                → 9 service detail pages
    /performance-marketing  /dsp-solutions  /youtube-contextual-advertising
    /connected-tv  /retail-media  /programmatic-media
    /media-planning  /media-buying  /analytics
/services/media-ooh                     → OOH, DOOH, planning, execution, measurement, creative optimisation
/services/brand-activations             → experiential, engagement, retail, launches, events, interactive, roadshows, production
/work                   Filterable portfolio grid (by vertical / service / market)
/work/[slug]            Project detail (Challenge · Strategy · Execution · Results · KPIs)
/case-studies           Editorial index
/case-studies/[slug]    Long-form editorial case study with interactive charts
/team                   Leadership grid
/testimonials           Testimonial wall + video support
/contact                Working form + map + direct contacts
/privacy-policy         Legal
/terms                  Legal
```

Plus: `/sitemap.xml`, `/robots.txt`, custom 404, OG-image generation per page.

---

## 3. Folder Structure

```
5thelement-website/
├─ src/
│  ├─ app/
│  │  ├─ (site)/                    # public pages, static
│  │  │  ├─ page.tsx  about/  services/  work/[slug]/
│  │  │  ├─ case-studies/[slug]/  team/  testimonials/
│  │  │  ├─ contact/  privacy-policy/  terms/
│  │  ├─ api/contact/route.ts       # SMTP send + validation + spam guard
│  │  ├─ api/chat/route.ts          # AI chatbot endpoint
│  │  ├─ sitemap.ts  robots.ts  layout.tsx  not-found.tsx
│  ├─ components/
│  │  ├─ ui/          # Button, Card, Badge, Input, Accordion…
│  │  ├─ layout/      # Header, MegaNav, Footer, PageShell
│  │  ├─ sections/    # Hero, StatsBand, ServicesGrid, CaseCarousel, LogoWall…
│  │  ├─ motion/      # RevealOnScroll, CountUp, ParallaxLayer, PageTransition
│  │  └─ chat/        # Chatbot widget
│  ├─ content/                      # ALL editable content (CMS-ready)
│  │  ├─ site.json  navigation.json  homepage.json
│  │  ├─ services/*.json  projects/*.mdx  case-studies/*.mdx
│  │  ├─ team/*.json  testimonials/*.json  clients/*.json
│  │  └─ seo/*.json
│  ├─ lib/            # content loaders + Zod schemas, seo.ts, schema-org.ts, analytics.ts
│  └─ styles/         # tokens.css, globals.css
├─ public/assets/     # optimised extracted media (organised: logos/ cases/ activations/ team/)
├─ scripts/
│  ├─ extract-pptx-assets.py        # deck → organised, deduped, renamed media + manifest
│  └─ optimize-images.mjs           # sharp: AVIF/WebP + responsive sizes
└─ docs/              # this plan, design-system.md, wp-migration.md
```

---

## 4. Design System

### 4.1 Colour — CLIENT-CONFIRMED (from `5thElement_Magenta_Homepage.html` reference, 2026-07-15)

The client supplied a reference homepage that fixes the design language: **a magenta-led dark theme** — carbon/graphite foundations with violet-tinted neutrals, magenta as the single hero accent, violet for the CTA banner, and a bone light section for contrast rhythm.

| Token | Hex | Role (as used in the reference) |
|---|---|---|
| `magenta-500` | `#C8437A` | **Primary accent** — CTAs, eyebrows, stat numbers, hover states |
| `magenta-700` | `#9E2F5E` | Button hover / deep accent |
| `magenta-300` | `#D9678F` | Light accent (quote marks, arrows) |
| `violet-600` | `#6B3FA0` | Secondary accent — CTA banner background |
| `violet-800` | `#4E2D78` | Violet deep |
| `carbon` | `#0E0E12` | Base page background (hero, footer) |
| `graphite` | `#18181F` | Alternating section background |
| `slate` | `#26262F` | Cards / pills on dark |
| `slate-lt` | `#32323D` | Elevated surfaces |
| `bone` | `#F4F2F7` | Light section background (case studies) |
| `white` | `#FFFFFF` | Cards on bone |
| `ash` | `#8A8595` | Muted text (violet-tinted) |
| `dust` | `#DDDAE5` | Borders on light surfaces |
| `teal-900` | `#0D3B38` | Testimonial section background |
| `gold` | `#C9A84C` | Reserved — special client badges only |
| `success` / `warning` / `error` | `#1E9E6A` / `#B45309` / `#DC2626` | Form states (AA-tuned per surface) |

**Accessibility rule:** every text/background pair ships only after passing WCAG 2.2 AA (4.5:1 body, 3:1 large text); a contrast test runs in CI. Magenta is reserved for large text, accents and buttons — never small body text on light surfaces. `ash` on `carbon` is validated per size before use.

**Note:** the reference file's bottom "palette strip" still lists the older ember-orange values (`#E8621A` etc.) and two button shadows keep orange rgba values — treated as leftovers; the magenta tokens above (from the `:root` block actually driving the design) are canonical.

### 4.2 Typography — CLIENT-CONFIRMED (from the reference homepage)

| Level | Font | Notes |
|---|---|---|
| Display / Hero / H1–H6 | **Syne** 600–800 | The reference's display voice; tight tracking, clamps 38px → 55px+ on hero |
| Body / UI | **DM Sans** 300–500 | 15–16px body, 1.7 line-height; light weight for long copy |
| Stats / data | Syne 800, tabular-nums | Animated counters |
| Buttons / nav | Syne 700, 12–13px | Letter-spaced |
| Eyebrows / labels | DM Sans 700, 9–10px uppercase, 0.14em tracking | |

Both are Google Fonts, self-hosted via `next/font` (no runtime Google request — the reference's `<link>` approach is replaced at build time). Arabic-ready future pairing documented: IBM Plex Sans Arabic — not built now.

### 4.2b Art direction locked by the reference homepage

Section rhythm to reproduce (upgraded, not redesigned): split hero (55/45, copy left / service pills + client chips right, ghost "5E" watermark, drifting orb) → client logo bar → 3-card services grid with numbered cards → "How We Work" funnel (steps + funnel blocks) → case studies on bone → full-magenta stats bar → testimonial on deep teal → violet CTA banner → footer. Known content conflicts to reconcile with the client during homepage build: reference says "Founded 2022 · 50+ campaigns · 4 markets", master deck says "25+ years combined experience · 65 documented campaigns · 7 countries"; reference clients (Talabat, Burberry, Casio G-SHOCK, SIB, Dr. Beckmann, National Bonds, Yas Island) will seed the logo bar. Cloudflare `email-protection` placeholder links in the reference are replaced with real contact data.

### 4.3 Component Library (§5)

`Button` (primary coral / ghost / dark) · `Eyebrow` · `SectionHeading` · `StatCounter` · `ServiceCard` · `ProjectCard` · `CaseStudyHero` · `LogoWall` (marquee + grid modes) · `TestimonialCard` (photo/quote/rating/outcome, video variant) · `TeamCard` · `VerticalTabs` · `ProcessTimeline` · `FAQAccordion` · `KPIBlock` · `ChartPanel` (Recharts wrapper themed to tokens) · `BeforeAfter` slider · `MegaNav` · `Footer` · `ContactForm` · `ChatWidget` · `Breadcrumbs` · `CTASection` · `FilterBar` — all documented with props + content-schema mapping so WP editors control every string.

---

## 6. Animation Strategy

**Principle: motion tells the "art meets algorithm" story — nothing decorative.**

- **Hero:** slow gradient-field background (CSS/canvas, GPU-cheap), headline reveals by line mask, logo blocks assemble once on load (the geometric "5" is itself the loading motif).
- **Scroll narrative (GSAP ScrollTrigger):** homepage sections pin briefly while stats count up and case imagery parallaxes — max 3 pinned scenes, ~600ms each, never hijacking scroll.
- **Micro-interactions (Framer Motion):** card hover lift + gradient sheen, magnetic CTA buttons, nav underline morph.
- **Page transitions:** 250ms fade-through with shared logo anchor.
- **Charts:** draw-in on first viewport entry only.
- **Hard rules:** `prefers-reduced-motion` collapses everything to opacity fades; no animation on LCP elements; all motion code lazy-loaded; 60fps budget verified in QA on a mid-range Android phone.

## 7. User Journeys (drive every layout decision)

1. **Brand-side CMO/Marketing Director** (primary): Home → vertical proof (Work filtered to their industry) → case study with hard KPIs → Contact. Needs: credibility in 10 seconds, numbers, one obvious CTA. Analytics events at each hop.
2. **Agency partner** ("We sit behind you, not in front of your client"): Home → Media Products → Engage/Amplify/YouTube engine detail → Contact. Needs: product depth, verification partners (Neurons/Nielsen), white-label reassurance.
3. **Government/enterprise procurement:** About → certifications, global reach, team → downloadable credentials → Contact. Needs: trust signals, compliance feel, real office address.
4. **Talent:** About → Team → LinkedIn. Secondary, but the Team page carries employer-brand weight.

## 8. CMS Strategy (WordPress-ready, zero hardcoded content)

- **Now:** all content in `/content` as Zod-validated JSON/MDX. Components receive data via typed loaders — no string literals in JSX.
- **Migration path (documented in `docs/wp-migration.md`):** each schema maps to a WP custom post type + ACF JSON export (Service, Project, CaseStudy, TeamMember, Testimonial, Client, Page, Navigation, SEO fields). Loaders swap from filesystem to **WPGraphQL** behind one interface — components untouched.
- **Editable day-one via files, editable long-term via WP admin:** pages, homepage sections, services, case studies, testimonials, team, navigation, every SEO field.

## 9. SEO Strategy

- **Home meta (client-supplied, used verbatim):** title *"Digital Marketing Agency Dubai | Media agency Dubai | 5thelement"*; description *"5th Element your go to advertising agency in Dubai, expert in branding, digital, influencer marketing, programmatic ads, brand activations, and many more"*.
- **Keyword mapping:** "Best Advertising Agency in Dubai" → Home/About; "Branding Advertising Agency in Dubai" → Services hub + brand-activation vertical; "Event Advertising Agency in Dubai" → Brand Activations vertical; long-tail per service page (e.g. "programmatic advertising Dubai", "DOOH Dubai").
- Semantic HTML5 landmarks · per-page canonical · Open Graph + Twitter cards with generated OG images · XML sitemap + robots.txt · JSON-LD: `Organization` (site-wide), `BreadcrumbList`, `Service`, `FAQPage` (service FAQs), `Article` (case studies) · descriptive alt text generated during asset extraction and stored in the manifest · internal-linking pattern: every case study links its services and vertical; every service links 3 related case studies.
- Core Web Vitals as a build gate (§10). Lighthouse ≥ 95 all categories.

## 10. Performance Strategy

- Static generation for all content pages; images through `next/image` with AVIF/WebP, responsive `sizes`, blur placeholders generated at extraction time.
- Fonts self-hosted, subset, `display: swap`; zero layout shift budget (CLS < 0.05).
- GSAP/Recharts/Chat widget = dynamic imports on interaction/viewport; global JS budget ≤ 130KB gzipped.
- LCP target < 1.8s on 4G mid-range mobile; hero background is CSS gradient + tiny canvas, never a video on mobile.
- CI gate: Lighthouse CI on Home + one service + one case study, fails under 95.

## 11. Asset Extraction Workflow (PowerPoint → web)

`scripts/extract-pptx-assets.py` (run per deck, already proven on the three creds decks):

1. Unzip deck → walk `ppt/media/` + slide XML to associate each image with its slide and heading context.
2. Dedupe by content hash (the decks repeat logos heavily) → classify: logos / case imagery / activation photos / certification badges / charts / screenshots.
3. Rename semantically (`cases/banking/scb-priority-cashback-01.jpg`), write `manifest.json` with source slide, suggested alt text, and associated case-study slug.
4. Parse case-study slides (the OBJECTIVE/MARKET/DURATION/RESULTS pattern is consistent) → draft `content/projects/*.mdx` with real KPIs, clearly marking any gap as `placeholder: true` for easy client replacement.
5. `optimize-images.mjs` (sharp): AVIF + WebP + fallback, 5 responsive widths, blur placeholder, strips EXIF.
6. `.wdp`/HD-photo files converted via ImageMagick; SVGs sanitised.

## 12. Deployment Plan (Hostinger)

**CONFIRMED: Hostinger VPS (Path A).** Node 20, Next.js `standalone` build behind Nginx reverse proxy, PM2 process manager, HTTPS via Hostinger SSL. Contact form sends through **Hostinger SMTP** (nodemailer) to Enquiry@5thelementmea.com; chatbot API route lives on the same server.

Staging subdomain first, production config committed (`.env.example`, caching headers, redirects), automated build must pass with **zero** TS/ESLint/console/hydration errors before any deploy.

**Contact form spec:** client + server validation, honeypot + time-trap + rate limiting (Cloudflare Turnstile optional if client approves the free account), success/error states, GA4 events (`form_submit`, `form_error`).
**Chatbot:** Claude API behind `/api/chat`, grounded on a generated knowledge file (services, FAQs, case-study index), with lead-capture handoff to the contact endpoint and meeting-booking link. Requires an Anthropic API key from the client (flagged: small monthly cost).
**Analytics:** GA4 + conversion events; cookie-consent banner (privacy-first defaults).

## 13. Timeline (approval-gated, matching your workflow)

| Phase | Scope | Duration | Gate |
|---|---|---|---|
| 0 | This plan | done | **← Your approval** |
| 1 | Repo scaffold, design tokens, asset extraction from all decks, content schemas | 2–3 days | build passes |
| 2 | **Homepage** (full cinematic build) | 4–5 days | build + visual preview + self-review → **your approval** |
| 3 | Services hub + 3 vertical pages + 9 service details | 4–5 days | per-page review |
| 4 | Work grid + project details (from extracted decks) | 3–4 days | per-page review |
| 5 | Case studies (editorial + charts) | 3–4 days | per-page review |
| 6 | About, Team, Testimonials | 2–3 days | per-page review |
| 7 | Contact (working form), chatbot, legal pages | 2–3 days | functional test |
| 8 | Full QA: a11y audit, Lighthouse, cross-device, SEO validation | 2–3 days | — |
| 9 | Staging deploy → production on Hostinger | 1–2 days | **launch approval** |

**Total: ~4.5–5.5 weeks** of build time with review turnarounds.

---

## Client decisions log

| Item | Status |
|---|---|
| Palette | ✅ Confirmed 2026-07-15 — magenta dark theme per `5thElement_Magenta_Homepage.html` reference (§4.1) |
| Typography | ✅ Syne + DM Sans (from the same reference) |
| Hosting | ✅ Hostinger VPS (Path A, §12) |
| Team photos/bios | ✅ Deferred — client will add via WordPress later; clearly-marked placeholders ship at launch |
| Logo file | ⚠️ White-on-transparent logo supplied in chat — need the actual file saved to disk (drop it in Downloads or the project folder); deck-extracted gradient PNG used for light surfaces meanwhile. Vector (SVG/AI) still ideal if available |
| Anthropic API key (chatbot) | ⏳ Open — can defer chatbot to Phase 7 decision |
| Homepage stats copy | ⏳ Reconcile "Founded 2022 / 50+ campaigns / 4 markets" (reference) vs "25+ yrs experience / 65 campaigns / 7 countries" (master deck) at homepage review |
