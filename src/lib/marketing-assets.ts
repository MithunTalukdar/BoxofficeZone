// Limits for the promo creative a buyer uploads on the marketing booking
// checkout. Shared by the checkout UI (client-side guard + messaging) and the
// POST /api/v1/marketing/bookings validation (authoritative check).

export const DESIGN_MAX_FILES = 5;
export const MAX_CREATIVE_BYTES = 1024 * 1024;

export const MARKETING_ASSET_MAX_FILES = 3;
export const MARKETING_ASSET_MAX_MB = 1;
export const MARKETING_ASSET_MAX_BYTES = MAX_CREATIVE_BYTES;
export const MARKETING_ASSET_ACCEPT = "image/jpeg,image/png,image/webp,image/gif,image/avif";

/** Approx. decoded byte size of a base64 data URL, without allocating a Buffer. */
export function dataUrlByteSize(dataUrl: string): number {
  const comma = dataUrl.indexOf(",");
  if (comma === -1) return 0;
  const b64 = dataUrl.slice(comma + 1);
  const padding = b64.endsWith("==") ? 2 : b64.endsWith("=") ? 1 : 0;
  return Math.max(0, Math.floor((b64.length * 3) / 4) - padding);
}
