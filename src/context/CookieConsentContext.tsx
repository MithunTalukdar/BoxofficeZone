"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useSyncExternalStore } from "react";

// Single, site-wide analytics toggle (Google Analytics only, for now — the
// per-organizer/per-creator "Tracking Integrations" scripts on public
// festival/creator pages are a separate, unrelated feature and aren't
// gated by this). Opt-out model: analytics defaults to on until the visitor
// explicitly turns it off via the Cookie Settings menu (Footer.tsx).
const CONSENT_COOKIE = "boz_cookie_consent";

type CookieConsentValue = {
  analyticsEnabled: boolean;
  setAnalyticsEnabled: (enabled: boolean) => void;
  hasDecided: boolean;
};

const CookieConsentContext = createContext<CookieConsentValue | null>(null);

function readConsentCookie(): boolean | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(/(?:^|; )boz_cookie_consent=([^;]*)/);
  if (!match) return null;
  return match[1] === "true" ? true : match[1] === "false" ? false : null;
}

const consentChanged = "boz-consent-changed";
function subscribeConsent(refresh: () => void) {
  window.addEventListener(consentChanged, refresh);
  window.addEventListener("focus", refresh);
  return () => {
    window.removeEventListener(consentChanged, refresh);
    window.removeEventListener("focus", refresh);
  };
}

export function CookieConsentProvider({ children }: { children: React.ReactNode }) {
  const consent = useSyncExternalStore(subscribeConsent, readConsentCookie, () => null);
  const analyticsEnabled = consent ?? true;
  const hasDecided = consent !== null;

  // Google's documented client-side opt-out switch (`window['ga-disable-<ID>']`)
  // makes gtag() calls a no-op even if gtag.js is already loaded — this is
  // what lets turning the toggle off stop tracking immediately, without a
  // page reload, rather than only taking effect on the next visit.
  const applyGaDisableFlag = useCallback((enabled: boolean) => {
    const gaId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
    if (!gaId || typeof window === "undefined") return;
    (window as unknown as Record<string, boolean>)[`ga-disable-${gaId}`] = !enabled;
  }, []);

  useEffect(() => {
    applyGaDisableFlag(analyticsEnabled);
  }, [analyticsEnabled, applyGaDisableFlag]);

  const setAnalyticsEnabled = useCallback(
    (enabled: boolean) => {
      document.cookie = `${CONSENT_COOKIE}=${enabled}; path=/; max-age=31536000; SameSite=Lax`;
      window.dispatchEvent(new Event(consentChanged));
      applyGaDisableFlag(enabled);
    },
    [applyGaDisableFlag],
  );

  const value = useMemo(
    () => ({ analyticsEnabled, setAnalyticsEnabled, hasDecided }),
    [analyticsEnabled, setAnalyticsEnabled, hasDecided],
  );

  return <CookieConsentContext.Provider value={value}>{children}</CookieConsentContext.Provider>;
}

export function useCookieConsent() {
  const ctx = useContext(CookieConsentContext);
  if (!ctx) throw new Error("useCookieConsent must be used within a CookieConsentProvider");
  return ctx;
}
