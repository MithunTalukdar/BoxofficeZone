import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";
import { computeRefund } from "@/lib/membership";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireChannelPermission("memberships", "view");
  if (error) return error;
  const { id } = await params;

  const sub = await prisma.membershipSubscription.findUnique({ where: { id } });
  if (!sub) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Subscription not found." } }, { status: 404 });
  }

  const subLike = { planId: sub.planId, billing: sub.billing, paidVia: sub.paidVia, amount: Number(sub.amount), purchasedAt: sub.purchasedAt };
  const now = new Date();
  const standard = computeRefund(subLike, now, { includeCurrentMonth: false });
  const full = computeRefund(subLike, now, { includeCurrentMonth: true });

  return NextResponse.json({
    data: {
      billing: sub.billing,
      paidVia: sub.paidVia,
      destination: sub.paidVia === "wallet" ? "wallet" : "bank",
      standard,
      full,
      accessUntil: sub.expiresAt.toISOString(),
    },
  });
}
