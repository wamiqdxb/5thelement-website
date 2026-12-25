# SEO Strategy

## Page metadata

All metadata flows from `content/seo/*.json` through `src/lib/seo.ts` into Next's Metadata API — editable without touching components.

**Home (client-supplied, verbatim):**
- Title: `Digital Marketing Agency Dubai | Media agency Dubai | 5thelement`
- Description: `5th Element your go to advertising agency in Dubai, expert in branding, digital, influencer marketing, programmatic ads, brand activations, and many more`

**Keyword → page mapping**

| Keyword | Landing page |
|---|---|
| Best Advertising Agency in Dubai | Home, About |
| Branding Advertising Agency in Dubai | Services hub, Brand Activations |
| Event Advertising Agency in Dubai | Brand Activations |
| Digital marketing agency Dubai / media agency Dubai | Home |
| Per-service long-tail (programmatic advertising Dubai, DOOH Dubai, CTV advertising UAE…) | Each service detail page |

## Technical checklist (every page)

- One `h1`; semantic landmarks (`header`/`main`/`footer`/`nav` with labels).
- Canonical URL from `NEXT_PUBLIC_SITE_URL` + route.
- Open Graph: `og:title`, `og:description`, `og:image` (1200×630, per page), `og:type`, `og:url`, `og:site_name`, `og:locale`.
- Twitter Cards: `summary_large_image` + title/description/image.
- `sitemap.xml` via `app/sitemap.ts` (auto-includes routes as pages ship; `lastModified` from content).
- `robots.txt` via `app/robots.ts` — allow all, point at sitemap; disallow `/api/`.
- Google Search Console: `NEXT_PUBLIC_GSC_VERIFICATION` renders `google-site-verification` meta when set (DNS verification also fine — see deployment.md).
- Descriptive `alt` on every meaningful image (from content/manifest); decorative images `alt=""` + `aria-hidden`.

## Structured data (JSON-LD via `src/lib/schema-org.ts`)

| Schema | Where |
|---|---|
| `Organization` (name, url, logo, sameAs socials, address Dubai Media City, contactPoint) | Site-wide (layout) |
| `WebSite` | Site-wide |
| `BreadcrumbList` | All non-home pages |
| `Service` | Service detail pages |
| `FAQPage` | Service FAQs |
| `Article` | Case studies |
| `Review`/`AggregateRating` | Testimonials (only with real, verifiable reviews) |

Validate with Google Rich Results Test before each phase approval.

## Content & interlinking

- Every case study links its related services + vertical; every service links ≥ 3 related case studies + a contact CTA.
- Headings contain natural keyword phrasing; no stuffing.
- Image filenames are semantic (`scb-priority-cashback-hero.jpg`).

## Performance = SEO

Core Web Vitals is a build gate (see `deployment.md`): Lighthouse ≥ 95 all categories; LCP < 1.8s, CLS < 0.05, INP < 200ms.

## Launch tasks (Phase 9)

- Submit sitemap in GSC; verify both `www` and apex; set preferred host via 301.
- Redirect map from any legacy URLs on the current 5thelementmea.com site → new routes (301).
- GA4 property + Clarity project created by client; IDs into env vars.
