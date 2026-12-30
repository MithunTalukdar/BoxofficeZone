// Single source of truth for image uploads across the admin, organizer and
// creator dashboards: the size cap, the recommended dimensions per use-case,
// the hint text shown under each upload control, and the validation that
// backs it (client-side on the File, server-side on the base64 data URL).
//
// Change DEFAULT_IMAGE_MAX_MB (or a preset in IMAGE_SPECS) here and every
// upload that uses it picks it up. A call site that genuinely needs something
// different spreads a preset and overrides a field, e.g.
//   { ...IMAGE_SPECS.banner, width: 1200, height: 400 }
// Isomorphic — no browser or Node-only imports — so API routes can use it too.

export const DEFAULT_IMAGE_MAX_MB = 1;

export const IMAGE_ACCEPT = "image/png,image/jpeg,image/webp";

export type ImageSpec = {
  /** Size cap in MB. Defaults to DEFAULT_IMAGE_MAX_MB. */
  maxMB?: number;
  /** Recommended pixel dimensions — shown in the hint, not enforced. */
  width?: number;
  height?: number;
  /** Aspect ratio label shown next to the dimensions, e.g. "16:9". */
  ratio?: string;
  /** Format list shown in the hint. Defaults to "JPG, PNG, WEBP". */
  formats?: string;
  /** Extra text appended to the hint, e.g. "transparent background". */
  note?: string;
};

export const IMAGE_SPECS = {
  /** Profile photos, avatars, team/organizer headshots. */
  avatar: { width: 400, height: 400, ratio: "1:1" },
  /** Square logos (festival, partner, accreditation, badge). */
  logo: { width: 400, height: 400, ratio: "1:1", formats: "PNG, JPG, SVG", note: "transparent background preferred" },
  /** Small icons (award/prize card icon). */
  icon: { width: 64, height: 64, ratio: "1:1", formats: "PNG, JPG" },
  /** Wide logos shown in a strip (brand/partner marquees). */
  wideLogo: { width: 600, height: 200, ratio: "3:1", formats: "PNG, JPG, SVG", note: "transparent background preferred" },
  /** Film/project/event posters. */
  poster: { width: 1500, height: 2250, ratio: "2:3" },
  /** Wide page banners / profile cover strips. */
  banner: { width: 1600, height: 500, ratio: "16:5" },
  /** Festival page cover strip. */
  festivalCover: { width: 1200, height: 400, ratio: "3:1" },
  /** Landscape stills, cover photos, hero images, thumbnails. */
  landscape: { width: 1920, height: 1080, ratio: "16:9" },
  /** Social share / results cover (Open Graph size). */
  social: { width: 1200, height: 630, ratio: "1.91:1" },
  /** Transparent artwork dropped onto a design (e.g. a pre-made laurel). */
  transparent: { formats: "PNG, SVG", note: "transparent background, high resolution" },
  /** Catalog/service card thumbnails. */
  card: { width: 1200, height: 900, ratio: "4:3" },
  /** Gallery photos — landscape recommended, any ratio accepted. */
  gallery: { width: 1920, height: 1080, ratio: "16:9", note: "select multiple at once" },
  /** Background images for certificates, laurels and canvas designs. */
  background: { width: 2000, height: 1414, note: "landscape, high contrast" },
  /** Anything without a natural shape — just the size cap. */
  generic: {},
} satisfies Record<string, ImageSpec>;

export function imageMaxMB(spec: ImageSpec = {}) {
  return spec.maxMB ?? DEFAULT_IMAGE_MAX_MB;
}

export function imageMaxBytes(spec: ImageSpec = {}) {
  return imageMaxMB(spec) * 1024 * 1024;
}

/** "JPG, PNG, WEBP · 1500×2250px (2:3) · Max 1MB" */
export function imageSpecHint(spec: ImageSpec = {}) {
  const parts = [spec.formats ?? "JPG, PNG, WEBP"];
  if (spec.width && spec.height) {
    parts.push(`${spec.width}×${spec.height}px${spec.ratio ? ` (${spec.ratio})` : ""} recommended`);
  }
  parts.push(`Max ${imageMaxMB(spec)}MB`);
  if (spec.note) parts.push(spec.note);
  return parts.join(" · ");
}

function formatMB(bytes: number) {
  return `${(bytes / (1024 * 1024)).toFixed(1)}MB`;
}

export function isImageTooLarge(file: File, spec: ImageSpec = {}) {
  return file.size > imageMaxBytes(spec);
}

/** Error message for a single oversized file, or null if it's within the cap. */
export function checkImageFile(file: File, spec: ImageSpec = {}): string | null {
  if (!isImageTooLarge(file, spec)) return null;
  const max = imageMaxMB(spec);
  return `"${file.name}" is ${formatMB(file.size)}. Please upload an image ${max}MB or smaller.`;
}

/** Splits a multi-select into files within the cap and an error naming the
 *  ones that were skipped (null if none were). */
export function filterImageFiles(files: File[], spec: ImageSpec = {}): { ok: File[]; error: string | null } {
  const oversized = files.filter((f) => isImageTooLarge(f, spec));
  const ok = files.filter((f) => !isImageTooLarge(f, spec));
  if (!oversized.length) return { ok, error: null };
  if (oversized.length === 1) return { ok, error: checkImageFile(oversized[0], spec) };
  const max = imageMaxMB(spec);
  return { ok, error: `${oversized.length} images are over ${max}MB and were skipped: ${oversized.map((f) => f.name).join(", ")}` };
}

export function readImageAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(file);
  });
}

/** Server-side counterpart of isImageTooLarge for a base64 `data:image/...`
 *  URL. Non-data URLs (pasted links, already-stored /uploads paths) pass. */
export function isImageDataUrlTooLarge(value: string | null | undefined, spec: ImageSpec = {}) {
  if (!value || !value.startsWith("data:image/")) return false;
  const comma = value.indexOf(",");
  const base64Length = comma === -1 ? value.length : value.length - comma - 1;
  return base64Length * 0.75 > imageMaxBytes(spec);
}

export function imageTooLargeMessage(spec: ImageSpec = {}) {
  return `Image must be ${imageMaxMB(spec)}MB or smaller.`;
}
