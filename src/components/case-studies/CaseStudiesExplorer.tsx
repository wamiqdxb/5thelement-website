"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { CampaignVideo } from "@/components/motion/CampaignVideo";
import { Reveal } from "@/components/motion/Reveal";
import type { CaseStudies } from "@/lib/schemas";

/**
 * The portfolio explorer — three service buckets browsed as one experience.
 *
 * The category cards are the navigation: the first bucket opens by default
 * so the page never lands empty, and switching buckets remounts the grid
 * (key on the container) so every card re-runs its Reveal stagger — the
 * transition is the choreography, no extra animation system needed.
 *
 * Media Products carries a sector sub-filter (49 flights need narrowing);
 * the film-led buckets set as a wider two-column editorial grid instead.
 * Hovering any card raises the client's official mark in the cursor chip
 * (data-cursor-logo), falling back to the CASE → label cursor.
 */
export function CaseStudiesExplorer({
  cases,
  allLabel = "All",
}: {
  cases: CaseStudies;
  allLabel?: string;
}) {
  const [active, setActive] = useState(cases.categories[0]?.id ?? "");
  const [sector, setSector] = useState<string | null>(null);

  const category = cases.categories.find((c) => c.id === active);
  const inCategory = useMemo(
    () => cases.items.filter((it) => it.category === active),
    [cases.items, active],
  );
  const shown = useMemo(
    () => (sector ? inCategory.filter((it) => it.sector === sector) : inCategory),
    [inCategory, sector],
  );
  // sector chips only make sense where items carry sectors (Media Products)
  const hasSectors = inCategory.some((it) => it.sector);
  const filmLed = !hasSectors;

  return (
    <>
      {/* ── the three buckets ── */}
      <Reveal>
        <div className="grid gap-4 md:grid-cols-3" role="tablist" aria-label="Case study categories">
          {cases.categories.map((cat, i) => {
            const isActive = cat.id === active;
            const count = cases.items.filter((it) => it.category === cat.id).length;
            return (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                data-cursor="grow"
                onClick={() => {
                  setActive(cat.id);
                  setSector(null);
                }}
                className={`group relative overflow-hidden rounded-sm text-start transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                  isActive
                    ? "shadow-[0_24px_70px_rgba(8,19,39,0.22)]"
                    : "opacity-80 hover:opacity-100"
                }`}
              >
                <div className="relative aspect-[16/10] w-full bg-navy">
                  <Image
                    src={cat.poster}
                    alt=""
                    fill
                    sizes="(min-width:768px) 33vw, 100vw"
                    className={`object-cover transition-all duration-700 ease-out ${
                      isActive
                        ? "scale-100 opacity-90"
                        : "scale-[1.02] opacity-60 saturate-[0.4] group-hover:opacity-75 group-hover:saturate-[0.8]"
                    }`}
                  />
                  <span
                    aria-hidden
                    className="absolute inset-0 bg-gradient-to-t from-navy via-navy/60 to-navy/15"
                  />
                  <span className="label absolute end-4 top-4 rounded-full bg-white/12 px-3 py-1.5 text-white/85 backdrop-blur-sm">
                    {String(count).padStart(2, "0")}
                  </span>
                  <span className="absolute inset-x-5 bottom-5 block">
                    <span className="label block text-copper">( 0{i + 1} )</span>
                    <span className="display mt-2 block text-[clamp(1.3rem,2.2vw,1.9rem)] leading-tight text-white">
                      {cat.name}
                    </span>
                    <span className="mt-1.5 block text-[12.5px] leading-relaxed text-white/65">
                      {cat.tagline}
                    </span>
                  </span>
                  {/* active underline sweep */}
                  <span
                    aria-hidden
                    className={`absolute inset-x-0 bottom-0 h-[3px] origin-left rtl:origin-right bg-gradient-to-r from-blue to-copper transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                      isActive ? "scale-x-100" : "scale-x-0"
                    }`}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </Reveal>

      {/* ── active category intro + sector filter ── */}
      <div key={`meta-${active}`} className="mt-10">
        <p className="anim-up max-w-2xl text-[15px] leading-[1.8] text-mute md:text-[16.5px]">
          {category?.description}
        </p>

        {hasSectors && (
          <ul className="mt-7 flex flex-wrap gap-2" role="tablist" aria-label="Filter by sector">
            <li>
              <button
                type="button"
                role="tab"
                aria-selected={sector === null}
                onClick={() => setSector(null)}
                className={`label rounded-full border px-4 py-2 transition-colors ${
                  sector === null
                    ? "border-ink bg-ink text-white"
                    : "border-line text-mute hover:border-ink hover:text-ink"
                }`}
              >
                {allLabel} ({inCategory.length})
              </button>
            </li>
            {cases.sectors.map((s) => (
              <li key={s}>
                <button
                  type="button"
                  role="tab"
                  aria-selected={sector === s}
                  onClick={() => setSector(sector === s ? null : s)}
                  className={`label rounded-full border px-4 py-2 transition-colors ${
                    sector === s
                      ? "border-ink bg-ink text-white"
                      : "border-line text-mute hover:border-ink hover:text-ink"
                  }`}
                >
                  {s}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* ── the grid — remounts per selection so the stagger re-runs ── */}
      <div
        key={`${active}-${sector ?? "all"}`}
        className={`mt-12 grid gap-x-8 border-t border-line pt-14 ${
          filmLed ? "gap-y-16 md:grid-cols-2" : "gap-y-16 md:grid-cols-2 lg:grid-cols-3"
        }`}
      >
        {shown.map((c, i) => (
          <Reveal key={c.slug} delay={(i % (filmLed ? 2 : 3)) * 0.07}>
            <CaseCard item={c} filmLed={filmLed} />
          </Reveal>
        ))}
      </div>
    </>
  );
}

type CaseItem = CaseStudies["items"][number];

function CaseCard({ item, filmLed }: { item: CaseItem; filmLed: boolean }) {
  const cursorProps = item.logo
    ? { "data-cursor": "grow", "data-cursor-logo": item.logo }
    : { "data-cursor": "label", "data-cursor-label": "CASE →" };

  const inner = (
    <article className="group flex h-full flex-col">
      <div
        className={`relative overflow-hidden rounded-sm bg-navy shadow-[0_20px_60px_rgba(8,19,39,0.14)] ${
          filmLed ? "aspect-video" : "aspect-[4/5]"
        }`}
      >
        {item.media.video ? (
          <CampaignVideo
            src={item.media.video}
            poster={item.media.poster}
            label={`${item.client}, ${item.title}`}
            className="transition-transform duration-[900ms] ease-out group-hover:scale-[1.05]"
          />
        ) : (
          <Image
            src={item.media.poster}
            alt={`${item.client}, campaign creative`}
            fill
            sizes={filmLed ? "(min-width:768px) 50vw, 100vw" : "(min-width:1024px) 33vw, (min-width:768px) 50vw, 100vw"}
            className="object-cover object-top transition-transform duration-[900ms] ease-out group-hover:scale-[1.05]"
          />
        )}
        {item.objective && (
          <span className="absolute start-4 top-4 rounded-full bg-white/95 px-3.5 py-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.1em] text-navy backdrop-blur-sm transition-colors group-hover:bg-copper group-hover:text-white">
            {item.objective}
          </span>
        )}
      </div>

      <div className="mt-5 flex flex-1 flex-col">
        <p className="label text-copper">
          {item.client}
          {item.market && <span className="text-mute"> · {item.market}</span>}
        </p>
        <h3 className="display mt-2.5 text-[clamp(1.25rem,2vw,1.6rem)] text-ink transition-colors group-hover:text-blue">
          {item.title}
        </h3>
        <p className="mt-3 max-w-xl text-[14.5px] leading-[1.8] text-mute">
          {item.description}
        </p>

        {item.results && item.results.length > 0 && (
          <dl className="mt-6 flex flex-wrap gap-x-7 gap-y-3 border-t border-line pt-5">
            {item.results.map((r) => (
              <div key={r.label}>
                <dd className="display text-[clamp(1.4rem,2.4vw,1.9rem)] text-ink">
                  {r.value}
                </dd>
                <dt className="label mt-0.5 text-mute">{r.label}</dt>
              </div>
            ))}
          </dl>
        )}

        {item.duration && (
          <p className="label mt-auto pt-5 text-mute/70">{item.duration}</p>
        )}
      </div>
    </article>
  );

  return item.link ? (
    <Link href={item.link} {...cursorProps} className="block">
      {inner}
    </Link>
  ) : (
    <div {...cursorProps}>{inner}</div>
  );
}
