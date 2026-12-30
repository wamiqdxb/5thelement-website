import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile, rename, unlink } from "node:fs/promises";
import path from "node:path";
import type { CommentInput, CommentPatch, ReviewComment } from "./types";

/**
 * Review portal data store.
 *
 * A single JSON file, not a database — deliberately. The portal serves one
 * internal team on a single VPS process (see docs/deployment.md: PM2 runs
 * this app as one process), so an in-memory cache backed by an atomically
 * rewritten file is simpler to ship than provisioning Postgres/SQLite for a
 * pre-launch review tool, and needs zero native deps for the VPS build.
 *
 * Writes are serialized through `queue` so concurrent requests can never
 * interleave two file writes. Reads are served from memory — the cache is
 * the source of truth once loaded; the file is just its durability.
 *
 * If the team keeps this tool long-term or scales past one process, swap
 * this module for a real database; nothing outside `store.ts` knows the
 * storage is a file.
 */

// Storage root. Set REVIEW_DATA_DIR (absolute path) in the environment —
// without it the store falls back to ./data/review relative to the process
// cwd, which for the standalone server is `.next/standalone`: a directory
// `next build` deletes and the VPS deploy script prunes. Feedback must live
// OUTSIDE anything a rebuild or redeploy touches.
const DATA_DIR = process.env.REVIEW_DATA_DIR
  ? path.resolve(process.env.REVIEW_DATA_DIR)
  : path.join(process.cwd(), "data", "review");
const FILE = path.join(DATA_DIR, "comments.json");
export const UPLOADS_DIR = path.join(DATA_DIR, "uploads");

let cache: ReviewComment[] | null = null;
let queue: Promise<unknown> = Promise.resolve();

async function ensureDirs() {
  await mkdir(DATA_DIR, { recursive: true });
  await mkdir(UPLOADS_DIR, { recursive: true });
}

async function load(): Promise<ReviewComment[]> {
  if (cache) return cache;
  await ensureDirs();
  try {
    const raw = await readFile(FILE, "utf8");
    cache = JSON.parse(raw) as ReviewComment[];
  } catch {
    cache = [];
  }
  return cache;
}

/** Atomic write: temp file + rename, so a crash mid-write can't corrupt comments.json. */
async function persist(next: ReviewComment[]) {
  cache = next;
  const tmp = `${FILE}.${randomUUID()}.tmp`;
  await writeFile(tmp, JSON.stringify(next, null, 2), "utf8");
  await rename(tmp, FILE);
}

/** Runs `fn` after every previously queued write has settled. */
function enqueue<T>(fn: () => Promise<T>): Promise<T> {
  const run = queue.then(fn, fn);
  // swallow errors in the chain itself so one failed write doesn't wedge the
  // queue for everyone after it; the caller still sees their own rejection
  queue = run.catch(() => undefined);
  return run;
}

export async function listComments(): Promise<ReviewComment[]> {
  return [...(await load())];
}

export async function createComment(input: CommentInput): Promise<ReviewComment> {
  return enqueue(async () => {
    const all = await load();
    const now = new Date().toISOString();
    const comment: ReviewComment = {
      ...input,
      id: randomUUID(),
      status: "open",
      createdAt: now,
      updatedAt: now,
    };
    await persist([...all, comment]);
    return comment;
  });
}

export async function patchComment(
  id: string,
  patch: CommentPatch,
): Promise<ReviewComment | null> {
  return enqueue(async () => {
    const all = await load();
    const idx = all.findIndex((c) => c.id === id);
    if (idx === -1) return null;
    const updated: ReviewComment = {
      ...all[idx],
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    const next = [...all];
    next[idx] = updated;
    await persist(next);
    return updated;
  });
}

export async function deleteComment(id: string): Promise<boolean> {
  return enqueue(async () => {
    const all = await load();
    const next = all.filter((c) => c.id !== id);
    if (next.length === all.length) return false;
    await persist(next);
    return true;
  });
}

/* ── Screenshots: stored as files outside /public, served through an
   auth-gated API route so they're never publicly reachable by URL guess. ── */

const EXT_BY_MIME: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
};

export async function saveScreenshot(dataUrl: string): Promise<string> {
  const match = /^data:(image\/[a-z+]+);base64,(.+)$/i.exec(dataUrl);
  if (!match) throw new Error("Not a valid image data URL");
  const [, mime, b64] = match;
  const ext = EXT_BY_MIME[mime.toLowerCase()];
  if (!ext) throw new Error(`Unsupported image type: ${mime}`);
  // ~8MB decoded ceiling — generous for a screenshot, small enough to keep
  // the JSON-file store and disk usage sane for an internal tool
  const buf = Buffer.from(b64, "base64");
  if (buf.byteLength > 8 * 1024 * 1024) throw new Error("Screenshot too large (max 8MB)");

  await ensureDirs();
  const id = `${randomUUID()}.${ext}`;
  await writeFile(path.join(UPLOADS_DIR, id), buf);
  return id;
}

export function screenshotPath(id: string): string | null {
  // id must be exactly what saveScreenshot produced — reject anything with
  // path separators or traversal before it ever touches the filesystem
  if (!/^[a-f0-9-]+\.(png|jpg|webp|gif)$/i.test(id)) return null;
  return path.join(UPLOADS_DIR, id);
}

export async function deleteScreenshot(id: string): Promise<void> {
  const p = screenshotPath(id);
  if (!p) return;
  await unlink(p).catch(() => undefined);
}
