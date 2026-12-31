// Server-only persistence helpers for Stripe, Cashfree, and Credit/Debit Card
// payout method extras (backed by boz-kv). Re-exports client-safe helpers.
import { kvGet, kvSet } from "@/lib/server/boz-store";
import type { PayoutMethodExtras } from "@/lib/payout-methods";

export {
  PAYOUT_METHOD_KEYS,
  PAYOUT_METHOD_OPTIONS,
  cleanExtraFieldsForMethod,
  containsRawCardNumber,
  formatMaskedPayoutDestination,
  formatPayoutMethodLabel,
  mergePayoutSettingsWithExtras,
  payoutExtrasFieldsSchema,
  validateExtraPayoutMethod,
  type PayoutMethodExtras,
  type PayoutMethodKey,
} from "@/lib/payout-methods";

export async function getPayoutMethodExtras(
  role: "creator" | "organizer",
  userId: string,
): Promise<PayoutMethodExtras> {
  const saved = await kvGet<PayoutMethodExtras>(`payout-method-${role}`, userId);
  return saved ?? {};
}

export async function setPayoutMethodExtras(
  role: "creator" | "organizer",
  userId: string,
  extras: PayoutMethodExtras,
): Promise<void> {
  await kvSet(`payout-method-${role}`, userId, extras);
}
