import { z } from "zod";

/**
 * Content schemas — single source of truth for the shape of everything in
 * /content. These map 1:1 to future WordPress custom post types / ACF field
 * groups (see docs/cms-structure.md). A content file that fails its schema
 * fails the build.
 */

export const LinkSchema = z.object({
  label: z.string().min(1),
  href: z.string().min(1),
});

export const AssistantLabelsSchema = z.object({
  button: z.string(),
  title: z.string(),
  intro: z.string(),
  placeholder: z.string(),
  send: z.string(),
  suggestions: z.array(z.string()),
});

export const SiteSchema = z.object({
  name: z.string(),
  legalName: z.string(),
  tagline: z.string(),
  description: z.string(),
  url: z.string().url(),
  contact: z.object({
    email: z.string().email(),
    phone: z.string().optional(),
    address: z.string(),
    locations: z.array(z.string()),
    wechatId: z.string().optional(),
  }),
  social: z.record(z.string(), z.string().url()),
  footer: z.object({
    blurb: z.string(),
    copyright: z.string(),
    contactHeading: z.string().default("Contact"),
  }),
  assistant: AssistantLabelsSchema,
});

export const NavigationSchema = z.object({
  header: z.object({
    links: z.array(LinkSchema),
    // no header CTA: the page carries exactly one "Start a project" action,
    // in the closing act before the footer
    cta: LinkSchema.optional(),
  }),
  footer: z.object({
    columns: z.array(
      z.object({
        heading: z.string(),
        links: z.array(LinkSchema),
      }),
    ),
  }),
});

export const ClientsSchema = z.object({
  label: z.string(),
  trustedByLabel: z.string(),
  sectors: z.array(z.string()),
  items: z.array(
    z.object({
      name: z.string(),
      // present only for clients whose mark we extracted from the decks;
      // the rest appear in the editorial roster index by name
      logo: z.string().optional(),
      sector: z.string(),
    }),
  ),
});

const CounterSchema = z.object({
  value: z.number(),
  suffix: z.string(),
  label: z.string(),
});

export const HomepageSchema = z.object({
  hero: z.object({
    label: z.string(),
    headlineLines: z.array(z.string()).min(1),
    lead: z.string(),
    // the single "Start a project" CTA lives in the closing act, not here
    primaryCta: LinkSchema.optional(),
    secondaryCta: LinkSchema,
  }),
  network: z.object({
    label: z.string(),
    heading: z.string(),
    body: z.string(),
    stats: z.array(CounterSchema),
  }),
  disciplines: z.object({
    label: z.string(),
    heading: z.string(),
    body: z.string(),
    rows: z.array(
      z.object({
        num: z.string(),
        title: z.string(),
        blurb: z.string(),
        subs: z.array(z.string()),
        video: z.string().optional(),
        poster: z.string(),
      }),
    ),
  }),
  system: z.object({
    label: z.string(),
    heading: z.string(),
    body: z.string(),
    stages: z.array(
      z.object({
        name: z.string(),
        body: z.string(),
        meta: z.string(),
        frames: z.array(z.string()).optional(),
        counters: z.array(CounterSchema).optional(),
      }),
    ),
  }),
  work: z.object({
    label: z.string(),
    heading: z.string(),
    countLabel: z.string().default("case studies"),
    items: z.array(
      z.object({
        slug: z.string().regex(/^[a-z0-9-]+$/),
        client: z.string(),
        title: z.string(),
        kpi: z.string(),
        kpiLabel: z.string(),
        description: z.string(),
        size: z.enum(["full", "half", "third"]),
        media: z.object({
          video: z.string().optional(),
          poster: z.string(),
        }),
        tags: z.array(z.string()),
        // official brand mark shown in the cursor chip while hovering the film
        logo: z.string().optional(),
      }),
    ),
  }),
  global: z.object({
    label: z.string(),
    heading: z.string(),
    body: z.string(),
    stats: z.array(CounterSchema),
  }),
  roster: z.object({
    label: z.string(),
    heading: z.string(),
    body: z.string(),
  }),
  voices: z.object({
    label: z.string(),
    quote: z.string(),
    author: z.string(),
    role: z.string(),
    certsLabel: z.string(),
    certs: z.array(z.string()),
  }),
  action: z.object({
    label: z.string(),
    headingLines: z.array(z.string()).min(1),
    body: z.string(),
    primaryCta: LinkSchema,
  }),
});

export const CaseStudiesSchema = z.object({
  label: z.string(),
  heading: z.string(),
  intro: z.string(),
  // the three service buckets the portfolio is browsed by
  categories: z
    .array(
      z.object({
        id: z.string().regex(/^[a-z0-9-]+$/),
        name: z.string(),
        tagline: z.string(),
        description: z.string(),
        poster: z.string(),
      }),
    )
    .min(1),
  // sector sub-filter, shown only inside the Media Products bucket
  sectors: z.array(z.string()),
  items: z.array(
    z.object({
      slug: z.string().regex(/^[a-z0-9-]+$/),
      client: z.string(),
      category: z.string().regex(/^[a-z0-9-]+$/),
      sector: z.string().optional(),
      title: z.string(),
      description: z.string(),
      objective: z.string().optional(),
      market: z.string().optional(),
      duration: z.string().optional(),
      results: z
        .array(z.object({ value: z.string(), label: z.string() }))
        .max(4)
        .optional(),
      media: z.object({
        video: z.string().optional(),
        poster: z.string(),
      }),
      // official brand mark shown in the cursor chip on hover
      logo: z.string().optional(),
      // deep-dive case page, where one exists
      link: z.string().optional(),
    }),
  ),
});

export const SeoSchema = z.object({
  title: z.string().max(70),
  description: z.string().max(170),
  path: z.string(),
  ogImage: z.string().optional(),
});

export type Link = z.infer<typeof LinkSchema>;
export type Site = z.infer<typeof SiteSchema>;
export type Navigation = z.infer<typeof NavigationSchema>;
export type Clients = z.infer<typeof ClientsSchema>;
export type Homepage = z.infer<typeof HomepageSchema>;
export type WorkItem = Homepage["work"]["items"][number];
export type CaseStudies = z.infer<typeof CaseStudiesSchema>;
export type Seo = z.infer<typeof SeoSchema>;
