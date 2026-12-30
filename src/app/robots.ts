import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // /review is the internal pre-launch feedback tool — password-gated
      // and already noindex/nofollow (see src/app/review/layout.tsx), this
      // is belt-and-suspenders for crawlers that ignore meta robots
      disallow: ["/api/", "/review"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
