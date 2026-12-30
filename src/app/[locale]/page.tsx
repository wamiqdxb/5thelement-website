import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Noto_Sans_Arabic } from "next/font/google";
import { CampaignVideo } from "@/components/motion/CampaignVideo";
import { CountUp } from "@/components/motion/CountUp";
import { Footer } from "@/components/layout/Footer";
import { Globe } from "@/components/motion/Globe";
import { Header } from "@/components/layout/Header";
import { Hero } from "@/components/sections/Hero";
import { Action } from "@/components/sections/Action";
import { BrandCarousel } from "@/components/sections/BrandCarousel";
import { ConnectedSystem } from "@/components/sections/ConnectedSystem";
import { Disciplines } from "@/components/sections/Disciplines";
import { GlobalPresence } from "@/components/sections/GlobalPresence";
import { NetworkStats } from "@/components/sections/NetworkStats";
import { Roster } from "@/components/sections/Roster";
import { Voices } from "@/components/sections/Voices";
import { Reveal } from "@/components/motion/Reveal";
import {
  getCaseStudiesFor,
  getClients,
  getMarkets,
  getHomepage,
  getHomepageFor,
  getLocale,
  getLocaleCodes,
  getNavigation,
  getSite,
  hasLocalHomepage,
} from "@/lib/content";
import { localeOptions, localizedNavigation } from "@/lib/locales";
import { SITE_URL } from "@/lib/seo";

/**
 * International landing pages (/ar, /zh, /ru, /es).
 *
 * Every locale with a fully translated homepage (homepage.<code>.json — zh,
 * ar, es today) is an EXACT structural replica of the English page: the same
 * acts, animations, media and interactions, natively written. zh adds a
 * WeChat contact card; ar renders RTL. Locales without a full translation
 * (ru) keep the compact template below.
 */

// Script-specific faces, loaded only on the pages that need them.
const arabic = Noto_Sans_Arabic({
  subsets: ["arabic"],
  display: "swap",
  variable: "--font-arabic",
});

/**
 * Chinese uses the platform's own CJK face (.font-cjk in globals.css) rather
 * than next/font. Google slices Noto Sans SC into 101 separate woff2 files,
 * which every cold build has to fetch — an unreliable build dependency and a
 * heavy first paint for zh visitors. Every target platform ships an excellent
 * CJK family already: PingFang SC, Microsoft YaHei, Noto Sans CJK.
 */

export function generateStaticParams() {
  return getLocaleCodes().map((locale) => ({ locale }));
}

export async function generateMetadata(props: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await props.params;
  if (!getLocaleCodes().includes(locale)) return {};
  const l = getLocale(locale);
  const canonical = `${SITE_URL}/${locale}`;
  return {
    title: l.seo.title,
    description: l.seo.description,
    alternates: {
      canonical,
      languages: {
        "en-US": SITE_URL,
        ...Object.fromEntries(
          getLocaleCodes().map((c) => [getLocale(c).locale, `${SITE_URL}/${c}`]),
        ),
      },
    },
    openGraph: {
      type: "website",
      url: canonical,
      title: l.seo.title,
      description: l.seo.description,
      locale: l.locale,
    },
  };
}

