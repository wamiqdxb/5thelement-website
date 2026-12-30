import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CampaignVideo } from "@/components/motion/CampaignVideo";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { getHomepage, getNavigation, getSite } from "@/lib/content";
import { localeOptions, localizedNavigation } from "@/lib/locales";
import { SITE_URL } from "@/lib/seo";

/**
 * Case study pages — editorial interim version driven by the same content
 * layer as the homepage gallery. The full template (challenge / strategy /
 * results / charts) lands in the Work phase; these keep every gallery link
 * real in the meantime.
 */

export function generateStaticParams() {
  return getHomepage().work.items.map((item) => ({ slug: item.slug }));
}

export async function generateMetadata(props: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await props.params;
  const item = getHomepage().work.items.find((w) => w.slug === slug);
  if (!item) return {};
  const site = getSite();
  const title = `${item.client}, ${item.title} | ${site.name}`;
  return {
    title,
    description: item.description,
    alternates: { canonical: `${SITE_URL}/work/${item.slug}` },
    openGraph: {
      type: "article",
      title,
      description: item.description,
      url: `${SITE_URL}/work/${item.slug}`,
      siteName: site.legalName,
      images: [{ url: item.media.poster }],
    },
    twitter: { card: "summary_large_image", title, description: item.description },
  };
}

export default async function WorkPage(props: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await props.params;
  const home = getHomepage();
  const item = home.work.items.find((w) => w.slug === slug);
  if (!item) notFound();
  const site = getSite();
  // section anchors live on the homepage — resolve them from this route
  const navigation = localizedNavigation(getNavigation(), {
    locale: "en",
    onHomePage: false,
  });
  const others = home.work.items.filter((w) => w.slug !== slug).slice(0, 3);

  return (
    <>
      <Header site={site} navigation={navigation} locales={localeOptions()} />
      <main id="main" className="flex-1 bg-paper">
        {/* hero */}
        <article data-review-section="Case Study Hero" className="px-5 pt-32 md:px-12 md:pt-40">
          <div className="mx-auto w-full max-w-[1400px]">
            <p className="label text-mute">( Case study · {item.client} )</p>
            <h1 className="display mt-8 max-w-[18ch] text-[clamp(2.2rem,6.5vw,5.5rem)] text-ink">
              {item.title}
            </h1>

            <div className="mt-12 overflow-hidden rounded-sm bg-navy">
              <div className="relative aspect-video">
                {item.media.video ? (
                  <CampaignVideo
                    src={item.media.video}
                    poster={item.media.poster}
                    label={`${item.client}, campaign film`}
                  />
                ) : (
                  <Image
                    src={item.media.poster}
                    alt={`${item.client}, campaign creative`}
                    fill
                    sizes="(min-width: 1400px) 1400px, 100vw"
                    className="object-cover object-top"
                    priority
                  />
                )}
              </div>
            </div>

            <div className="mt-14 grid gap-12 border-t border-line pt-12 md:grid-cols-[1fr_2fr] md:gap-20">
              <div>
                <p className="display text-[clamp(2.4rem,5vw,4rem)] text-ink">
                  {item.kpi}
                </p>
                <p className="label mt-3 text-mute">{item.kpiLabel}</p>
                <ul className="mt-8 flex flex-wrap gap-2">
                  {item.tags.map((tag) => (
                    <li
                      key={tag}
                      className="label rounded-full border border-line px-3.5 py-2 text-mute"
                    >
                      {tag}
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="text-[16px] leading-[1.85] text-mute md:text-[18px]">
                  {item.description}
                </p>
                <p className="label mt-8 text-mute">
                  ( Full case study coming with the Work chapter )
                </p>
                <div className="mt-10 flex flex-wrap gap-3">
                  <Link
                    href="/#work"
                    className="rounded-full border border-line px-6 py-3 font-sans text-[13.5px] font-semibold text-ink transition-colors hover:border-ink"
                  >
                    ← All work
                  </Link>
                  <Link
                    href="/#contact"
                    data-magnetic=""
                    className="rounded-full bg-navy px-6 py-3 font-sans text-[13.5px] font-semibold text-white transition-colors hover:bg-copper"
                  >
                    Start a project
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </article>

        {/* more work */}
        <section data-review-section="More Work" className="mt-24 border-t border-line px-5 py-20 md:px-12 md:py-28">
          <div className="mx-auto w-full max-w-[1400px]">
            <p className="label text-mute">( More work )</p>
            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {others.map((w) => (
                <Link
                  key={w.slug}
                  href={`/work/${w.slug}`}
                  data-cursor="label"
                  data-cursor-label="CASE →"
                  className="group block"
                >
                  <div className="relative aspect-video overflow-hidden rounded-sm bg-navy">
                    <Image
                      src={w.media.poster}
                      alt={w.client}
                      fill
                      sizes="(min-width: 768px) 33vw, 100vw"
                      className="object-cover object-top transition-transform duration-700 group-hover:scale-105"
                    />
                  </div>
                  <p className="label mt-4 text-mute">( {w.client} )</p>
                  <p className="display mt-1.5 text-[15px] text-ink transition-colors group-hover:text-blue">
                    {w.title}
                  </p>
                </Link>
              ))}
            </div>
          </div>
        </section>
      </main>
      <Footer site={site} navigation={navigation} />
    </>
  );
}
