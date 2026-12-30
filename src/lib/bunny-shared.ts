// URL helpers safe for both client and server bundles. Everything that needs
// an API key or signing key lives in src/lib/bunny.ts (server only).
//
// An uploaded video is stored everywhere (Project.trailerUrl/mainProjectUrl)
// as its bare, unsigned Bunny Stream embed URL. That URL doesn't play on its
// own — the library requires embed token authentication — so it's safe to
// persist, and access is decided wherever it gets signed.
const BUNNY_EMBED_URL =
  /^https:\/\/player\.mediadelivery\.net\/embed\/\d+\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})(?:[?#].*)?$/i;

// Substring for database `contains` filters.
export const BUNNY_EMBED_MARKER = "player.mediadelivery.net/embed/";

/** True when a stored URL points at a video in our Bunny Stream library. */
export function isBunnyUrl(url: string): boolean;
export function isBunnyUrl(url: string | null | undefined): url is string;
export function isBunnyUrl(url: string | null | undefined): boolean {
  return !!url && BUNNY_EMBED_URL.test(url);
}

/** Extracts the video GUID from a Bunny embed URL. */
export function bunnyIdFromUrl(url: string): string | null {
  return url.match(BUNNY_EMBED_URL)?.[1] ?? null;
}
