// Zero-migration atomic payment intent & replay-protection ledger backed by
// the existing Verification table (`boz-kv:*`). Works identically on both
// PostgreSQL and MongoDB Atlas (`BOZ_DB_DRIVER=mongodb`).
import crypto from "node:crypto";
import { prisma } from "@/lib/auth";
import { kvGet, kvSet } from "@/lib/server/boz-store";

export type ExtraGatewayName = "stripe" | "cashfree" | "card";
export type ActiveProcessorName = "stripe" | "cashfree" | "razorpay";
export type CheckoutFlowType =
  | "ticket"
  | "submission"
  | "donation"
  | "creator_membership"
  | "organizer_membership"
  | "invite_credits"
  | "streaming_plan"
  | "award_prize"
  | "marketing"
  | "workshop";

export interface StoredPaymentIntent {
  id: string;
  flow: CheckoutFlowType;
  requestedGateway: ExtraGatewayName;
  processor: "stripe" | "cashfree";
  orderId: string;
  amount: number;
  currency: string;
  userId: string | null;
  customerEmail: string;
  returnPath: string;
  payload: Record<string, unknown>;
  status: "pending" | "fulfilled" | "failed";
  paymentId?: string;
  entityType?: string;
  entityId?: string;
  resultSummary?: Record<string, unknown>;
  failureReason?: string;
  createdAt: string;
  fulfilledAt?: string;
}

export interface EntityGatewayRef {
  gateway: ExtraGatewayName;
  processor: "stripe" | "cashfree";
  orderId: string;
  paymentId: string;
  amount: number;
  currency: string;
  entityType: string;
  entityId: string;
  createdAt: string;
}

const INTENT_TTL_MS = 24 * 60 * 60 * 1000;

export function createIntentId(): string {
  return `boz_${Date.now().toString(36)}_${crypto.randomBytes(6).toString("hex")}`;
}

export async function savePaymentIntent(intent: StoredPaymentIntent): Promise<void> {
  await kvSet("pay-intent", intent.id, intent, INTENT_TTL_MS);
}

export async function getPaymentIntent(intentId: string): Promise<StoredPaymentIntent | null> {
  if (!intentId || !/^boz_[a-z0-9_]+$/i.test(intentId)) return null;
  return kvGet<StoredPaymentIntent>("pay-intent", intentId);
}

export async function updatePaymentIntent(
  intentId: string,
  patch: Partial<StoredPaymentIntent>,
): Promise<StoredPaymentIntent | null> {
  const existing = await getPaymentIntent(intentId);
  if (!existing) return null;
  const next: StoredPaymentIntent = { ...existing, ...patch };
  await savePaymentIntent(next);
  return next;
}

/**
 * Atomically claims a provider payment reference so the same Stripe
 * PaymentIntent / Session or Cashfree Payment can NEVER fulfill two orders.
 * Uses `prisma.verification.create` with a deterministic primary key (`id`),
 * enforcing unique P2002 conflict protection on both PostgreSQL and MongoDB.
 */
export async function claimPaymentReference(
  processor: "stripe" | "cashfree",
  paymentId: string,
  meta: { intentId: string; flow: CheckoutFlowType; amount: number; currency: string },
): Promise<boolean> {
  const id = `boz-kv:pay-ref:${processor}:${paymentId}`;
  try {
    await prisma.verification.create({
      data: {
        id,
        identifier: `boz-kv:pay-ref:${processor}`,
        value: JSON.stringify({ ...meta, processor, paymentId, claimedAt: new Date().toISOString() }),
        expiresAt: new Date("2099-12-31T23:59:59.000Z"),
      },
    });
    return true;
  } catch (err) {
    if (typeof err === "object" && err !== null && (err as { code?: string }).code === "P2002") {
      return false;
    }
    throw err;
  }
}

export async function linkEntityGatewayRef(ref: EntityGatewayRef): Promise<void> {
  await kvSet("entity-pay", `${ref.entityType}:${ref.entityId}`, ref);
}

export async function getEntityGatewayRef(
  entityType: string,
  entityId: string,
): Promise<EntityGatewayRef | null> {
  return kvGet<EntityGatewayRef>("entity-pay", `${entityType}:${entityId}`);
}
