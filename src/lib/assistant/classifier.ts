import "server-only";
import { getIntents, getLexicon } from "./content";
import { knownNames, mentionsClient, mentionsPlace } from "./facts";
import { correctWord, matchKeys, normalise, trigrams, words } from "./text";

/**
 * Local intent recognition. A small softmax model is trained in memory, on
 * first use, from the worked examples in content/assistant/intents.json, so
 * adding an example there is all it takes to teach it a new phrasing.
 *
 * It does not look for keywords. Each message is described by its word stems,
 * word pairs, meaning concepts ("how much", "rate card" and "ميزانية" are one
 * concept) and by what it mentions: a service, a sector, a place, a published
 * client, an amount of money. All of that evidence is weighed together, and
 * then blended with similarity to the closest single example. When a language
 * model is configured its reading replaces this one.
 */
type Vec = Map<number, number>;
type Model = {
  ids: Map<string, number>;
  idf: number[];
  classes: string[];
  /** One row of class weights per feature, laid end to end; the last row is the bias. */
  weights: Float64Array;
  examples: { cls: number; sem: Vec; chr: Map<string, number> }[];
  vocabulary: Set<string>;
};
let model: Model | null = null;

function features(norm: string): string[] {
  const lex = getLexicon();
  const w = words(norm);
  const raw = norm.split(" ");
  const out = new Set<string>(w);
  for (let i = 0; i < raw.length - 1; i++) out.add(`${raw[i].slice(0, 6)}_${raw[i + 1].slice(0, 6)}`);
  for (const c of matchKeys(norm, lex.concepts)) out.add(`#${c}`);
  const services = matchKeys(norm, lex.services);
  for (const s of services) out.add(`#s_${s}`);
  if (services.length) out.add("#service");
  if (matchKeys(norm, lex.sectors).length) out.add("#sector");
  if (mentionsPlace(norm)) out.add("#place");
  if (mentionsClient(norm)) out.add("#client");
  if (/\d{4,}|\d+k\b/.test(norm.replace(/[ ,.](?=\d{3})/g, ""))) out.add("#amount");
  return [...out];
}

const importance = (f: string) =>
  f.startsWith("#c_") ? 2.2 : f.startsWith("#s_") ? 1.2 : f.startsWith("#") ? 1 : f.includes("_") ? 0.55 : 1;

function vector(feats: string[], ids: Map<string, number>, idf: number[]): Vec {
  const v: Vec = new Map();
  let n = 0;
  for (const f of feats) {
    const id = ids.get(f);
    if (id === undefined) continue;
    const x = importance(f) * Math.min(idf[id], 5) * (f.startsWith("#") ? 0.8 : 0.5);
    v.set(id, x);
    n += x * x;
  }
  n = Math.sqrt(n) || 1;
  for (const [k, x] of v) v.set(k, x / n);
  return v;
}
function charVector(norm: string): Map<string, number> {
  const v = new Map<string, number>();
  for (const t of trigrams(norm)) v.set(t, (v.get(t) ?? 0) + 1);
  let n = 0;
  for (const x of v.values()) n += x * x;
  n = Math.sqrt(n) || 1;
  for (const [k, x] of v) v.set(k, x / n);
  return v;
}
function dot<K>(a: Map<K, number>, b: Map<K, number>): number {
  let s = 0;
  for (const [k, x] of a) s += x * (b.get(k) ?? 0);
  return s;
}

/** Scores every class; `out` is reused so training allocates nothing. */
function softmax(keys: Int32Array, values: Float64Array, weights: Float64Array, bias: number, out: Float64Array) {
  const n = out.length;
  for (let c = 0; c < n; c++) out[c] = weights[bias * n + c];
  for (let i = 0; i < keys.length; i++) {
    const row = keys[i] * n;
    const x = values[i];
    for (let c = 0; c < n; c++) out[c] += weights[row + c] * x;
  }
  let top = -Infinity;
  for (let c = 0; c < n; c++) if (out[c] > top) top = out[c];
  let sum = 0;
  for (let c = 0; c < n; c++) sum += out[c] = Math.exp(out[c] - top);
  for (let c = 0; c < n; c++) out[c] /= sum;
}
const pack = (v: Vec) => ({ keys: Int32Array.from(v.keys()), values: Float64Array.from(v.values()) });

