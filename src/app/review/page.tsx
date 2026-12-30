import { cookies } from "next/headers";
import Link from "next/link";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/review/auth";
import { ReviewLoginForm } from "@/components/review/ReviewLoginForm";

/**
 * /review — the single entry point. Unauthenticated visitors get a password
 * form; authenticated ones get two doors: back to the live site (where the
 * Review Mode toggle now appears, since ReviewModeProvider reads the same
 * session) or straight to the shared dashboard.
 */
export default async function ReviewEntryPage(props: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await props.searchParams;
  const store = await cookies();
  const authed = await verifySessionToken(store.get(SESSION_COOKIE)?.value);

  if (!authed) {
    return (
      <main className="flex min-h-screen items-center justify-center px-5">
        <div className="w-full max-w-sm">
          <p className="label text-white/45">( Internal · Not for public access )</p>
          <h1 className="display mt-4 text-[clamp(1.8rem,5vw,2.6rem)]">
            Review Portal
          </h1>
          <p className="mt-3 text-[14.5px] leading-relaxed text-white/60">
            Enter the shared team password to browse the live site in Review
            Mode and leave feedback.
          </p>
          <ReviewLoginForm redirectTo={next && next.startsWith("/") ? next : "/review"} />
        </div>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-5">
      <div className="w-full max-w-sm text-center">
        <p className="label text-white/45">( Signed in )</p>
        <h1 className="display mt-4 text-[clamp(1.8rem,5vw,2.6rem)]">
          Review Portal
        </h1>
        <p className="mt-3 text-[14.5px] leading-relaxed text-white/60">
          Turn on Review Mode anywhere on the site to leave feedback, or open
          the dashboard to see everything the team has flagged.
        </p>
        <div className="mt-8 flex flex-col gap-3">
          <Link
            href="/"
            className="rounded-full bg-white px-6 py-3.5 font-sans text-[13.5px] font-semibold text-navy transition-opacity hover:opacity-90"
          >
            Open the live site
          </Link>
          <Link
            href="/review/dashboard"
            className="rounded-full border border-white/25 px-6 py-3.5 font-sans text-[13.5px] font-semibold text-white transition-colors hover:border-blue-lit hover:text-blue-lit"
          >
            Open feedback dashboard
          </Link>
        </div>
      </div>
    </main>
  );
}
