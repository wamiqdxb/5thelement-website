import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Noto_Sans_Arabic } from "next/font/google";
import { CaseStudiesPageView } from "@/components/case-studies/CaseStudiesPageView";
import {
  getCaseStudiesFor,
  getLocale,
  getLocaleCodes,
  getNavigation,
  getSite,
} from "@/lib/content";
import { localeOptions, localizedNavigation } from "@/lib/locales";
import { SITE_URL } from "@/lib/seo";

const arabic = Noto_Sans_Arabic({
  subsets: ["arabic"],
  display: "swap",
  variable: "--font-arabic",
});

// closing-CTA copy: the case-studies content file doesn't carry it (it's UI
// chrome, not deck-sourced fact), so it's translated once here per locale.
const CTA: Record<string, { heading: string; body: string }> = {
  ar: {
    heading: "علامتك التجارية قد تكون النتيجة القادمة.",
    body: "أخبرنا بما تطلقه وأين، وسنُحضر لك الشبكة والأرقام التي تثبت ذلك.",
  },
  zh: {
    heading: "你的品牌，也许就是下一个成功案例。",
    body: "告诉我们你要推广什么、在哪里推广，我们将带来合适的媒体网络与真实数据来证明效果。",
  },
  es: {
    heading: "Tu marca podría ser el próximo resultado.",
    body: "Cuéntanos qué vas a lanzar y dónde, y pondremos la red y las cifras para demostrarlo.",
  },
  ru: {
    heading: "Ваш бренд может стать следующим результатом.",
    body: "Расскажите, что вы запускаете и где, и мы принесём сеть и цифры, чтобы это доказать.",
  },
};

const CTA_FALLBACK = {
  heading: "Your brand could be the next result.",
  body: "Tell us what you're launching and where, and we'll bring the network and the numbers to prove it.",
};

export function generateStaticParams() {
  return getLocaleCodes().map((locale) => ({ locale }));
}

export async function generateMetadata(props: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await props.params;
  if (!getLocaleCodes().includes(locale)) return {};
  const l = getLocale(locale);
  const site = getSite();
  const cases = getCaseStudiesFor(locale);
  const canonical = `${SITE_URL}/${locale}/case-studies`;
  const title = `${cases.heading.replace(/\n/g, " ")} · ${site.name}`;
  return {
    title,
    description: cases.intro,
    alternates: {
      canonical,
      languages: {
        "en-US": `${SITE_URL}/case-studies`,
        ...Object.fromEntries(
          getLocaleCodes().map((c) => [
            getLocale(c).locale,
            `${SITE_URL}/${c}/case-studies`,
          ]),
        ),
      },
    },
    openGraph: {
      type: "website",
      url: canonical,
      title,
      description: cases.intro,
      locale: l.locale,
    },
  };
}

export default async function LocaleCaseStudiesPage(props: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await props.params;
  if (!getLocaleCodes().includes(locale)) notFound();

  const l = getLocale(locale);
  const site = getSite();
  const cases = getCaseStudiesFor(locale);
  const navigation = localizedNavigation(getNavigation(), {
    locale,
    navLabels: l.nav,
    onHomePage: false,
  });

  const scriptFont =
    locale === "ar" ? `${arabic.variable} font-ar` : locale === "zh" ? "font-cjk" : "";
  const cta = CTA[locale] ?? CTA_FALLBACK;

  return (
    <div lang={l.locale} dir={l.dir} className={scriptFont}>
      <CaseStudiesPageView
        site={site}
        cases={cases}
        navigation={navigation}
        locale={locale}
        locales={localeOptions("/case-studies")}
        allLabel={l.rosterAll}
        ctaHeading={cta.heading}
        ctaBody={cta.body}
        ctaButton={l.ctaLabel}
      />
    </div>
  );
}
