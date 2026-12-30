"use client";

import { useEffect, useState } from "react";
import { sharedGet } from "./sharedGet";

type Workspace = { type: string; permissions?: unknown; creatorName?: string | null } | null;

// Only a successful response can establish a personal workspace. Refresh on
// focus so a revoked membership does not keep an old view mounted indefinitely.
export function useWorkspaceContext() {
  const [state, setState] = useState<{ context: Workspace; loading: boolean; unavailable: boolean }>({
    context: null, loading: true, unavailable: false,
  });
  useEffect(() => {
    let generation = 0;
    async function refresh() {
      const current = ++generation;
      try {
        const response = await sharedGet("/api/v1/account/context");
        if (!response.ok) throw Error("Workspace unavailable");
        const { data } = await response.json();
        if (data !== null && typeof data?.type !== "string") throw Error("Invalid workspace");
        if (current === generation) setState({ context: data, loading: false, unavailable: false });
      } catch {
        if (current === generation) setState({ context: null, loading: false, unavailable: true });
      }
    }
    void refresh();
    window.addEventListener("focus", refresh);
    return () => {
      generation++;
      window.removeEventListener("focus", refresh);
    };
  }, []);
  return state;
}