function train(): Model {
  const lex = getLexicon();
  const classes = getIntents().map((i) => i.id);
  const raw = getIntents().flatMap((it, cls) =>
    Object.values(it.examples).flat().map((t) => {
      const norm = normalise(t);
      return { cls, norm, feats: features(norm) };
    }),
  );
  const df = new Map<string, number>();
  for (const e of raw) for (const f of e.feats) df.set(f, (df.get(f) ?? 0) + 1);
  const ids = new Map<string, number>();
  const idf: number[] = [];
  for (const [f, n] of df) {
    if (n < 2 && f.includes("_") && !f.startsWith("#")) continue; // one-off word pairs are noise
    ids.set(f, ids.size);
    idf.push(Math.log(1 + raw.length / n));
  }
  const data = raw.map((e) => ({ cls: e.cls, sem: vector(e.feats, ids, idf), chr: charVector(e.norm) }));
  const counts = classes.map((_, c) => data.filter((d) => d.cls === c).length);
  const mean = data.length / classes.length;
  const n = classes.length;
  const weights = new Float64Array((ids.size + 1) * n);
  const packed = data.map((d) => pack(d.sem));
  const p = new Float64Array(n);
  // plain stochastic gradient descent in a fixed shuffled order: the same
  // content always produces the same model
  const order = data.map((_, i) => i).sort((a, b) => ((a * 7919) % 10007) - ((b * 7919) % 10007));
  const epochs = 30;
  for (let ep = 0; ep < epochs; ep++) {
    const rate = 2.5 * (1 - ep / epochs) + 0.1;
    for (const i of order) {
      const d = data[i];
      const { keys, values } = packed[i];
      softmax(keys, values, weights, ids.size, p);
      const step = rate * Math.sqrt(mean / counts[d.cls]);
      for (let c = 0; c < n; c++) p[c] = step * ((c === d.cls ? 1 : 0) - p[c]);
      for (let k = 0; k < keys.length; k++) {
        const row = keys[k] * n;
        const x = values[k];
        for (let c = 0; c < n; c++) weights[row + c] += p[c] * x - rate * 2e-4 * weights[row + c];
      }
      for (let c = 0; c < n; c++) weights[ids.size * n + c] += p[c] * 0.05;
    }
  }
  const vocabulary = new Set<string>();
  const learn = (s: string) => normalise(s).split(" ").forEach((x) => /^[a-z]{3,}$/.test(x) && vocabulary.add(x));
  raw.forEach((e) => learn(e.norm));
  for (const table of [lex.services, lex.sectors, lex.concepts, lex.objectives]) Object.values(table).flat().forEach((p) => learn(p.replace("*", "")));
  knownNames().forEach(learn);
  return { ids, idf, classes, weights, examples: data, vocabulary };
}

const get = () => (model ??= train());

/** Fixes small misspellings of words the assistant knows ("bilboards", "markting"). */
export function correctTypos(norm: string): string {
  const { vocabulary } = get();
  return norm.split(" ").map((w) => (/^[a-z]{5,}$/.test(w) ? correctWord(w, vocabulary) : w)).join(" ");
}

/** Trains ahead of the first visitor; called when the server starts. */
export const warmUp = () => void classify("hello");

export type Ranked = { intent: string; score: number }[];

export function classify(message: string): Ranked {
  const m = get();
  let norm = correctTypos(normalise(message));
  // "Hi, could you ..." is a question, not a greeting
  const opened = norm.replace(/^(hi|hello|hey|dear team|good (morning|afternoon|evening)|مرحبا|السلام عليكم|您好|你好|здравствуйте|добрый день|привет|hola|buenos dias|buenas tardes)( there| team)?\s+/, "");
  if (opened.split(" ").length >= 3 || /[\u3400-\u9fff]{4,}/.test(opened)) norm = opened;
  const sem = vector(features(norm), m.ids, m.idf);
  if (!sem.size) return [];
  const chr = charVector(norm);
  const p = new Float64Array(m.classes.length);
  const { keys, values } = pack(sem);
  softmax(keys, values, m.weights, m.ids.size, p);
  const near = new Array<number>(m.classes.length).fill(0);
  for (const e of m.examples) {
    const s = 0.75 * dot(sem, e.sem) + 0.25 * dot(chr, e.chr);
    if (s > near[e.cls]) near[e.cls] = s;
  }
  return m.classes.map((intent, c) => ({ intent, score: 0.55 * p[c] + 0.45 * near[c] })).sort((a, b) => b.score - a.score);
}
