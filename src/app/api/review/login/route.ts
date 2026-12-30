import { NextResponse } from "next/server";
import {
  ACTIVE_FLAG_COOKIE,
  SESSION_COOKIE,
  SESSION_MAX_AGE_SECONDS,
  checkPassword,
  issueSessionToken,
} from "@/lib/review/auth";

export async function POST(req: Request) {
  if (!process.env.REVIEW_PORTAL_PASSWORD || !process.env.REVIEW_SESSION_SECRET) {
    return NextResponse.json(
      { error: "Review portal is not configured on this server." },
      { status: 503 },
    );
  }

  let body: { password?: string };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  if (typeof body.password !== "string" || !checkPassword(body.password)) {
    // no delay/lockout tuning here — a shared internal password on a
    // pre-launch tool doesn't need brute-force throttling beyond the
    // constant-time compare already in checkPassword
    return NextResponse.json({ error: "Incorrect password." }, { status: 401 });
  }

  const token = await issueSessionToken();
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
  // readable flag only, so client components can decide to render the
  // review toggle without ever seeing the real session token
  res.cookies.set(ACTIVE_FLAG_COOKIE, "1", {
    httpOnly: false,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
  return res;
}
