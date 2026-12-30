import Image from "next/image";
import type { Navigation, Site } from "@/lib/schemas";

/**
 * Midnight footer. Language selection lives in the header, not here.
 *
 * `anchorId` lets the homepage claim `#contact` here (its contact details live
 * in the footer). Localised pages have a dedicated contact section that owns
 * `#contact`, so they leave this unset to avoid a duplicate id.
 */
export function Footer({
  site,
  navigation,
  anchorId,
}: {
  site: Site;
  navigation: Navigation;
  anchorId?: string;
}) {
  return (
    <footer
      id={anchorId}
      data-review-section="Footer"
      className="scroll-mt-24 border-t border-white/10 bg-navy text-white"
    >
      <div className="mx-auto w-full max-w-[1600px] px-5 py-16 md:px-12">
        <div className="mb-12 grid gap-12 border-b border-white/10 pb-12 md:grid-cols-[2fr_1fr_1fr_1fr]">
          <div>
            <div className="mb-5 flex items-center gap-3">
              <Image
                src="/assets/logos/5e-mark.png"
                alt=""
                width={26}
                height={31}
                className="h-7 w-auto brightness-0 invert"
              />
              <span className="display text-[15px]">{site.legalName}</span>
            </div>
            <p className="max-w-[300px] text-[13.5px] leading-relaxed text-white/50">
              {site.footer.blurb}
            </p>
          </div>

          {navigation.footer.columns.map((col) => (
            <nav key={col.heading} aria-label={col.heading}>
              <h3 className="label mb-5 text-white/60">{col.heading}</h3>
              <ul className="flex flex-col gap-3">
                {col.links.map((link) => (
                  <li key={link.label}>
                    <a
                      href={link.href}
                      className="text-[13.5px] text-white/60 transition-colors hover:text-white"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          ))}

          <div>
            <h3 className="label mb-5 text-white/60">{site.footer.contactHeading}</h3>
            <ul className="flex flex-col gap-3 text-[13.5px] text-white/60">
              <li>
                <a
                  href={`mailto:${site.contact.email}`}
                  className="transition-colors hover:text-white"
                >
                  {site.contact.email}
                </a>
              </li>
              {site.contact.phone && (
                <li>
                  <a
                    href={`tel:${site.contact.phone.replace(/\s/g, "")}`}
                    className="transition-colors hover:text-white"
                  >
                    {site.contact.phone}
                  </a>
                </li>
              )}
              <li className="max-w-[260px] leading-relaxed">
                {site.contact.address}
              </li>
              <li>{site.contact.locations.join(" · ")}</li>
            </ul>
          </div>
        </div>

        <div className="flex items-center justify-between">
          <p className="text-[11.5px] text-white/55">{site.footer.copyright}</p>
          <span
            aria-hidden
            className="h-px w-10 bg-gradient-to-r from-blue to-copper"
          />
        </div>
      </div>
    </footer>
  );
}
