# CMS Structure & WordPress Migration Path

> Contract: **no user-facing copy is hardcoded**. Everything an editor might
> change lives in `/content` and is validated by `src/lib/schemas.ts` (plus the
> locale schema inside `src/lib/content.ts`). A content change that breaks a
> schema **fails the build** with a readable error — bad copy can never reach
> production silently.

## Content files (current)

| File | Validated by | What it controls | Maps to (WordPress) |
|---|---|---|---|
| `content/site.json` | `SiteSchema` | Brand name, legal name, tagline, contact (email / address / locations / **WeChat ID**), social links, footer blurb + copyright + contact heading, assistant labels (EN) | ACF Options page |
| `content/navigation.json` | `NavigationSchema` | Header links (About Us / Clients / Case Studies / Contact Us) and footer columns | WP Menus |
| `content/homepage.json` | `HomepageSchema` | Every homepage act: hero (headline lines, lead, CTA), network stats (750+/22/70), disciplines rows (+ portrait videos), connected system stages, **Work That Moved** items (title, KPI, description, media, count label), global presence heading/stats, roster heading/body, voices quote + certifications, closing action | "Homepage" page + ACF flexible content (one block per section) |
| `content/homepage.zh.json` | `HomepageSchema` | The **entire Chinese homepage** — same structure, natively written. Any locale can get its own full homepage by adding `homepage.<code>.json` | Same blocks, WPML/Polylang translation set |
| `content/clients.json` | `ClientsSchema` | The 100+ client roster: name, sector, optional logo path | CPT `client` |
| `content/case-studies.json` (+ `.ar/.zh/.es`) | `CaseStudiesSchema` | The portfolio: three categories (Media Products / OOH-DOOH / Brand Activations) + every case (client, title, description, optional objective/market/duration/results, media, hover logo, deep link) | CPT `case_study` |
| `content/markets.json` | `MarketsSchema` | The 70-city global footprint (name, country, lat/lon, region, hub flag) + region labels — drives the Earth globe and city lists | CPT `market` or an ACF repeater |
| `content/locales.json` | `LocaleSchema` (in `content.ts`) | Per-language: hero lines, localized nav labels, intro, why-us, contact section, WeChat card captions, region/explorer/roster UI strings, SEO title/description, assistant labels | WPML/Polylang string translation |
| `content/seo/home.json`, `content/seo/case-studies.json` | `SeoSchema` | Page title, meta description, canonical path, OG image | Yoast / Rank Math fields |

Media referenced by public path: `/assets/reel/*.mp4|jpg` (30 campaign
montages + posters), `/assets/clients/*.png` (marks), `/assets/logos/5e-mark.png`
(brand lockup, reverse variant), `/assets/earth/blue-marble.jpg` (NASA texture,
public domain), `/assets/contact/wechat-qr.png`.

## Rules

1. Schemas are the single source of truth; content that fails them fails `npm run build`.
2. Loaders in `src/lib/content.ts` are the **only** filesystem touchpoint. Components never import JSON directly.
3. Content keys are editor-friendly and stable.
4. Plain strings only — no HTML in content files.
5. UI microcopy defaults (e.g. the roster's "All" chip) live in components as fallbacks and are overridable per locale via `locales.json`.

## WordPress migration (when the time comes)

1. Stand up WP + **WPGraphQL** + ACF on the Hostinger VPS (subdomain `cms.5thelementmea.com`), field groups mirroring the schemas (keep ACF JSON export in repo).
2. One-time import: script converts `/content` JSON → WP entries (WP-CLI or GraphQL mutations).
3. Swap the internals of `load()` in `src/lib/content.ts` from `readFileSync` to WPGraphQL `fetch`. **The Zod schemas stay** — they validate the API exactly as they validated the files. No component changes.
4. Add ISR (`revalidate`) or an on-demand revalidation webhook fired by WP publish events.
5. Editors then manage every table row above from wp-admin without touching code.

Until then, editors update the JSON files directly — same fields, same effect;
`npm run build` validates every change.
