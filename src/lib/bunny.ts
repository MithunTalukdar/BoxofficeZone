import { createHash } from "crypto";
import { bunnyIdFromUrl } from "@/lib/bunny-shared";

const STREAM_API = "https://video.bunnycdn.com";
const TUS_ENDPOINT = `${STREAM_API}/tusupload`;
const EMBED_HOST = "https://player.mediadelivery.net/embed";

// How long a browser has to finish a resumable upload once it's started.
const UPLOAD_TICKET_TTL_SEC = 12 * 60 * 60;
// Long enough to sit through a feature with the tab open before pressing play.
export const EMBED_TTL_SEC = 6 * 60 * 60;
const DOWNLOAD_TTL_SEC = 60 * 60;

// GET /library/{id}/videos/{id} `status` values.
const STATUS_CREATED = 0;
const STATUS_TRANSCODING = 3;
const STATUS_FINISHED = 4;
const STATUS_ERROR = 5;
const STATUS_UPLOAD_FAILED = 6;
const STATUS_JIT_PLAYLISTS_CREATED = 8;

export class BunnyUploadError extends Error {}

function config() {
  return {
    libraryId: process.env.BUNNY_STREAM_LIBRARY_ID ?? "",
    apiKey: process.env.BUNNY_STREAM_API_KEY ?? "",
    tokenKey: process.env.BUNNY_STREAM_TOKEN_AUTH_KEY ?? "",
    cdnHost: process.env.BUNNY_STREAM_CDN_HOSTNAME ?? "",
  };
}

export function isBunnyConfigured() {
  const c = config();
  return !!(c.libraryId && c.apiKey && c.tokenKey);
}

