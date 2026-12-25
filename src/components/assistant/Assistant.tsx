"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

// The page language never changes after hydration, so there is nothing to
// subscribe to — this just reads it without a state-in-effect round trip.
// Scoped to <body> so the locale wrapper wins over <html lang="en">.
const noopSubscribe = () => () => {};
const readLang = () =>
  document.body.querySelector("[lang]")?.getAttribute("lang")?.split("-")[0] ??
  document.documentElement.lang.split("-")[0] ??
  "en";
const serverLang = () => "en";

type Msg = { role: "user" | "assistant"; content: string };

export type AssistantLabels = {
  button: string;
  title: string;
  intro: string;
  placeholder: string;
  send: string;
  suggestions: string[];
};

/**
 * The 5th Element AI assistant. Present on every page (mounted in the root
 * layout), so it appears on the homepage, all language landing pages and all
 * case study pages.
 *
 * The launcher is deliberately unambiguous: a speech bubble with an AI
 * sparkle, the words "Ask AI", and a live status dot. Copy is localised by
 * reading the nearest lang attribute, so /ar, /zh, /ru and /es get their own
 * strings without the layout needing to know the route.
 */
export function Assistant({
  labels,
}: {
  labels: Record<string, AssistantLabels>;
}) {
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const logRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // locale pages wrap their content in [lang]; pick the matching copy
  const detected = useSyncExternalStore(noopSubscribe, readLang, serverLang);
  const lang = labels[detected] ? detected : "en";
  const t = labels[lang];
  const dir = lang === "ar" ? "rtl" : "ltr";

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    inputRef.current?.focus();
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => {
    logRef.current?.scrollTo({
      top: logRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [msgs, busy]);

  const send = async (text: string) => {
    const q = text.trim();
    if (!q || busy) return;
    const next: Msg[] = [...msgs, { role: "user", content: q }];
    setMsgs(next);
    setInput("");
    setBusy(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: next, lang }),
      });
      const data = (await res.json()) as { reply?: string; error?: string };
      setMsgs([
        ...next,
        {
          role: "assistant",
          content:
            data.reply ??
            data.error ??
            "Sorry, I couldn't reach the studio just now. Email Enquiry@5thelementmea.com and the team will pick it up.",
        },
      ]);
    } catch {
      setMsgs([
        ...next,
        {
          role: "assistant",
          content:
            "I'm offline for a moment. Email Enquiry@5thelementmea.com and we'll come straight back to you.",
        },
      ]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      {/* ── launcher: obviously a chatbot ── */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="assistant-panel"
        aria-label={t.button}
        data-magnetic=""
        lang={lang}
        dir={dir}
        className="group fixed bottom-5 right-5 z-[260] flex items-center gap-2.5 rounded-full bg-navy py-3 pl-3.5 pr-4 shadow-[0_16px_44px_rgba(8,19,39,0.45)] ring-1 ring-white/10 transition-transform hover:scale-[1.03] md:bottom-8 md:right-8"
      >
        {/* aether glow */}
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-full bg-[radial-gradient(circle_at_25%_25%,rgba(230,132,0,0.55),rgba(1,148,218,0.25)_55%,transparent_75%)] opacity-70 transition-opacity group-hover:opacity-100"
        />

        {/* chat bubble + AI sparkle */}
        <span className="relative flex h-8 w-8 items-center justify-center rounded-full bg-white/10">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden
            className="h-[18px] w-[18px] text-white"
          >
            {/* speech bubble */}
            <path d="M21 11.5a8.4 8.4 0 0 1-8.5 8.3 9 9 0 0 1-3.8-.8L3 21l1.9-4.9A8.2 8.2 0 0 1 4 11.5 8.4 8.4 0 0 1 12.5 3 8.4 8.4 0 0 1 21 11.5Z" />
          </svg>
          {/* AI sparkle */}
          <svg
            viewBox="0 0 24 24"
            aria-hidden
            className="absolute -right-0.5 -top-0.5 h-3 w-3 text-copper"
          >
            <path
              fill="currentColor"
              d="M12 2l1.6 5.2L19 9l-5.4 1.8L12 16l-1.6-5.2L5 9l5.4-1.8L12 2z"
            />
          </svg>
        </span>

        <span className="relative flex flex-col items-start pr-1">
          <span className="font-sans text-[13px] font-semibold leading-none text-white">
            {t.button}
          </span>
          <span className="mt-1 flex items-center gap-1.5">
            <span
              aria-hidden
              className="h-1.5 w-1.5 rounded-full bg-[#4ade80] shadow-[0_0_6px_#4ade80]"
            />
            <span
              aria-hidden
              className="font-mono text-[9px] uppercase tracking-[0.12em] text-white/55"
            >
              online
            </span>
          </span>
        </span>
      </button>

      {/* ── panel ── */}
      <div
        id="assistant-panel"
        role="dialog"
        aria-label={t.title}
        hidden={!open}
        lang={lang}
        dir={dir}
        className="fixed bottom-24 right-5 z-[255] flex max-h-[70vh] w-[calc(100vw-2.5rem)] max-w-sm flex-col overflow-hidden rounded-2xl border border-line bg-ivory shadow-[0_28px_80px_rgba(8,19,39,0.3)] md:bottom-28 md:right-8"
      >
        <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-navy">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden
                className="h-4 w-4 text-white"
              >
                <path d="M21 11.5a8.4 8.4 0 0 1-8.5 8.3 9 9 0 0 1-3.8-.8L3 21l1.9-4.9A8.2 8.2 0 0 1 4 11.5 8.4 8.4 0 0 1 12.5 3 8.4 8.4 0 0 1 21 11.5Z" />
              </svg>
            </span>
            <div>
              <p className="display text-[15px] leading-tight text-ink">{t.title}</p>
              <p className="font-mono text-[9px] uppercase tracking-[0.12em] text-mute">
                AI assistant
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close"
            className="text-mute transition-colors hover:text-ink"
          >
            ✕
          </button>
        </div>

        <div ref={logRef} className="flex-1 overflow-y-auto px-5 py-4">
          {msgs.length === 0 ? (
            <div>
              <p className="text-[14px] leading-relaxed text-mute">{t.intro}</p>
              <ul className="mt-4 flex flex-col gap-2">
                {t.suggestions.map((s) => (
                  <li key={s}>
                    <button
                      type="button"
                      onClick={() => send(s)}
                      className="w-full rounded-lg border border-line bg-white px-3.5 py-2.5 text-start text-[13px] text-ink transition-colors hover:border-blue hover:text-blue"
                    >
                      {s}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <ul className="flex flex-col gap-4">
              {msgs.map((m, i) => (
                <li key={i} className={m.role === "user" ? "flex justify-end" : "flex"}>
                  <p
                    className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-[13.5px] leading-relaxed ${
                      m.role === "user"
                        ? "bg-navy text-white"
                        : "bg-white text-ink ring-1 ring-line"
                    }`}
                  >
                    {m.content}
                  </p>
                </li>
              ))}
              {busy && (
                <li className="flex">
                  <p className="rounded-2xl bg-white px-4 py-2.5 text-[13.5px] text-mute ring-1 ring-line">
                    <span className="inline-flex gap-1">
                      <span className="animate-pulse">●</span>
                      <span className="animate-pulse [animation-delay:150ms]">●</span>
                      <span className="animate-pulse [animation-delay:300ms]">●</span>
                    </span>
                  </p>
                </li>
              )}
            </ul>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            send(input);
          }}
          className="flex items-center gap-2 border-t border-line px-4 py-3"
        >
          <label htmlFor="assistant-input" className="sr-only">
            {t.placeholder}
          </label>
          <input
            id="assistant-input"
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={t.placeholder}
            className="flex-1 bg-transparent py-2 text-[13.5px] text-ink outline-none placeholder:text-mute/70"
          />
          <button
            type="submit"
            disabled={busy || !input.trim()}
            className="rounded-full bg-navy px-4 py-2 text-[12px] font-semibold text-white transition-colors hover:bg-copper disabled:opacity-40"
          >
            {t.send}
          </button>
        </form>
      </div>
    </>
  );
}
