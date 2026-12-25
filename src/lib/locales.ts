import type { LocaleOption } from "@/components/layout/LanguageSwitcher";
import { getLocale, getLocaleCodes } from "@/lib/content";

/** The switcher's options: English (root) plus every locale in content/locales.json. */
export function localeOptions(): LocaleOption[] {
  return [
    { code: "en", short: "EN", name: "English", href: "/" },
    ...getLocaleCodes().map((code) => {
      const l = getLocale(code);
      return { code, short: l.short, name: l.name, href: `/${code}` };
    }),
  ];
}
