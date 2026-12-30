import "server-only";
import { randomBytes } from "node:crypto";
import { appendFile, mkdir } from "node:fs/promises";
import path from "node:path";
import nodemailer from "nodemailer";
import { getConfig } from "./content";
import { summary } from "./engine";
import type { ChatMessage, Lang, Lead, State } from "./types";

/**
 * Delivers a confirmed enquiry: a durable record on disk, then an email to the
 * team. The outcome is reported truthfully so the visitor is never told that
 * something reached the team when it did not.
 */
export type Outcome = "delivered" | "saved" | "failed";

const FREE_MAIL = /@(gmail|yahoo|hotmail|outlook|live|icloud|aol|proton|protonmail|qq|163|mail)\./i;

export function scoreLead(lead: Lead): { score: number; band: "hot" | "warm" | "nurture"; reasons: string[] } {
  const reasons: string[] = [];
  let score = 0;
  const add = (points: number, why: string) => {
    score += points;
    reasons.push(`${why} (+${points})`);
  };
  if (lead.budget && /\d/.test(lead.budget)) add(25, "budget indicated");
  if (lead.timeline && !/explor|no rush|not decided|flexible|استكشاف|了解|изучаю/i.test(lead.timeline)) add(20, "timing given");
  if (lead.services?.length) add(10, "service identified");
  if (lead.objective) add(10, "objective stated");
  if (lead.market) add(5, "market stated");
  if (lead.company) add(10, "company given");
  if (lead.email && !FREE_MAIL.test(lead.email)) add(10, "company email address");
  if (lead.phone) add(10, "phone given");
  const { hot, warm } = getConfig().leadScore;
  return { score, band: score >= hot ? "hot" : score >= warm ? "warm" : "nurture", reasons };
}

export const newRef = () => `5E-${randomBytes(3).toString("hex").toUpperCase()}`;
const oneLine = (s: string) => s.replace(/[\r\n\t]+/g, " ").slice(0, 120);

export async function deliver(ref: string, state: State, history: ChatMessage[], lang: Lang, page: string): Promise<Outcome> {
  const lead = state.lead;
  const rating = scoreLead(lead);
  const record = {
    ref,
    receivedAt: new Date().toISOString(),
    consent: true,
    journey: state.journey,
    lang,
    page,
    ...rating,
    lead,
    transcript: history.slice(-30),
  };

  let saved = false;
  const dir = process.env.ASSISTANT_LEADS_DIR;
  if (dir) {
    try {
      await mkdir(path.resolve(dir), { recursive: true });
      await appendFile(path.join(path.resolve(dir), "leads.jsonl"), JSON.stringify(record) + "\n", { encoding: "utf8", mode: 0o600 });
      saved = true;
    } catch (err) {
      console.error("[assistant] could not store lead", { ref, error: (err as Error).message });
    }
  } else {
    console.error("[assistant] ASSISTANT_LEADS_DIR is not set, so leads are not stored on this server");
  }

  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, CONTACT_TO_EMAIL } = process.env;
  if (SMTP_HOST && SMTP_USER && SMTP_PASS && CONTACT_TO_EMAIL) {
    try {
      const port = Number(SMTP_PORT || 465);
      const mail = nodemailer.createTransport({
        host: SMTP_HOST,
        port,
        secure: port === 465,
        auth: { user: SMTP_USER, pass: SMTP_PASS },
        connectionTimeout: 10_000,
        greetingTimeout: 10_000,
        socketTimeout: 15_000,
      });
      await mail.sendMail({
        from: { name: "5th Element website assistant", address: SMTP_USER },
        to: CONTACT_TO_EMAIL,
        replyTo: lead.email,
        subject: oneLine(`[${rating.band.toUpperCase()}] ${ref} ${lead.company ?? lead.name ?? "Website enquiry"}`),
        text: [
          `New enquiry from the website assistant`,
          `Reference: ${ref}`,
          `Type: ${state.journey ?? "general"}   Rating: ${rating.band} (${rating.score}/100)   Language: ${lang}`,
          "",
          summary(lead, "en"),
          lead.sector ? `• Sector: ${lead.sector}` : "",
          "",
          `Rating based on: ${rating.reasons.join(", ") || "contact details only"}`,
          `Page: ${page}`,
          "",
          "Conversation (visitor text is unverified)",
          ...record.transcript.map((m) => `${m.role === "user" ? "Visitor" : "Assistant"}: ${m.content}`),
        ].join("\n"),
      });
      return "delivered";
    } catch (err) {
      console.error("[assistant] could not email lead", { ref, error: (err as Error).message });
    }
  } else {
    console.error("[assistant] SMTP is not configured, so leads are not emailed");
  }
  return saved ? "saved" : "failed";
}
