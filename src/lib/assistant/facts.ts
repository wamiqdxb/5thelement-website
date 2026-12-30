import "server-only";
import { getConfig, getLexicon, getLiveSite } from "./content";
import { anyPhrase, hasPhrase, matchKeys, normalise } from "./text";
import { LANGS, type Lang } from "./types";

/** Every fact the assistant may state is read here, from the snapshot of the live website. */

type Work = ReturnType<typeof getLiveSite>["work"][number];

/** Keeps Latin names and figures such as 250K+ in one piece inside Arabic text. */
const ltr = (s: string, lang: Lang) => (lang === "ar" && /[a-z0-9]/i.test(s) ? `\u2066${s}\u2069` : s);
const workLine = (w: Work, lang: Lang) =>
  `• ${ltr(w.client, lang)}${lang === "zh" ? "：" : ": "}${w.line[lang]}${w.slug ? ` /work/${w.slug}` : ""}`;

export function proof(key: string, lang: Lang): string {
  const { work } = getLiveSite();
  return (getConfig().flagshipCases[key] ?? [])
    .map((s) => work.find((w) => w.slug === s))
    .filter((w): w is Work => Boolean(w))
    .map((w) => workLine(w, lang))
    .join("\n");
}

export type SectorInfo = { proof: string; clients: string };
export function sectorInfo(sector: string, lang: Lang): SectorInfo {
  const map = getConfig().sectorMap[sector];
  const roster = map?.clientSector
    ? getLiveSite().clients.filter((c) => c.sector === map.clientSector && (!map.only || map.only.includes(c.name))).slice(0, 6).map((c) => c.name)
    : [];
  return {
    proof: proof(sector, lang),
    clients: roster.join(lang === "ar" ? "، " : lang === "zh" ? "、" : ", "),
  };
}

const squash = (s: string) => normalise(s).replace(/[^\p{L}\p{N}]/gu, "");

// combined names are searchable by part: "Ford" finds "Al Tayer / Ford"
const nameParts = (n: string) => [n, ...n.split(/\s*[/·]\s*/), ...(/^G-20/.test(n) ? ["G20", "G-20"] : []), ...(n === "ICC Tournament" ? ["ICC"] : []), ...(n === "Formula 1" ? ["F1"] : [])].filter((p) => p.length > 1);
/** Every published client and case-study name, for spelling and mention checks. */
export const knownNames = () => [...getLiveSite().clients.map((c) => c.name), ...getLiveSite().work.map((w) => w.client)].flatMap(nameParts);
let distinctive: string[] | null = null;
export function mentionsClient(norm: string): boolean {
  distinctive ??= [...new Set(knownNames())].filter((n) => n.length > 3 && !AMBIGUOUS.has(n.toLowerCase()) && n !== "Emirates");
  return anyPhrase(norm, distinctive);
}
// short everyday words that are also brand names need a capital letter as typed
const AMBIGUOUS = new Set(["bolt", "boss", "mg", "m2", "yap", "swyp", "rta", "smint", "kia", "tamam", "boomer", "evest", "digital", "amazon"]);

/** A brand-like name after "worked with", "client" and similar that we do not publish. */
export function namesUnknownBrand(message: string): boolean {
  const m = message.match(/^(?:is|was)\s+([A-Z][\w&'-]+)\s+(?:one of |among |a )?(?:your )?(?:clients?|customers?)/i) ?? message.match(/(?:work(?:ed|ing)? (?:with|for)|(?:done|did|do|anything|something) (?:\w+ )?for|clients? like)\s+(?:the\s+)?([A-Z][\w&'-]+)/);
  return Boolean(m) && !findPlaces(m![1], "en").length;
}

/** Finds a published client or case-study brand named in the message. */
export function findClient(message: string, lang: Lang): { name: string; lines: string } | null {
  const norm = normalise(message);
  const { clients, work } = getLiveSite();
  const parts = nameParts;
  const names = new Map<string, string>();
  for (const c of clients) for (const p of parts(c.name)) names.set(p, c.name);
  for (const c of work) for (const p of parts(c.client)) if (!names.has(p)) names.set(p, c.client);
  const hit = [...names.keys()]
    .sort((a, b) => b.length - a.length)
    .find((n) => {
      if (n === "Emirates" && /united arab emirates|the emirates|in emirates/i.test(message)) return false;
      if (AMBIGUOUS.has(n.toLowerCase()) && !new RegExp(`\\b${n}\\b`).test(message) && !hasPhrase(norm, `with ${n}`) && !hasPhrase(norm, `for ${n}`)) return false;
      return hasPhrase(norm, n);
    });
  if (!hit) return null;
  const key = squash(hit);
  const lines = work
    .filter((w) => parts(w.client).some((p) => squash(p) === key))
    .map((w) => workLine(w, lang))
    .join("\n");
  return { name: hit, lines };
}

/* ── Places ─────────────────────────────────────────────────────────── */

const ISO: Record<string, string> = {
  AE: "UAE", SA: "Saudi Arabia", US: "USA", GB: "UK", HK: "SAR China", TR: "Turkey",
};
type Place = { label: Record<Lang, string>; terms: string[]; covered: boolean };
let places: Place[] | null = null;
let placeTerms: string[] | null = null;

