"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  LanguageSwitcher,
  type LocaleOption,
} from "@/components/layout/LanguageSwitcher";
import type { Navigation, Site } from "@/lib/schemas";

/**
 * The header transitions with the story: invisible chrome over the midnight
 * hero, then condensing into a floating midnight pill once the page dawns
 * into its light theme.
 */
export function Header({
  site,
  navigation,
  locale = "en",
  locales,
}: {
  site: Site;
  navigation: Navigation;
  locale?: string;
  locales: LocaleOption[];
}) {
  const [open, setOpen] = useState(false);
  const [condensed, setCondensed] = useState(false);
  const raf = useRef(0);

  useEffect(() => {
    const onScroll = () => {
      cancelAnimationFrame(raf.current);
      raf.current = requestAnimationFrame(() => {
        // condense well before the hero field lifts to daylight — white nav
        // type on a whitening ground would otherwise disappear mid-scroll
        setCondensed(window.scrollY > window.innerHeight * 0.32);
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf.current);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const links = navigation.header.links;
  const home = locale === "en" ? "/" : `/${locale}`;
  const pathname = usePathname();

  // the wordmark always lands the visitor at the very top of the homepage —
  // when already there, Next would ignore a same-URL navigation, so scroll
  const onHomeClick = (e: React.MouseEvent) => {
    if (pathname === home) {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  return (
    <header
      data-review-section="Header"
      className={`fixed inset-x-0 top-0 z-[200] transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] ${
        condensed ? "px-4 pt-4 md:px-8 md:pt-5" : "px-0 pt-0"
      }`}
    >
      <div
        className={`mx-auto flex w-full items-center justify-between transition-all duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          condensed
            ? "max-w-[1180px] rounded-full bg-navy/95 px-5 py-3 shadow-[0_16px_50px_rgba(8,19,39,0.28)] backdrop-blur-xl md:px-7"
            : "max-w-[1600px] bg-transparent px-5 py-6 md:px-12"
        }`}
      >
        <Link
          href={home}
          onClick={onHomeClick}
          className="text-white"
          data-magnetic=""
        >
          <span className="display text-[22px] leading-none tracking-[-0.01em] md:text-[26px]">
            {site.name}
          </span>
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-8 md:flex">
          {links.map((link) => (
            <a
              key={link.label}
              href={link.href}
              className="group label relative text-white/70 transition-colors hover:text-white"
            >
              {link.label}
              <span
                aria-hidden
                className="absolute -bottom-1.5 left-0 right-0 h-px origin-left rtl:origin-right scale-x-0 bg-copper transition-transform duration-300 group-hover:scale-x-100"
              />
            </a>
          ))}
          <LanguageSwitcher locales={locales} current={locale} />
        </nav>

        {/* mobile: switcher stays visible next to the menu button */}
        <div className="flex items-center gap-2 md:hidden">
          <LanguageSwitcher locales={locales} current={locale} />
          <button
            type="button"
            className="flex h-9 w-9 flex-col items-center justify-center gap-1.5"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((v) => !v)}
          >
            <span
              aria-hidden
              className={`h-px w-5 bg-white transition-transform ${open ? "translate-y-[3px] rotate-45" : ""}`}
            />
            <span
              aria-hidden
              className={`h-px w-5 bg-white transition-transform ${open ? "-translate-y-[3px] -rotate-45" : ""}`}
            />
          </button>
        </div>
      </div>

      <div
        id="mobile-menu"
        hidden={!open}
        className="mx-4 mt-2 overflow-hidden rounded-3xl bg-navy/97 backdrop-blur-xl md:hidden"
      >
        <nav aria-label="Main" className="flex flex-col p-5">
          {links.map((link) => (
            <a
              key={link.label}
              href={link.href}
              onClick={() => setOpen(false)}
              className="label border-b border-white/10 py-4 text-white/80 transition-colors hover:text-white"
            >
              {link.label}
            </a>
          ))}
        </nav>
      </div>
    </header>
  );
}
