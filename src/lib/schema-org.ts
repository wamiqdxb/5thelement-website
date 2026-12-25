import type { Site } from "./schemas";
import { SITE_URL } from "./seo";

/** JSON-LD builders. Rendered via <script type="application/ld+json"> in layouts/pages. */

export function organizationJsonLd(site: Site) {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${SITE_URL}/#organization`,
    name: site.legalName,
    alternateName: site.name,
    slogan: site.tagline,
    description: site.description,
    url: SITE_URL,
    logo: `${SITE_URL}/assets/logos/5e-mark.png`,
    email: site.contact.email,
    ...(site.contact.phone && { telephone: site.contact.phone }),
    address: {
      "@type": "PostalAddress",
      streetAddress: site.contact.address,
      addressLocality: "Dubai",
      addressCountry: "AE",
    },
    sameAs: Object.values(site.social),
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "sales",
      email: site.contact.email,
      ...(site.contact.phone && { telephone: site.contact.phone }),
    },
  };
}

export function webSiteJsonLd(site: Site) {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${SITE_URL}/#website`,
    name: site.legalName,
    url: SITE_URL,
    publisher: { "@id": `${SITE_URL}/#organization` },
  };
}