function sha256Hex(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

function videoId(idOrLink: string): string | null {
  return bunnyIdFromUrl(idOrLink) ?? (/^[0-9a-f-]{36}$/i.test(idOrLink) ? idOrLink : null);
}

async function stream(path: string, init?: RequestInit) {
  const { libraryId, apiKey } = config();
  return fetch(`${STREAM_API}/library/${libraryId}${path}`, {
    ...init,
    headers: { AccessKey: apiKey, Accept: "application/json", "Content-Type": "application/json", ...init?.headers },
  });
}

export type BunnyUploadTicket = {
  endpoint: string;
  libraryId: string;
  videoId: string;
  expires: number;
  signature: string;
  link: string;
  // Created server-side with the declared length, so Bunny itself refuses
  // anything larger than the size the quota was charged for.
  uploadUrl: string;
};

/**
 * Creates the video record and signs a tus upload for it, so the browser
 * sends the file straight to Bunny. The API key never leaves this server.
 */
export async function createBunnyUpload(title: string, sizeBytes: number): Promise<BunnyUploadTicket> {
  const { libraryId, apiKey } = config();
  if (!isBunnyConfigured()) {
    throw new BunnyUploadError("Bunny Stream is not configured. Set the BUNNY_STREAM_* environment variables to enable video uploads.");
  }

  const res = await stream("/videos", { method: "POST", body: JSON.stringify({ title }) });
  if (!res.ok) {
    console.error(`Bunny video creation failed (${res.status}):`, await res.text().catch(() => ""));
    throw new BunnyUploadError("Something went wrong while preparing the upload. Please try again.");
  }
  const created = (await res.json().catch(() => null)) as { guid?: string } | null;
  if (!created?.guid) {
    console.error("Bunny video creation returned no guid:", created);
    throw new BunnyUploadError("Something went wrong while preparing the upload. Please try again.");
  }

  const expires = Math.floor(Date.now() / 1000) + UPLOAD_TICKET_TTL_SEC;
  const signature = sha256Hex(`${libraryId}${apiKey}${expires}${created.guid}`);

  // Fix the upload's length now. Bunny's upload server answers 413 to any
  // request carrying more than this, so a browser can't report a small size
  // to the quota check and then send a large file.
  let uploadUrl = "";
  try {
    const tus = await fetch(TUS_ENDPOINT, {
      method: "POST",
      headers: {
        "Tus-Resumable": "1.0.0",
        "Upload-Length": String(sizeBytes),
        AuthorizationSignature: signature,
        AuthorizationExpire: String(expires),
        VideoId: created.guid,
        LibraryId: libraryId,
      },
    });
    const location = tus.headers.get("location");
    if (tus.status === 201 && location) uploadUrl = new URL(location, TUS_ENDPOINT).toString();
    else console.error(`Bunny upload creation failed (${tus.status})`);
  } catch (err) {
    console.error("Bunny upload creation failed:", err);
  }
  if (!uploadUrl) {
    await deleteBunnyVideo(created.guid);
    throw new BunnyUploadError("Something went wrong while preparing the upload. Please try again.");
  }

  return {
    endpoint: TUS_ENDPOINT,
    libraryId,
    videoId: created.guid,
    expires,
    signature,
    link: `${EMBED_HOST}/${libraryId}/${created.guid}`,
    uploadUrl,
  };
}

/**
 * Signed, time-limited player URL. The bare embed URL returns 403 with token
 * authentication on, so only call this after the viewer's access is decided.
 */
export function signBunnyEmbed(idOrLink: string, ttlSec: number = EMBED_TTL_SEC): string {
  const id = videoId(idOrLink);
  const { libraryId, tokenKey } = config();
  if (!id || !tokenKey) return "";
  const expires = Math.floor(Date.now() / 1000) + ttlSec;
  return `${EMBED_HOST}/${libraryId}/${id}?token=${sha256Hex(`${tokenKey}${id}${expires}`)}&expires=${expires}`;
}

type BunnyVideo = {
  status: number;
  encodeProgress?: number;
  storageSize: number;
  length: number;
  availableResolutions: string | null;
  hasMP4Fallback: boolean;
  hasOriginal: boolean | null;
};

async function getBunnyVideo(idOrLink: string): Promise<BunnyVideo | null> {
  const id = videoId(idOrLink);
  if (!id || !isBunnyConfigured()) return null;
  try {
    const res = await stream(`/videos/${id}`);
    if (!res.ok) return null;
    return (await res.json().catch(() => null)) as BunnyVideo | null;
  } catch (err) {
    console.error("Bunny video lookup failed:", err);
    return null;
  }
}

/** True until Bunny has received any of the file — an abandoned or failed upload. */
export async function isBunnyVideoEmpty(idOrLink: string): Promise<boolean> {
  return (await getBunnyVideo(idOrLink))?.status === STATUS_CREATED;
}

/**
 * Coarse state for the cleanup job. "missing" is only ever a 404 from Bunny;
 * an outage or any other error is "unknown", which callers must leave alone.
 */
export async function getBunnyVideoState(idOrLink: string): Promise<"empty" | "failed" | "ok" | "missing" | "unknown"> {
  const id = videoId(idOrLink);
  if (!id || !isBunnyConfigured()) return "unknown";
  try {
    const res = await stream(`/videos/${id}`);
    if (res.status === 404) return "missing";
    if (!res.ok) return "unknown";
    const video = (await res.json().catch(() => null)) as { status?: number } | null;
    if (typeof video?.status !== "number") return "unknown";
    if (video.status === STATUS_CREATED) return "empty";
    if (video.status === STATUS_ERROR || video.status === STATUS_UPLOAD_FAILED) return "failed";
    return "ok";
  } catch {
    return "unknown";
  }
}

/**
 * Whether an uploaded video can be played yet. A video is playable as soon
 * as its first resolution is encoded, even while the rest are still going.
 */
// `stage` tells the UI why a video is not playable yet: "queued" is Bunny
// holding it before the encoder starts (can be many minutes), "encoding"
// is the encoder running (progress is 0-100).
export type BunnyVideoStage = "queued" | "encoding" | "ready" | "failed" | "unknown";

export async function getBunnyVideoStatus(
  idOrLink: string,
): Promise<{ ready: boolean; failed: boolean; status: string; stage: BunnyVideoStage; progress: number }> {
  const video = await getBunnyVideo(idOrLink);
  if (!video) return { ready: false, failed: false, status: "unknown", stage: "unknown", progress: 0 };
  const failed = video.status === STATUS_ERROR || video.status === STATUS_UPLOAD_FAILED;
  const ready =
    video.status === STATUS_FINISHED ||
    video.status === STATUS_JIT_PLAYLISTS_CREATED ||
    (video.status === STATUS_TRANSCODING && !!video.availableResolutions);
  const stage: BunnyVideoStage = failed ? "failed" : ready ? "ready" : video.status === STATUS_TRANSCODING ? "encoding" : "queued";
  const progress = Math.max(0, Math.min(100, Math.round(video.encodeProgress ?? 0)));
  return { ready, failed, status: String(video.status), stage, progress };
}

/** Stored size and duration, used to backfill storage accounting. */
export async function getBunnyVideoMeta(idOrLink: string): Promise<{ sizeBytes: number | null; durationSec: number | null }> {
  const video = await getBunnyVideo(idOrLink);
  if (!video) return { sizeBytes: null, durationSec: null };
  return { sizeBytes: video.storageSize || null, durationSec: video.length || null };
}

/** True once the video is gone from Bunny (already gone counts). */
export async function removeBunnyVideo(idOrLink: string): Promise<boolean> {
  const id = videoId(idOrLink);
  if (!id) return true;
  if (!isBunnyConfigured()) return false;
  try {
    const res = await stream(`/videos/${id}`, { method: "DELETE" });
    return res.ok || res.status === 404;
  } catch {
    return false;
  }
}

/** Best-effort — always runs alongside a local removal that should still succeed. */
export async function deleteBunnyVideo(idOrLink: string): Promise<void> {
  const id = videoId(idOrLink);
  if (!id || !isBunnyConfigured()) return;
  try {
    const res = await stream(`/videos/${id}`, { method: "DELETE" });
    if (!res.ok && res.status !== 404) console.error(`Bunny video deletion failed (${res.status})`);
  } catch (err) {
    console.error("Bunny video deletion failed:", err);
  }
}

/** Signs a CDN path with the pull zone's token authentication scheme. */
function signCdnUrl(path: string, ttlSec: number): string {
  const { cdnHost, tokenKey } = config();
  const expires = Math.floor(Date.now() / 1000) + ttlSec;
  const token = createHash("sha256")
    .update(`${tokenKey}${path}${expires}`)
    .digest("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=/g, "");
  return `https://${cdnHost}${path}?token=${token}&expires=${expires}`;
}

/**
 * Time-limited download URL — the original upload when the library keeps
 * originals, otherwise the highest MP4 fallback rendition. Both are library
 * settings that only apply to videos uploaded after they were turned on.
 */
export async function getBunnyDownload(idOrLink: string): Promise<{ quality: string; link: string } | null> {
  const id = videoId(idOrLink);
  const video = await getBunnyVideo(idOrLink);
  if (!id || !video) return null;

  if (video.hasOriginal) {
    return { quality: "source", link: signCdnUrl(`/${id}/original`, DOWNLOAD_TTL_SEC) };
  }
  if (video.hasMP4Fallback) {
    // MP4 fallback renditions stop at 1080p.
    const heights = (video.availableResolutions ?? "")
      .split(",")
      .map((r) => parseInt(r, 10))
      .filter((h) => Number.isFinite(h) && h <= 1080);
    if (heights.length === 0) return null;
    const height = Math.max(...heights);
    return { quality: `${height}p`, link: signCdnUrl(`/${id}/play_${height}p.mp4`, DOWNLOAD_TTL_SEC) };
  }
  return null;
}

/**
 * Total bytes stored in the library, behind the admin Video & Storage
 * dashboard. Bunny bills by usage, so unlike a fixed plan there's no capacity
 * to report. Best-effort — any failure resolves to "not configured".
 */
export async function getBunnyLibraryUsage(): Promise<{ configured: boolean; usedBytes: number | null; videoCount: number | null }> {
  const empty = { configured: false, usedBytes: null, videoCount: null };
  if (!isBunnyConfigured()) return empty;

  const perPage = 100;
  const maxPages = 50;
  try {
    let usedBytes = 0;
    let totalItems = 0;
    for (let page = 1; page <= maxPages; page++) {
      const res = await stream(`/videos?page=${page}&itemsPerPage=${perPage}`);
      if (!res.ok) {
        console.error(`Bunny library listing failed (${res.status})`);
        return empty;
      }
      const json = (await res.json()) as { totalItems?: number; items?: { storageSize?: number }[] };
      totalItems = json.totalItems ?? 0;
      usedBytes += (json.items ?? []).reduce((sum, v) => sum + (v.storageSize ?? 0), 0);
      if (page * perPage >= totalItems) break;
    }
    return { configured: true, usedBytes, videoCount: totalItems };
  } catch (err) {
    console.error("Bunny library listing failed:", err);
    return empty;
  }
}
