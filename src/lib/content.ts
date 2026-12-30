import "server-only";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { cache } from "react";
import { z } from "zod";
import {
  AssistantLabelsSchema,
  CaseStudiesSchema,
  ClientsSchema,
  HomepageSchema,
  NavigationSchema,
  SeoSchema,
  SiteSchema,
} from "./schemas";

/**
 * Content loaders — the ONLY code that touches the content source.
 * When migrating to headless WordPress, swap the internals of `load` for
 * WPGraphQL fetches; the schemas keep validating, callers don't change.
 * See docs/cms-structure.md.
 */

const CONTENT_DIR = path.join(process.cwd(), "content");

function load<T>(relPath: string, schema: z.ZodType<T>): T {
  const file = path.join(CONTENT_DIR, relPath);
  const raw = JSON.parse(readFileSync(file, "utf8"));
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    throw new Error(
      `Invalid content in content/${relPath}:\n${z.prettifyError(parsed.error)}`,
    );
  }
  return parsed.data;
}

export const getSite = cache(() => load("site.json", SiteSchema));
export const getNavigation = cache(() => load("navigation.json", NavigationSchema));
export const getClients = cache(() => load("clients.json", ClientsSchema));
export const getHomepage = cache(() => load("homepage.json", HomepageSchema));
export const getCaseStudies = cache(() =>
  load("case-studies.json", CaseStudiesSchema),
);
export const getSeo = cache((page: string) => load(`seo/${page}.json`, SeoSchema));

/**
 * Locale-specific homepage content: `homepage.<code>.json` when present,
 * falling back to English. Lets a priority market (zh today) carry the FULL
 * homepage structure in its own language while other locales keep the
 * compact template.
 */
export const getHomepageFor = cache((code: string) => {
  if (hasLocalHomepage(code)) {
    return load(`homepage.${code}.json`, HomepageSchema);
  }
  return getHomepage();
});

/** Locales with a fully translated homepage render the complete EN structure. */
export const hasLocalHomepage = cache((code: string) =>
  existsSync(path.join(CONTENT_DIR, `homepage.${code}.json`)),
);

/** Locale-specific Case Studies content: `case-studies.<code>.json` when present, falling back to English. */
export const getCaseStudiesFor = cache((code: string) => {
  if (hasLocalCaseStudies(code)) {
    return load(`case-studies.${code}.json`, CaseStudiesSchema);
  }
  return getCaseStudies();
});

export const hasLocalCaseStudies = cache((code: string) =>
  existsSync(path.join(CONTENT_DIR, `case-studies.${code}.json`)),
);

/* ── International pages ─────────────────────────────────────────────── */

const LocaleSchema = z.object({
  locale: z.string(),
  dir: z.enum(["ltr", "rtl"]),
  name: z.string(),
  short: z.string(),
  label: z.string(),
  headlineLines: z.array(z.string()).min(1),
  lead: z.string(),
  intro: z.string(),
  ctaLabel: z.string(),
  // localised header labels, in the order of navigation.header.links
  nav: z.array(z.string()).optional(),
  // full-structure locales (zh) localise the shared interactive sections too
  carouselLabel: z.string().optional(),
  rosterAll: z.string().optional(),
  regions: z.record(z.string(), z.string()).optional(),
  explorer: z
    .object({
      all: z.string(),
      countries: z.string(),
      cities: z.string(),
      hq: z.string(),
    })
    .optional(),
  wechatCard: z
    .object({ scan: z.string(), idLabel: z.string() })
    .optional(),
  sections: z.object({
    why: z.object({
      heading: z.string(),
      items: z.array(z.object({ title: z.string(), body: z.string() })),
    }),
    contact: z.object({
      heading: z.string(),
      body: z.string(),
      wechatLabel: z.string(),
      emailLabel: z.string(),
      addressLabel: z.string(),
    }),
  }),
  seo: z.object({ title: z.string(), description: z.string() }),
  assistant: AssistantLabelsSchema,
});

const LocalesSchema = z.record(z.string(), LocaleSchema);

const getLocales = cache(() => load("locales.json", LocalesSchema));

export const getLocaleCodes = cache(() => Object.keys(getLocales()));

export const getLocale = cache((code: string) => {
  const l = getLocales()[code];
  if (!l) throw new Error(`Unknown locale: ${code}`);
  return l;
});

const MarketsSchema = z.object({
  hub: z.string(),
  note: z.string(),
  regions: z.array(z.object({ id: z.string(), label: z.string() })),
  cities: z.array(
    z.object({
      n: z.string(),
      c: z.string(),
      lat: z.number(),
      lon: z.number(),
      r: z.string(),
      hub: z.boolean().optional(),
    }),
  ),
});

/** The global footprint taken from the client's supplied map. */
export const getMarkets = cache(() => load("markets.json", MarketsSchema));

/** Assistant copy for every language, keyed by language code. */
export const getAssistantLabels = cache(() => {
  const out: Record<string, z.infer<typeof AssistantLabelsSchema>> = {
    en: getSite().assistant,
  };
  for (const code of getLocaleCodes()) out[code] = getLocale(code).assistant;
  return out;
});
