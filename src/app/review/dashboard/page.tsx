import Link from "next/link";
import { DashboardClient } from "@/components/review/DashboardClient";

// middleware.ts already redirects unauthenticated visitors to /review before
// this ever renders — no auth check needed here.
export default function ReviewDashboardPage() {
  return (
    <main className="min-h-screen px-5 py-10 md:px-10 md:py-14">
      <div className="mx-auto w-full max-w-[1600px]">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="label text-white/45">( Internal · Shared with the team )</p>
            <h1 className="display mt-3 text-[clamp(1.8rem,4vw,2.8rem)]">
              Feedback dashboard
            </h1>
          </div>
          <Link
            href="/"
            className="label rounded-full border border-white/20 px-4 py-2 text-white/70 transition-colors hover:border-blue-lit hover:text-blue-lit"
          >
            ← Back to site
          </Link>
        </div>
        <DashboardClient />
      </div>
    </main>
  );
}
