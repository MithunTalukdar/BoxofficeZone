/**
 * Turns whatever an organizer pasted into the venue "Google Maps URL" field
 * into a URL that will actually render inside an <iframe>.
 *
 * Almost nothing people copy out of Google Maps is embeddable. The browser URL
 * (/maps/place/...), the "Copy link" share URL and the maps.app.goo.gl short
 * link all refuse to frame (X-Frame-Options), so the venue map silently came up
 * blank. Only "Share -> Embed a map" gives an embeddable URL, and hardly anyone
 * finds it.
 *
 * The way out is that Google also serves a keyless embed endpoint that takes a
 * plain query:
 *
 *   https://maps.google.com/maps?q=<address or lat,lng>&output=embed
 *
 * So rather than demanding the exact right link, this pulls a usable location
 * out of whatever was pasted — and when it can't, falls back to the venue's own
 * address, which the organizer has already typed anyway. The pasted link
 * becomes an optional override instead of a requirement.
 *
 * Purely string work: no network, no API key, safe on both server and client.
 */

const EMBED_BASE = "https://maps.google.com/maps";

/** Build the keyless embed URL for a free-text place query or "lat,lng". */
export function embedUrlForQuery(query: string): string {
  return `${EMBED_BASE}?q=${encodeURIComponent(query.trim())}&output=embed`;
}

/** Coordinates as Google writes them in a /maps URL, e.g. "@12.9716,77.5946,17z". */
const AT_COORDS = /@(-?\d{1,3}\.\d+),(-?\d{1,3}\.\d+)/;
/** The more precise pin coordinates Google hides in the !3d/!4d data blob. */
const DATA_COORDS = /!3d(-?\d{1,3}\.\d+)!4d(-?\d{1,3}\.\d+)/;
/** A bare "lat,lng" pair, which people often paste on its own. */
const BARE_COORDS = /^\s*(-?\d{1,3}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)\s*$/;

/** Short links resolve only by following a redirect, which we can't do here. */
function isShortLink(host: string): boolean {
  return host === "maps.app.goo.gl" || host === "goo.gl" || host === "maps.google.app";
}

/**
 * Best-effort embed URL from a pasted value alone. Returns null when the value
 * carries no location we can use (a short link, or a maps URL with nothing but
 * an opaque id) — callers should then fall back to the address.
 */
export function embedUrlFromPastedLink(raw: string | null | undefined): string | null {
  if (!raw) return null;
  let value = raw.trim();
  if (!value) return null;

  // People often paste the whole "Embed a map" snippet rather than just its
  // URL — take the src out of it and carry on with that.
  const iframeSrc = value.match(/<iframe[^>]*\ssrc=["']([^"']+)["']/i);
  if (iframeSrc) value = iframeSrc[1].trim();

  // Bare coordinates, no URL involved.
  const bare = value.match(BARE_COORDS);
  if (bare) return embedUrlForQuery(`${bare[1]},${bare[2]}`);

  if (!/^https?:\/\//i.test(value)) {
    // Not a URL at all — treat it as a place name / address.
    return value.includes(".") && !value.includes(" ") ? null : embedUrlForQuery(value);
  }

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }

  const host = url.hostname.toLowerCase().replace(/^www\./, "");
  const isGoogleHost = host === "google.com" || host.endsWith(".google.com") || host === "maps.google.com" || isShortLink(host);
  if (!isGoogleHost) return null;

  // Already the real embed URL ("Share -> Embed a map"), or already ours.
  if (url.pathname.startsWith("/maps/embed") || url.searchParams.get("output") === "embed") {
    return url.toString();
  }

  // Short links hide everything behind a redirect we can't follow from a pure
  // string helper — the caller falls back to the address.
  if (isShortLink(host)) return null;

  const href = url.toString();

  // Prefer the exact pin from the data blob, then the viewport centre.
  const dataCoords = href.match(DATA_COORDS);
  if (dataCoords) return embedUrlForQuery(`${dataCoords[1]},${dataCoords[2]}`);

  // An explicit query wins over the viewport centre — "@" is where the camera
  // is, "q"/"query" is the place actually being pointed at.
  const q = url.searchParams.get("q") || url.searchParams.get("query") || url.searchParams.get("daddr");
  if (q && q.trim()) return embedUrlForQuery(q);

  const atCoords = href.match(AT_COORDS);
  if (atCoords) return embedUrlForQuery(`${atCoords[1]},${atCoords[2]}`);

  const ll = url.searchParams.get("ll") || url.searchParams.get("center");
  if (ll && BARE_COORDS.test(ll)) return embedUrlForQuery(ll);

  // /maps/place/Some+Place+Name/... and /maps/search/Some+Query
  const named = url.pathname.match(/\/maps\/(?:place|search|dir)\/([^/@]+)/);
  if (named) {
    const label = decodeURIComponent(named[1]).replace(/\+/g, " ").trim();
    if (label && label !== "-") return embedUrlForQuery(label);
  }

  return null;
}

export type MapEmbedSource = "link" | "address" | "name" | "none";

/**
 * What the venue map should actually load, and where it came from — the source
 * lets the dashboard tell an organizer that their link was unusable and the
 * address is carrying the map instead.
 */
export function resolveVenueMapEmbed(venue: {
  mapUrl?: string | null;
  address?: string | null;
  name?: string | null;
}): { url: string | null; source: MapEmbedSource } {
  const fromLink = embedUrlFromPastedLink(venue.mapUrl);
  if (fromLink) return { url: fromLink, source: "link" };

  const address = venue.address?.trim();
  if (address) return { url: embedUrlForQuery(address), source: "address" };

  const name = venue.name?.trim();
  if (name) return { url: embedUrlForQuery(name), source: "name" };

  return { url: null, source: "none" };
}

/** Convenience for render sites that only need the URL. */
export function venueMapEmbedUrl(venue: {
  mapUrl?: string | null;
  address?: string | null;
  name?: string | null;
}): string | null {
  return resolveVenueMapEmbed(venue).url;
}
