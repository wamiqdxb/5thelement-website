import "server-only";
import { getLexicon } from "./content";
import { findPlaces } from "./facts";
import { correctTypos } from "./classifier";
import { anyPhrase, hasPhrase, matchKeys, normalise } from "./text";
import type { Field, Lang, Lead } from "./types";

/** Pulls enquiry details out of ordinary sentences, whether or not they were asked for. */

const EMAIL = /[\p{L}\p{N}._%+-]+@[\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)*\.\p{L}{2,}/u;
const PHONE = /(?:\+|00)?\d[\d\s().-]{6,17}\d/;
const westernDigits = (s: string) => s.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660));

export const isEmail = (s: string) => new RegExp(`^${EMAIL.source}$`, "u").test(s) && !/\.\./.test(s);
export function cleanPhone(raw: string): string | null {
  const s = westernDigits(raw).match(PHONE)?.[0];
  if (!s) return null;
  const digits = s.replace(/\D/g, "");
  return digits.length >= 8 && digits.length <= 15 ? s.trim() : null;
}

const MONEY =
  /(?:(?:aed|usd|sar|qar|kwd|eur|gbp|dhs?|us\$|\$|€|£|درهم|ريال|دولار)\s*\d[\d.,]*\s*(?:k|m|mn|million|thousand|ألف|مليون|万|тыс|млн|mil)?|\d[\d.,]*\s*(?:k|m|mn|million|thousand|ألف|مليون|万|тыс\.?|млн|mil)?\s*(?:aed|usd|sar|qar|kwd|eur|gbp|dhs?|dirhams?|riyals?|dollars?|euros?|\$|€|£|درهم|ريال|دولار|迪拉姆|美元|元|дирхам\S*|доллар\S*|dólares|dirhams))/iu;

const STOP_AT = "(?=\\s+(?:and|from|at|with|i|we|my|here|looking|calling|from|,)\\b|[,.;!\\n]|$)";
const NAME = new RegExp(
  `(?:[Mm]y name is|[Mm]y name's|[Tt]his is|(?<!\\p{L})[Ii] am|(?<!\\p{L})[Ii]['’]?m|[Nn]ame:|اسمي|أنا|我叫|我是|меня зовут|me llamo|mi nombre es|soy)\\s*([\\p{Lu}\\p{Lo}][\\p{L}'’-]*(?:\\s+[\\p{Lu}\\p{Lo}][\\p{L}'’-]*){0,3}?)${STOP_AT}`,
  "u",
);
const COMPANY = new RegExp(
  "(?:\\b[Ff]rom|\\bat|\\bi work for|\\bi represent|\\b[Cc]ompany is|\\b[Cc]ompany:|\\b[Ww]e are|\\bon behalf of|شركة|来自|из компании|\\bde la empresa)\\s+((?:[\\p{Lu}\\p{Lo}\\d][\\p{L}\\p{N}&'’.-]*)(?:\\s+(?:[\\p{Lu}\\p{Lo}\\d&][\\p{L}\\p{N}&'’.-]*)){0,4})",
  "u",
);

const NOT_A_NAME = /^(looking|interested|not|just|from|here|calling|happy|a|an|the|very|so|sure|also|still|trying|planning|new|launching|based|in|working|مهتم|أبحث|عميل|صحفي|现有|действующий|ya|un|una)\b/iu;

export function parseTimeline(message: string): string | null {
  const lex = getLexicon();
  const norm = normalise(message);
  const units = lex.timelineUnits;
  const m = westernDigits(message).match(/(?:in|within|next|over|after|خلال|بعد|在|через|en)?\s*(?:the next\s+)?(\d{1,2}|a|one|two|three|four|six|ثلاثة|شهرين|две?|три|dos|tres|一|两|三)\s*(?:-|to)?\s*(\d{1,2})?\s*(\p{L}+)/iu);
  if (m && units.some((u) => hasPhrase(normalise(m[3]), u) || (/[\u3400-\u9fff]/.test(u) && m[3].startsWith(u)))) return m[0].trim();
  const hit = [...lex.timeline].sort((a, b) => b.length - a.length).find((t) => hasPhrase(norm, t));
  if (!hit) return null;
  const raw = message.match(new RegExp(hit.replace(/\*/g, "\\p{L}*").replace(/[.+?^${}()|[\]]/g, "\\$&"), "iu"));
  const year = message.match(/\b20\d\d\b/)?.[0];
  return (raw?.[0] ?? hit.replace("*", "")) + (year ? ` ${year}` : "");
}

