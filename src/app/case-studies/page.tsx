import type { Metadata } from "next";
import { CaseStudiesPageView } from "@/components/case-studies/CaseStudiesPageView";
import { getCaseStudies, getNavigation, getSeo, getSite } from "@/lib/content";
import { localeOptions, localizedNavigation } from "@/lib/locales";
import { buildMetadata } from "@/lib/seo";

export function generateMetadata(): Metadata {
  return buildMetadata(getSeo("case-studies"), getSite());
}

/**
 * CASE STUDIES — a dedicated, editorial results index (not a homepage
 * section), following the same design language as the News page. Every
 * card and number is sourced from the Performance Marketing credentials
 * deck. Markup lives in CaseStudiesPageView, shared with every locale
 * variant for exact parity.
 */
export default function CaseStudiesPage() {
  const site = getSite();
  const cases = getCaseStudies();
  const navigation = localizedNavigation(getNavigation(), {
    locale: "en",
    onHomePage: false,
  });

  return (
    <CaseStudiesPageView
      site={site}
      cases={cases}
      navigation={navigation}
      locales={localeOptions("/case-studies")}
      ctaHeading="Your brand could be the next result."
      ctaBody="Tell us what you're launching and where, and we'll bring the network and the numbers to prove it."
      ctaButton="Start a project"
    />
  );
}
