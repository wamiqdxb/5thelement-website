import "server-only";
import { classify } from "./classifier";
import { getConfig, getIntents, getLexicon, getReplies } from "./content";
import { answerTo, extract } from "./entities";
import { findClient, findPlaces, namesUnknownBrand, proof, sectorInfo, variables } from "./facts";
import { anyPhrase, detectLang, looksLikeQuestion, normalise } from "./text";
import type { Field, Lang, Lead, State, TurnResult, Understanding } from "./types";

/**
 * Conversation manager. Decides, for one visitor message, what to answer, what
 * to ask next and when an enquiry is ready. It is deterministic: the language
 * model may supply a better reading of the message and better wording, but it
 * cannot skip consent, send an enquiry or claim that one was sent.
 */

const OBJECTIVE_KEYS = ["leads", "installs", "footfall", "awareness", "sales", "launch"];

function fill(template: string, lang: Lang, extra: Record<string, string> = {}): string {
  const vars: Record<string, string> = { ...variables(lang), escalate: getReplies(lang).escalate, ...extra };
  return template
    .replace(/\{proof:([a-z]+)\}/g, (_, k: string) => proof(k, lang))
    .replace(/\{([a-zA-Z]+)\}/g, (m, k: string) => vars[k] ?? m)
    .replace(/\n{2,}/g, "\n")
    .trim();
}

const isOnly = (norm: string, list: string[]) => list.some((p) => normalise(p).replace(/ /g, "") === norm.replace(/ /g, ""));

function merge(lead: Lead, add: Partial<Lead>): Lead {
  const out: Lead = { ...lead };
  for (const [k, v] of Object.entries(add) as [keyof Lead, unknown][]) {
    if (v === undefined || v === null || v === "" || (Array.isArray(v) && !v.length)) continue;
    if (k === "services") out.services = [...new Set([...(lead.services ?? []), ...(v as string[])])].slice(0, 12);
    else (out as Record<string, unknown>)[k] = v;
  }
  return out;
}

function nextField(state: State): Field | null {
  if (!state.journey) return null;
  const order = getConfig().journeys[state.journey];
  return order.find((f) => {
    if (state.skipped.includes(f)) return false;
    const v = state.lead[f];
    return Array.isArray(v) ? !v.length : !v;
  }) ?? null;
}

export function summary(lead: Lead, lang: Lang): string {
  const r = getReplies(lang);
  const show: (keyof Lead)[] = ["name", "company", "email", "phone", "services", "objective", "market", "timeline", "budget"];
  return show
    .filter((k) => (Array.isArray(lead[k]) ? (lead[k] as string[]).length : lead[k]))
    .map((k) => {
      const v = lead[k];
      const text = Array.isArray(v)
        ? v.map((s) => r.serviceNames[s] ?? s).join(", ")
        : k === "objective"
          ? (r.objectiveNames[v as string] ?? v)
          : v;
      return `• ${r.summary.labels[k]}: ${text}`;
    })
    .join("\n");
}

type Answer = { text: string; missed: boolean; handled?: boolean };

/** The factual part of a reply, chosen by intent and then narrowed by what was mentioned. */
function answerFor(intent: string, message: string, found: Lead, known: Lead, lang: Lang): Answer {
  const r = getReplies(lang);
  const say = (key: string, extra?: Record<string, string>): Answer => ({
    text: fill(r.answers[key], lang, extra),
    missed: r.answers[key].includes("{escalate}") && ["client_unknown", "market_no", "case_sector_none", "fallback"].includes(key),
  });

  if (intent === "markets") {
    const asked = findPlaces(message, lang);
    if (asked.length) {
      const no = asked.filter((p) => !p.covered);
      return no.length
        ? say("market_no", { place: no.map((p) => p.label).join(", ") })
        : say("market_yes", { place: asked.map((p) => p.label).join(", ") });
    }
  }
  if (intent === "client_check" || intent === "case_studies" || intent === "clients_list") {
    const client = findClient(message, lang);
    if (client) return say(client.lines ? "client_known_case" : "client_known", { client: client.name, clientProof: client.lines });
    if ((intent === "client_check" && !found.sector) || namesUnknownBrand(message)) return say("client_unknown");
  }
  // advice uses a sector mentioned earlier; other answers only one named now
  const sector = found.sector ?? (intent === "recommendation" ? known.sector : undefined);
  if (["case_studies", "client_check", "recommendation", "clients_list"].includes(intent) && sector) {
    const s = sectorInfo(sector, lang);
    if (intent === "recommendation") return s.proof ? say("recommendation_sector", { sectorProof: s.proof }) : say("recommendation");
    if (s.proof) return say("case_sector", { sectorProof: s.proof });
    if (s.clients) return say("case_sector_roster", { sectorClients: s.clients });
    return say("case_sector_none");
  }
  return say(r.answers[intent] ? intent : "fallback");
}

