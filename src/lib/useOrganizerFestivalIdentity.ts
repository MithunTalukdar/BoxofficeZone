"use client";

import { useEffect, useState } from "react";

// The organizer account is presented as its festival — festival name and
// festival logo — in the navbar and the organizer dashboard header, instead
// of the person's own name/photo. Backed by /api/v1/organizer/festival-identity.

export type FestivalIdentity = {
  name: string | null;
  logo: string | null;
  slug: string | null;
  /** "physical" | "online" | "manage_only" */
  eventMode: string | null;
  live?: boolean;
};

const UPDATED_EVENT = "organizerFestivalUpdated";

// Shared across every component on the page so the navbar and dashboard
// header don't each fire their own request. Cleared on update.
let cached: Promise<FestivalIdentity | null> | null = null;

function load(): Promise<FestivalIdentity | null> {
  if (!cached) {
    cached = fetch("/api/v1/organizer/festival-identity")
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => (json?.data ?? null) as FestivalIdentity | null)
      .catch(() => null);
    // Don't keep a failed lookup around forever.
    cached.then((v) => { if (v === null) cached = null; });
  }
  return cached;
}

/** Call after the festival name/logo is saved so every consumer refreshes. */
export function notifyOrganizerFestivalUpdated() {
  cached = null;
  if (typeof window !== "undefined") window.dispatchEvent(new Event(UPDATED_EVENT));
}

/**
 * `loaded` is false until the first lookup finishes, so callers can avoid
 * flashing the person's name before the festival name arrives. `identity`
 * stays null when disabled, when the account has no festival yet, or on error.
 */
export function useOrganizerFestivalIdentity(enabled: boolean): { identity: FestivalIdentity | null; loaded: boolean } {
  const [state, setState] = useState<{ identity: FestivalIdentity | null; loaded: boolean }>({ identity: null, loaded: false });

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    const refresh = () => {
      load().then((identity) => {
        if (active) setState({ identity, loaded: true });
      });
    };
    refresh();
    window.addEventListener(UPDATED_EVENT, refresh);
    return () => {
      active = false;
      window.removeEventListener(UPDATED_EVENT, refresh);
    };
  }, [enabled]);

  return enabled ? state : { identity: null, loaded: true };
}
