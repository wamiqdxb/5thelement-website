# Maintenance Guide

For future developers and editors. Keep this current.

## Editing content (no code knowledge needed)

All copy lives in `/content/*.json`. Edit the text, keep the structure (keys, quotes, commas), run `npm run build` — if a change breaks the expected shape, the build prints exactly which field is wrong. Nothing user-facing is inside `src/`.

Common edits:

| Change | File |
|---|---|
| Homepage headline, stats, services copy | `content/homepage.json` |
| Nav links / footer links | `content/navigation.json` |
| Phone, email, address, socials | `content/site.json` |
| Client names/logos in the logo bar | `content/clients.json` |
| Page titles/descriptions (SEO) | `content/seo/*.json` |

After WordPress migration these move to the WP admin (see `cms-structure.md`).

## Adding assets

Drop new PPTX/images into an intake folder and run:

```bash
python scripts/extract-pptx-assets.py "path/to/deck.pptx"   # → assets-src/<deck>/ + manifest.json
node scripts/optimize-images.mjs assets-src/<deck>/…        # → public/assets/… (AVIF/WebP + sizes)
```

Never put unoptimised originals in `public/`.

## Routine tasks

| Cadence | Task |
|---|---|
| Monthly | `npm outdated` → patch/minor updates; `npm audit`; redeploy staging first |
| Monthly | Check GSC coverage + Core Web Vitals report |
| Quarterly | Lighthouse run on key pages (budget: ≥ 95) |
| Quarterly | Rotate SMTP password; verify form deliverability |
| On content change | Rebuild + redeploy (static site — content is baked at build) |

## Code conventions

- TypeScript strict; no `any` without a comment explaining why.
- Server components by default; `"use client"` only on interactive leaves.
- Content via `src/lib/content.ts` loaders only.
- Design tokens only (`globals.css @theme`) — no raw hex in components.
- Run `npm run lint && npm run build` before every commit; both must be clean.

## Troubleshooting

| Symptom | Likely cause |
|---|---|
| Build fails with Zod error | Malformed `/content` file — message names the field |
| Form emails not arriving | SMTP env vars on VPS; check `pm2 logs 5e-web`; verify SPF/DKIM |
| Analytics not loading | Env ID missing, or visitor declined consent (expected) |
| Site down after reboot | `pm2 startup`/`pm2 save` not configured — see deployment.md |
