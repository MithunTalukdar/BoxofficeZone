import path from "node:path";

export const DOC_EXTENSIONS = ["pdf", "doc", "docx", "fdx", "fountain", "txt", "rtf"] as const;
export const AUDIO_EXTENSIONS = ["mp3", "wav", "aac", "flac", "m4a"] as const;
export const IMAGE_EXTENSIONS = ["jpg", "jpeg", "png", "webp"] as const;
export const VIDEO_EXTENSIONS = ["mp4", "mov"] as const;

export const ALLOWED_DIRECT_UPLOAD_EXTENSIONS = [
  ...DOC_EXTENSIONS,
  ...AUDIO_EXTENSIONS,
  ...IMAGE_EXTENSIONS,
  ...VIDEO_EXTENSIONS,
] as const;

export type DirectUploadCategory = "document" | "audio" | "image" | "video";

export function classifyProjectUploadExtension(filename: string): {
  ext: string;
  category: DirectUploadCategory;
} | null {
  const clean = path.basename(filename || "").trim().toLowerCase();
  const ext = clean.includes(".") ? clean.split(".").pop() ?? "" : "";
  if ((DOC_EXTENSIONS as readonly string[]).includes(ext)) return { ext, category: "document" };
  if ((AUDIO_EXTENSIONS as readonly string[]).includes(ext)) return { ext, category: "audio" };
  if ((IMAGE_EXTENSIONS as readonly string[]).includes(ext)) return { ext, category: "image" };
  if ((VIDEO_EXTENSIONS as readonly string[]).includes(ext)) return { ext, category: "video" };
  return null;
}

export const DIRECT_UPLOAD_MAX_BYTES: Record<DirectUploadCategory, number> = {
  document: 20 * 1024 * 1024, // 20 MB scripts/docs
  audio: 40 * 1024 * 1024,    // 40 MB tracks
  image: 10 * 1024 * 1024,    // 10 MB high-res stills (compressed to WebP)
  video: 200 * 1024 * 1024,   // 200 MB local fallback (larger films use Bunny Stream)
};

export const MIME_BY_EXT: Readonly<Record<string, string>> = {
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  fdx: "application/xml",
  fountain: "text/plain; charset=utf-8",
  txt: "text/plain; charset=utf-8",
  rtf: "application/rtf",
  mp3: "audio/mpeg",
  wav: "audio/wav",
  aac: "audio/aac",
  flac: "audio/flac",
  m4a: "audio/mp4",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  mp4: "video/mp4",
  mov: "video/quicktime",
};
