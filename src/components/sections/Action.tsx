import { Reveal } from "@/components/motion/Reveal";
import type { Homepage, Site } from "@/lib/schemas";

/** ACT VIII b — ACTION. Final return to midnight; the aether flares once more. */
export function Action({
  action,
  site,
}: {
  action: Homepage["action"];
  site: Site;
}) {
  return (
    <section
      data-review-section="Start a Project"
      className="relative scroll-mt-24 overflow-hidden bg-navy px-5 py-16 text-white md:px-12 md:py-16"
    >
      {/* aether flare */}
      <span
        aria-hidden
        className="pointer-events-none absolute -right-32 top-0 h-[520px] w-[520px] rounded-full bg-[radial-gradient(circle,rgba(1,148,218,0.28),transparent_65%)] blur-2xl"
      />
      <span
        aria-hidden
        className="pointer-events-none absolute -left-24 bottom-0 h-[420px] w-[420px] rounded-full bg-[radial-gradient(circle,rgba(230,132,0,0.2),transparent_65%)] blur-2xl"
      />

      <div className="relative mx-auto w-full max-w-[1600px]">
        <p className="label text-white/50">{action.label}</p>

        <Reveal className="mt-10">
          <h2 className="display text-[clamp(2.8rem,10vw,10rem)]">
            {action.headingLines.map((line, i) => (
              <span key={line} className="block">
                {line}
                {i === action.headingLines.length - 1 && (
                  <span className="text-copper">.</span>
                )}
              </span>
            ))}
          </h2>

          <div className="mt-14 flex flex-col justify-between gap-10 md:flex-row md:items-end">
            <p className="max-w-md text-[15px] leading-[1.8] text-white/60 md:text-[17px]">
              {action.body}
            </p>
            {/* the page's single call to action */}
            <div className="flex flex-col items-start gap-5">
              <a
                href={action.primaryCta.href}
                data-magnetic=""
                data-cursor="grow"
                className="group relative inline-flex items-center gap-4 overflow-hidden rounded-full bg-white px-10 py-6 font-sans text-[16px] font-semibold text-navy shadow-[0_20px_60px_rgba(1,148,218,0.25)] transition-all duration-300 hover:shadow-[0_26px_80px_rgba(230,132,0,0.4)] md:px-12 md:py-7 md:text-[18px]"
              >
                <span
                  aria-hidden
                  className="absolute inset-0 origin-left rtl:origin-right scale-x-0 bg-gradient-to-r from-blue to-copper transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-x-100"
                />
                <span className="relative transition-colors duration-300 group-hover:text-white">
                  {action.primaryCta.label}
                </span>
                <span
                  aria-hidden
                  className="relative text-[20px] transition-all duration-300 group-hover:translate-x-1 rtl:-scale-x-100 rtl:group-hover:-translate-x-1"
                >
                  →
                </span>
              </a>
              <a
                href={`mailto:${site.contact.email}`}
                className="label text-white/60 underline decoration-white/25 underline-offset-4 transition-colors hover:text-white"
              >
                {site.contact.email}
              </a>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