export function extract(message: string, asked: Field | null, lang: Lang): Lead {
  const lex = getLexicon();
  const norm = correctTypos(normalise(message));
  const out: Lead = {};

  const email = message.match(EMAIL)?.[0];
  if (email && isEmail(email)) out.email = email.replace(/\.$/, "");
  const rest = email ? message.replace(email, " ") : message;

  const money = westernDigits(rest).match(MONEY)?.[0];
  if (money) out.budget = money.trim();
  else if (asked === "budget" && /\d/.test(rest)) out.budget = rest.trim().slice(0, 200);

  const noMoney = money ? westernDigits(rest).replace(money, " ") : rest;
  if (asked === "phone" || /\+\d|\b00\d|\b05\d/.test(noMoney) || anyPhrase(norm, lex.concepts.c_phone)) {
    const phone = cleanPhone(noMoney);
    if (phone) out.phone = phone;
  }

  const services = matchKeys(norm, lex.services);
  if (services.length) out.services = services;
  const objective = matchKeys(norm, lex.objectives)[0];
  if (objective) out.objective = objective;
  const sector = matchKeys(norm, lex.sectors)[0];
  if (sector) out.sector = sector;
  const places = findPlaces(rest, lang);
  if (places.length) out.market = places.map((p) => p.label).slice(0, 4).join(", ");
  const timeline = parseTimeline(noMoney);
  if (timeline) out.timeline = timeline;

  const name = rest.match(NAME)?.[1]?.trim();
  if (name && !NOT_A_NAME.test(name) && !matchKeys(normalise(name), lex.services).length && name.length <= 60) out.name = name;
  const company = rest.match(COMPANY)?.[1]?.trim();
  if (company && !findPlaces(company, lang).length && normalise(company) !== normalise(out.name ?? "") && !/^(I|The|Your|You)$/.test(company)) out.company = company.replace(/[.,]$/, "");
  return out;
}

/** Reads a direct reply to a question the assistant has just asked. */
export function answerTo(field: Field, message: string, found: Lead): Partial<Lead> | "invalid" | null {
  const t = message.trim().replace(/\s+/g, " ");
  switch (field) {
    case "email":
      return found.email ? { email: found.email } : /@|\bat\b.*\bdot\b/i.test(t) || !/\s/.test(t) ? "invalid" : null;
    case "phone": {
      if (found.phone) return { phone: found.phone };
      return /\d/.test(t) ? "invalid" : null;
    }
    case "name": {
      if (found.name) return { name: found.name };
      const n = t.replace(/^(it'?s|its|i am|i'm|this is|call me|name is|my name is|اسمي|أنا|我叫|我是|меня зовут|это|soy|me llamo)\s*/iu, "").replace(/[.!,]+$/, "");
      if (/\d|@|https?:/.test(n) || n.split(" ").length > 5 || n.length > 60 || n.length < 2) return "invalid";
      return { name: n };
    }
    case "company":
      return { company: found.company ?? t.replace(/^(it'?s|its|we are|we're|i work for|i work at|from|at|شركة)\s+/iu, "").slice(0, 160) };
    case "services":
      return found.services ? { services: found.services } : null;
    case "budget":
      return { budget: found.budget ?? t.slice(0, 200) };
    case "timeline":
      return { timeline: found.timeline ?? t.slice(0, 200) };
    case "objective":
      return { objective: found.objective ?? t.slice(0, 300) };
    case "market":
      return { market: found.market ?? t.slice(0, 200) };
  }
}