export default async function LocalePage(props: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await props.params;
  if (!getLocaleCodes().includes(locale)) notFound();

  const l = getLocale(locale);
  const site = getSite();
  const navigation = getNavigation();
  const home = getHomepageFor(locale);
  const clients = getClients();
  const markets = getMarkets();

  // font-ar lets globals.css route .display/.label headings to the Arabic
  // face too — Archivo has no Arabic glyphs and would fall back at random
  const scriptFont =
    locale === "ar"
      ? `${arabic.variable} font-ar`
      : locale === "zh"
        ? "font-cjk"
        : "";

  // localise the header/footer labels and hrefs for this audience: section
  // anchors stay same-page (this IS the locale's homepage), but absolute
  // paths like /case-studies get the locale prefix so switching language
  // never drops the visitor back into the English site
  const localizedNav = localizedNavigation(navigation, {
    locale,
    navLabels: l.nav,
    onHomePage: true,
  });

  /* ── the WeChat contact card, shared by both templates ── */
  const contactSection = (
    <section
      id="contact"
      data-review-section="Contact"
      className="relative scroll-mt-24 overflow-hidden bg-navy px-5 py-16 text-white md:px-12 md:py-28"
    >
      <div className="mx-auto grid w-full max-w-[1600px] gap-12 md:grid-cols-[1fr_1fr] md:items-center">
        <Reveal>
          <h2 className="display text-[clamp(1.9rem,4.6vw,3.6rem)]">
            {l.sections.contact.heading}
          </h2>
          <p className="mt-5 max-w-md text-[15px] leading-[1.85] text-white/60">
            {l.sections.contact.body}
          </p>
          <dl className="mt-8 flex flex-col gap-5">
            {locale === "zh" && site.contact.wechatId && (
              <div>
                <dt className="label text-white/45">
                  {l.sections.contact.wechatLabel}
                </dt>
                <dd className="mt-1 font-sans text-[16px]">
                  {site.contact.wechatId}
                </dd>
              </div>
            )}
            <div>
              <dt className="label text-white/45">
                {l.sections.contact.emailLabel}
              </dt>
              <dd className="mt-1">
                <a
                  href={`mailto:${site.contact.email}`}
                  className="font-sans text-[16px] underline decoration-white/25 underline-offset-4 transition-colors hover:text-copper"
                >
                  {site.contact.email}
                </a>
              </dd>
            </div>
            <div>
              <dt className="label text-white/45">
                {l.sections.contact.addressLabel}
              </dt>
              <dd className="mt-1 font-sans text-[16px]">{site.contact.address}</dd>
            </div>
          </dl>
        </Reveal>

        {/* the same Globe visual on every locale — exact structural parity
            with English; WeChat stays available as a contact line above */}
        <Reveal delay={0.12}>
          <div className="relative overflow-hidden rounded-2xl bg-[radial-gradient(circle_at_50%_40%,#0a1c38_0%,#03070f_78%)] p-2">
            <Globe
              cities={markets.cities}
              className="mx-auto aspect-square w-full max-w-[440px]"
            />
          </div>
        </Reveal>
      </div>
    </section>
  );

  /* ── full homepage, natively localized (zh, ar, es) ────────────────── */
  if (hasLocalHomepage(locale)) {
    const localRegions = markets.regions.map((r) => ({
      ...r,
      label: l.regions?.[r.id] ?? r.label,
    }));

    return (
      <div lang={l.locale} dir={l.dir} className={scriptFont}>
        <Header
          site={site}
          navigation={localizedNav}
          locale={locale}
          locales={localeOptions()}
        />
        <main id="main" className="flex-1 overflow-x-clip">
          <Hero hero={home.hero} />
          <div className="relative z-10 -mt-[100vh] bg-paper">
            <BrandCarousel
              clients={clients}
              label={l.carouselLabel ?? clients.label}
            />
            <NetworkStats network={home.network} />
            <Disciplines disciplines={home.disciplines} />
            <ConnectedSystem system={home.system} />
            <GlobalPresence
              global={home.global}
              cities={markets.cities}
              regions={localRegions}
              explorerUi={l.explorer}
            />
            <Roster roster={home.roster} clients={clients} allLabel={l.rosterAll} />
            <Voices voices={home.voices} />
            <Action action={home.action} site={site} />
          </div>
        </main>
        {/* exact EN parity: no extra Contact act — the footer owns #contact,
            the same as the English homepage */}
        <Footer site={site} navigation={localizedNav} anchorId="contact" />
      </div>
    );
  }

  /* ── other locales: the compact template ───────────────────────────── */
  const en = getHomepage();

  // the hero animation is shared; only the words change
  const hero = {
    ...en.hero,
    label: l.label,
    headlineLines: l.headlineLines,
    lead: l.lead,
  };

  return (
    <div lang={l.locale} dir={l.dir} className={scriptFont}>
      <Header
        site={site}
        navigation={localizedNav}
        locale={locale}
        locales={localeOptions()}
      />
      <main id="main" className="flex-1 overflow-x-clip">
        {/* the same orbit visual as English */}
        <Hero hero={hero} />

        {/* everything rides up over the pinned field — no white gap */}
        <div className="relative z-10 -mt-[100vh] bg-paper">
        <BrandCarousel clients={clients} label={clients.label} />

        {/* intro + proof */}
        <section data-review-section="Intro & Proof" className="bg-paper px-5 py-16 md:px-12 md:py-24">
          <div className="mx-auto w-full max-w-[1600px]">
            <Reveal>
              <p className="max-w-3xl text-[16px] leading-[1.9] text-mute md:text-[18px]">
                {l.intro}
              </p>
            </Reveal>
            <dl className="mt-14 grid grid-cols-3 gap-x-6 gap-y-10 border-t border-line pt-10">
              {home.network.stats.map((s, i) => (
                <Reveal key={s.label} delay={i * 0.08}>
                  <dd className="display text-[clamp(2.2rem,5vw,4rem)] text-ink">
                    <CountUp value={s.value} suffix={s.suffix} />
                  </dd>
                  <dt className="label mt-2 text-mute">{s.label}</dt>
                </Reveal>
              ))}
            </dl>
          </div>
        </section>

        {/* why us */}
        <section data-review-section="Why Us" className="bg-paper px-5 pb-16 md:px-12 md:pb-24">
          <div className="mx-auto w-full max-w-[1600px]">
            <Reveal>
              <h2 className="display text-[clamp(1.8rem,4.4vw,3.4rem)] text-ink">
                {l.sections.why.heading}
              </h2>
            </Reveal>
            <div className="mt-10 grid gap-x-10 gap-y-10 border-t border-line pt-10 md:grid-cols-2">
              {l.sections.why.items.map((item, i) => (
                <Reveal key={item.title} delay={(i % 2) * 0.1}>
                  <p className="label text-copper">( 0{i + 1} )</p>
                  <h3 className="display mt-3 text-[clamp(1.1rem,2vw,1.6rem)] text-ink">
                    {item.title}
                  </h3>
                  <p className="mt-3 max-w-md text-[15px] leading-[1.85] text-mute">
                    {item.body}
                  </p>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* case-studies preview — the portfolio now lives at /case-studies */}
        <section data-review-section="Work Preview" className="bg-paper px-5 pb-16 md:px-12 md:pb-24">
          <div className="mx-auto w-full max-w-[1600px]">
            <Reveal>
              {/* the locale's own "Case Studies" nav label heads the preview */}
              <h2 className="display text-[clamp(1.8rem,4.4vw,3.4rem)] text-ink">
                {l.nav?.[2] ?? en.work.heading}
              </h2>
            </Reveal>
            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {getCaseStudiesFor(locale)
                .items.filter(
                  (c) => c.category === "brand-activations" && c.media.video,
                )
                .slice(0, 3)
                .map((c, i) => (
                  <Reveal key={c.slug} delay={i * 0.1}>
                    <Link
                      href={`/${locale}/case-studies`}
                      data-cursor={c.logo ? "grow" : "label"}
                      data-cursor-label={c.logo ? undefined : "CASE →"}
                      data-cursor-logo={c.logo}
                      className="group block"
                    >
                      <div className="relative aspect-video overflow-hidden rounded-sm bg-navy">
                        <CampaignVideo
                          src={c.media.video as string}
                          poster={c.media.poster}
                          label={`${c.client}, ${c.title}`}
                          className="transition-transform duration-700 group-hover:scale-105"
                        />
                      </div>
                      <p className="label mt-4 text-mute">( {c.client} )</p>
                      <p className="display mt-1.5 text-[15px] text-ink">
                        {c.results?.[0]?.value ?? c.objective ?? c.title}
                      </p>
                    </Link>
                  </Reveal>
                ))}
            </div>
          </div>
        </section>

        {contactSection}
        </div>
      </main>
      <Footer site={site} navigation={navigation} />
    </div>
  );
}
