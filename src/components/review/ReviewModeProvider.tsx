"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ACTIVE_FLAG_COOKIE } from "@/lib/review/auth";
import { ReviewCommentPanel, type ReviewTarget } from "./ReviewCommentPanel";

const REVIEWABLE_TAGS = new Set([
  "H1", "H2", "H3", "H4", "H5", "H6",
  "P", "IMG", "VIDEO", "BUTTON", "A", "LI", "BLOCKQUOTE",
]);
const REVIEWABLE_SELECTOR = [...REVIEWABLE_TAGS].map((t) => t.toLowerCase()).join(",");
const TYPE_LABEL: Record<string, string> = {
  H1: "Heading", H2: "Heading", H3: "Heading", H4: "Heading", H5: "Heading", H6: "Heading",
  P: "Paragraph", IMG: "Image", VIDEO: "Video", BUTTON: "Button", A: "Link",
  LI: "List item", BLOCKQUOTE: "Quote",
};
const PAGE_LABEL: Record<string, string> = { "/": "Homepage" };
const MODE_KEY = "review_mode_on";

type Rect = { x: number; y: number; width: number; height: number };
type Pin = { id: string; x: number; y: number };

function hasActiveFlag(): boolean {
  return document.cookie.split("; ").some((c) => c === `${ACTIVE_FLAG_COOKIE}=1`);
}
const noopSubscribe = () => () => {};
const serverSnapshot = () => false;

/**
 * Nearest reviewable element under the cursor: the exact tag if it's one of
 * REVIEWABLE_TAGS, else the first reviewable ancestor, else the enclosing
 * `[data-review-section]` root so a click in empty space still logs feedback
 * against the right part of the page.
 *
 * `elementFromPoint` respects `pointer-events: none` — and this site layers
 * decorative canvases/overlays under `pointer-events-none` text throughout
 * (the hero headline over the AetherField canvas, ghost numerals in the
 * work reel, etc.), so hit-testing alone often reports the decorative layer
 * instead of the real heading/paragraph sitting visually on top of it. When
 * that happens, fall back to geometry: scan the reviewable elements inside
 * the same section and pick the one whose rect actually contains the point.
 */
function findReviewable(start: Element, x: number, y: number): Element | null {
  if (start.closest("[data-review-ui]")) return null;
  const sectionRoot = start.closest("[data-review-section]");

  let node: Element | null = start;
  while (node && node !== document.body) {
    if (REVIEWABLE_TAGS.has(node.tagName)) return node;
    if (node === sectionRoot) break;
    node = node.parentElement;
  }

  if (sectionRoot) {
    for (const el of sectionRoot.querySelectorAll(REVIEWABLE_SELECTOR)) {
      const r = el.getBoundingClientRect();
      if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) {
        return el;
      }
    }
  }
  return sectionRoot;
}

function describe(el: Element, pathname: string): ReviewTarget {
  const section = el.closest("[data-review-section]")?.getAttribute("data-review-section") ?? "Unknown section";
  const text =
    el.getAttribute("alt") ??
    el.getAttribute("aria-label") ??
    el.textContent?.trim() ??
    "";
  return {
    page: PAGE_LABEL[pathname] ?? pathname,
    section,
    elementType: TYPE_LABEL[el.tagName] ?? "Section",
    elementText: text.slice(0, 160),
  };
}

/**
 * Mounted once in the root layout for every visitor. Renders nothing at all
 * unless the (non-HttpOnly, non-trusted) review-active flag cookie is
 * present — so the near-zero cost for the public is one `document.cookie`
 * substring check per navigation. Everything below only exists for
 * reviewers who have actually signed in at /review.
 */
export function ReviewModeProvider() {
  const pathname = usePathname();
  // re-read on every navigation: usePathname() re-renders this component on
  // each route change, and useSyncExternalStore re-invokes the snapshot on
  // every render — no effect needed to "notice" the cookie changed
  const authed = useSyncExternalStore(noopSubscribe, hasActiveFlag, serverSnapshot);

  if (!authed) return null;
  // key={pathname}: a fresh mount per page resets hover/pin state naturally
  // (no stale highlight pointing at a node from the previous page) while the
  // Review Mode toggle itself is unaffected — its initial state is re-read
  // from sessionStorage below, so it survives the remount transparently.
  return <ReviewModeInner key={pathname} pathname={pathname} />;
}

