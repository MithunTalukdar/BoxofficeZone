"use client";

import Script from "next/script";
import { useCookieConsent } from "@/context/CookieConsentContext";

// BoxOfficeZone's own site-wide Google Analytics — separate from the
// per-organizer/per-creator tracking scripts (TrackingScripts.tsx) that run
// on individual festival/creator pages. Set NEXT_PUBLIC_GA_MEASUREMENT_ID
// to enable; renders nothing until then, and nothing at all once a visitor
// has turned analytics off in Cookie Settings.
const GA_MEASUREMENT_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;

export default function SiteGoogleAnalytics() {
  const { analyticsEnabled } = useCookieConsent();
  if (!GA_MEASUREMENT_ID || !analyticsEnabled) return null;

  return (
    <>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`} strategy="afterInteractive" />
      <Script id="site-gtag-init" strategy="afterInteractive">
        {`window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          gtag('js', new Date());
          gtag('config', '${GA_MEASUREMENT_ID}');`}
      </Script>
    </>
  );
}
