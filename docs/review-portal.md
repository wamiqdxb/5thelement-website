# Internal Review Portal

Pre-launch feedback tool for the team — comment on the live site the way you'd
comment on a Figma file. **Not part of the public product**: password-gated,
`noindex`/`nofollow`, no link from site navigation, disallowed in
`robots.txt`. Safe to remove entirely once the team is done reviewing (see
"Removing it later" at the bottom).

## Setup

Add two values to `.env` (see `.env.example`):

```bash
REVIEW_PORTAL_PASSWORD=choose-something-only-the-team-has
REVIEW_SESSION_SECRET=$(node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")
# ABSOLUTE path for feedback storage — must live outside .next/ and outside
# the deploy releases dir, or rebuilds/redeploys will delete team feedback.
REVIEW_DATA_DIR=/var/www/5e/data/review
```

Both are required — the portal refuses to start without them (`/api/review/login`
returns 503 rather than silently failing open). Restart the app after setting
them.

Share `https://yourdomain.com/review` with the team. That's the whole portal;
nothing else needs configuring.

### Temporary public link (before the VPS is ready)

`scripts/share-review-link.bat` (double-click) starts the production server
with env from `.env.local` and opens a Cloudflare quick tunnel, printing a
`https://….trycloudflare.com/review` URL to send to the team. Caveats:

- The link only works while the PC running it is on.
- The URL changes every time the tunnel restarts — re-send the new one.
- Feedback still saves to this machine's `data/review/` folder, so nothing is
  lost across restarts; copy that folder to the VPS when the real deploy lands.
- Requires `cloudflared.exe` at `%LOCALAPPDATA%\cloudflared\` (the script
  prints the download link if it's missing).

## How reviewers use it

1. Open `/review`, enter the shared password.
2. Two options: **Open the live site** or **Open feedback dashboard**.
3. On the live site, a **Review Mode** toggle appears bottom-left. Turning it
   on doesn't lock the site down — reviewers can still click links, watch
   videos, use the language switcher, everything works normally.
4. Hovering any heading, paragraph, image, video, button, or link highlights
   it and shows a small **+** button. Click it to open the comment panel,
   pre-filled with the page and section.
5. Fill in the comment (required), optionally a suggested replacement text,
   a suggested design/UX improvement, a priority, and a screenshot —
   **paste one directly** (take an OS screenshot, then Ctrl/Cmd+V in the
   panel) or click to upload a file. Submit.
6. Everyone with the password sees the same dashboard (it polls every 10s —
   there's no websocket layer in this app, so "shared" means "refreshes on
   its own," not literally instant).

## Why clicking doesn't hijack navigation

The brief asks for "click anything to comment," but a literal click-anywhere
listener would swallow every link and button click site-wide — reviewers
could never actually browse to another page while Review Mode stayed on. So
this implements the same pattern real commenting tools (Markup.io, BugHerd)
use: **hover reveals a small comment affordance; a plain click still does
whatever it normally does.** Reviewers get full site navigation *and* full
commenting, at the same time, without a mode-switch dance.

## Architecture

| Piece | File | Notes |
|---|---|---|
| Auth | `src/lib/review/auth.ts` | One shared password (no user accounts — nothing else in this app has a user system either). Session is a signed cookie (`crypto.subtle` HMAC, Web Crypto — identical API in Proxy and Node API routes, no `node:crypto` needed). 30-day expiry. |
| Gate | `src/proxy.ts` | Protects `/review/dashboard` and every `/api/review/*` route except login. Everything else on the site stays untouched — this matcher must never widen. Named `proxy.ts`, not `middleware.ts` — Next 16 renamed the file convention (the old name still works but logs a deprecation warning on every build). |
| Data | `src/lib/review/store.ts` | A single JSON file (`data/review/comments.json`), not a database. The whole app runs as one PM2 process (see `deployment.md`), so an in-memory cache + atomic-rewrite-on-write is simpler to ship than provisioning Postgres for a pre-launch tool. Writes are serialized through a promise queue so two requests can never corrupt the file. If this becomes a long-lived tool, swap this one module for a real database — nothing else references the storage mechanism. |
| Screenshots | `data/review/uploads/` | Outside `/public` on purpose — the only way to fetch one is `/api/review/screenshot/[id]`, which middleware gates behind the session cookie. A guessed URL gets nothing. |
| On-site overlay | `src/components/review/ReviewModeProvider.tsx` | Mounted once in the root layout for *every* visitor. Renders nothing at all unless a lightweight, non-secret flag cookie is present (set at login) — the cost for the public is one `document.cookie` substring check per navigation. |
| Comment form | `src/components/review/ReviewCommentPanel.tsx` | Screenshot attach is paste-from-clipboard or file upload, not automatic DOM rasterisation — no `html2canvas`-class dependency, and it can't break on the site's canvas/video-heavy sections (the hero particle field, the Earth globe) the way a rasteriser might. |
| Dashboard | `src/components/review/DashboardClient.tsx` | Filters (page/section/reviewer/priority/status), inline status editing, CSV/XLSX/JSON export — exports respect whatever filters are currently applied. |
| Section labels | `data-review-section="…"` attributes | Added to every homepage section, the header, footer, Case Studies page sections, the Work case-study template, and the locale page's own sections. This is how the overlay knows what to write in the "Section" field — a click anywhere inside a tagged wrapper attributes to that section even if the exact element has no more specific label. |

### Why Web Crypto instead of `node:crypto`

`auth.ts` is built entirely on `crypto.subtle` rather than `node:crypto` — a
web standard identical across Node, Edge, and the browser. It was written
before confirming that this Next version's Proxy defaults to the Node.js
runtime (where `node:crypto` would also have worked), and there was no
reason to change it once confirmed: one code path that needs no runtime
declaration anywhere is simply less to maintain.

### Excel export dependency

`exceljs` generates the real `.xlsx` (not just a renamed CSV). The more
common `xlsx` (SheetJS) package was tried first and rejected: its npm-published
version carries two unpatched high-severity advisories (prototype pollution,
ReDoS) in its own *file-parsing* code. This app only ever *writes* workbooks
from data it already trusts — never parses an uploaded `.xlsx` — so `exceljs`
was chosen instead; its own flagged transitive dependency (`minimatch`'s
brace-expansion ReDoS) is the same advisory already present in this project's
`eslint` toolchain, not a new class of risk, and isn't reachable from the
write-only code path used here (`workbook.xlsx.writeBuffer()` never touches
the flagged glob/parsing code).

## Removing it later

Everything lives in clearly separable places:

- Delete `src/app/review/`, `src/app/api/review/`, `src/lib/review/`,
  `src/components/review/`, `src/proxy.ts`.
- Remove the `<ReviewModeProvider />` line from `src/app/layout.tsx`.
- Remove the `data-review-section` attributes (harmless to leave — they're
  inert without the JS that reads them — but tidy to strip).
- Remove the two `REVIEW_*` env vars, the `/review` line from `robots.ts`,
  and `exceljs` from `package.json`.
- Delete `data/review/` (the comments file and any screenshots).

Nothing else in the codebase imports from `lib/review/*`, so this is a clean
deletion, not a refactor.
