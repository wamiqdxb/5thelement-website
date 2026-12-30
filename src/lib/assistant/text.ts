import { LANGS, type Lang } from "./types";

const CJK = /[\u3400-\u9fff]/;

/** Case, accent and Arabic-letter-form folding, so spelling variants compare equal. */
export function normalise(input: string): string {
  return input
    .toLowerCase()
    .replace(/й/g, "\u0001")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f\u064b-\u065f\u0670\u0640]/g, "")
    .replace(/\u0001/g, "й")
    .replace(/ё/g, "е")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/[’']/g, "")
    .replace(/[^\p{L}\p{N}+@.&/-]+/gu, " ")
    .replace(/(?<=\p{L})[-/](?=\p{L})/gu, " ")
    .replace(/[.\-/]+(?=\s|$)/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

const STOP = new Set(
  "a an the of for to in on at is are am be you your we our us i me my it this that and or can could would will please de la el los las un una que y en con para por me nos es и в на с по у вы вас ваш ваша ваши мы нам я мне что как هل في من مع على ما هو هي".split(" "),
);

function stem(w: string): string {
  let s = w;
  if (/^[a-z]+$/.test(s)) s = s.replace(/(ations?|ings?|ments?|ies|ers?|ed|es|s)$/, (m) => (s.length - m.length >= 3 ? "" : m));
  else if (/^[\u0600-\u06ff]+$/.test(s)) s = s.replace(/^(وال|بال|لل|ال)(?=.{3,})/, "");
  return s.slice(0, 6);
}

export function words(norm: string): string[] {
  const out: string[] = [];
  for (const w of norm.split(" ")) {
    if (!w) continue;
    if (CJK.test(w)) {
      const chars = [...w].filter((c) => CJK.test(c));
      for (let i = 0; i < chars.length - 1; i++) out.push(chars[i] + chars[i + 1]);
      if (chars.length === 1) out.push(chars[0]);
      const latin = w.replace(/[\u3400-\u9fff]+/g, " ").trim();
      if (latin) out.push(...latin.split(" "));
    } else if (!STOP.has(w)) out.push(stem(w));
  }
  return out;
}

/** Nearest known word within one or two letters; unknown words are left alone. */
export function correctWord(word: string, vocabulary: Set<string>): string {
  if (vocabulary.has(word) || vocabulary.has(word.replace(/s$/, "")) || vocabulary.has(`${word}s`)) return word;
  const limit = word.length >= 8 ? 2 : 1;
  let best = word;
  let bestD = limit + 1;
  for (const v of vocabulary) {
    if (v[0] !== word[0] || Math.abs(v.length - word.length) > limit) continue;
    const d = distance(word, v, limit);
    if (d < bestD) {
      bestD = d;
      best = v;
    }
  }
  return best;
}
function distance(a: string, b: string, limit: number): number {
  let prev2: number[] = [];
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], prev2[j - 2] + 1);
    }
    if (Math.min(...row) > limit) return limit + 1;
    prev2 = prev;
    prev = row;
  }
  return prev[b.length];
}

export function trigrams(norm: string): string[] {
  const s = ` ${norm} `;
  const out: string[] = [];
  for (let i = 0; i < s.length - 2; i++) out.push(s.slice(i, i + 3));
  return out;
}

/**
 * Whole-phrase matching over a prepared list. A trailing * allows a longer
 * ending, English words also match their plural, Chinese (no word breaks)
 * matches anywhere, and Arabic matches through attached articles and
 * prepositions. Phrases are filed by their first letters, so a list of a
 * thousand places costs about the same as a list of ten.
 */
type Phrase = { tokens: string[]; open: boolean };
type Matcher = { anywhere: string[]; filed: Map<string, Phrase[]> };

