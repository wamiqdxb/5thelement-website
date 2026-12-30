import type { LocaleOption } from "@/components/layout/LanguageSwitcher";
import { getLocale, getLocaleCodes } from "@/lib/content";
import type { Navigation } from "@/lib/schemas";

/**
 * The switcher's options: English (root) plus every locale in
 * content/locales.json. `suffix` is the current page's path below the
 * locale root (e.g. "/news", "/case-studies", or "" for the homepage) so
 * switching language keeps the visitor on the equivalent page instead of
 * always dropping them back to the target locale's homepage.
 */
export function localeOptions(suffix = ""): LocaleOption[] {
  return [
    { code: "en", short: "EN", name: "English", href: suffix || "/" },
    ...getLocaleCodes().map((code) => {
      const l = getLocale(code);
      return { code, short: l.short, name: l.name, href: `/${code}${suffix}` };
    }),
  ];
}

/**
 * Rewrites a page's header + footer nav links for a given locale/page
 * context:
 * - absolute paths (e.g. "/case-studies", "/news") get the locale prefix
 * - "#anchor" links stay same-page on the homepage, or resolve back to the
 *   locale's homepage anchor when rendered from an internal page
 * - header labels are swapped from `navLabels` (locale.nav[]) when
 *   provided, by index against navigation.header.links — English pages
 *   pass no labels
 */
export function localizedNavigation(
  navigation: Navigation,
  {
    locale,
    navLabels,
    onHomePage,
  }: { locale: string; navLabels?: string[]; onHomePage: boolean },
): Navigation {
  const prefix = locale === "en" ? "" : `/${locale}`;
  const resolveHref = (href: string) => {
    if (!href.startsWith("#")) return `${prefix}${href}`;
    if (onHomePage) return href;
    return prefix ? `${prefix}${href}` : `/${href}`;
  };
  return {
    ...navigation,
    header: {
      ...navigation.header,
      links: navigation.header.links.map((link, i) => ({
        ...link,
        label: navLabels?.[i] ?? link.label,
        href: resolveHref(link.href),
      })),
    },
    footer: {
      ...navigation.footer,
      columns: navigation.footer.columns.map((col) => ({
        ...col,
        links: col.links.map((link) => ({
          ...link,
          href: resolveHref(link.href),
        })),
      })),
    },
  };
}
