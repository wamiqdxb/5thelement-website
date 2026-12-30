import { CaseStudiesExplorer } from "@/components/case-studies/CaseStudiesExplorer";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import type { LocaleOption } from "@/components/layout/LanguageSwitcher";
import { Reveal } from "@/components/motion/Reveal";
import type { CaseStudies, Navigation, Site } from "@/lib/schemas";

/**
 * CASE STUDIES — the site's primary portfolio showcase, shared markup for
 * every language: a navy masthead, then the three-bucket explorer (Media
 * Products / OOH-DOOH / Brand Activations). Locale pages pass translated
 * `cases`/`navigation` and the matching `locale`/`ctaLabel`; only content
 * and direction differ, never structure.
 */
export function CaseStudiesPageView({
  site,
  cases,
  navigation,
  locale = "en",
  locales,
  allLabel,
  ctaHeading,
  ctaBody,
  ctaButton,
}: {
  site: Site;
  cases: CaseStudies;
  navigation: Navigation;
  locale?: string;
  locales: LocaleOption[];
  allLabel?: string;
  ctaHeading: string;
  ctaBody: string;
  ctaButton: string;
}) {
  return (
    <>
      <Header site={site} navigation={navigation} locale={locale} locales={locales} />
      <main id="main" className="flex-1 overflow-x-clip bg-paper">
        {/* masthead on midnight, so the fixed header reads */}
        <section
          data-review-section="Case Studies Masthead"
          className="bg-navy px-5 pb-16 pt-32 text-white md:px-12 md:pb-20 md:pt-40"
        >
          <div className="mx-auto w-full max-w-[1600px]">
            <p className="label anim-up text-white/55">{cases.label}</p>
            <h1 className="display anim-up mt-6 whitespace-pre-line text-[clamp(2.6rem,7vw,7rem)]">
              {cases.heading}
            </h1>
            <p
              className="anim-up mt-6 max-w-xl text-[15.5px] leading-[1.8] text-white/65 md:text-[17px]"
              style={{ animationDelay: "0.15s" }}
            >
              {cases.intro}
            </p>
          </div>
        </section>

        {/* the three-bucket explorer */}
        <section
          data-review-section="Case Studies Explorer"
          className="px-5 py-14 md:px-12 md:py-16"
        >
          <div className="mx-auto w-full max-w-[1600px]">
            <CaseStudiesExplorer cases={cases} allLabel={allLabel} />
          </div>
        </section>

        {/* closing CTA */}
        <section
          data-review-section="Case Studies CTA"
          className="relative overflow-hidden bg-navy px-5 py-20 text-center text-white md:px-12 md:py-24"
        >
          <span
            aria-hidden
            className="pointer-events-none absolute left-1/2 top-0 h-[420px] w-[620px] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(1,148,218,0.25),transparent_65%)] blur-2xl"
          />
          <div className="relative mx-auto w-full max-w-[900px]">
            <Reveal>
              <h2 className="display text-[clamp(2rem,5vw,3.6rem)]">{ctaHeading}</h2>
              <p className="mx-auto mt-5 max-w-lg text-[15px] leading-[1.8] text-white/60 md:text-[17px]">
                {ctaBody}
              </p>
              <a
                href={`mailto:${site.contact.email}`}
                data-magnetic=""
                data-cursor="grow"
                className="group relative mt-9 inline-flex items-center gap-4 overflow-hidden rounded-full bg-white px-10 py-5 font-sans text-[15.5px] font-semibold text-navy shadow-[0_20px_60px_rgba(1,148,218,0.25)] transition-all duration-300 hover:shadow-[0_26px_80px_rgba(230,132,0,0.4)]"
              >
                <span
                  aria-hidden
                  className="absolute inset-0 origin-left rtl:origin-right scale-x-0 bg-gradient-to-r from-blue to-copper transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-x-100"
                />
                <span className="relative transition-colors duration-300 group-hover:text-white">
                  {ctaButton}
                </span>
                <span
                  aria-hidden
                  className="relative text-[18px] transition-all duration-300 group-hover:translate-x-1 rtl:-scale-x-100 rtl:group-hover:-translate-x-1"
                >
                  →
                </span>
              </a>
            </Reveal>
          </div>
        </section>
      </main>
      <Footer site={site} navigation={navigation} anchorId="contact" />
    </>
  );
}
