import { CountUp } from "@/components/motion/CountUp";
import { Reveal } from "@/components/motion/Reveal";
import type { Homepage } from "@/lib/schemas";

/** ACT II — the field has dawned; the numbers that ride the network. */
export function NetworkStats({ network }: { network: Homepage["network"] }) {
  return (
    <section data-review-section="Network Stats" className="bg-paper px-5 pb-16 pt-16 md:px-12 md:pb-20 md:pt-20">
      <div className="mx-auto w-full max-w-[1600px]">
        <Reveal>
          <p className="label text-mute">{network.label}</p>
          <div className="mt-8 grid gap-8 md:grid-cols-[1.1fr_1fr] md:gap-20">
            <h2 className="display whitespace-pre-line text-[clamp(2rem,5vw,4.4rem)] text-ink">
              {network.heading}
            </h2>
            <p className="max-w-md self-end text-[15px] leading-[1.8] text-mute md:text-[17px]">
              {network.body}
            </p>
          </div>
        </Reveal>

        <dl className="mt-16 grid grid-cols-3 gap-x-6 gap-y-12 border-t border-line pt-12 md:mt-14">
          {network.stats.map((stat, i) => (
            <Reveal key={stat.label} delay={i * 0.08}>
              <dd className="display text-[clamp(2.6rem,6vw,5rem)] text-ink">
                <CountUp value={stat.value} suffix={stat.suffix} />
              </dd>
              <dt className="label mt-3 text-mute">{stat.label}</dt>
            </Reveal>
          ))}
        </dl>
      </div>
    </section>
  );
}