export function runTurn(
  message: string,
  previous: State,
  pageLang: string,
  understanding?: Understanding,
): TurnResult {
  const cfg = getConfig();
  const lex = getLexicon();
  const lang = detectLang(message, pageLang);
  const r = getReplies(lang);
  const norm = normalise(message);
  const state: State = { ...previous, lead: { ...previous.lead }, skipped: [...previous.skipped], turns: Math.min(previous.turns + 1, 1000) };
  const asked = state.asked;
  const askedField = asked && !["offer", "confirm", "edit"].includes(asked) ? (asked as Field) : null;

  const ranked = classify(message);
  let intent = ranked[0]?.intent ?? "fallback";
  let confidence = ranked[0]?.score ?? 0;
  const found = extract(message, askedField, lang);
  const yes = isOnly(norm, lex.yes);
  const no = isOnly(norm, lex.no);
  const skip = isOnly(norm, lex.skip) || (askedField !== null && message.length < 60 && anyPhrase(norm, lex.skip.filter((s) => s.length > 6)));
  const question = looksLikeQuestion(message, norm);

  if (understanding) {
    intent = understanding.canAnswer ? understanding.intent : "fallback";
    confidence = understanding.canAnswer ? 0.95 : 0;
  } else if (confidence < cfg.confidenceThreshold) {
    // context: a follow-up that names only a sector or service continues the last topic
    const brief = norm.split(" ").length <= 5;
    if (found.sector && !question && brief) intent = "case_studies";
    else if (found.services?.length) intent = getIntents().find((i) => i.service === found.services![0])?.id ?? "services_overview";
    else if (found.sector && brief) intent = "case_studies";
    else if (question && found.market) intent = "markets";
    else intent = "fallback";
  }

  // someone who sends several details at once is sharing a brief, whatever words it contains
  const details = [found.objective, found.market, found.timeline, found.budget, found.company, found.email].filter(Boolean).length;
  if (!askedField && state.stage === "browse" && !question && details >= 3 && (found.email || details >= 4) && !["complaint", "existing_client", "careers", "press", "supplier", "partnership"].includes(intent)) {
    intent = "start_campaign";
    confidence = 0.9;
  }

  const done = (kind: "answer" | "flow", parts: (string | false | undefined)[], chips: string[], submit = false): TurnResult => {
    state.lastIntent = intent;
    return { reply: parts.filter(Boolean).join("\n\n"), chips, state, lang, intent, confidence, kind, submit };
  };
  const askNext = (): { text: string; chips: string[] } => {
    const f = nextField(state);
    if (!f) {
      const missing = cfg.requiredToSubmit.find((x) => !state.lead[x]);
      if (missing) {
        state.skipped = state.skipped.filter((x) => x !== missing);
        state.asked = missing;
        return { text: r.ask[missing], chips: [] };
      }
      state.stage = "confirm";
      state.asked = "confirm";
      return { text: `${r.summary.heading}\n${summary(state.lead, lang)}\n\n${r.summary.consent}`, chips: r.chips.confirm };
    }
    state.stage = "qualify";
    state.asked = f;
    const key = f === "phone" && state.journey === "callback" ? "phone_required" : f;
    return { text: r.ask[key], chips: r.chips[f] ?? [] };
  };
  // the summary opens with its own thanks
  const ack = () => (state.stage === "confirm" ? undefined : r.ack[state.turns % r.ack.length]);

  /* ── consent step ── */
  if (state.stage === "confirm" && (asked === "confirm" || asked === "edit")) {
    if (asked === "confirm" && yes) {
      intent = "confirm_yes";
      state.asked = null;
      return done("flow", [], [], true);
    }
    if (no) {
      intent = "confirm_no";
      state.stage = "browse";
      state.asked = null;
      state.journey = null;
      return done("flow", [fill(r.declined, lang)], r.chips.start);
    }
    const contactEdit: Partial<Lead> = { ...found };
    const target = editTarget(norm);
    if (target && !contactEdit[target]) {
      state.asked = target;
      state.stage = "qualify";
      state.lead = { ...state.lead, [target]: undefined };
      intent = "edit";
      const next = askNext();
      return done("flow", [next.text], next.chips);
    }
    if (Object.keys(contactEdit).length && !question) {
      if (contactEdit.services) state.lead.services = undefined;
      state.lead = merge(state.lead, contactEdit);
      intent = "edit";
      const next = askNext();
      return done("flow", [ack(), next.text], next.chips);
    }
    if (anyPhrase(norm, lex.change)) {
      state.asked = "edit";
      intent = "edit";
      return done("flow", [r.ask.edit], []);
    }
    // any other message is answered below, then the consent question is repeated
  }

  /* ── "Would you like an approach?" ── */
  if (asked === "offer" && (yes || no)) {
    if (no) {
      intent = "offer_no";
      state.asked = null;
      return done("flow", [fill(r.answers.thanks, lang)], r.chips.start);
    }
    intent = "offer_yes";
    state.journey ??= "project";
    const next = askNext();
    return done("flow", [fill(r.answers.start_campaign, lang), next.text], next.chips);
  }

  /* ── reply to a question we asked ── */
  const interrupts = new Set(["human", "complaint", "careers", "existing_client", "callback", "supplier", "press", "privacy", "goodbye", "off_topic", "bot_identity"]);
  if (askedField && state.stage === "qualify") {
    const strongOther = !understanding && confidence >= 0.62 && interrupts.has(intent);
    if (no && askedField !== "phone" && askedField !== "budget" && askedField !== "company") {
      intent = "declined";
      state.stage = "browse";
      state.asked = null;
      state.journey = null;
      return done("flow", [fill(r.declined, lang)], r.chips.start);
    }
    if ((skip || no) && !strongOther) {
      intent = "skip";
      if (cfg.requiredToSubmit.includes(askedField)) {
        // a required detail cannot be skipped: explain through the declined path rather than insist
        state.stage = "browse";
        state.asked = null;
        state.journey = null;
        return done("flow", [fill(r.declined, lang)], r.chips.start);
      }
      state.skipped = [...new Set([...state.skipped, askedField])];
      state.lead = merge(state.lead, { ...found, budget: askedField === "budget" ? undefined : found.budget });
      const next = askNext();
      return done("flow", [ack(), next.text], next.chips);
    }
    if (!question && !strongOther) {
      const got = answerTo(askedField, message, found);
      if (got === "invalid") {
        intent = "invalid_detail";
        return done("flow", [r.invalid[askedField] ?? r.ask[askedField]], r.chips[askedField] ?? []);
      }
      if (got) {
        intent = `detail_${askedField}`;
        // free-text answers are not mined for a different contact name or company
        const extra: Lead = { ...found };
        if (["objective", "market", "timeline", "budget"].includes(askedField)) {
          if (askedField !== "market" && askedField !== "timeline") delete extra.company;
        }
        state.lead = merge(merge(state.lead, extra), got);
        const next = askNext();
        const objective = askedField === "objective" ? state.lead.objective : undefined;
        const insight = objective && OBJECTIVE_KEYS.includes(objective) ? fill(r.insight[objective], lang) : null;
        const hello = askedField === "name" ? r.ackName.replace("{name}", firstName(state.lead.name!)) : null;
        return done("flow", [insight ?? hello ?? ack(), next.text], next.chips);
      }
    }
  }

  /* ── ordinary turn: answer first, then at most one question ── */
  const def = getIntents().find((i) => i.id === intent);
  const known: Partial<Lead> = { ...found };
  // naming a client or a market we might cover is a question, not campaign detail
  if (question && !["commercial"].includes(def?.group ?? "")) {
    delete known.market;
    delete known.name;
    delete known.company;
  }
  if (!["commercial", "handoff"].includes(def?.group ?? "") && !["performance_media", "product_launch"].includes(intent)) delete known.objective;
  if (["escalate", "social"].includes(def?.group ?? "") || intent === "fallback") {
    delete known.services;
    delete known.timeline;
    delete known.budget;
  }
  state.lead = merge(state.lead, known);
  if (understanding) state.lead = merge(state.lead, understanding.lead);

  let answer = answerFor(intent, message, found, state.lead, lang);
  if (understanding?.canAnswer && def && !["handoff", "escalate"].includes(def.group)) {
    answer = { text: understanding.answer, missed: false };
  }
  const missed = answer.missed || intent === "fallback";
  state.misses = missed ? state.misses + 1 : 0;
  if (missed || def?.group === "handoff" || def?.group === "escalate") state.escalated = true;

  if (state.stage === "confirm") {
    state.asked = "confirm";
    return done("answer", [answer.text, r.summary.consent], r.chips.confirm);
  }
  if (state.stage === "submitted") {
    state.asked = null;
    const again = ["commercial", "handoff"].includes(def?.group ?? "") && state.ref;
    return done("answer", [again ? fill(r.alreadySent, lang, { ref: state.ref! }) : answer.text], again ? [] : [r.chips.start[1]]);
  }
  if (def?.journey) {
    // a request for a person always takes the shortest route
    if (!state.journey || def.group === "handoff" || def.journey === "callback" || def.journey === "meeting") state.journey = def.journey;
    if (state.lead.objective && !OBJECTIVE_KEYS.includes(state.lead.objective)) state.lead.objective = state.lead.objective.slice(0, 300);
    const next = askNext();
    return done("answer", [answer.text, next.text], next.chips);
  }
  if (state.stage === "qualify" && askedField && !["goodbye", "careers", "press"].includes(intent)) {
    const next = askNext();
    return done("answer", [answer.text, next.text], next.chips);
  }
  if (def?.group === "social" || ["contact", "privacy"].includes(intent)) {
    if (intent === "goodbye") state.stage = "browse";
    state.asked = null;
    return done("answer", [answer.text], intent === "goodbye" ? [] : r.chips.start);
  }
  if (missed || def?.group === "escalate") {
    // accepting the offer to be connected starts the short contact journey
    state.journey = "human";
    state.asked = "offer";
    return done("answer", [answer.text], r.chips.human);
  }
  state.asked = "offer";
  if (state.journey === "human" && state.stage === "browse") state.journey = null;
  return done("answer", [answer.text, r.ask.offer], r.chips.offer);
}

