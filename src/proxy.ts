import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/review/auth";

/**
 * Gate for the internal review portal only. Every other route on the site
 * is public — this must never widen to match `/` or content pages.
 *
 * Protected:
 *   /review/dashboard        — the shared feedback dashboard
 *   /api/review/* (except    — comment CRUD, uploads, exports
 *     /api/review/login)
 *
 * `/review` itself (the login/landing page) stays unprotected — it IS the
 * login form. It reads the session cookie itself to decide what to render.
 *
 * Named `proxy.ts`, not `middleware.ts`: Next 16 renamed the convention
 * (the old name is deprecated but still runs — see
 * node_modules/next/dist/docs/.../file-conventions/proxy.md). Proxy now
 * defaults to the Node.js runtime, though auth.ts is built on Web Crypto
 * regardless, so this file behaves identically whichever runtime executes it.
 */
export const config = {
  matcher: ["/review/dashboard/:path*", "/api/review/:path*"],
};

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (pathname === "/api/review/login") {
    return NextResponse.next();
  }

  const token = req.cookies.get(SESSION_COOKIE)?.value;
  if (await verifySessionToken(token)) {
    return NextResponse.next();
  }

  if (pathname.startsWith("/api/review/")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const loginUrl = new URL("/review", req.url);
  loginUrl.searchParams.set("next", pathname);
  return NextResponse.redirect(loginUrl);
}
