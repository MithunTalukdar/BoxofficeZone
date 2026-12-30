"use client";

// Shared by every "upload a video" surface in the app (creator project
// upload, public project page embed) — after a video finishes uploading to
// Bunny, the bytes have arrived but it still needs time to encode before
// it's actually playable (see getBunnyVideoStatus in src/lib/bunny.ts). Polls the public, unauthenticated status endpoint every
// 5 seconds (same cadence the organizer screening panel already uses) until
// Bunny reports ready/failed, or `timeoutMs` elapses.
const POLL_INTERVAL_MS = 5000;
const DEFAULT_TIMEOUT_MS = 10 * 60 * 1000; // 10 minutes — generous for a large file

export function pollVideoProcessing(
  link: string,
  callbacks: { onReady: () => void; onFailed: () => void; onTimeout?: () => void },
  timeoutMs: number = DEFAULT_TIMEOUT_MS,
): () => void {
  let cancelled = false;
  const startedAt = Date.now();

  const tick = async () => {
    if (cancelled) return;
    try {
      const res = await fetch(`/api/v1/public/video-status?link=${encodeURIComponent(link)}`);
      const json = await res.json().catch(() => null);
      const data = json?.data as { ready?: boolean; failed?: boolean } | undefined;
      if (cancelled) return;
      if (data?.ready) {
        callbacks.onReady();
        return;
      }
      if (data?.failed) {
        callbacks.onFailed();
        return;
      }
    } catch {
      // Network hiccup — just retry on the next tick rather than giving up.
    }
    if (cancelled) return;
    if (Date.now() - startedAt > timeoutMs) {
      // Taking unusually long — stop polling, but this isn't necessarily a
      // real failure (the video may well still finish on Bunny's side), so
      // it gets its own callback distinct from a genuine transcode error.
      (callbacks.onTimeout ?? callbacks.onFailed)();
      return;
    }
    timer = setTimeout(tick, POLL_INTERVAL_MS);
  };

  let timer: ReturnType<typeof setTimeout> = setTimeout(tick, POLL_INTERVAL_MS);

  return () => {
    cancelled = true;
    clearTimeout(timer);
  };
}
