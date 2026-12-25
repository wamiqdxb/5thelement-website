import type { Metadata } from "next";
import type { Seo, Site } from "./schemas";

export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://5thelementmea.com";

/** Build the Next Metadata object for a page from its SEO content file. */
export function buildMetadata(seo: Seo, site: Site): Metadata {
  const canonical = new URL(seo.path, SITE_URL).toString();
  return {
    title: seo.title,
    description: seo.description,
    alternates: { canonical },
    openGraph: {
      type: "website",
      url: canonical,
      siteName: site.legalName,
      locale: "en_US",
      title: seo.title,
      description: seo.description,
      ...(seo.ogImage && {
        images: [{ url: seo.ogImage, width: 1200, height: 630, alt: site.legalName }],
      }),
    },
    twitter: {
      card: "summary_large_image",
      title: seo.title,
      description: seo.description,
      ...(seo.ogImage && { images: [seo.ogImage] }),
    },
  };
}
