// Dismissal state for the dashboard "Limited Offer" upgrade toast
// (src/components/UpgradeOfferToast.tsx). Closing the toast hides it for the
// rest of the signed-in browser session — across every dashboard panel — and
// it shows again on the next sign-in or in a freshly opened dashboard tab.
// sessionStorage gives the per-tab lifetime; clearUpgradeOfferDismissals()
// (called whenever no one is signed in) makes a sign-out/sign-in in the same
// tab count as a new session too.

const KEY_PREFIX = "bxo:upgrade-offer-dismissed:";

export type UpgradeOfferRole = "creator" | "organizer";

function key(role: UpgradeOfferRole, userId: string) {
  return `${KEY_PREFIX}${role}:${userId}`;
}

export function isUpgradeOfferDismissed(role: UpgradeOfferRole, userId: string): boolean {
  try {
    return sessionStorage.getItem(key(role, userId)) === "1";
  } catch {
    return false;
  }
}

export function dismissUpgradeOffer(role: UpgradeOfferRole, userId: string) {
  try {
    sessionStorage.setItem(key(role, userId), "1");
  } catch {
    // Storage blocked (private mode etc.) — the toast still closes for this
    // page view via component state.
  }
}

export function clearUpgradeOfferDismissals() {
  try {
    for (let i = sessionStorage.length - 1; i >= 0; i--) {
      const k = sessionStorage.key(i);
      if (k?.startsWith(KEY_PREFIX)) sessionStorage.removeItem(k);
    }
  } catch {
    // ignore
  }
}
