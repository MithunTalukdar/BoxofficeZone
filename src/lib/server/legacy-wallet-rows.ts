/**
 * Streaming-plan purchases used to write a WalletAdjustment *as well as* the
 * OrganizerStreamingPlan row, which listed the same purchase twice in Payments
 * & Expenses. The purchase route no longer creates that adjustment (the plan
 * row is the record, matching how invite-credit packs are billed), but rows
 * written before that change are still in the database — skip them wherever the
 * plan row itself is already listed.
 *
 * Matches the reason string the old route wrote: `Streaming Plan purchase — X`.
 */
export function isLegacyStreamingPlanWalletRow(reason: string): boolean {
  return reason.startsWith("Streaming Plan purchase");
}
