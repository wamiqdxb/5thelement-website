"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

export type LocaleOption = {
  code: string;
  short: string;
  name: string;
  href: string;
};

/**
 * Header language switcher. Compact pill that opens a small menu — visible on
 * every page so visitors can switch language immediately, without scrolling
 * to the footer. Keyboard accessible, closes on Escape and outside click.
 */
export function LanguageSwitcher({
  locales,
  current,
}: {
  locales: LocaleOption[];
  current: string;
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const active = locales.find((l) => l.code === current) ?? locales[0];

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const onClick = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onClick);
    };
  }, [open]);

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={`Change language — ${active.short}`}
        className="label flex items-center gap-1.5 rounded-full border border-white/25 px-3.5 py-2 text-white/80 transition-colors hover:border-white hover:text-white"
      >
        <span aria-hidden>🌐</span>
        {active.short}
        <span
          aria-hidden
          className={`text-[8px] transition-transform ${open ? "rotate-180" : ""}`}
        >
          ▼
        </span>
      </button>

      {open && (
        <ul
          role="menu"
          className="absolute right-0 top-[calc(100%+8px)] z-10 min-w-[168px] overflow-hidden rounded-xl border border-white/12 bg-navy/98 py-1.5 shadow-[0_20px_50px_rgba(8,19,39,0.45)] backdrop-blur-xl"
        >
          {locales.map((l) => (
            <li key={l.code} role="none">
              <Link
                role="menuitem"
                href={l.href}
                hrefLang={l.code}
                lang={l.code}
                onClick={() => setOpen(false)}
                className={`flex items-center justify-between gap-4 px-4 py-2.5 text-[13px] transition-colors ${
                  l.code === current
                    ? "bg-white/10 text-white"
                    : "text-white/65 hover:bg-white/5 hover:text-white"
                }`}
              >
                <span>{l.name}</span>
                <span className="label text-white/40">{l.short}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
