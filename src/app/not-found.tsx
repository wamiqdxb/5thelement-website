import Link from "next/link";

export default function NotFound() {
  return (
    <main
      id="main"
      className="flex min-h-screen flex-col items-center justify-center bg-navy px-5 text-center text-white"
    >
      <p className="label text-copper">Error 404</p>
      <h1 className="display mt-6 text-[clamp(2rem,6vw,4.5rem)]">
        This page moved, or never was.
      </h1>
      <p className="mt-6 max-w-md text-[15px] leading-relaxed text-white/60">
        The link you followed doesn&apos;t exist. Head back to the homepage and
        we&apos;ll take it from there.
      </p>
      <Link
        href="/"
        data-magnetic=""
        className="mt-10 rounded-full bg-white px-7 py-3.5 font-sans text-[13.5px] font-semibold text-navy transition-colors hover:bg-copper hover:text-white"
      >
        Back to homepage
      </Link>
    </main>
  );
}
