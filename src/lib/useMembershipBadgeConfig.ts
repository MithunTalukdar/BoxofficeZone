"use client";

import { useEffect, useState } from "react";

export type MembershipBadgeConfig = { label: string; iconKey: string; accentColor: string; badgeImageUrl: string | null };
type ConfigMap = Record<"pro" | "premium", MembershipBadgeConfig>;

// Today's original hardcoded MembershipBadge.tsx values — used both as the
// fallback while the real config is loading (so nothing flashes blank) and
// as the seeded DB defaults (see prisma/seed-membership-badges.ts), so the
// two are guaranteed to render identically until an admin actually edits
// something.
export const FALLBACK_BADGE_CONFIG: ConfigMap = {
  pro: { label: "Pro", iconKey: "bolt", accentColor: "#2563eb", badgeImageUrl: null },
  premium: { label: "Premium", iconKey: "laurel", accentColor: "#9333ea", badgeImageUrl: null },
};

// Shared across every MembershipBadge instance on the page — one fetch,
// not one per render site (there are 20+ of them across the app).
let cachedPromise: Promise<ConfigMap> | null = null;
const EVENT_NAME = "membershipBadgesUpdated";

function loadConfig(): Promise<ConfigMap> {
  if (!cachedPromise) {
    cachedPromise = fetch("/api/v1/membership-badges")
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => ({ ...FALLBACK_BADGE_CONFIG, ...(json?.data ?? {}) }) as ConfigMap)
      .catch(() => FALLBACK_BADGE_CONFIG);
  }
  return cachedPromise;
}

/** Call after an admin edit so every already-mounted badge on the page
 *  (client-side-navigated, so the module cache would otherwise persist
 *  stale) refetches — same pattern as the "wishlistUpdated"/
 *  "inboxUpdated" custom events already used elsewhere in this app. */
export function invalidateMembershipBadgeConfig() {
  cachedPromise = null;
  if (typeof window !== "undefined") window.dispatchEvent(new Event(EVENT_NAME));
}

export function useMembershipBadgeConfig(): ConfigMap {
  const [config, setConfig] = useState<ConfigMap>(FALLBACK_BADGE_CONFIG);
  useEffect(() => {
    let cancelled = false;
    const load = () => loadConfig().then((c) => { if (!cancelled) setConfig(c); });
    load();
    window.addEventListener(EVENT_NAME, load);
    return () => { cancelled = true; window.removeEventListener(EVENT_NAME, load); };
  }, []);
  return config;
}
