"use client";

import { useEffect, useState } from "react";
import { features, type Feature, type Plan, type Workspace } from "@/lib/plan-access";

export function usePlanTools(role: Workspace, section: string, membership?: string) {
  const [access, setAccess] = useState<{ allowed: Feature[]; plan: Plan } | null>(null);
  useEffect(() => {
    let current: AbortController | undefined;
    function refresh() {
      current?.abort();
      const controller = new AbortController();
      current = controller;
      fetch("/api/v1/dashboard-access?role=" + role, { cache: "no-store", signal: controller.signal })
        .then(async r => r.ok ? (await r.json()).data : null)
        .then(data => {
          if (!controller.signal.aborted) setAccess(data && Array.isArray(data.allowed) ? data : null);
        })
        .catch(() => { if (!controller.signal.aborted) setAccess(null); });
    }
    refresh();
    window.addEventListener("focus", refresh);
    return () => { current?.abort(); window.removeEventListener("focus", refresh); };
  }, [role, section, membership]);

  function visible(id: string) {
    if (!features.some(feature => feature === id)) return true;
    // Keep upgrade links for lower tiers. Explicitly disabled tools are hidden.
    if (id !== "design-services" && access && access.plan !== "premium") return true;
    return access?.allowed.some(feature => feature === id) ?? false;
  }
  return { visible, plan: access?.plan };
}
