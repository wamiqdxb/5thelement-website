"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { CampaignVideo } from "@/components/motion/CampaignVideo";
import type { Homepage } from "@/lib/schemas";

/**
 * WORK THAT MOVED — the immersive reel.
 *
 * The section pins for its scroll length while the case film strip translates
 * horizontally, one oversized panel at a time: large video, ghost index
 * numeral, editorial credit block, KPI. Scroll position IS the timeline — no
 * autoplaying carousel, the visitor conducts it.
 *
 * The translate is written straight to the track's style inside rAF (no
 * React state per frame), so the reel costs one transform per scroll frame.
 * Under `prefers-reduced-motion` or on small screens the same stories render
 * as a vertical editorial stack instead.
 */
export function WorkReel({ work }: { work: Homepage["work"] }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const track = trackRef.current;
    const bar = barRef.current;
    if (!wrap || !track || !bar) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let dist = 0;
    let raf = 0;

    const measure = () => {
      dist = Math.max(track.scrollWidth - window.innerWidth, 0);
    };

    const apply = () => {
      raf = 0;
      const r = wrap.getBoundingClientRect();
      const total = r.height - window.innerHeight;
      const p = total > 0 ? Math.min(Math.max(-r.top / total, 0), 1) : 0;
      track.style.transform = `translate3d(${-p * dist}px,0,0)`;
      bar.style.transform = `scaleX(${p})`;
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(apply);
    };
    const onResize = () => {
      measure();
      onScroll();
    };

    measure();
    apply();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  const heading = (
    <div className="mx-auto w-full max-w-[1600px]">
      <div className="flex items-end justify-between gap-6">
        <div>
          <p className="label text-mute">{work.label}</p>
          <h2 className="display mt-6 text-[clamp(2rem,6vw,5.5rem)] text-ink">
            {work.heading}
          </h2>
        </div>
        <p className="label hidden shrink-0 pb-2 text-mute md:block">
          ( {work.items.length} {work.countLabel} )
        </p>
      </div>
    </div>
  );

  return (
    <section id="work" className="scroll-mt-24 bg-paper">
      {/* ── the reel (pinned, horizontal, scroll-conducted) ── */}
      <div
        ref={wrapRef}
        className="relative hidden md:block md:motion-reduce:hidden"
        style={{ height: `${work.items.length * 55 + 90}vh` }}
      >
        <div className="sticky top-0 flex h-screen flex-col justify-center overflow-hidden">
          <div className="px-12">{heading}</div>

          <div
            ref={trackRef}
            className="mt-10 flex items-stretch gap-[4.5vw] pl-12 pr-[26vw] will-change-transform"
          >
            {work.items.map((item, i) => (
              <Link
                key={item.slug}
                href={`/work/${item.slug}`}
                data-cursor="label"
                data-cursor-label="CASE →"
                className="group relative block w-[56vw] shrink-0 lg:w-[48vw]"
              >
                {/* ghost numeral */}
                <span
                  aria-hidden
                  className="display pointer-events-none absolute -top-[0.55em] left-[-0.06em] z-0 text-[clamp(5rem,9vw,9rem)] leading-none text-ink/[0.07]"
                >
                  {String(i + 1).padStart(2, "0")}
                </span>

                <div className="relative z-10 aspect-video overflow-hidden rounded-sm bg-navy shadow-[0_30px_80px_rgba(8,19,39,0.14)]">
                  {item.media.video ? (
                    <CampaignVideo
                      src={item.media.video}
                      poster={item.media.poster}
                      label={`${item.client}, ${item.title}`}
                      className="transition-transform duration-[1100ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.05]"
                    />
                  ) : (
                    <Image
                      src={item.media.poster}
                      alt={`${item.client}, campaign creative`}
                      fill
                      sizes="56vw"
                      className="object-cover object-top transition-transform duration-[1100ms] ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.05]"
                    />
                  )}
                  <span className="absolute left-5 top-5 rounded-full bg-white/95 px-3.5 py-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.1em] text-navy backdrop-blur-sm transition-colors group-hover:bg-copper group-hover:text-white">
                    {item.kpi}
                  </span>
                </div>

                <div className="relative z-10 mt-5 flex items-baseline justify-between gap-8">
                  <div>
                    <p className="label text-mute">( {item.client} )</p>
                    <h3 className="display mt-2 text-[clamp(1.3rem,2.4vw,2.1rem)] text-ink transition-colors group-hover:text-blue">
                      {item.title}
                    </h3>
                  </div>
                  <p className="label shrink-0 text-mute">{item.kpiLabel} ↗</p>
                </div>
              </Link>
            ))}
          </div>

          {/* progress */}
          <div className="mx-12 mt-10">
            <div className="mx-auto h-px w-full max-w-[1600px] bg-line">
              <span
                ref={barRef}
                className="block h-px origin-left scale-x-0 bg-gradient-to-r from-blue to-copper"
              />
            </div>
          </div>
        </div>
      </div>

      {/* ── vertical editorial stack (small screens / reduced motion) ── */}
      <div className="px-5 py-16 md:hidden md:px-12 md:motion-reduce:block">
        {heading}
        <div className="mx-auto mt-10 flex w-full max-w-[1600px] flex-col gap-12">
          {work.items.map((item, i) => (
            <Link
              key={item.slug}
              href={`/work/${item.slug}`}
              className="group block"
            >
              <p className="label text-mute">
                {String(i + 1).padStart(2, "0")} · {item.client}
              </p>
              <div className="relative mt-3 aspect-video overflow-hidden rounded-sm bg-navy">
                {item.media.video ? (
                  <CampaignVideo
                    src={item.media.video}
                    poster={item.media.poster}
                    label={`${item.client}, ${item.title}`}
                  />
                ) : (
                  <Image
                    src={item.media.poster}
                    alt={`${item.client}, campaign creative`}
                    fill
                    sizes="100vw"
                    className="object-cover object-top"
                  />
                )}
              </div>
              <div className="mt-4 flex items-baseline justify-between gap-6">
                <h3 className="display text-[clamp(1.2rem,5vw,1.7rem)] text-ink">
                  {item.title}
                </h3>
                <p className="label shrink-0 text-mute">{item.kpi}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
