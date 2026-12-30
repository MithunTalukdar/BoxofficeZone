import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";
import { invoiceNumberFor } from "@/lib/server/membership-invoice";

export async function GET(req: Request) {
  const { error } = await requireChannelPermission("memberships", "view");
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim() ?? "";
  const role = searchParams.get("role");
  const status = searchParams.get("status");
  const pendingOnly = searchParams.get("pendingOnly") === "1";

  const subs = await prisma.membershipSubscription.findMany({
    where: {
      ...(role ? { role } : {}),
      ...(pendingOnly ? { cancellationStatus: "Pending" } : status ? { status } : {}),
      ...(q
        ? {
            OR: [
              { user: { name: { contains: q, mode: "insensitive" } } },
              { user: { email: { contains: q, mode: "insensitive" } } },
              { id: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    include: { user: { select: { id: true, name: true, email: true, image: true } } },
    orderBy: pendingOnly ? { cancellationRequestedAt: "desc" } : { purchasedAt: "desc" },
    take: 300,
  });

  const data = subs.map((s) => ({
    id: s.id,
    invoiceNumber: invoiceNumberFor(s),
    user: s.user,
    role: s.role,
    planId: s.planId,
    billing: s.billing,
    paidVia: s.paidVia,
    amount: Number(s.amount),
    couponCode: s.couponCode,
    status: s.status,
    purchasedAt: s.purchasedAt.toISOString(),
    expiresAt: s.expiresAt.toISOString(),
    cancelledAt: s.cancelledAt?.toISOString() ?? null,
    refundAmount: s.refundAmount != null ? Number(s.refundAmount) : null,
    cancellationStatus: s.cancellationStatus,
    cancellationRequestedAt: s.cancellationRequestedAt?.toISOString() ?? null,
    cancellationRejectionReason: s.cancellationRejectionReason,
  }));

  return NextResponse.json({ data: { subscriptions: data, total: data.length } });
}
