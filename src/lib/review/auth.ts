/**
 * Review portal auth — a single shared password, not per-user accounts.
 *
 * There is no user system anywhere else in this codebase, and the brief
 * asks for one private link the whole team shares, so a signed session
 * cookie (HMAC over an expiry, no server-side session table) is the right
 * amount of machinery: stateless, survives PM2 restarts, needs no store.
 *
 * Deliberately built on the Web Crypto API (`crypto.subtle`), NOT
 * `node:crypto` — this file runs inside middleware, which executes in the
 * Edge runtime by default, and Web Crypto is the one crypto API guaranteed
 * identical there and in the Node.js API routes. Not `server-only`: the
 * flag-cookie name constants below are also read by a client component.
 */

export const SESSION_COOKIE = "review_session";
export const ACTIVE_FLAG_COOKIE = "review_active";
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days
export const SESSION_MAX_AGE_SECONDS = SESSION_TTL_MS / 1000;

function secret(): string {
  const s = process.env.REVIEW_SESSION_SECRET;
  if (!s) {
    throw new Error(
      "REVIEW_SESSION_SECRET is not set. Add it to .env (see .env.example) before using the review portal.",
    );
  }
  return s;
}

const encoder = new TextEncoder();

async function hmacKey(): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(secret()),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
}

function toHex(buf: ArrayBuffer): string {
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function sign(payload: string): Promise<string> {
  const key = await hmacKey();
  const mac = await crypto.subtle.sign("HMAC", key, encoder.encode(payload));
  return toHex(mac);
}

/** Constant-time string compare — no node:crypto, works in Edge and Node alike. */
export function safeEqual(a: string, b: string): boolean {
  const bufA = encoder.encode(a);
  const bufB = encoder.encode(b);
  // always walk the longer length so the loop count itself leaks nothing
  const len = Math.max(bufA.length, bufB.length);
  let diff = bufA.length ^ bufB.length;
  for (let i = 0; i < len; i++) {
    diff |= (bufA[i] ?? 0) ^ (bufB[i] ?? 0);
  }
  return diff === 0;
}

export function checkPassword(candidate: string): boolean {
  const expected = process.env.REVIEW_PORTAL_PASSWORD;
  if (!expected) return false;
  return safeEqual(candidate, expected);
}

/** `expiresAt.signature` — verified by recomputing the signature server-side. */
export async function issueSessionToken(): Promise<string> {
  const expiresAt = Date.now() + SESSION_TTL_MS;
  const payload = String(expiresAt);
  return `${payload}.${await sign(payload)}`;
}

export async function verifySessionToken(token: string | undefined | null): Promise<boolean> {
  if (!token) return false;
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return false;
  const expected = await sign(payload);
  if (!safeEqual(signature, expected)) return false;
  const expiresAt = Number(payload);
  return Number.isFinite(expiresAt) && expiresAt > Date.now();
}
