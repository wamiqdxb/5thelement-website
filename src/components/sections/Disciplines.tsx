import { CampaignVideo } from "@/components/motion/CampaignVideo";
import { Reveal } from "@/components/motion/Reveal";
import type { Homepage } from "@/lib/schemas";

/**
 * ACT II — WHAT WE DO (before Work, per brief).
 *
 * Not service cards: three editorial spreads with large portrait campaign
 * films as the focal element, alternating side to side — video left / text
 * right, then reversed — with a light thread carrying between them so the
 * three read as one connected ecosystem.
 */
export function Disciplines({
  disciplines,
}: {
  disciplines: Homepage["disciplines"];
}) {
  return (
    <section id="disciplines" data-review-section="What We Do" className="scroll-mt-24 bg-paper px-5 py-16 md:px-12 md:py-20">
      <div className="mx-auto w-full max-w-[1600px]">
        <Reveal>
          <p className="label text-mute">{disciplines.label}</p>
          <div className="mt-6 grid gap-6 md:grid-cols-[1.1fr_1fr] md:gap-20">
            <h2 className="display whitespace-pre-line text-[clamp(2rem,5vw,4.4rem)] text-ink">
              {disciplines.heading}
            </h2>
            <p className="max-w-md self-end text-[15px] leading-[1.8] text-mute md:text-[17px]">
              {disciplines.body}
            </p>
          </div>
        </Reveal>

        <div className="mt-12 flex flex-col gap-14 md:mt-16 md:gap-20">
          {disciplines.rows.map((row, i) => {
            const flip = i % 2 === 1;
            return (
              <Reveal key={row.num}>
                <article className="relative grid items-center gap-8 md:grid-cols-12 md:gap-14">
                  {/* connective light thread between spreads */}
                  {i > 0 && (
                    <span
                      aria-hidden
                      className="absolute -top-10 left-1/2 h-10 w-px bg-gradient-to-b from-transparent via-blue/35 to-copper/50 md:-top-14 md:h-14"
                    />
                  )}

                  {/* portrait film — the focal element */}
                  <div
                    className={`md:col-span-5 ${flip ? "md:order-2 md:col-start-8" : ""}`}
                  >
                    <div
                      data-cursor="grow"
                      className="group relative aspect-[4/5] overflow-hidden rounded-sm bg-navy shadow-[0_30px_80px_rgba(8,19,39,0.18)] sm:aspect-[3/4] md:aspect-[9/12]"
                    >
                      {row.video ? (
                        <CampaignVideo
                          src={row.video}
                          poster={row.poster}
                          label={`${row.title}, campaign film`}
                          className="transition-transform duration-[1200ms] ease-out group-hover:scale-[1.04]"
                        />
                      ) : null}
                      <span
                        aria-hidden
                        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-navy/45 via-transparent to-transparent"
                      />
                      <span className="absolute left-5 top-5 font-mono text-[11px] font-bold uppercase tracking-[0.16em] text-white/80">
                        ( {row.num} )
                      </span>
                    </div>
                  </div>

                  {/* the words */}
                  <div
                    className={`md:col-span-6 ${flip ? "md:order-1 md:col-start-1" : "md:col-start-7"}`}
                  >
                    <h3 className="display text-[clamp(1.9rem,4.6vw,3.6rem)] text-ink">
                      {row.title}
                    </h3>
                    <p className="mt-5 max-w-lg text-[15px] leading-[1.85] text-mute md:text-[17px]">
                      {row.blurb}
                    </p>
                    <ul className="mt-7 flex flex-wrap gap-x-3 gap-y-2.5">
                      {row.subs.map((sub) => (
                        <li
                          key={sub}
                          className="label rounded-full border border-line px-4 py-2 text-mute transition-colors hover:border-ink hover:text-ink"
                        >
                          {sub}
                        </li>
                      ))}
                    </ul>
                  </div>
                </article>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
