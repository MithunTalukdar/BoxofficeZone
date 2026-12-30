"use client";

import { useEffect, useEffectEvent, useState } from "react";

// A new filter or explicit refresh owns a new request. Never publish a response
// from an obsolete filter, including a request superseded by browser navigation.
export function usePanelRequest(key: string, request: (signal: AbortSignal) => Promise<void>, onError: () => void = () => {}) {
  const [revision, setRevision] = useState(0);
  const [finished, setFinished] = useState<string | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const version = JSON.stringify([key, revision]);
  const run = useEffectEvent(request);
  const fail = useEffectEvent(onError);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    async function fetchPanel() {
      try {
        await run(signal);
        if (!signal.aborted) setFailed(null);
      } catch {
        if (!signal.aborted) {
          setFailed(version);
          fail();
        }
      } finally {
        if (!signal.aborted) setFinished(version);
      }
    }
    void fetchPanel();
    return () => controller.abort();
  }, [version]);

  return { loading: finished !== version, failed: failed === version, reload: () => setRevision(value => value + 1) };
}

export async function panelJson(url: string, signal: AbortSignal) {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error("Dashboard request failed");
  return response.json();
}
