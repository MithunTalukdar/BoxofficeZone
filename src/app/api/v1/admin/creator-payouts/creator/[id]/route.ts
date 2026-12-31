import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";
import { getCreatorAvailableBalance } from "@/lib/server/creator-payouts";
import { getPayoutMethodExtras, mergePayoutSettingsWithExtras } from "@/lib/server/payout-method-extras";

// A single creator's full payout profile — their saved payout method (full
// details, not a masked snapshot), live available balance, running totals
// by status, and every withdrawal request they've ever made. Backs the
// creator drill-down in AdminCreatorPayoutsPanel — mirrors
// src/app/api/v1/admin/payouts/organizer/[id]/route.ts.
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireChannelPermission("creator-payouts", "view");
  if (error) return error;
  const { id } = await params;

  const creator = await prisma.user.findUnique({ where: { id }, select: { id: true, name: true, email: true } });
  if (!creator) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Creator not found." } }, { status: 404 });
  }

  const [rawSettings, requests, balance, extras] = await Promise.all([
    prisma.creatorPayoutSettings.findUnique({ where: { userId: id } }),
    prisma.creatorPayoutRequest.findMany({ where: { creatorId: id }, orderBy: { requestedAt: "desc" } }),
    getCreatorAvailableBalance(id),
    getPayoutMethodExtras("creator", id),
  ]);
  const settings = rawSettings ? mergePayoutSettingsWithExtras(rawSettings, extras) : null;

  const totals = requests.reduce(
    (acc, r) => {
      const net = Number(r.netAmount);
      if (r.status === "Processing") acc.processing += net;
      else if (r.status === "Approved") acc.approved += net;
      else if (r.status === "Paid") acc.paid += net;
      return acc;
    },
    { processing: 0, approved: 0, paid: 0 },
  );

  return NextResponse.json({ data: { creator, settings, requests, balance, totals } });
}
