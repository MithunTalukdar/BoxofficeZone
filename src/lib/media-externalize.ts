import { createHash } from "crypto";
import { existsSync, mkdirSync, renameSync, writeFileSync } from "fs";
import path from "path";
import { NextResponse } from "next/server";

// Uploaded images/PDFs are stored in the database as base64 `data:` URIs.
// Inlining them in JSON/RSC payloads made list and detail pages multi-MB and
// uncacheable. Instead, public read paths swap each data URI for a small
// content-addressed URL (`/api/v1/media/<sha1>.<ext>`) and the bytes are
// written once to `var/media-cache/`. The hash is of the content, so a URL
// never changes meaning and can be cached by browsers/CDN forever.
//
// Only use this on read-only/display paths — never on payloads that an edit
// form will save back, or the stored value would become the cache URL.

export const MEDIA_CACHE_DIR = path.join(process.cwd(), "var", "media-cache");
export const MEDIA_URL_PREFIX = "/api/v1/media/";

const EXT_BY_MIME: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
  "image/svg+xml": "svg",
  "application/pdf": "pdf",
};

export const MEDIA_CONTENT_TYPE_BY_EXT: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  webp: "image/webp",
  gif: "image/gif",
  avif: "image/avif",
  svg: "image/svg+xml",
  pdf: "application/pdf",
};

const DATA_URI_RE = /^data:([a-z]+\/[a-z0-9.+-]+);base64,/i;
// Tiny data URIs (icons, placeholders) cost less inline than as a request.
const MIN_EXTERNALIZE_LENGTH = 4096;

const written = new Set<string>();

export function externalizeDataUri(value: string): string {
  if (value.length < MIN_EXTERNALIZE_LENGTH || !value.startsWith("data:")) return value;
  const match = DATA_URI_RE.exec(value);
  if (!match) return value;
  const ext = EXT_BY_MIME[match[1].toLowerCase()];
  if (!ext) return value;

  const base64 = value.slice(match[0].length);
  const hash = createHash("sha1").update(base64).digest("hex");
  const file = `${hash}.${ext}`;

  if (!written.has(file)) {
    const target = path.join(MEDIA_CACHE_DIR, file);
    try {
      if (!existsSync(target)) {
        mkdirSync(MEDIA_CACHE_DIR, { recursive: true });
        const tmp = `${target}.${process.pid}.tmp`;
        writeFileSync(tmp, Buffer.from(base64, "base64"));
        renameSync(tmp, target);
      }
      written.add(file);
    } catch {
      // Disk problem — fall back to the inline data URI rather than a dead link.
      return value;
    }
  }
  return MEDIA_URL_PREFIX + file;
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  if (v === null || typeof v !== "object") return false;
  const proto = Object.getPrototypeOf(v);
  return proto === Object.prototype || proto === null;
}

/** Deep-copies `input`, replacing every large base64 image/PDF data URI string. */
export function externalizeMedia<T>(input: T): T {
  if (typeof input === "string") return externalizeDataUri(input) as unknown as T;
  if (Array.isArray(input)) return input.map((v) => externalizeMedia(v)) as unknown as T;
  if (isPlainObject(input)) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(input)) out[k] = externalizeMedia(v);
    return out as T;
  }
  return input;
}

/** `NextResponse.json` for public read endpoints, with data URIs externalized. */
export function jsonMedia(body: unknown, init?: ResponseInit) {
  return NextResponse.json(externalizeMedia(body), init);
}
