import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireOrganizerAccess } from "@/lib/organizer-auth";

// The organizer's own real payout history — no admin-only fields
// (approvedByAdminId etc.) exposed.
export async function GET() {
  const { organizerId, error } = await requireOrganizerAccess("finance", "view");
  if (error) return error;

  const payouts = await prisma.payout.findMany({
    where: { organizerId },
    select: {
      id: true,
      type: true,
      periodLabel: true,
      festival: { select: { name: true } },
      grossAmount: true,
      feePct: true,
      feeAmount: true,
      netAmount: true,
      method: true,
      status: true,
      referenceNote: true,
      approvedAt: true,
      paidAt: true,
      rejectedAt: true,
      rejectedReason: true,
      createdAt: true,
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ data: payouts });
}
