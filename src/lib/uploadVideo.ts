"use client";

import { Upload } from "tus-js-client";
import { postWithProgress } from "@/lib/uploadWithProgress";

export type BunnyUploadTicket = {
  endpoint: string;
  libraryId: string;
  videoId: string;
  expires: number;
  signature: string;
  link: string;
  uploadUrl: string;
};

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

// Sends the file straight from the browser to Bunny, resumably — it doesn't
// pass through our server, so size isn't limited by what fits in its memory.
export function uploadToBunny(file: File, ticket: BunnyUploadTicket, onProgress: (pct: number) => void): Promise<void> {
  return new Promise((resolve, reject) => {
    const upload = new Upload(file, {
      endpoint: ticket.endpoint,
      // Created by our server with the file's exact length — Bunny refuses
      // anything larger.
      uploadUrl: ticket.uploadUrl,
      retryDelays: [0, 3000, 5000, 10000, 20000, 60000],
      headers: {
        AuthorizationSignature: ticket.signature,
        AuthorizationExpire: String(ticket.expires),
        VideoId: ticket.videoId,
        LibraryId: ticket.libraryId,
      },
      metadata: { filetype: file.type, title: file.name },
      // A stored upload URL belongs to one video. Every attempt here gets a
      // fresh video, so resuming an old URL would send the bytes to that one
      // and leave the new video empty.
      storeFingerprintForResuming: false,
      onError: reject,
      onProgress: (sent, total) => onProgress(total ? Math.round((sent / total) * 100) : 0),
      onSuccess: () => resolve(),
    });
    upload.start();
  });
}

type UploadResponse = {
  data?: { link: string; sizeMB?: number; claimToken?: string; ticket?: BunnyUploadTicket };
  error?: { message?: string };
};

/**
 * Shared by the creator and no-login upload surfaces: asks `endpoint` for
 * what to do with this file, then does it. An image is sent inline and
 * stored locally; a video gets an upload ticket and goes direct to Bunny.
 */
export async function uploadMediaFile(
  endpoint: string,
  file: File,
  onProgress: (pct: number) => void,
): Promise<{ link: string; sizeMB?: number; claimToken?: string }> {
  const body = file.type.startsWith("image/")
    ? { title: file.name, videoData: await readAsDataUrl(file) }
    : { title: file.name, sizeBytes: file.size };

  const { ok, json } = await postWithProgress(endpoint, body, (pct) => {
    if ("videoData" in body) onProgress(pct);
  });
  const parsed = json as UploadResponse | null;
  if (!ok || !parsed?.data) throw new Error(parsed?.error?.message || "Couldn't upload that file. Please try again.");

  const { ticket, ...result } = parsed.data;
  if (ticket) {
    try {
      await uploadToBunny(file, ticket, onProgress);
    } catch (err) {
      console.error("Video upload failed:", err);
      fetch(endpoint, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ link: result.link, claimToken: result.claimToken }),
      }).catch(() => {});
      throw new Error("Couldn't upload that video. Please check your connection and try again.");
    }
  }
  return result;
}
