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
  const countries = [...new Set(activeList.map((c) => c.c))];

  const chip = (on: boolean) =>
    `display text-left text-[clamp(1.3rem,2.6vw,2rem)] uppercase transition-colors ${
      on ? "text-copper" : "text-ink/25 hover:text-ink/50"
    }`;

  return (
    <div className="grid gap-10 md:grid-cols-[1fr_minmax(0,560px)] md:items-center md:gap-14">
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

        {/* the All view leads with the official headline figure; a computed
            country total here would fight the 22-countries stat above it */}
        <p className="label mt-6 text-mute">
          {active ? `${countries.length} ${ui.countries} · ` : ""}
          {activeList.length} {ui.cities}
        </p>

        {active ? (
          <ul className="mt-4 grid grid-cols-2 gap-x-8 gap-y-1.5 lg:grid-cols-3">
            {activeList.map((c) => (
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

      {/* right: the Earth on its deep-space panel — decent, not dominating */}
      <div className="relative overflow-hidden rounded-2xl bg-[radial-gradient(circle_at_50%_32%,#0d1526_0%,#070d1a_62%,#03060d_100%)] p-5 shadow-[0_40px_120px_rgba(8,19,39,0.4)] md:p-7">
        <Globe
          cities={cities}
          activeRegion={active}
          className="mx-auto aspect-square w-full max-w-[500px]"
        />
      </div>
    </div>
  );
}
