import { z } from "zod";

export const LANGS = ["en", "ar", "zh", "ru", "es"] as const;
export type Lang = (typeof LANGS)[number];

export const FIELDS = [
  "services",
  "objective",
  "market",
  "timeline",
  "budget",
  "name",
  "company",
  "email",
  "phone",
] as const;
export type Field = (typeof FIELDS)[number];

const text = (max: number) => z.string().trim().max(max).optional();

export const LeadSchema = z.object({
  services: z.array(z.string().max(40)).max(12).optional(),
  objective: text(300),
  market: text(200),
  sector: text(60),
  timeline: text(200),
  budget: text(200),
  name: text(120),
  company: text(160),
  email: text(200),
  phone: text(40),
});
export type Lead = z.infer<typeof LeadSchema>;

/**
 * Conversation state. The browser holds it and echoes it back each turn, so
 * the server stays stateless and a restart never loses a conversation. It is
 * re-validated on every request; a visitor who edits it only affects the
 * enquiry they would be sending anyway.
 */
export const StateSchema = z.object({
  v: z.literal(1),
  stage: z.enum(["browse", "qualify", "confirm", "submitted"]),
  journey: z.enum(["project", "meeting", "callback", "human", "partnership"]).nullable(),
  asked: z.enum([...FIELDS, "offer", "confirm", "edit"]).nullable(),
  skipped: z.array(z.enum(FIELDS)).max(FIELDS.length),
  lead: LeadSchema,
  lastIntent: z.string().max(40).nullable(),
  misses: z.number().int().min(0).max(1000),
  turns: z.number().int().min(0).max(1000),
  escalated: z.boolean(),
  ref: z.string().max(20).nullable(),
});
export type State = z.infer<typeof StateSchema>;

export const newState = (): State => ({
  v: 1,
  stage: "browse",
  journey: null,
  asked: null,
  skipped: [],
  lead: {},
  lastIntent: null,
  misses: 0,
  turns: 0,
  escalated: false,
  ref: null,
});

export type ChatMessage = { role: "user" | "assistant"; content: string };

/** What the language model contributes. Absent when running on the local engine. */
export type Understanding = {
  intent: string;
  canAnswer: boolean;
  answer: string;
  lead: Lead;
};

export type TurnResult = {
  reply: string;
  chips: string[];
  state: State;
  lang: Lang;
  intent: string;
  confidence: number;
  /** "answer" turns may be reworded by the model; "flow" turns never are. */
  kind: "answer" | "flow";
  submit: boolean;
};