function ReviewModeInner({ pathname }: { pathname: string }) {
  const [on, setOn] = useState(
    () => typeof window !== "undefined" && sessionStorage.getItem(MODE_KEY) === "true",
  );
  const [hoverRect, setHoverRect] = useState<Rect | null>(null);
  const [hoverEl, setHoverEl] = useState<Element | null>(null);
  const [target, setTarget] = useState<ReviewTarget | null>(null);
  const [pins, setPins] = useState<Pin[]>([]);
  const rafRef = useRef(0);

  // sync the toggle to sessionStorage so it survives the per-page remount
  // (see the `key={pathname}` note above) — hoverRect/hoverEl need no
  // explicit reset when `on` goes false: the JSX below only renders them
  // while `on` is true, so stale values just sit inert until the next hover
  useEffect(() => {
    sessionStorage.setItem(MODE_KEY, String(on));
  }, [on]);

  useEffect(() => {
    if (!on) return;

    const updateFromPoint = (x: number, y: number) => {
      const under = document.elementFromPoint(x, y);
      if (!under) return;
      const reviewable = findReviewable(under, x, y);
      if (!reviewable) {
        setHoverRect(null);
        setHoverEl(null);
        return;
      }
      const r = reviewable.getBoundingClientRect();
      setHoverRect({ x: r.x, y: r.y, width: r.width, height: r.height });
      setHoverEl(reviewable);
    };

    const onMove = (e: MouseEvent) => {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(() => updateFromPoint(e.clientX, e.clientY));
    };
    const clearHover = () => {
      setHoverRect(null);
      setHoverEl(null);
    };

    window.addEventListener("mousemove", onMove, { passive: true });
    window.addEventListener("scroll", clearHover, { passive: true, capture: true });
    window.addEventListener("mouseleave", clearHover);
    return () => {
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("scroll", clearHover, true);
      window.removeEventListener("mouseleave", clearHover);
    };
  }, [on]);

  const openPanelForHover = () => {
    if (!hoverEl || !hoverRect) return;
    setTarget(describe(hoverEl, pathname));
  };

  const onSubmitted = () => {
    if (hoverRect) {
      setPins((p) => [
        ...p,
        { id: crypto.randomUUID(), x: hoverRect.x + hoverRect.width - 10, y: hoverRect.y - 10 },
      ]);
    }
    setTarget(null);
  };

  return (
    <>
      {/* toggle — always visible once signed in, so reviewers can turn it on */}
      <div data-review-ui="" className="fixed bottom-6 left-6 z-[9998]">
        <button
          type="button"
          onClick={() => setOn((v) => !v)}
          className={`label flex items-center gap-2 rounded-full border px-4 py-3 shadow-lg backdrop-blur-md transition-colors ${
            on
              ? "border-copper bg-copper/90 text-white"
              : "border-white/20 bg-navy/90 text-white/80 hover:border-white/40"
          }`}
        >
          <span
            className={`h-2 w-2 rounded-full ${on ? "bg-white" : "bg-white/40"}`}
            aria-hidden
          />
          Review Mode: {on ? "On" : "Off"}
        </button>
      </div>

      {on && (
        <>
          {/* highlight box — pointer-events:none so it never blocks the real UI */}
          {hoverRect && (
            <div
              data-review-ui=""
              className="pointer-events-none fixed z-[9997] rounded-sm ring-2 ring-blue-lit ring-offset-2 ring-offset-transparent"
              style={{
                left: hoverRect.x,
                top: hoverRect.y,
                width: hoverRect.width,
                height: hoverRect.height,
                background: "rgba(63,182,245,0.12)",
              }}
            />
          )}

          {/* the "+ comment" affordance — the only click target we add */}
          {hoverRect && (
            <button
              type="button"
              data-review-ui=""
              onClick={openPanelForHover}
              aria-label="Leave feedback on this"
              className="fixed z-[9999] flex h-8 w-8 items-center justify-center rounded-full bg-copper text-white shadow-lg transition-transform hover:scale-110"
              style={{ left: hoverRect.x + hoverRect.width - 14, top: hoverRect.y - 14 }}
            >
              +
            </button>
          )}

          {/* ephemeral pins from this page view — not persisted, just orientation */}
          {pins.map((p) => (
            <div
              key={p.id}
              data-review-ui=""
              className="pointer-events-none fixed z-[9996] flex h-6 w-6 items-center justify-center rounded-full bg-copper text-[11px] font-bold text-white shadow"
              style={{ left: p.x, top: p.y }}
            >
              ✓
            </div>
          ))}
        </>
      )}

      {target && (
        <ReviewCommentPanel
          target={target}
          onClose={() => setTarget(null)}
          onSubmitted={onSubmitted}
        />
      )}
    </>
  );
}
