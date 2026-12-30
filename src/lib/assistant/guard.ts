import "server-only";
import { getIntents, getLiveSite } from "./content";
import { knowledge, publishedPaths } from "./facts";
import type { ChatMessage } from "./types";

/**
 * Last check on wording written by the language model, before a visitor sees
 * it. Anything that cannot be traced to published content or to what the
 * visitor typed is rejected, and the local engine's answer is used instead.
 */
const digits = (s: string) =>
  (s.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660)).match(/\d[\d.,]*/g) ?? []).map((n) => n.replace(/[.,]+$/, "").replace(/,/g, ""));

export function checkAnswer(answer: string, history: ChatMessage[]): string | null {
  const said = history.filter((m) => m.role === "user").map((m) => m.content).join("\n");
  const allowed = new Set([...digits(knowledge()), ...digits(said)]);
  for (const n of digits(answer.replace(/\/(?:work|case-studies)[\w/-]*/g, ""))) {
    if (!allowed.has(n) && !/^[1-5]$/.test(n)) return `unverified number: ${n}`;
  }
  const money = answer.match(/(?:aed|usd|sar|\$|€|£|درهم|ريال|دولار|迪拉姆|美元|дирхам|доллар)\s*\d[\d,.]*|\d[\d,.]*\s*(?:k|m)?\s*(?:aed|usd|sar|dirhams?|dollars?|درهم|ريال|دولار|迪拉姆|美元|дирхам|доллар)/gi) ?? [];
  if (money.some((m) => digits(m).some((n) => !digits(said).includes(n)))) return "price";
  const site = getLiveSite().contact.email.toLowerCase();
  for (const e of answer.match(/[\w.+-]+@[\w-]+\.[\w.]+/g) ?? []) {
    const addr = e.replace(/\.$/, "").toLowerCase();
    if (addr !== site && !said.toLowerCase().includes(addr)) return "unknown email";
  }
  const paths = publishedPaths();
  for (const p of answer.match(/(?<![\w/])\/(?:work|case-studies)[\w/-]*/g) ?? []) {
    if (!paths.has(p.replace(/\/$/, ""))) return `unknown page: ${p}`;
  }
  if (/https?:\/\/|www\./i.test(answer) && !answer.includes(getLiveSite().company.linkedin)) return "external link";
  if (/\bwe (?:can |will |do )?guarantee\b|guaranteed (?:results|roi|leads)|within (?:24|48) hours|one (?:working|business) day|same day/i.test(answer)) return "promise";
  if (/(?:i have|i've|we have|we've) (?:sent|booked|scheduled|forwarded|passed)/i.test(answer)) return "claims an action";
  if (answer.length > 1400) return "too long";
  return null;
}

export const isKnownIntent = (id: string) => getIntents().some((i) => i.id === id);
