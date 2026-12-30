/**
 * Checks the parts the scenarios cannot: the Claude connection (against a
 * local stand-in), enquiry email (against a local mail server), limits and
 * malformed requests. Nothing leaves this machine. Run after `next build`:
 *   node tests/assistant/integration.mjs
 */
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { existsSync, mkdtempSync, readFileSync } from "node:fs";
import net from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";

let mode = "good";
const seen = [];
const results = [];
const check = (name, ok, detail = "") => {
  results.push(ok);
  console.log(`${ok ? "PASS" : "FAIL"} ${name}${ok ? "" : ` :: ${String(detail).slice(0, 300)}`}`);
};
const lead = { services: [], objective: null, market: null, sector: null, timeline: null, budget: null, name: null, company: null };
const outputs = {
  good: { intent: "ooh", can_answer: true, answer: "MODEL ANSWER. We plan outdoor with the same care as any medium.", lead: { ...lead, sector: "retail" } },
  number: { intent: "ooh", can_answer: true, answer: "We manage 9999 billboards.", lead },
  price: { intent: "pricing", can_answer: true, answer: "It starts at AED 3000.", lead },
  action: { intent: "meeting", can_answer: true, answer: "I have booked your meeting.", lead },
  link: { intent: "ooh", can_answer: true, answer: "See /work/secret-client for more.", lead },
  callback: { intent: "callback", can_answer: true, answer: "A colleague can ring you.", lead },
  unsure: { intent: "ooh", can_answer: false, answer: "", lead },
};
const claude = createServer((req, res) => {
  let b = "";
  req.on("data", (c) => (b += c)).on("end", () => {
    seen.push(JSON.parse(b));
    if (mode === "hang") return;
    if (mode === "error") return res.writeHead(500, { "content-type": "application/json" }).end('{"type":"error","error":{"type":"api_error","message":"x"}}');
    const text = mode === "garbage" ? "not json" : JSON.stringify(outputs[mode] ?? outputs.good);
    res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify({ id: "m", type: "message", role: "assistant", model: "test", content: [{ type: "text", text }], stop_reason: mode === "refusal" ? "refusal" : "end_turn", stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 } }));
  });
}).listen(3391);
const mails = [];
let mailDown = false;
const smtp = net.createServer((s) => {
  if (mailDown) return s.destroy();
  let data = null;
  s.write("220 test\r\n");
  s.on("error", () => {});
  s.on("data", (d) => {
    for (const line of d.toString("utf8").split("\r\n")) {
      if (data !== null) {
        if (line === ".") { mails.push(data); data = null; s.write("250 ok\r\n"); } else data += line + "\n";
      } else if (/^EHLO/i.test(line)) s.write("250-test\r\n250 AUTH PLAIN\r\n");
      else if (/^AUTH/i.test(line)) s.write("235 ok\r\n");
      else if (/^DATA/i.test(line)) { data = ""; s.write("354 go\r\n"); }
      else if (/^QUIT/i.test(line)) s.end("221 bye\r\n");
      else if (line) s.write("250 ok\r\n");
    }
  });
}).listen(3392);

