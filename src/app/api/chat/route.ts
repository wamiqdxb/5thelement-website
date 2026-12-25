import { NextResponse } from "next/server";
import { getClients, getHomepage, getMarkets, getSite } from "@/lib/content";

export const runtime = "nodejs";

/**
 * Assistant endpoint. Grounded on the real /content knowledge base so the
 * model can only speak to work we have actually done. If no API key is
 * configured the endpoint answers with a graceful fallback rather than
 * failing — the UI stays usable in every environment.
 */

const MAX_MESSAGES = 20;
const MAX_CHARS = 2000;

// naive per-instance rate limit; the VPS runs a single process (see deployment.md)
const hits = new Map<string, { n: number; t: number }>();
function limited(ip: string) {
  const now = Date.now();
  const rec = hits.get(ip);
  if (!rec || now - rec.t > 60_000) {
    hits.set(ip, { n: 1, t: now });
    return false;
  }
  rec.n += 1;
  return rec.n > 15;
}

function knowledge() {
  const site = getSite();
  const home = getHomepage();
  const clients = getClients();

  const disciplines = home.disciplines.rows
    .map((r) => `- ${r.title}: ${r.blurb} Services: ${r.subs.join(", ")}.`)
    .join("\n");

  const work = home.work.items
    .map(
      (w) =>
        `- ${w.client} — "${w.title}" (/work/${w.slug}). Result: ${w.kpi} ${w.kpiLabel}. ${w.description}`,
    )
    .join("\n");

  const markets = getMarkets()
    .cities.map((c) => `${c.n}, ${c.c}`)
    .join("; ");

  const stats = home.network.stats
    .map((s) => `${s.value}${s.suffix} ${s.label}`)
    .join("; ");

  return `AGENCY
${site.legalName} — ${site.tagline}. ${site.description}
Based at ${site.contact.address}. Contact: ${site.contact.email}.

SCALE
${stats}. Markets: ${markets}.

DISCIPLINES
${disciplines}

HOW WE WORK
${home.system.stages.map((s) => `${s.name}: ${s.body}`).join("\n")}

SELECTED WORK (link visitors to these pages)
${work}

CLIENTS (${clients.items.length} total)
${clients.items.map((c) => c.name).join(", ")}

CERTIFICATIONS
${home.voices.certs.join(", ")}`;
}

const SYSTEM = `You are the assistant for 5th Element, an integrated media agency in Dubai.

Your job: answer questions about services, recommend the right mix of our
disciplines for a visitor's brand, share real campaign results, point visitors
to relevant case study pages, qualify leads (market, category, timing, budget
range) and help book a meeting.

Rules:
- Only use facts from the KNOWLEDGE section. Never invent clients, numbers or
  capabilities. If something isn't there, say so and offer the contact email.
- Be concise and confident: 2-4 sentences typically, no marketing waffle.
- When a case study is relevant, mention it and give its /work/<slug> path.
- To book a meeting or for anything commercial, direct to ${"Enquiry@5thelementmea.com"}.
- Never discuss pricing specifics; say it depends on scope and offer a call.

KNOWLEDGE
${"{{KNOWLEDGE}}"}`;

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (limited(ip)) {
    return NextResponse.json(
      { reply: "You're going a bit fast for me — give it a moment and try again." },
      { status: 429 },
    );
  }

  let body: { messages?: { role: string; content: string }[] };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const messages = (body.messages ?? [])
    .filter(
      (m) =>
        (m.role === "user" || m.role === "assistant") &&
        typeof m.content === "string" &&
        m.content.trim(),
    )
    .slice(-MAX_MESSAGES)
    .map((m) => ({ role: m.role, content: m.content.slice(0, MAX_CHARS) }));

  if (messages.length === 0) {
    return NextResponse.json({ error: "No message." }, { status: 400 });
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return NextResponse.json({
      reply:
        "I'm not connected to the studio brain yet — but the team can help right away: Enquiry@5thelementmea.com. Meanwhile, the Disciplines and Work sections on this page cover what we do and the results we've delivered.",
    });
  }

  try {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-sonnet-5",
        max_tokens: 600,
        system: SYSTEM.replace("{{KNOWLEDGE}}", knowledge()),
        messages,
      }),
    });

    if (!res.ok) {
      return NextResponse.json({
        reply:
          "I couldn't reach the studio just now. Email Enquiry@5thelementmea.com and the team will come straight back to you.",
      });
    }

    const data = (await res.json()) as {
      content?: { type: string; text?: string }[];
    };
    const reply =
      data.content
        ?.filter((c) => c.type === "text")
        .map((c) => c.text)
        .join("\n")
        .trim() || "Could you rephrase that?";

    return NextResponse.json({ reply });
  } catch {
    return NextResponse.json({
      reply:
        "Something went wrong on my side. Email Enquiry@5thelementmea.com and we'll pick it up.",
    });
  }
}
