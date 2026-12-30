/** Recognition of questions the assistant was not tuned on.
 *  node tests/assistant/blind.mjs http://localhost:3000 [results.json] [./holdout2.mjs] */
import { writeFileSync } from "node:fs";
const { holdout } = await import(process.argv[4] ?? "./holdout.mjs");
const ESC = /happy to connect you with the appropriate|يسعدني أن أوصلك|我很乐意为您联系|Буду рад связать вас|Con mucho gusto le pondré/;
const rows = await Promise.all(holdout.map(async ([q, want, lang], i) => {
  const r = await fetch(`${process.argv[2]}/api/chat`, { method: "POST", headers: { "content-type": "application/json", "x-forwarded-for": `blind-${i}` }, body: JSON.stringify({ messages: [{ role: "user", content: q }], lang }) });
  const d = await r.json();
  const ok = want.split("|").includes(d.debug.intent);
  return { q, want, lang, got: d.debug.intent, confidence: +d.debug.confidence.toFixed(2), outcome: ok ? "correct" : ESC.test(d.reply) ? "offered a colleague" : "wrong topic", reply: d.reply };
}));
const n = (k, f = () => true) => rows.filter((r) => r.outcome === k && f(r)).length;
for (const r of rows.filter((x) => x.outcome !== "correct")) console.log(`${r.outcome} | ${r.q} | got ${r.got} ${r.confidence} | want ${r.want}`);
console.log(`BLIND ${rows.length}: ${n("correct")} correct, ${n("offered a colleague")} offered a colleague, ${n("wrong topic")} wrong topic`);
for (const l of ["en", "ar", "zh", "ru", "es"]) console.log(` ${l}: ${n("correct", (r) => r.lang === l)}/${rows.filter((r) => r.lang === l).length}`);
if (process.argv[3]) writeFileSync(process.argv[3], JSON.stringify(rows, null, 1));
