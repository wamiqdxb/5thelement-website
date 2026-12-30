import type { Metadata } from "next";

/**
 * Everything under /review — the internal pre-launch feedback tool.
 * Explicit noindex/nofollow here is belt-and-suspenders: robots.ts already
 * disallows /review, and middleware.ts gates the dashboard/API behind the
 * shared password, but a crawler that ignores robots.txt should still find
 * nothing indexable if it ever reaches this HTML.
 */
export const metadata: Metadata = {
  title: "Internal Review — 5th Element",
  robots: { index: false, follow: false, nocache: true },
};

export default function ReviewLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-screen bg-navy text-white">{children}</div>;
}
