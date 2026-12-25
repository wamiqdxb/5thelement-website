"use client";

import Script from "next/script";
import { useSyncExternalStore } from "react";

const CONSENT_KEY = "5e-consent";
const CONSENT_EVENT = "5e-consent-change";

// localStorage-backed consent store. "unknown" on the server keeps SSR quiet;
// "none" (no stored choice) shows the banner after hydration.
function subscribe(callback: () => void) {
  window.addEventListener(CONSENT_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(CONSENT_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

function getSnapshot(): string {
  return window.localStorage.getItem(CONSENT_KEY) ?? "none";
}

function getServerSnapshot(): string {
  return "unknown";
}

function decide(value: "granted" | "denied") {
  window.localStorage.setItem(CONSENT_KEY, value);
  window.dispatchEvent(new Event(CONSENT_EVENT));
}

/**
 * Privacy-first consent + analytics integration points.
 * GA4 and Microsoft Clarity load ONLY when their env IDs are configured AND
 * the visitor has accepted. Declining stores the choice and loads nothing.
 */
export function CookieConsent() {
  const consent = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const gaId = process.env.NEXT_PUBLIC_GA4_ID;
  const clarityId = process.env.NEXT_PUBLIC_CLARITY_ID;
  const hasAnalytics = Boolean(gaId || clarityId);

  return (
    <>
      {consent === "granted" && gaId && (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`}
            strategy="afterInteractive"
          />
          <Script id="ga4-init" strategy="afterInteractive">
            {`window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              gtag('config', '${gaId}', { anonymize_ip: true });`}
          </Script>
        </>
      )}
      {consent === "granted" && clarityId && (
        <Script id="clarity-init" strategy="afterInteractive">
          {`(function(c,l,a,r,i,t,y){
              c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
              t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
              y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
            })(window, document, "clarity", "script", "${clarityId}");`}
        </Script>
      )}

      {consent === "none" && hasAnalytics && (
        <div
          role="dialog"
          aria-label="Cookie consent"
          aria-live="polite"
          className="fixed bottom-4 left-4 right-4 z-[250] mx-auto max-w-md rounded-lg border border-white/10 bg-ink-soft p-5 shadow-[0_16px_48px_rgba(0,0,0,0.5)] md:left-auto md:right-6"
        >
          <p className="mb-4 text-[13px] leading-relaxed text-dust">
            We use analytics cookies to understand how visitors use our site.
            No marketing trackers, no data sold — decline and nothing loads.
          </p>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => decide("granted")}
              className="rounded-[4px] bg-magenta px-4 py-2 font-display text-xs font-bold text-white transition-colors hover:bg-violet"
            >
              Accept
            </button>
            <button
              type="button"
              onClick={() => decide("denied")}
              className="rounded-[4px] border border-white/18 px-4 py-2 font-display text-xs font-bold text-white transition-colors hover:border-magenta"
            >
              Decline
            </button>
          </div>
        </div>
      )}
    </>
  );
}
