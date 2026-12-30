"use client";

import { useState } from "react";
import { Globe, type City } from "@/components/motion/Globe";

export type ExplorerUi = {
  all: string;
  countries: string;
  cities: string;
  hq: string;
};

const EN_UI: ExplorerUi = {
  all: "All",
  countries: "countries",
  cities: "cities",
  hq: "HQ",
};

/**
 * The interactive half of Global Presence: a realistic, slowly turning
 * Earth (see Globe) pinned with every network country — hover a pin for its
 * name, Google-Earth style. `All` is active on load; selecting a region
 * turns the globe to face that side of the world, lights its pins, and
 * lists its locations. Selection is click/keyboard driven.
 */
export function GlobalExplorer({
  cities,
  regions,
  ui = EN_UI,
}: {
  cities: City[];
  regions: { id: string; label: string }[];
  ui?: ExplorerUi;
}) {
  // null = All — the default view is the full worldwide footprint
  const [active, setActive] = useState<string | null>(null);

  const activeList = active ? cities.filter((c) => c.r === active) : cities;
  // alphabetical, per review feedback — "figure out an order, not random"
  const listed = [...activeList].sort((a, b) => a.n.localeCompare(b.n));
  const countries = [...new Set(activeList.map((c) => c.c))].sort((a, b) =>
    a.localeCompare(b),
  );

  const chip = (on: boolean) =>
    `display text-start text-[clamp(1.3rem,2.6vw,2rem)] uppercase transition-colors ${
      on ? "text-copper" : "text-ink/25 hover:text-ink/50"
    }`;

  return (
    <div className="grid gap-10 md:grid-cols-[1fr_minmax(0,320px)] md:items-center md:gap-14">
      {/* left: region nav + the active selection */}
      <div>
        <nav className="flex flex-wrap gap-x-6 gap-y-2" aria-label="Regions">
          <button
            type="button"
            onClick={() => setActive(null)}
            aria-pressed={active === null}
            className={chip(active === null)}
          >
            {ui.all}
          </button>
          {regions.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setActive(r.id === active ? null : r.id)}
              aria-pressed={r.id === active}
              className={chip(r.id === active)}
            >
              {r.label}
            </button>
          ))}
        </nav>

        <div className="mt-6 h-px w-full bg-line" />

        {/* count matches what's listed below it: countries in the All view,
            cities within a region (review feedback — the old label said
            "cities" above a list of country names) */}
        <p className="label mt-6 text-mute">
          {countries.length} {ui.countries} · {listed.length} {ui.cities}
        </p>

        {active ? (
          <ul className="mt-4 grid grid-cols-2 gap-x-8 gap-y-1.5 lg:grid-cols-3">
            {listed.map((c) => (
              <li
                key={`${c.n}-${c.c}`}
                className="text-[14px] leading-snug text-mute transition-colors hover:text-ink"
              >
                <span className="text-ink/85">{c.n}</span>
                <span className="text-mute/70">, {c.c}</span>
                {c.hub && (
                  <span className="label ml-2 text-copper">( {ui.hq} )</span>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
            {countries.map((c) => (
              <li key={c} className="text-[14px] text-mute">
                {c}
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* right: the Earth in daylight, sitting directly on the page — no
          panel, no dark ground, half the previous footprint */}
      <div className="relative flex items-center justify-center">
        <Globe
          cities={cities}
          activeRegion={active}
          className="mx-auto aspect-square w-full max-w-[260px]"
        />
      </div>
    </div>
  );
}
