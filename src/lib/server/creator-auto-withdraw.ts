import { prisma } from "@/lib/auth";
import { logActivity } from "@/lib/activity-log";
import { AUTO_WITHDRAW_THRESHOLD, getCreatorAvailableBalance, snapshotCreatorPayoutDestination } from "@/lib/server/creator-payouts";
import { getPayoutMethodExtras } from "@/lib/server/payout-method-extras";

// Monthly sweep for creators on the "auto" payout preference: once their
// available wallet balance crosses AUTO_WITHDRAW_THRESHOLD, a withdrawal
// request is generated on their behalf (still admin-approved/paid the same
// as an on-demand request — see src/lib/server/creator-payouts.ts — this
// just removes the need for the creator to ask). Skips anyone with no
// payout method saved, or who already has a request in flight.
export async function runCreatorAutoWithdrawSweep(): Promise<{ checked: number; created: number }> {
  const eligibleSettings = await prisma.creatorPayoutSettings.findMany({
    where: { preference: "auto", method: { not: null } },
  });

  let created = 0;
  for (const settings of eligibleSettings) {
    const hasInFlight = await prisma.creatorPayoutRequest.findFirst({
      where: { creatorId: settings.userId, status: { in: ["Processing", "Approved"] } },
      select: { id: true },
    });
    if (hasInFlight) continue;

    const { available } = await getCreatorAvailableBalance(settings.userId);
    if (available < AUTO_WITHDRAW_THRESHOLD) continue;

    const extras = await getPayoutMethodExtras("creator", settings.userId);
    const autoRequest = await prisma.creatorPayoutRequest.create({
      data: {
        creatorId: settings.userId,
        type: "auto",
        amount: available,
        feePct: 0,
        feeAmount: 0,
        netAmount: available,
        method: settings.method,
        destinationSnapshot: snapshotCreatorPayoutDestination(settings, extras),
      },
    });
    await logActivity(prisma, {
      action: "creator_payout.request",
      actor: { id: null, role: "system" },
      entityType: "CreatorPayoutRequest",
      entityId: autoRequest.id,
      summary: `Auto-withdraw generated a $${available.toFixed(2)} withdrawal request for a creator.`,
      metadata: { creatorId: settings.userId, amount: available, type: "auto", method: settings.method },
    }).catch((err) => console.error("Failed to log auto creator_payout.request:", err));
    created++;
  }

  return { checked: eligibleSettings.length, created };
}
