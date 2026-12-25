import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { CampaignVideo } from "@/components/motion/CampaignVideo";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { Reveal } from "@/components/motion/Reveal";
import { getNavigation, getNews, getSeo, getSite } from "@/lib/content";
import { localeOptions } from "@/lib/locales";
import { buildMetadata } from "@/lib/seo";

export function generateMetadata(): Metadata {
  return buildMetadata(getSeo("news"), getSite());
}

/**
 * NEWSROOM — a premium editorial index, not a blog. A lead dispatch runs
 * full-bleed; the rest set as a magazine grid with oversized stat marks.
 * Content is deck-derived campaign fact, loaded from content/news.json.
 */
export default function NewsPage() {
  const site = getSite();
  const news = getNews();
  const navigation = getNavigation();

  // section anchors live on the homepage — point them there from this route
  const nav = {
    ...navigation,
    header: {
      links: navigation.header.links.map((l) =>
        l.href.startsWith("#") ? { ...l, href: `/${l.href}` } : l,
      ),
    },
  };

  const [lead, ...rest] = news.items;

  return (
    <>
      <Header site={site} navigation={nav} locales={localeOptions()} />
      <main id="main" className="flex-1 overflow-x-clip bg-paper">
        {/* masthead on midnight, so the fixed header reads */}
        <section className="bg-navy px-5 pb-16 pt-32 text-white md:px-12 md:pb-20 md:pt-40">
          <div className="mx-auto w-full max-w-[1600px]">
            <p className="label anim-up text-white/55">{news.label}</p>
            <h1 className="display anim-up d1 mt-6 text-[clamp(2.6rem,7vw,7rem)]">
              {news.heading}
            </h1>
            <p className="anim-up d2 mt-6 max-w-xl text-[15.5px] leading-[1.8] text-white/65 md:text-[17px]">
              {news.intro}
            </p>
          </div>
        </section>

        {/* the lead dispatch */}
        {lead && (
          <section className="px-5 py-14 md:px-12 md:py-16">
            <div className="mx-auto w-full max-w-[1600px]">
              <Reveal>
                <ArticleShell item={lead} feature />
              </Reveal>
            </div>
          </section>
        )}

        {/* the grid */}
        <section className="px-5 pb-20 md:px-12 md:pb-24">
          <div className="mx-auto grid w-full max-w-[1600px] gap-x-8 gap-y-14 border-t border-line pt-14 md:grid-cols-2 lg:grid-cols-3">
            {rest.map((item, i) => (
              <Reveal key={item.title} delay={(i % 3) * 0.08}>
                <ArticleShell item={item} />
              </Reveal>
            ))}
          </div>
        </section>
      </main>
      <Footer site={site} navigation={navigation} anchorId="contact" />
    </>
  );
}

type NewsItem = ReturnType<typeof getNews>["items"][number];

function ArticleShell({ item, feature = false }: { item: NewsItem; feature?: boolean }) {
  const inner = (
    <article className={feature ? "grid gap-8 md:grid-cols-[1.5fr_1fr] md:items-end" : ""}>
      {item.media && (
        <div
          className={`relative overflow-hidden rounded-sm bg-navy ${
            feature ? "aspect-video md:aspect-[2.2/1]" : "aspect-[16/10]"
          }`}
        >
          {item.media.video ? (
            <CampaignVideo
              src={item.media.video}
              poster={item.media.poster}
              label={`${item.client}, ${item.title}`}
              className="transition-transform duration-[900ms] ease-out group-hover:scale-[1.04]"
            />
          ) : (
            <Image
              src={item.media.poster}
              alt={`${item.client}, campaign creative`}
              fill
              sizes={feature ? "100vw" : "(min-width:1024px) 33vw, 100vw"}
              className="object-cover object-top transition-transform duration-[900ms] ease-out group-hover:scale-[1.04]"
            />
          )}
        </div>
      )}

      <div className={feature ? "" : "mt-5"}>
        <p className="label text-copper">
          {item.category} <span className="text-mute">· {item.client}</span>
        </p>
        <h2
          className={`display mt-3 text-ink transition-colors group-hover:text-blue ${
            feature
              ? "text-[clamp(1.8rem,3.6vw,3.2rem)]"
              : "text-[clamp(1.25rem,2vw,1.7rem)]"
          }`}
        >
          {item.title}
        </h2>
        <p className="mt-3 max-w-xl text-[14.5px] leading-[1.8] text-mute">
          {item.summary}
        </p>
        {item.stat && (
          <p className="mt-5 border-t border-line pt-4">
            <span className="display text-[clamp(1.3rem,2.4vw,2rem)] text-ink">
              {item.stat}
            </span>
            {item.statLabel && (
              <span className="label ml-3 text-mute">{item.statLabel}</span>
            )}
          </p>
        )}
      </div>
    </article>
  );

  return item.link ? (
    <Link
      href={item.link}
      data-cursor="label"
      data-cursor-label="READ →"
      className="group block"
    >
      {inner}
    </Link>
  ) : (
    <div className="group">{inner}</div>
  );
}
