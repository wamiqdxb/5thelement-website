import { AetherField } from "@/components/motion/AetherField";
import { HeroVeil } from "@/components/motion/HeroVeil";
import type { Homepage } from "@/lib/schemas";

/**
 * ACT I — AETHER. The brand mark is the composition: the canvas draws the
 * complete 5th Element logo and grows the field out of its own circular
 * element. The headline holds sticky over it.
 *
 * No "Start a project" CTA here — there is exactly one on the page, in the
 * closing act before the footer.
 */
export function Hero({ hero }: { hero: Homepage["hero"] }) {
  return (
    <section data-review-section="Hero" className="relative z-0">
      {/*
        280vh of stage for 80vh of animation. The surplus keeps the canvas
        pinned while the following sections slide up over it — the field is
        never left scrolling away as an empty white frame.
      */}
      <AetherField className="h-[280vh]" />

      <div className="pointer-events-none absolute inset-0">
        <HeroVeil className="sticky top-0 flex h-screen flex-col justify-between px-5 pb-6 pt-20 will-change-[opacity,transform] md:px-12 md:pb-7 md:pt-24">
          <p className="label anim-up text-center text-white/55">{hero.label}</p>

          {/* headline sits low so the mark owns the centre of the frame,
              and is perfectly centre-aligned beneath it */}
          <div className="mx-auto mt-auto flex w-full max-w-[1600px] flex-col items-center text-center">
            {/* [word-spacing] — reviewer-requested wider gap between the
                words of each line (FS, review portal) */}
            <h1 className="display text-[clamp(2rem,7.2vw,7.25rem)] text-white [word-spacing:0.22em]">
              {hero.headlineLines.map((line, i) => (
                <span key={line} className="line-mask">
                  <span style={{ animationDelay: `${1.35 + i * 0.12}s` }}>{line}</span>
                </span>
              ))}
            </h1>

            {/* kept to a compact centred row so the headline stays low and
                never rides up into the mark */}
            <div className="mt-7 flex flex-col items-center gap-4 sm:flex-row sm:justify-center sm:gap-8 md:mt-9">
              <p className="anim-up d1 max-w-xl text-[15px] leading-[1.7] text-white/70 md:text-[16px]">
                {hero.lead}
              </p>
              <a
                href={hero.secondaryCta.href}
                className="anim-up d2 pointer-events-auto shrink-0 rounded-full border border-white/25 px-7 py-3.5 font-sans text-[13.5px] font-semibold text-white transition-colors hover:border-blue-lit hover:text-blue-lit"
              >
                {hero.secondaryCta.label}
              </a>
            </div>
          </div>
        </HeroVeil>
      </div>
    </section>
  );
}
