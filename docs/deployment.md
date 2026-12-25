# Deployment — Hostinger VPS

> **The kit is in the repo:** `scripts/deploy.sh` (zero-downtime release +
> symlink swap + smoke test), `ecosystem.config.js` (PM2), and
> `deploy/nginx.conf.example` (proxy, caching, API rate limit, SSL notes).
> First-time VPS setup steps are documented at the top of `deploy.sh`.
> Fill `/var/www/5e/.env` from `.env.example` — `ANTHROPIC_API_KEY` activates
> the AI assistant; GA4/Clarity/GSC ids activate analytics (consent-gated).

## Target

- **Host:** Hostinger VPS (confirmed by client 2026-07-15)
- **Runtime:** Node.js 20 LTS, Next.js `output: "standalone"` build
- **Process manager:** PM2 (`pm2 start .next/standalone/server.js --name 5e-web`)
- **Reverse proxy:** Nginx → `localhost:3000`, HTTP/2, gzip+brotli, HTTPS via Hostinger SSL/Let's Encrypt
- **Domain:** 5thelementmea.com (+ `www` 301 → apex, or per client preference)
- **Staging:** `staging.5thelementmea.com` (basic-auth protected) — every phase deploys here first

## Nginx essentials

- `location /_next/static/` → `Cache-Control: public, max-age=31536000, immutable`
- `/assets/` → `max-age=2592000`
- Security headers (also set in `next.config.ts`): `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` minimal, `X-Frame-Options: DENY`, CSP (report-only first, then enforce)
- Client body size limit 1MB; rate-limit `location /api/` (burst 10/min/IP)

## Contact form (production requirement)

- `/api/contact` — Zod-validated payload; sends via **Hostinger SMTP** (`smtp.hostinger.com:465`, SSL) with Nodemailer to `CONTACT_TO_EMAIL` (Enquiry@5thelementmea.com).
- Spam protection: honeypot field + minimum-fill-time trap + per-IP rate limiting; optional Cloudflare Turnstile if client approves.
- Success/error states in UI; GA4 events `form_submit` / `form_error`.
- SPF/DKIM already managed by Hostinger email — verify before launch so form mail lands in inbox.

## Analytics & consent

- GA4 (`NEXT_PUBLIC_GA4_ID`) and Microsoft Clarity (`NEXT_PUBLIC_CLARITY_ID`) load **only** when the ID is configured *and* the visitor accepted the cookie banner. Decline = zero third-party scripts (privacy-first default).
- Google Search Console: meta-tag verification via `NEXT_PUBLIC_GSC_VERIFICATION` (or DNS TXT at Hostinger — preferred, survives redeploys).

## Release procedure

1. `npm ci && npm run build` locally/CI — must be zero-error (TS, ESLint, build).
2. Lighthouse CI ≥ 95 on key pages.
3. rsync/`scp` the standalone output (`.next/standalone`, `.next/static`, `public`) to VPS releases dir; symlink swap; `pm2 reload 5e-web` (zero-downtime).
4. Smoke test: home 200, sitemap/robots reachable, form test submission, no console errors.
5. Rollback = repoint symlink to previous release + `pm2 reload`.

## Ops

- PM2 `startup` + `save` so the app survives VPS reboots.
- Log rotation via `pm2-logrotate`.
- Uptime monitoring (Hostinger or UptimeRobot) on `/` and `/api/health` (added with contact form phase).
- `.env` lives only on the VPS (`/var/www/5e/.env`), never in git; `.env.example` documents keys.
