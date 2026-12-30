"use client";

import { useEffect, useState } from "react";
import { pollVideoProcessing } from "@/lib/pollVideoProcessing";

// Renders optimistically (no added delay for the overwhelmingly common case
// of a long-since-processed video) but starts a background check the moment
// it becomes `active`, and flips to "processing" if that check finds Bunny
// hasn't finished encoding yet — the caller then swaps the iframe for a
// "still processing" message and this hook keeps polling until it resolves.
export function useVideoReadiness(videoLink: string | null, active: boolean) {
  const [state, setState] = useState<"unknown" | "ready" | "processing" | "failed">("unknown");

  const source = active ? videoLink : null;
  const [lastSource, setLastSource] = useState(source);
  if (source !== lastSource) {
    setLastSource(source);
    setState("unknown");
  }
  useEffect(() => {
    if (!active || !videoLink) return;
    let cancelled = false;
    let stopPolling: (() => void) | undefined;

    fetch(`/api/v1/public/video-status?link=${encodeURIComponent(videoLink)}`)
      .then((res) => res.json())
      .then((json) => {
        if (cancelled) return;
        const data = json?.data as { ready?: boolean; failed?: boolean } | undefined;
        if (data?.ready) {
          setState("ready");
          return;
        }
        if (data?.failed) {
          setState("failed");
          return;
        }
        // Not ready yet — swap the optimistic render for the real "still
        // processing" state and poll until it resolves.
        setState("processing");
        stopPolling = pollVideoProcessing(videoLink, {
          onReady: () => !cancelled && setState("ready"),
          onFailed: () => !cancelled && setState("failed"),
          onTimeout: () => !cancelled && setState("failed"),
        });
      })
      .catch(() => {
        // Status check itself failed (network hiccup) — leave it as
        // "unknown" so the optimistic iframe render stands rather than
        // punishing a real visitor for our own status endpoint being down.
      });

    return () => {
      cancelled = true;
      stopPolling?.();
    };
  }, [videoLink, active]);

  return state;
}
