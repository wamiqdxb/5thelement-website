import { CountUp } from "@/components/motion/CountUp";
import { Reveal } from "@/components/motion/Reveal";
import {
  GlobalExplorer,
  type ExplorerUi,
} from "@/components/sections/GlobalExplorer";
import type { City } from "@/components/motion/Globe";
import type { Homepage } from "@/lib/schemas";

/**
 * ACT VI — GLOBAL PRESENCE. The strongest storytelling moment: the whole
 * footprint as one live data visualisation, with the headline figures
 * counting up beside it and every city listed by region underneath.
 */
export function GlobalPresence({
  global,
  cities,
  regions,
  explorerUi,
}: {
  global: Homepage["global"];
  cities: City[];
  regions: { id: string; label: string }[];
  explorerUi?: ExplorerUi;
}) {
  return (
    <section id="global" data-review-section="Global Presence" className="relative scroll-mt-24 overflow-hidden bg-paper px-5 py-16 md:px-12 md:py-20">
      <div className="mx-auto w-full max-w-[1600px]">
        <Reveal>
          <p className="label text-mute">{global.label}</p>
          <div className="mt-6 grid gap-6 md:grid-cols-[1.25fr_1fr] md:gap-20">
            <h2 className="display text-[clamp(2rem,5.2vw,4.6rem)] text-ink">
              {global.heading}
            </h2>
            <p className="max-w-md self-end text-[15px] leading-[1.8] text-mute md:text-[17px]">
              {global.body}
            </p>
          </div>
        </Reveal>

        {/* the footprint — region nav drives the rotating globe */}
        <Reveal className="mt-12 md:mt-16">
          <GlobalExplorer cities={cities} regions={regions} ui={explorerUi} />
        </Reveal>

        {/* headline figures */}
        <Reveal>
          <dl className="mt-12 grid grid-cols-3 gap-6 border-y border-line py-8 md:mt-16">
            {global.stats.map((s) => (
              <div key={s.label}>
                <dd className="display text-[clamp(2rem,5vw,4rem)] text-ink">
                  <CountUp value={s.value} suffix={s.suffix} />
                </dd>
                <dt className="label mt-2 text-mute">{s.label}</dt>
              </div>
            ))}
          </dl>
        </Reveal>
      </div>
    </section>
  );
}
