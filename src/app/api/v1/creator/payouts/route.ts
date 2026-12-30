import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireCreatorAccess } from "@/lib/creator-auth";

// The creator's real payout/withdrawal history, with the underlying earnings
// each one claimed — backs the Payouts tab's per-festival breakdown. Mirrors
// GET /api/v1/organizer/payouts (no admin-only fields like approvedByAdminId
// exposed).
export async function GET() {
  const { creatorId, error } = await requireCreatorAccess("finance", "view");
  if (error) return error;

  const requests = await prisma.creatorPayoutRequest.findMany({
    where: { creatorId: creatorId! },
    select: {
      id: true,
      type: true,
      amount: true,
      feePct: true,
      feeAmount: true,
      netAmount: true,
      method: true,
      destinationSnapshot: true,
      status: true,
      referenceNote: true,
      approvedAt: true,
      paidAt: true,
      rejectedAt: true,
      rejectedReason: true,
      requestedAt: true,
      creatorEarnings: {
        select: {
          id: true,
          projectTitle: true,
          festivalName: true,
          grossAmount: true,
          platformFee: true,
          netAmount: true,
          currency: true,
          netAmountUsd: true,
          createdAt: true,
        },
        orderBy: { createdAt: "desc" },
      },
    },
    orderBy: { requestedAt: "desc" },
  });

  return NextResponse.json({ data: requests });
}