/** "Layla" from "Layla Haddad"; Chinese names are used whole. */
const firstName = (name: string) => name.replace(/^(mr|mrs|ms|dr|eng)\.?\s+/i, "").split(" ")[0] || name;

function editTarget(norm: string): Field | null {
  const map: [Field, string[]][] = [
    ["email", ["email", "بريد*", "ايميل", "邮箱", "почт*", "correo"]],
    ["phone", ["phone", "number", "هاتف", "رقم", "电话", "телефон*", "telefono"]],
    ["name", ["name", "اسم*", "姓名", "名字", "имя", "nombre"]],
    ["company", ["company", "شركه", "公司", "компани*", "empresa"]],
    ["budget", ["budget", "ميزانيه", "预算", "бюджет*", "presupuesto"]],
    ["timeline", ["timing", "timeline", "date", "توقيت", "时间", "срок*", "fecha*"]],
    ["market", ["market", "city", "country", "سوق", "市场", "рынок", "mercado"]],
    ["objective", ["objective", "goal", "هدف", "目标", "цель", "objetivo"]],
    ["services", ["service", "interest", "خدمه", "服务", "услуг*", "servicio"]],
  ];
  return map.find(([, terms]) => anyPhrase(norm, terms))?.[0] ?? null;
}

/** Reply once the route has tried to deliver a confirmed enquiry. */
export function afterSubmit(state: State, lang: Lang, outcome: "delivered" | "saved" | "failed", ref: string): { reply: string; chips: string[]; state: State } {
  const r = getReplies(lang);
  const extra = { ref, name: firstName(state.lead.name ?? ""), leadEmail: state.lead.email ?? "" };
  if (outcome === "failed") {
    return { reply: fill(r.submitFailed, lang, extra), chips: [r.chips.confirm[0]], state: { ...state, stage: "confirm", asked: "confirm" } };
  }
  return {
    reply: fill(outcome === "delivered" ? r.submitted : r.savedOnly, lang, extra),
    chips: [r.chips.start[1]],
    state: { ...state, stage: "submitted", asked: null, ref },
  };
}