function buildPlaces(): Place[] {
  const published = new Set(getLiveSite().cities.map((c) => c.c));
  const names = Object.fromEntries(LANGS.map((l) => [l, new Intl.DisplayNames([l], { type: "region" })])) as Record<Lang, Intl.DisplayNames>;
  const out: Place[] = [];
  for (let a = 65; a <= 90; a++)
    for (let b = 65; b <= 90; b++) {
      const code = String.fromCharCode(a, b);
      const en = names.en.of(code);
      if (!en || en === code || /^(EU|EZ|UN|XA|XB|ZZ|QO|AN|CS|DD|SU|YU|FX|TP|YD|NT|BU|DY|HV|NH|RH|VD|ZR|UK|AC|CP|DG|EA|IC|TA|CQ|IO)$/.test(code)) continue;
      const label = Object.fromEntries(LANGS.map((l) => [l, names[l].of(code)!])) as Record<Lang, string>;
      const covered = published.has(ISO[code] ?? en) || published.has(en);
      out.push({ label, covered, terms: [...Object.values(label), ...(getLexicon().places[en] ?? [])] });
    }
  for (const c of getLiveSite().cities) out.push({ label: Object.fromEntries(LANGS.map((l) => [l, c.n])) as Record<Lang, string>, covered: true, terms: [c.n] });
  for (const region of ["Gulf", "MENA", "Europe"]) {
    const short = region === "Gulf" ? "GCC" : region;
    out.push({ label: Object.fromEntries(LANGS.map((l) => [l, short])) as Record<Lang, string>, covered: true, terms: getLexicon().places[region] });
  }
  return out;
}

export function mentionsPlace(norm: string): boolean {
  places ??= buildPlaces();
  placeTerms ??= places.flatMap((p) => p.terms);
  return anyPhrase(norm, placeTerms);
}

export function findPlaces(message: string, lang: Lang): { label: string; covered: boolean }[] {
  places ??= buildPlaces();
  const norm = normalise(message);
  const seen = new Set<string>();
  return places
    .filter((p) => anyPhrase(norm, p.terms))
    .map((p) => ({ label: p.label[lang], covered: p.covered }))
    .filter((p) => (seen.has(p.label) ? false : (seen.add(p.label), true)));
}

/* ── Template variables and the model's knowledge text ──────────────── */

export function variables(lang: Lang): Record<string, string> {
  const live = getLiveSite();
  const comma = lang === "ar" ? "، " : lang === "zh" ? "、" : ", ";
  return {
    email: live.contact.email,
    address: live.contact.address,
    locations: live.contact.locations.slice(1).join(comma),
    campaigns: ltr(live.stats.campaigns, lang),
    countries: ltr(live.stats.countries, lang),
    cities: ltr(live.stats.cities, lang),
    certs: live.certifications.join(comma),
    caseCount: String(live.work.filter((w) => w.slug).length),
    notable: ["Emirates", "Samsonite", "HSBC", "Careem", "TUMI", "McDonald's"].filter((n) => live.clients.some((c) => c.name === n)).join(comma),
  };
}

let knowledgeCache: string | null = null;
export function knowledge(): string {
  if (knowledgeCache) return knowledgeCache;
  const live = getLiveSite();
  const byCountry = new Map<string, string[]>();
  for (const c of live.cities) byCountry.set(c.c, [...(byCountry.get(c.c) ?? []), c.n]);
  const sectors = [...new Set(live.clients.map((c) => c.sector))];
  knowledgeCache = [
    `COMPANY\n${live.company.legalName}. ${live.company.tagline} ${live.company.description}\nAreas of expertise: ${live.company.expertise.join(", ")}.\nOffice: ${live.contact.address}. Also in: ${live.contact.locations.slice(1).join(", ")}. Email: ${live.contact.email}. LinkedIn: ${live.company.linkedin}. No phone number is published.`,
    `SCALE\n${live.stats.campaigns} campaigns, ${live.stats.countries} countries, ${live.stats.cities} cities. ${live.network}\nPublished results: ${live.highlights.join("; ")}.`,
    `SERVICES\n${live.services.map((s) => `${s.title}: ${s.blurb} Includes: ${s.includes.join(", ")}.`).join("\n")}`,
    `HOW WE WORK\n${live.stages.map((s) => `${s.name}: ${s.body}`).join("\n")}`,
    `PUBLISHED WORK\n${live.work.map((w) => `${w.slug ? `/work/${w.slug}: ` : ""}${w.client}. ${w.line.en}. ${w.description}`).join("\n")}`,
    `CLIENT ROSTER\n${sectors.map((s) => `${s}: ${live.clients.filter((c) => c.sector === s).map((c) => c.name).join(", ")}`).join("\n")}`,
    `MARKETS\n${[...byCountry].map(([c, n]) => `${c}: ${n.join(", ")}`).join("\n")}`,
    `CERTIFIED BY\n${live.certifications.join(", ")}`,
  ].join("\n\n");
  return knowledgeCache;
}

export const publishedPaths = () => new Set(getLiveSite().work.filter((w) => w.slug).map((w) => `/work/${w.slug}`));

export const sectorsIn = (message: string) => matchKeys(normalise(message), getLexicon().sectors);
