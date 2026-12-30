import { NextResponse } from "next/server";
import { ACTIVE_FLAG_COOKIE, SESSION_COOKIE } from "@/lib/review/auth";

export async function POST() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(SESSION_COOKIE);
  res.cookies.delete(ACTIVE_FLAG_COOKIE);
  return res;
}
