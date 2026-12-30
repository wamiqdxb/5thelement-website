import { NextResponse } from "next/server";
import { z } from "zod";
import { getConfig, getReplies } from "@/lib/assistant/content";
import { afterSubmit, runTurn } from "@/lib/assistant/engine";
import { deliver, newRef } from "@/lib/assistant/leads";
import { understand } from "@/lib/assistant/model";
import { detectLang } from "@/lib/assistant/text";
import { newState, StateSchema, type ChatMessage } from "@/lib/assistant/types";

export const runtime = "nodejs";

/**
 * Sales assistant endpoint. Flow and safeguards live in src/lib/assistant;
 * see docs/assistant/6-technical.md. Request: { messages, lang, state?, page? }.
 * Response: { reply, chips, state }.
 */
const MAX_BODY = 120_000;
const BodySchema = z.object({
  messages: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string() })).min(1).max(400),
  lang: z.string().max(10).optional(),
  page: z.string().max(200).optional(),
  state: z.unknown().optional(),
});

/** Sliding-window limiter for the single PM2 process, with idle entries swept. */
function limiter(max: number, windowMs: number) {
  const hits = new Map<string, number[]>();
  return (key: string) => {
    const now = Date.now();
    if (hits.size > 5000) for (const [k, t] of hits) if (now - t[t.length - 1] > windowMs) hits.delete(k);
    const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
    if (recent.length >= max) return true;
    recent.push(now);
    hits.set(key, recent);
    return false;
  };
}
const tooManyMessages = limiter(Number(process.env.ASSISTANT_RATE_PER_MINUTE || 30), 60_000);
const tooManyLeads = limiter(Number(process.env.ASSISTANT_LEADS_PER_HOUR || 5), 3_600_000);

/** nginx appends the real address last; earlier entries can be typed by the caller. */
const clientIp = (req: Request) => req.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() || "local";

export async function POST(req: Request) {
  const ip = clientIp(req);
  const raw = await req.text();
  if (raw.length > MAX_BODY) return NextResponse.json({ error: "Message too long." }, { status: 413 });

  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const body = BodySchema.safeParse(json);
  if (!body.success) return NextResponse.json({ error: "Invalid request." }, { status: 400 });

  const history: ChatMessage[] = body.data.messages
    .filter((m) => m.content.trim())
    .slice(-30)
    .map((m) => ({ role: m.role, content: m.content.slice(0, getConfig().maxQuestionLength) }));
  const message = history.at(-1);
  if (!message || message.role !== "user") return NextResponse.json({ error: "No message." }, { status: 400 });

  const page = body.data.lang ?? "en";
  const lang = detectLang(message.content, page);
  if (tooManyMessages(ip)) return NextResponse.json({ reply: getReplies(lang).rateLimited }, { status: 429 });

  const parsed = StateSchema.safeParse(body.data.state);
  const state = parsed.success ? parsed.data : newState();

  let turn = runTurn(message.content, state, page);
  if (turn.submit) {
    const ref = newRef();
    const outcome = tooManyLeads(ip) ? "failed" : await deliver(ref, turn.state, history, turn.lang, body.data.page ?? "/");
    const after = afterSubmit(turn.state, turn.lang, outcome, ref);
    return NextResponse.json(after);
  }
  if (turn.kind === "answer") {
    const understanding = await understand(history, state, turn.lang);
    if (understanding) turn = runTurn(message.content, state, page, understanding);
  }
  return NextResponse.json({
    reply: turn.reply,
    chips: turn.chips,
    state: turn.state,
    ...(process.env.ASSISTANT_DEBUG === "1" && { debug: { intent: turn.intent, confidence: turn.confidence, lang: turn.lang } }),
  });
}