const dir = mkdtempSync(path.join(tmpdir(), "5e-leads-"));
const start = async (port, extra) => {
  const p = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", port], {
    env: { ...process.env, ANTHROPIC_API_KEY: "", ASSISTANT_DEBUG: "1", ASSISTANT_RATE_PER_MINUTE: "20", ...extra }, stdio: "ignore",
  });
  for (let i = 0; i < 60; i++) { try { await fetch(`http://localhost:${port}/robots.txt`); break; } catch { await new Promise((r) => setTimeout(r, 300)); } }
  return p;
};
const mail = { SMTP_HOST: "127.0.0.1", SMTP_PORT: "3392", SMTP_USER: "site@test.invalid", SMTP_PASS: "test-only", CONTACT_TO_EMAIL: "team@test.invalid" };
const servers = await Promise.all([
  start(3393, { ANTHROPIC_API_KEY: "test-only", ANTHROPIC_BASE_URL: "http://127.0.0.1:3391", ASSISTANT_LEADS_DIR: dir, ...mail }),
  start(3394, { ASSISTANT_LEADS_DIR: "", SMTP_HOST: "" }),
]);
let ipn = 0;
const chat = async (turns, { port = 3393, ip = `ip-${++ipn}`, state } = {}) => {
  const messages = [];
  let d;
  for (const t of turns) {
    messages.push({ role: "user", content: t });
    const r = await fetch(`http://localhost:${port}/api/chat`, { method: "POST", headers: { "x-forwarded-for": ip }, body: JSON.stringify({ messages, lang: "en", state, page: "/" }) });
    d = { status: r.status, ...(await r.json()) };
    state = d.state;
    messages.push({ role: "assistant", content: d.reply });
  }
  return d;
};
const ESC = "I'd be happy to connect you with the appropriate member of our team so they can assist you further. You can also reach us at Enquiry@5thelementmea.com.";
const enquiry = ["Please call me back", "Sara\r\nBcc: evil", "+44 20 7946 0958", "sara@brightside.test", "Brightside", "Yes, send it"];
try {
  let d = await chat(["Do you do billboards?"]);
  check("Claude's wording is used when it passes the fact check", d.reply.startsWith("MODEL ANSWER"), d.reply);
  check("system prompt is cached and structured output requested", seen[0].system[0].cache_control?.type === "ephemeral" && seen[0].output_config?.format?.type === "json_schema");
  for (const [m, bad] of [["number", "9999"], ["price", "3000"], ["action", "have booked"], ["link", "secret-client"]]) {
    mode = m;
    d = await chat(["Do you do billboards?"]);
    check(`unverified ${m} is never shown`, d.status === 200 && !d.reply.includes(bad) && d.reply.length > 40, d.reply);
  }
  mode = "unsure";
  d = await chat(["Do you do billboards?"]);
  check("uncertain model gives the exact agreed sentence", d.reply.startsWith(ESC), d.reply);
  for (const m of ["error", "garbage", "refusal", "hang"]) {
    mode = m;
    d = await chat(["Do you do billboards?"]);
    check(`model ${m}: visitor still gets a proper answer`, d.reply.includes("Out-of-home is one of our core"), d.reply);
  }
  mode = "good";
  mode = "callback";
  seen.length = 0;
  d = await chat(enquiry);
  check("confirmed enquiry is reported as delivered", d.state.stage === "submitted" && /is with our team, reference 5E-/.test(d.reply), d.reply);
  check("contact details never reach the model", !/7946|sara@brightside/.test(JSON.stringify(seen)));
  check("one email, to the team, reply-to the visitor", mails.length === 1 && /^To: team@test\.invalid/m.test(mails[0]) && /^Reply-To: sara@brightside\.test/m.test(mails[0]), mails[0]);
  check("typed line breaks cannot add email headers", !/^Bcc:/im.test(mails[0].split("\n\n")[0]));
  const file = path.join(dir, "leads.jsonl");
  const rec = existsSync(file) ? JSON.parse(readFileSync(file, "utf8").trim().split("\n").at(-1)) : {};
  check("enquiry stored with consent, reference and rating", rec.consent === true && /^5E-/.test(rec.ref) && rec.band, JSON.stringify(rec));
  mailDown = true;
  d = await chat([...enquiry.slice(0, 1), "Sara", ...enquiry.slice(2)]);
  check("mail down: visitor is asked to email too, not told it was delivered", /recorded your enquiry/.test(d.reply), d.reply);
  d = await chat(["Please call me back", "Sara", ...enquiry.slice(2)], { port: 3394 });
  check("nothing configured: visitor is told plainly it was not sent", d.state.stage !== "submitted" && /Enquiry@/.test(d.reply), d.reply);
  d = await chat(["Please call me back", "Sara", ...enquiry.slice(2, 5)], { port: 3394 });
  check("nothing is sent before consent", d.state.stage === "confirm" && !d.state.ref);
  let limited = 0;
  for (let i = 0; i < 24; i++) if ((await chat(["hello"], { port: 3394, ip: `fake-${i}, 10.0.0.9` })).status === 429) limited++;
  check("rate limit holds when the address header is forged", limited === 4, limited);
  const post = (body) => fetch("http://localhost:3394/api/chat", { method: "POST", body }).then((r) => r.status);
  check("malformed, empty and oversized requests are refused", (await post("{")) === 400 && (await post('{"messages":[]}')) === 400 && (await post("x".repeat(130000))) === 413);
  d = await chat(["hello"], { port: 3394, state: { v: 9, stage: "submitted" } });
  check("tampered state is discarded", d.status === 200 && d.state.stage === "browse");
} finally {
  servers.forEach((p) => p.kill());
  claude.closeAllConnections();
  claude.close();
  smtp.close();
}
console.log(`${results.filter(Boolean).length} / ${results.length} passed`);
process.exit(results.every(Boolean) ? 0 : 1);
