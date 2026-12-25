import type { Metadata } from "next";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { Action } from "@/components/sections/Action";
import { BrandCarousel } from "@/components/sections/BrandCarousel";
import { ConnectedSystem } from "@/components/sections/ConnectedSystem";
import { Disciplines } from "@/components/sections/Disciplines";
import { GlobalPresence } from "@/components/sections/GlobalPresence";
import { Hero } from "@/components/sections/Hero";
import { NetworkStats } from "@/components/sections/NetworkStats";
import { Roster } from "@/components/sections/Roster";
import { Voices } from "@/components/sections/Voices";
import { Work } from "@/components/sections/Work";
import {
  getClients,
  getHomepage,
  getMarkets,
  getNavigation,
  getSeo,
  getSite,
} from "@/lib/content";
import { localeOptions } from "@/lib/locales";
import { buildMetadata } from "@/lib/seo";

export function generateMetadata(): Metadata {
  return buildMetadata(getSeo("home"), getSite());
}

export default function HomePage() {
  const site = getSite();
  const navigation = getNavigation();
  const homepage = getHomepage();
  const clients = getClients();
  const markets = getMarkets();

  return (
    <>
      <Header site={site} navigation={navigation} locales={localeOptions()} />
      <main id="main" className="flex-1 overflow-x-clip">
        <Hero hero={homepage.hero} />

        {/*
          Everything after the hero rides up OVER the pinned field rather than
          waiting for it to scroll away — so the client wall arrives while the
          orbit is still alive behind it, with no white pause in between.
        */}
        <div className="relative z-10 -mt-[100vh] bg-paper">
          <BrandCarousel clients={clients} label={clients.label} />
          <NetworkStats network={homepage.network} />
          <Disciplines disciplines={homepage.disciplines} />
          <ConnectedSystem system={homepage.system} />
          <Work work={homepage.work} />
          <GlobalPresence
            global={homepage.global}
            cities={markets.cities}
            regions={markets.regions}
          />
          <Roster roster={homepage.roster} clients={clients} />
          <Voices voices={homepage.voices} />
          <Action action={homepage.action} site={site} />
        </div>
      </main>
      <Footer site={site} navigation={navigation} anchorId="contact" />
    </>
  );
}
