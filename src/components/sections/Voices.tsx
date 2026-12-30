import { Reveal } from "@/components/motion/Reveal";
import type { Homepage } from "@/lib/schemas";

/** ACT VIII a — VOICES. One quote at editorial scale, then the trust strip. */
export function Voices({ voices }: { voices: Homepage["voices"] }) {
  return (
    <section data-review-section="Voices" className="border-t border-line bg-paper px-5 py-16 md:px-12 md:py-16">
      <div className="mx-auto w-full max-w-[1600px]">
        <p className="label text-mute">{voices.label}</p>

        <Reveal className="mt-8 max-w-5xl">
          <blockquote>
            <p className="display text-[clamp(1.5rem,3.6vw,3rem)] leading-[1.18] text-ink">
              &ldquo;{voices.quote}&rdquo;
            </p>
            <footer className="label mt-6 text-mute">
              {voices.author} · {voices.role}
            </footer>
          </blockquote>
        </Reveal>

        <Reveal className="mt-12 border-t border-line pt-8">
          <p className="label text-mute">{voices.certsLabel}</p>
          <ul className="mt-5 flex flex-wrap gap-x-10 gap-y-3">
            {voices.certs.map((cert) => (
              <li
                key={cert}
                className="display text-[clamp(1rem,1.6vw,1.4rem)] text-ink/30"
              >
                {cert}
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </section>
  );
}
