import { mkdir, writeFile, unlink } from "fs/promises";
import path from "path";
import { randomUUID } from "crypto";
import { imageMaxMB } from "@/lib/image-upload";

// Where uploaded images land. `public/` is served statically by Next, so a
// file written here at `public/uploads/<dir>/<id>.png` is reachable at the
// URL `/uploads/<dir>/<id>.png` with no extra routing. `dir` defaults to
// "projects" (the original, still-largest caller) so existing call sites
// don't need to change; other features (e.g. membership tier badges) pass
// their own subdirectory to keep uploads organized and independently
// cleanable.
const UPLOAD_ROOT = path.join(process.cwd(), "public", "uploads");
const DEFAULT_DIR = "projects";

function uploadDir(dir: string) {
  return path.join(UPLOAD_ROOT, dir);
}
function publicPrefix(dir: string) {
  return `/uploads/${dir}/`;
}

// All the raster/vector formats a creator might reasonably drop in for a
// poster, demo still, or main-project image — keyed by the MIME subtype
// the browser's FileReader puts in the data URL.
const IMAGE_EXT_BY_MIME: Record<string, string> = {
  png: "png",
  jpeg: "jpg",
  jpg: "jpg",
  webp: "webp",
  gif: "gif",
  avif: "avif",
  bmp: "bmp",
  "svg+xml": "svg",
  tiff: "tiff",
  heic: "heic",
  heif: "heif",
};

const IMAGE_URL_RE = /\.(png|jpe?g|webp|gif|avif|bmp|svg|tiff?|heic|heif)(?:\?|#|$)/i;

export class LocalMediaError extends Error {}

/** True when a stored URL points at an image — either one we saved locally
 *  or an external link that ends in a known image extension. Used to decide
 *  whether the project page should render a picture instead of a player. */
export function isImageUrl(url: string | null | undefined): url is string {
  if (!url) return false;
  if (url.startsWith("data:image/")) return true;
  return IMAGE_URL_RE.test(url);
}

/** True for a URL produced by `saveDataUrlImage` in this `dir` — safe to
 *  delete from disk. `dir` defaults to "projects" to match the original
 *  single-directory behavior. */
export function isLocalMediaUrl(url: string | null | undefined, dir: string = DEFAULT_DIR): url is string {
  return !!url && url.startsWith(publicPrefix(dir));
}

/**
 * Decodes a `data:image/<fmt>;base64,...` URI (as produced by a client-side
 * FileReader), enforces a size cap (the shared image limit unless `maxMB`
 * overrides it), writes it under
 * `public/uploads/<dir>/` (default "projects") and returns the public URL
 * path to store as the field's value.
 */
export async function saveDataUrlImage(params: {
  dataUrl: string;
  maxMB?: number;
  dir?: string;
  projectImageId?: string;
}): Promise<{ link: string; sizeBytes: number }> {
  const dir = params.dir ?? DEFAULT_DIR;
  const maxMB = params.maxMB ?? imageMaxMB();
  const match = /^data:image\/([a-z0-9.+-]+);base64,(.+)$/i.exec(params.dataUrl);
  if (!match) throw new LocalMediaError("Expected an image file.");

  const ext = IMAGE_EXT_BY_MIME[match[1].toLowerCase()];
  if (!ext) throw new LocalMediaError("That image format isn't supported.");

  const rawBuffer = Buffer.from(match[2], "base64");
  if (rawBuffer.byteLength > maxMB * 1024 * 1024) {
    throw new LocalMediaError(`Image must be ${maxMB}MB or smaller.`);
  }

  let buffer: Buffer = rawBuffer;
  let finalExt = ext;
  // Compress raster images (excluding SVG & already-prepared projectImageId uploads)
  // via Sharp to optimized WebP for faster Hostinger local delivery (BOZ-37).
  if (params.projectImageId === undefined && ext !== "svg" && ext !== "gif") {
    try {
      const sharp = (await import("sharp")).default;
      const compressed = await sharp(rawBuffer)
        .rotate()
        .resize({ width: 1920, height: 1920, fit: "inside", withoutEnlargement: true })
        .webp({ quality: 82 })
        .toBuffer();
      if (compressed.byteLength > 0 && compressed.byteLength < rawBuffer.byteLength) {
        buffer = compressed;
        finalExt = "webp";
      }
    } catch {
      // Fall back to the validated original buffer if sharp cannot decode this exotic format.
    }
  }

  if (params.projectImageId !== undefined &&
      (dir !== DEFAULT_DIR || ext !== "webp" || !/^[a-f0-9-]{36}-[a-f0-9]{64}$/.test(params.projectImageId))) {
    throw new LocalMediaError("Invalid project image ID.");
  }
  await mkdir(uploadDir(dir), { recursive: true });
  const fileName = [params.projectImageId ?? randomUUID(), finalExt].join(".");
  await writeFile(path.join(uploadDir(dir), fileName), buffer, { flag: "wx" });

  return { link: `${publicPrefix(dir)}${fileName}`, sizeBytes: buffer.byteLength };
}

/** Best-effort removal of a locally-stored upload when a field is cleared or
 *  replaced — mirrors `deleteBunnyVideo`, never throws. */
export async function deleteLocalMedia(url: string, dir: string = DEFAULT_DIR): Promise<void> {
  if (!isLocalMediaUrl(url, dir)) return;
  const fileName = path.basename(url);
  try {
    await unlink(path.join(uploadDir(dir), fileName));
  } catch {
    // Already gone, or never written — nothing to do.
  }
}
