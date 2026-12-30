import Image from "next/image";
import type { Clients } from "@/lib/schemas";

/**
 * The client strip — real marks extracted from the credential decks,
 * drifting slowly beneath the hero.
 *
 * Deliberately pure CSS: no scroll coupling and no rAF. The earlier version
 * accelerated with scroll velocity, which read as jittery rather than
 * premium. A single linear translate is calm and rock-steady while the page
 * moves — brisk enough to feel alive, slow enough to stay readable.
 *
 * The marks run in their official colours; only a light saturation lift is
 * applied so they hold their own against the white ground.
 */
export function BrandCarousel({
  clients,
  label,
}: {
  clients: Clients;
  label: string;
}) {
  // marks only — name plates looked like generic filler
  const marks = clients.items.filter((c) => c.logo);
  const half = Math.ceil(marks.length / 2);
  const rowA = marks.slice(0, half);
  const rowB = marks.slice(half);

  const cell = (c: Clients["items"][number], key: string) => (
    <div
      key={key}
      className="mx-3 flex h-[58px] w-[132px] shrink-0 items-center justify-center overflow-hidden rounded-sm px-2 py-1.5 opacity-95 saturate-[1.08] transition-all duration-500 hover:opacity-100 hover:saturate-125 md:h-[70px] md:w-[160px]"
    >
      {/* object-contain: the marks are official transparent artwork in many
          aspect ratios now, not pre-cropped deck tiles — never crop a logo */}
      <Image
        src={c.logo as string}
        alt={`${c.name} logo`}
        width={229}
        height={101}
        className="h-full w-full object-contain"
      />
    </div>
  );

  const row = (items: typeof marks, seconds: number, reverse = false) => (
    // dir="ltr": the translateX keyframes assume left-to-right flow — under
    // an RTL page the flex row would lay out from the right and the strip's
    // start would sit clipped off-canvas. A logo marquee has no reading
    // direction, so it runs LTR on every locale.
    <div dir="ltr" className="overflow-hidden">
      <div
        className="marquee-track"
        style={{
          animationDuration: `${seconds}s`,
          animationDirection: reverse ? "reverse" : "normal",
        }}
      >
        <div className="flex shrink-0 items-center">
          {items.map((c) => cell(c, c.name))}
        </div>
        <div aria-hidden className="flex shrink-0 items-center">
          {items.map((c) => cell(c, `${c.name}-dup`))}
        </div>
      </div>
    </div>
  );

  return (
    <section
      aria-label={label}
      data-review-section="Client Carousel"
      className="relative border-y border-line bg-paper py-7 md:py-9"
    >
      <p className="label mb-5 px-5 text-mute md:px-12">{label}</p>
      <div className="flex flex-col gap-3">
        {row(rowA, 130)}
        {row(rowB, 150, true)}
      </div>
      <span
        aria-hidden
        className="pointer-events-none absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-white to-transparent md:w-32"
      />
      <span
        aria-hidden
        className="pointer-events-none absolute inset-y-0 right-0 w-16 bg-gradient-to-l from-white to-transparent md:w-32"
      />
      <span className="sr-only">
        {clients.items.map((c) => c.name).join(", ")}
      </span>
    </section>
  );
}
