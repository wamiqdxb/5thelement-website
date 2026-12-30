import type { Metadata, Viewport } from "next";
import { Archivo, Inter, JetBrains_Mono } from "next/font/google";
import { AetherCursor } from "@/components/motion/AetherCursor";
import { Assistant } from "@/components/assistant/Assistant";
import { CookieConsent } from "@/components/analytics/CookieConsent";
import { SkipLink } from "@/components/layout/SkipLink";
import { ReviewModeProvider } from "@/components/review/ReviewModeProvider";
import { organizationJsonLd, webSiteJsonLd } from "@/lib/schema-org";
import { getAssistantUi } from "@/lib/assistant/content";
import { getAssistantLabels, getSite } from "@/lib/content";
import { SITE_URL } from "@/lib/seo";
import "./globals.css";

// Archivo is a variable font with a width axis — expanded display setting
// gives the editorial monumentality without a second font file.
const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
  axes: ["wdth"],
  display: "swap",
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
  weight: ["500", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  ...(process.env.NEXT_PUBLIC_GSC_VERIFICATION && {
    verification: { google: process.env.NEXT_PUBLIC_GSC_VERIFICATION },
  }),
};

export const viewport: Viewport = {
  themeColor: "#081327",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const site = getSite();
  const jsonLd = [organizationJsonLd(site), webSiteJsonLd(site)];

  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${archivo.variable} ${inter.variable} ${jetbrains.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <script
          type="application/ld+json"
          // JSON-LD structured data — static, build-time content only
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <noscript>
          <style>{`.reveal{opacity:1 !important;transform:none !important}`}</style>
        </noscript>
        <SkipLink label="Skip to main content" />
        {children}
        <AetherCursor />
        <Assistant labels={getAssistantLabels()} ui={getAssistantUi()} />
        <CookieConsent />
        <ReviewModeProvider />
      </body>
    </html>
  );
}
