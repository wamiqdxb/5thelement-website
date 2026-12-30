"use client";

import Image from "next/image";
import { useMemo, useState } from "react";
import { Reveal } from "@/components/motion/Reveal";
import type { Clients, Homepage } from "@/lib/schemas";

/**
 * ACT VII — THE ROSTER. Closed by default: the section shows only the
 * category chips, keeping the page clean and short. Clicking All or a sector
 * opens the logo wall for that selection; clicking the active chip again
 * folds it away. Within the wall, a brand's name appears on hover/focus.
 */
export function Roster({
  roster,
  clients,
  allLabel = "All",
}: {
  roster: Homepage["roster"];
  clients: Clients;
  allLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  const [sector, setSector] = useState<string | null>(null);

  const shown = useMemo(
    () => (sector ? clients.items.filter((c) => c.sector === sector) : clients.items),
    [sector, clients.items],
  );

  return (
    <section id="clients" data-review-section="Roster" className="scroll-mt-24 bg-paper px-5 py-16 md:px-12 md:py-14">
      <div className="mx-auto w-full max-w-[1600px]">
        <Reveal>
          <p className="label text-mute">{roster.label}</p>
          <div className="mt-8 grid gap-8 md:grid-cols-[1.1fr_1fr] md:gap-20">
            <h2 className="display whitespace-pre-line text-[clamp(2rem,5vw,4.4rem)] text-ink">
              {roster.heading}
            </h2>
            <p className="max-w-md self-end text-[15px] leading-[1.8] text-mute md:text-[17px]">
              {roster.body}
            </p>
          </div>
        </Reveal>

        {/* sector filter — the wall opens only on selection */}
        <Reveal className="mt-12">
          <ul className="flex flex-wrap gap-2">
            <li>
              <button
                type="button"
                onClick={() => {
                  if (open && sector === null) {
                    setOpen(false);
                  } else {
                    setOpen(true);
                    setSector(null);
                  }
                }}
                aria-expanded={open && sector === null}
                className={`label rounded-full border px-4 py-2 transition-colors ${
                  open && sector === null
                    ? "border-ink bg-ink text-white"
                    : "border-line text-mute hover:border-ink hover:text-ink"
                }`}
              >
                {allLabel} ({clients.items.length})
              </button>
            </li>
            {clients.sectors.map((s) => (
              <li key={s}>
                <button
                  type="button"
                  onClick={() => {
                    if (open && sector === s) {
                      setOpen(false);
                      setSector(null);
                    } else {
                      setOpen(true);
                      setSector(s);
                    }
                  }}
                  aria-expanded={open && sector === s}
                  className={`label rounded-full border px-4 py-2 transition-colors ${
                    open && sector === s
                      ? "border-ink bg-ink text-white"
                      : "border-line text-mute hover:border-ink hover:text-ink"
                  }`}
                >
                  {s}
                </button>
              </li>
            ))}
          </ul>
        </Reveal>

        {/* the logo wall — hidden until a category is chosen */}
        {open && (
        <Reveal className="mt-10">
          <ul className="grid grid-cols-2 gap-3 border-t border-line pt-10 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {shown.map((c) => (
              <li key={c.name}>
                <div
                  tabIndex={0}
                  aria-label={`${c.name} — ${c.sector}`}
                  className="group relative flex aspect-[3/2] items-center justify-center overflow-hidden rounded-lg border border-line bg-white p-5 outline-none transition-all duration-300 hover:border-ink/15 hover:shadow-[0_16px_40px_rgba(8,19,39,0.08)] focus-visible:border-ink/30 focus-visible:ring-2 focus-visible:ring-copper/40"
                >
                  {c.logo ? (
                    <Image
                      src={c.logo}
                      alt=""
                      width={200}
                      height={88}
                      className="max-h-[52px] w-auto max-w-[78%] object-contain transition-opacity duration-300 group-hover:opacity-0 group-focus-visible:opacity-0"
                    />
                  ) : (
                    <span className="display px-2 text-center text-[15px] leading-tight text-ink/70 transition-opacity duration-300 group-hover:opacity-0 group-focus-visible:opacity-0">
                      {c.name}
                    </span>
                  )}

                  {/* the name, revealed */}
                  <span
                    aria-hidden
                    className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-ink px-3 text-center opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100"
                  >
                    <span className="display text-[clamp(0.95rem,1.4vw,1.15rem)] leading-tight text-white">
                      {c.name}
                    </span>
                    <span className="label text-copper">{c.sector}</span>
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </Reveal>
        )}
      </div>
    </section>
  );
}
