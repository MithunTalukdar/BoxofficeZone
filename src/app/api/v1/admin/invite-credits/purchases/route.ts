import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";

// Read-only purchase history for the admin "Invite Credit Purchases" page —
// every InviteCreditPurchase, newest first, optionally filtered by a search
// term matched against the organizer's name/email.
export async function GET(request: Request) {
  const { error } = await requireChannelPermission("invite-credit-purchases", "view");
  if (error) return error;

  const q = new URL(request.url).searchParams.get("q")?.trim();

  const rows = await prisma.inviteCreditPurchase.findMany({
    where: q
      ? {
          organizer: {
            OR: [
              { name: { contains: q, mode: "insensitive" } },
              { email: { contains: q, mode: "insensitive" } },
            ],
          },
        }
      : undefined,
    include: { organizer: { select: { id: true, name: true, email: true } } },
    orderBy: { purchasedAt: "desc" },
    take: 300,
  });

  const data = rows.map((r) => ({
    id: r.id,
    organizer: { id: r.organizer.id, name: r.organizer.name, email: r.organizer.email },
    credits: r.credits,
    creditsUsed: r.creditsUsed,
    billing: r.billing,
    amount: Number(r.amount),
    currency: r.currency,
    chargedAmount: r.chargedAmount == null ? null : Number(r.chargedAmount),
    paidVia: r.paidVia,
    purchasedAt: r.purchasedAt,
    expiresAt: r.expiresAt,
    status: r.expiresAt.getTime() < Date.now() ? "expired" : "active",
  }));

  return NextResponse.json({ data });
}
