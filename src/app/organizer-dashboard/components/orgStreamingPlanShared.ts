export type StreamingPlanId = "basic" | "standard" | "premium";

export type StreamingPlanDef = {
  id: StreamingPlanId;
  name: string;
  price: number;
  features: string;
  storageGB: number;
};

// Storage is sized off a rough ~25GB-per-film estimate (a festival-grade H.264/ProRes
// screening master plus a couple of derivative renditions) applied to what each plan
// used to cap by film count (10 / 30 / 100 films) — not a real-world benchmark, just a
// simple conversion so the plans keep their existing relative sizing.
export const STREAMING_PLANS: Record<StreamingPlanId, StreamingPlanDef> = {
  basic: { id: "basic", name: "Basic", price: 49, features: "Screening, Service fee, Payment fee", storageGB: 250 },
  standard: { id: "standard", name: "Standard", price: 99, features: "Screening, Service fee, Payment fee", storageGB: 750 },
  premium: { id: "premium", name: "Premium", price: 199, features: "Screening, Service fee, Payment fee", storageGB: 2500 },
};

// Shape returned by GET/POST /api/v1/organizer/streaming-plan — the
// server-side, DB-backed record (see prisma OrganizerStreamingPlan).
export type StreamingPlanRecord = {
  planId: StreamingPlanId;
  storageGB: number;
  price: number;
  paidVia: "direct" | "wallet";
  purchasedAt: string; // ISO date
};

export function formatStorage(gb: number): string {
  return gb >= 1000 ? `${(gb / 1000).toFixed(1).replace(/\.0$/, "")} TB` : `${gb} GB`;
}

// Same ~25GB-per-film estimate the plan storage sizes were derived from
// (see STREAMING_PLANS above) — surfaced back to the organizer as a rough
// "how many screening events fit" figure, not a real per-event cap the
// platform enforces.
const AVG_EVENT_SIZE_GB = 25;

export function estimatedEventCapacity(storageGB: number): number {
  return Math.round(storageGB / AVG_EVENT_SIZE_GB);
}
