"use client";

import { useEffect, useRef } from "react";

/**
 * Poster-first campaign video loop.
 * - No video bytes load until the tile nears the viewport (preload="none",
 *   IO sets src then plays); pauses again off-screen.
 * - Reduced-motion (or Save-Data) users get the poster image only.
 * - Muted, looped, inline — purely visual; `label` feeds aria-label.
 */
export function CampaignVideo({
  src,
  poster,
  label,
  className = "",
}: {
  src: string;
  poster: string;
  label: string;
  className?: string;
}) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const conn = (navigator as { connection?: { saveData?: boolean } }).connection;
    if (reduced || conn?.saveData) return; // poster only

    let io: IntersectionObserver | undefined;
    const arm = () => {
      io = new IntersectionObserver(
        (entries) => {
          if (entries[0].isIntersecting) {
            if (!video.src) video.src = src;
            video.play().catch(() => {});
          } else {
            video.pause();
          }
        },
        { rootMargin: "200px" },
      );
      io.observe(video);
    };
    // Video is an enhancement — never compete with first paint for
    // network/decode. Arm only once the page has fully loaded.
    if (document.readyState === "complete") {
      arm();
    } else {
      window.addEventListener("load", arm, { once: true });
    }
    return () => {
      window.removeEventListener("load", arm);
      io?.disconnect();
    };
  }, [src]);

  return (
    <video
      ref={ref}
      className={`h-full w-full object-cover ${className}`}
      poster={poster}
      muted
      loop
      playsInline
      preload="none"
      aria-label={label}
      tabIndex={-1}
    />
  );
}
