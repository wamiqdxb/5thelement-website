import Image from "next/image";
import { CountUp } from "@/components/motion/CountUp";
import { Reveal } from "@/components/motion/Reveal";
import { SystemPath } from "@/components/motion/SystemPath";
import type { Homepage } from "@/lib/schemas";

/**
 * ACT IV — ONE CONNECTED SYSTEM.
 * A single light path is drawn down the page as the three stages pass:
 * Discovery gathers, Engagement branches into real campaign frames,
 * Conversion converges into resolved numbers.
 */
export function ConnectedSystem({ system }: { system: Homepage["system"] }) {
  return (
    <section data-review-section="How It Works" className="relative bg-paper px-5 py-16 md:px-12 md:py-16">
      <div className="mx-auto w-full max-w-[1600px]">
        <Reveal>
          <p className="label text-mute">{system.label}</p>
          <div className="mt-8 grid gap-8 md:grid-cols-[1.1fr_1fr] md:gap-20">
            <h2 className="display text-[clamp(2rem,5vw,4.4rem)] text-ink">
              {system.heading}
            </h2>
            <p className="max-w-md self-end text-[15px] leading-[1.8] text-mute md:text-[17px]">
              {system.body}
            </p>
          </div>
        </Reveal>

        <div className="relative mt-12 grid gap-12 md:mt-12 md:grid-cols-[80px_1fr] md:gap-0">
          {/* the drawn light path */}
          <div className="absolute inset-y-0 left-0 hidden w-[80px] md:block">
            <SystemPath />
          </div>

          <div className="md:col-start-2">
            <ol className="flex flex-col gap-12 md:gap-16">
              {system.stages.map((stage, i) => (
                <li key={stage.name}>
                  <Reveal>
                    <div className="flex items-baseline gap-5">
                      <span className="label text-copper">( 0{i + 1} )</span>
                      <span className="label text-mute">{stage.meta}</span>
                    </div>
                    <h3 className="display mt-4 text-[clamp(1.9rem,4.6vw,3.6rem)] text-ink">
                      {stage.name}
                    </h3>
                    <p className="mt-5 max-w-xl text-[15px] leading-[1.85] text-mute md:text-[17px]">
                      {stage.body}
                    </p>

                    {stage.frames && (
                      <div className="mt-8 grid max-w-3xl grid-cols-2 gap-3 md:grid-cols-4">
                        {stage.frames.map((frame, f) => (
                          <div
                            key={frame}
                            className={`relative aspect-[4/3] overflow-hidden rounded-sm ${
                              f % 2 === 1 ? "translate-y-5" : ""
                            }`}
                          >
                            <Image
                              src={frame}
                              alt=""
                              fill
                              sizes="(min-width: 768px) 12rem, 45vw"
                              className="object-cover"
                            />
                          </div>
                        ))}
                      </div>
                    )}

                    {stage.counters && (
                      <dl className="mt-8 flex flex-wrap gap-x-14 gap-y-8">
                        {stage.counters.map((c) => (
                          <div key={c.label}>
                            <dd className="display text-[clamp(2.2rem,5vw,4rem)] text-ink">
                              <CountUp value={c.value} suffix={c.suffix} />
                            </dd>
                            <dt className="label mt-2 text-mute">{c.label}</dt>
                          </div>
                        ))}
                      </dl>
                    )}
                  </Reveal>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
