import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { readFileSync } from "node:fs";
import path from "node:path";
import { z } from "zod";
import { getConfig, getIntents, getLexicon } from "./content";
import { knowledge } from "./facts";
import { checkAnswer, isKnownIntent } from "./guard";
import type { ChatMessage, Lang, State, Understanding } from "./types";

/**
 * Language-model adapter: the only file that knows the vendor. It returns an
 * Understanding, or null for any failure at all (no key, timeout, refusal,
 * malformed output, failed fact check), and the caller falls back to the local
 * engine without the visitor noticing.
 */
const nullable = z.string().nullable();
const OutputSchema = z.object({
  intent: z.string(),
  can_answer: z.boolean(),
  answer: z.string(),
  lead: z.object({
    services: z.array(z.string()),
    objective: nullable,
    market: nullable,
    sector: nullable,
    timeline: nullable,
    budget: nullable,
    name: nullable,
    company: nullable,
  }),
});

const LANG_NAMES: Record<Lang, string> = { en: "English", ar: "Arabic", zh: "Simplified Chinese", ru: "Russian", es: "Spanish" };

let system: string | null = null;
function systemPrompt(): string {
  system ??= readFileSync(path.join(process.cwd(), "content", "assistant", "prompt.md"), "utf8")
    .replace("{{INTENTS}}", getIntents().map((i) => `- ${i.id}: ${i.description}`).join("\n"))
    .replace("{{SERVICES}}", Object.keys(getLexicon().services).join(", "))
    .replace("{{OBJECTIVES}}", Object.keys(getLexicon().objectives).join(", "))
    .replace("{{SECTORS}}", Object.keys(getLexicon().sectors).join(", "))
    .replace("{{KNOWLEDGE}}", knowledge());
  return system;
}

let client: Anthropic | null = null;

export const modelEnabled = () => Boolean(process.env.ANTHROPIC_API_KEY);

export async function understand(history: ChatMessage[], state: State, lang: Lang): Promise<Understanding | null> {
  if (!modelEnabled()) return null;
  const cfg = getConfig();
  try {
    client ??= new Anthropic({ timeout: cfg.modelTimeoutMs, maxRetries: 0 });
    const { email, phone, ...known } = state.lead;
    // contact details never need to reach the model: it only learns whether they are held
    const context = JSON.stringify({ reply_language: LANG_NAMES[lang], known, has_email: Boolean(email), has_phone: Boolean(phone), question_pending: state.asked });
    const messages = redact(history);
    const last = messages.pop()!;
    messages.push({ role: "user", content: `<conversation_state>${context}</conversation_state>\n<visitor_message>${last.content}</visitor_message>` });
    const res = await client.messages.parse({
      model: process.env.ASSISTANT_MODEL || cfg.model,
      max_tokens: 4000,
      system: [{ type: "text", text: systemPrompt(), cache_control: { type: "ephemeral" } }],
      messages,
      output_config: { effort: cfg.effort, format: zodOutputFormat(OutputSchema) },
    });
    const out = res.parsed_output;
    if (res.stop_reason !== "end_turn" || !out || !isKnownIntent(out.intent)) {
      console.warn("[assistant] model output unusable", { stop: res.stop_reason, intent: out?.intent });
      return null;
    }
    const lex = getLexicon();
    const problem = out.can_answer ? (out.answer.trim() ? checkAnswer(out.answer, history) : "empty") : null;
    if (problem) {
      console.warn("[assistant] model answer rejected", { problem, intent: out.intent });
      return null;
    }
    const opt = (v: string | null, max: number) => v?.trim().slice(0, max) || undefined;
    return {
      intent: out.intent,
      canAnswer: out.can_answer,
      answer: out.answer.trim(),
      lead: {
        services: out.lead.services.filter((s) => s in lex.services),
        objective: opt(out.lead.objective, 300),
        market: opt(out.lead.market, 200),
        sector: out.lead.sector && out.lead.sector in lex.sectors ? out.lead.sector : undefined,
        timeline: opt(out.lead.timeline, 200),
        budget: opt(out.lead.budget, 200),
        name: opt(out.lead.name, 120),
        company: opt(out.lead.company, 160),
      },
    };
  } catch (err) {
    const detail = err instanceof Anthropic.APIError ? { status: err.status, type: err.name } : { type: (err as Error).name };
    console.warn("[assistant] model unavailable, using local engine", detail);
    return null;
  }
}

function redact(history: ChatMessage[]): ChatMessage[] {
  const from = history.findIndex((m) => m.role === "user");
  return history.slice(from).map((m) => ({
    role: m.role,
    content: m.content
      .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, (e) => (/5thelementmea\.com$/i.test(e) ? e : "[email given]"))
      .replace(/(?:\+|00)\d[\d\s().-]{6,17}\d/g, "[phone given]"),
  }));
}
