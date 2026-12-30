import "server-only";
import { readFileSync } from "node:fs";
import path from "node:path";
import { z } from "zod";
import { FIELDS, LANGS, type Lang } from "./types";

/**
 * Loader for content/assistant/*. This is the only file in the assistant that
 * touches the content source: Phase 2 swaps the body of `load` for a WordPress
 * fetch and nothing else changes. A file that fails its schema fails loudly.
 */
const DIR = path.join(process.cwd(), "content", "assistant");

const strings = z.record(z.string(), z.string().min(1));
const lists = z.record(z.string(), z.array(z.string().min(1)));

const ConfigSchema = z.object({
  model: z.string(),
  effort: z.enum(["low", "medium", "high"]),
  modelTimeoutMs: z.number().int().positive(),
  confidenceThreshold: z.number().min(0).max(1),
  maxQuestionLength: z.number().int().positive(),
  leadScore: z.object({ hot: z.number(), warm: z.number() }),
  journeys: z.record(z.string(), z.array(z.enum(FIELDS))),
  requiredToSubmit: z.array(z.enum(FIELDS)).min(1),
  flagshipCases: lists,
  sectorMap: z.record(
    z.string(),
    z.object({ clientSector: z.string().optional(), only: z.array(z.string()).optional() }),
  ),
});

const IntentsSchema = z
  .array(
    z.object({
      id: z.string().regex(/^[a-z_]+$/),
      group: z.enum(["social", "answer", "commercial", "handoff", "escalate"]),
      journey: z.enum(["project", "meeting", "callback", "human", "partnership"]).optional(),
      service: z.string().optional(),
      description: z.string(),
      examples: z.record(z.enum(LANGS), z.array(z.string()).min(1)),
    }),
  )
  .min(1);

const LexiconSchema = z.object({
  services: lists,
  objectives: lists,
  sectors: lists,
  places: lists,
  timeline: z.array(z.string()),
  timelineUnits: z.array(z.string()),
  yes: z.array(z.string()),
  no: z.array(z.string()),
  skip: z.array(z.string()),
  change: z.array(z.string()),
  concepts: lists,
});

const RepliesSchema = z.object({
  escalate: z.string().min(1),
  answers: strings,
  insight: strings,
  ask: strings,
  ack: z.array(z.string()).min(1),
  ackName: z.string(),
  invalid: strings,
  summary: z.object({ heading: z.string(), consent: z.string(), labels: strings }),
  submitted: z.string(),
  savedOnly: z.string(),
  submitFailed: z.string(),
  declined: z.string(),
  alreadySent: z.string(),
  rateLimited: z.string(),
  serviceNames: strings,
  objectiveNames: strings,
  chips: lists,
  ui: strings,
});

/** What the live website publishes. The assistant states nothing about the agency that is not here. */
const LiveSiteSchema = z.object({
  source: z.string(),
  capturedOn: z.string(),
  company: z.object({ legalName: z.string(), tagline: z.string(), description: z.string(), linkedin: z.string(), expertise: z.array(z.string()) }),
  contact: z.object({ email: z.string(), address: z.string(), locations: z.array(z.string()).min(1) }),
  stats: z.object({ campaigns: z.string(), countries: z.string(), cities: z.string() }),
  highlights: z.array(z.string()),
  network: z.string(),
  services: z.array(z.object({ title: z.string(), blurb: z.string(), includes: z.array(z.string()) })),
  stages: z.array(z.object({ name: z.string(), body: z.string() })),
  work: z.array(z.object({ slug: z.string().optional(), client: z.string(), description: z.string(), line: z.record(z.enum(LANGS), z.string()) })).min(1),
  clients: z.array(z.object({ name: z.string(), sector: z.string() })).min(1),
  cities: z.array(z.object({ n: z.string(), c: z.string() })).min(1),
  certifications: z.array(z.string()),
});

export type AssistantConfig = z.infer<typeof ConfigSchema>;
export type Intent = z.infer<typeof IntentsSchema>[number];
export type Lexicon = z.infer<typeof LexiconSchema>;
export type Replies = z.infer<typeof RepliesSchema>;

const cache = new Map<string, unknown>();
function load<T>(file: string, schema: z.ZodType<T>): T {
  const hit = cache.get(file);
  if (hit) return hit as T;
  const parsed = schema.safeParse(JSON.parse(readFileSync(path.join(DIR, file), "utf8")));
  if (!parsed.success) {
    throw new Error(`Invalid content in content/assistant/${file}:\n${z.prettifyError(parsed.error)}`);
  }
  cache.set(file, parsed.data);
  return parsed.data;
}

export const getConfig = () => load("config.json", ConfigSchema);
export const getIntents = () => load("intents.json", IntentsSchema);
export const getLiveSite = () => load("live-site.json", LiveSiteSchema);
export const getLexicon = () => load("lexicon.json", LexiconSchema);
export const getReplies = (lang: Lang) => load(`replies.${lang}.json`, RepliesSchema);

/** Widget strings for every language, passed to the client component. */
export const getAssistantUi = () =>
  Object.fromEntries(LANGS.map((l) => [l, getReplies(l).ui])) as Record<Lang, Record<string, string>>;
