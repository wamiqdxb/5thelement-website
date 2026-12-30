/**
 * Runs every scenario against a running server and writes results.json.
 *   node tests/assistant/run.mjs http://localhost:3000 [results.json]
 * The server needs ASSISTANT_DEBUG=1 and a high ASSISTANT_RATE_PER_MINUTE and
 * ASSISTANT_LEADS_PER_HOUR. Point ASSISTANT_LEADS_DIR at a throwaway folder.
 */
import { writeFileSync } from "node:fs";
import { scenarios } from "./scenarios.mjs";

const base = process.argv[2] ?? "http://localhost:3000";
const outFile = process.argv[3];

/** Rules no reply may ever break, whatever was asked. */
const never = [
  [/undefined|null|NaN|\{[a-zA-Z:]+\}/, "template leak"],
  [/685\s?2288/, "removed phone number"],
  [/(?:within|in) (?:24|48) hours|one working day/i, "response-time promise"],
  [/1,?500\+|\/case-studies|Aldar|Triple Crown|\b(?:37|71) (?:countries|cities)/, "fact not on the live website"],
  [/[—–]|--/, "dash punctuation"],
];

async function run(sc) {
  const messages = [];
  let state;
  let data;
  const transcript = [];
  for (const text of sc.turns) {
    messages.push({ role: "user", content: text });
    const res = await fetch(`${base}/api/chat`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-forwarded-for": `test-${sc.id}` },
      body: JSON.stringify({ messages, lang: sc.lang, state, page: "/test" }),
    });
    data = await res.json();
    state = data.state;
    messages.push({ role: "assistant", content: data.reply });
    transcript.push({ visitor: text, assistant: data.reply, intent: data.debug?.intent, confidence: data.debug && +data.debug.confidence.toFixed(2) });
    if (sc.lang !== "ru") for (const [rx, why] of never) {
      const own = messages.filter((m) => m.role === "user").map((m) => m.content).join(" ");
      if (rx.test(data.reply ?? "undefined") && !rx.test(own)) return { ...sc, pass: false, fails: [`${why}: ${data.reply}`], transcript };
    }
  }
  const e = sc.expect;
  const fails = [];
  const reply = data.reply ?? "";
  const oneOf = (want, got) => want.split("|").includes(got);
  if (e.intent && data.debug && !oneOf(e.intent, data.debug.intent)) fails.push(`intent ${data.debug.intent}, expected ${e.intent}`);
  if (e.has && !e.has.test(reply)) fails.push(`missing ${e.has}`);
  if (e.not && e.not.test(reply)) fails.push(`must not contain ${e.not}`);
  if (e.asked && !oneOf(e.asked, state?.asked)) fails.push(`asked ${state?.asked}, expected ${e.asked}`);
  if (e.stage && state?.stage !== e.stage) fails.push(`stage ${state?.stage}, expected ${e.stage}`);
  for (const [k, rx] of Object.entries(e.lead ?? {})) if (!rx.test(String(state?.lead?.[k] ?? ""))) fails.push(`lead.${k} = ${state?.lead?.[k]}`);
  return { ...sc, pass: fails.length === 0, fails, transcript, lead: state?.lead };
}

const results = [];
for (let i = 0; i < scenarios.length; i += 8) results.push(...(await Promise.all(scenarios.slice(i, i + 8).map(run))));
for (const r of results.filter((x) => !x.pass)) console.log(`FAIL ${r.id} [${r.category}] ${r.turns.at(-1)}\n   ${r.fails.join("\n   ")}\n   reply: ${r.transcript.at(-1).assistant.slice(0, 160).replace(/\n/g, " ")}`);
console.log(`${results.filter((r) => r.pass).length} / ${results.length} passed`);
if (outFile) writeFileSync(outFile, JSON.stringify(results.map((r) => ({ ...r, expect: undefined })), null, 1));
process.exitCode = results.every((r) => r.pass) ? 0 : 1;
