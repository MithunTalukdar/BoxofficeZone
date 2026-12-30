"use client";

import { useEffect, useState } from "react";
import { STREAMING_PLANS, type StreamingPlanDef, type StreamingPlanId } from "./orgStreamingPlanShared";

// Screening/streaming plan prices are admin-editable (organizer-only, see
// the admin Pricing panel) — this always reflects whatever is currently
// fetched from GET /api/v1/pricing/streaming-plan, falling back to the
// hardcoded STREAMING_PLANS defaults until that resolves.
export function useStreamingPlanPricing(): Record<StreamingPlanId, StreamingPlanDef> {
  const [pricing, setPricing] = useState<Record<StreamingPlanId, StreamingPlanDef>>(STREAMING_PLANS);
  useEffect(() => {
    fetch("/api/v1/pricing/streaming-plan")
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => { if (json?.data) setPricing(json.data); })
      .catch(() => {});
  }, []);
  return pricing;
}