function prepare(list: string[]): Matcher {
  const m: Matcher = { anywhere: [], filed: new Map() };
  for (const phrase of list) {
    const p = normalise(phrase.replace(/\*/g, ""));
    if (!p) continue;
    if (CJK.test(p)) m.anywhere.push(p);
    else {
      const key = p.split(" ")[0].slice(0, 2);
      const entry = { tokens: p.split(" "), open: phrase.endsWith("*") };
      m.filed.set(key, [...(m.filed.get(key) ?? []), entry]);
    }
  }
  return m;
}
const ARABIC_LEAD = /^(?:و|ف)?(?:بال|لل|ال|ب|ل|ك)?/;
function forms(word: string): string[] {
  if (!/^[\u0600-\u06ff]/.test(word)) return [word];
  const out = new Set([word]);
  const lead = word.match(ARABIC_LEAD)![0];
  for (let i = 1; i <= lead.length; i++) if (ARABIC_LEAD.exec(word.slice(0, i))![0].length === i) out.add(word.slice(i));
  return [...out];
}
function run(norm: string, m: Matcher): boolean {
  if (m.anywhere.some((p) => norm.includes(p))) return true;
  if (!m.filed.size) return false;
  const text = norm.split(" ");
  for (let i = 0; i < text.length; i++) {
    for (const first of forms(text[i])) {
      for (const { tokens, open } of m.filed.get(first.slice(0, 2)) ?? []) {
        const last = tokens.length - 1;
        if (i + last >= text.length) continue;
        let ok = true;
        for (let k = 0; ok && k <= last; k++) {
          const word = k === 0 ? first : text[i + k];
          const want = tokens[k];
          if (k < last) ok = word === want;
          else ok = word === want || (open ? word.startsWith(want) : /[a-z]{2}$/.test(want) && word === `${want}s`);
        }
        if (ok) return true;
      }
    }
  }
  return false;
}
const lists = new WeakMap<string[], Matcher>();
export function anyPhrase(norm: string, list: string[]): boolean {
  let m = lists.get(list);
  if (!m) lists.set(list, (m = prepare(list)));
  return run(norm, m);
}
const single = new Map<string, Matcher>();
export function hasPhrase(norm: string, phrase: string): boolean {
  let m = single.get(phrase);
  if (!m) single.set(phrase, (m = prepare([phrase])));
  return run(norm, m);
}
export const matchKeys = (norm: string, table: Record<string, string[]>) =>
  Object.keys(table).filter((k) => anyPhrase(norm, table[k]));

/** Reply in the language written, falling back to the language of the page. */
export function detectLang(message: string, page: string): Lang {
  const fallback = (LANGS as readonly string[]).includes(page) ? (page as Lang) : "en";
  const count = (rx: RegExp) => (message.match(rx) ?? []).length;
  const latin = count(/[a-z]/gi);
  if (count(/[\u0600-\u06ff]/g) > latin / 2) return "ar";
  if (count(/[\u3400-\u9fff]/g) > latin / 4) return "zh";
  if (count(/[\u0400-\u04ff]/g) > latin / 2) return "ru";
  const n = ` ${message.toLowerCase().replace(/[^\p{L}¿¡ñ]+/gu, " ")} `;
  const es = (n.match(/ (qué|cómo|cuánto|cuánta|dónde|para|una|los|las|del|necesito|necesitamos|quiero|queremos|hola|gracias|vuestro|vuestra|tenéis|podéis|somos|nuestra|nuestro|campaña|marca|por|con|está) /g) ?? []).length + count(/[¿¡]/g);
  const en = (n.match(/ (the|what|how|do|does|you|your|we|our|is|are|can|need|want|would|for|with|have|please|show|tell|in|of|much|my) /g) ?? []).length;
  if (es > en && es >= 1) return "es";
  if (en > es && en >= 2) return "en";
  return fallback;
}

export function looksLikeQuestion(message: string, norm: string): boolean {
  if (/[?؟？]/.test(message)) return true;
  return /^(what|how|who|where|when|why|which|do you|does|can you|could you|are you|is |have you|tell me|show me|هل |ما |كيف|من هم|اين|كم |как |что |где |кто |сколько|почему|que |como |cuanto|donde|quien|por que)/.test(norm) || /(吗|什么|多少|哪里|怎么|如何)/.test(norm);
}
