import { hasConfiguredDatabase } from "@/lib/db-configured";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";

// Publicly-listable membership coupons — the general-audience ones an admin
// created without restricting to a specific user (see
// src/app/admin/components/AdminMembershipCouponsPanel.tsx). Per-user
// coupons (userId set) stay out of this list since they aren't meant to be
// advertised to everyone; they're still redeemable by code at checkout.
export async function GET(request: Request) {
  const role = new URL(request.url).searchParams.get("role");
  if (role !== "creator" && role !== "organizer") {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "role must be 'creator' or 'organizer'." } },
      { status: 400 },
    );
  }

  if (!hasConfiguredDatabase()) return NextResponse.json({ data: [] });
  const now = new Date();
  const coupons = await prisma.membershipCoupon.findMany({
    where: {
      status: "active",
      userId: null,
      role: { in: [role, "both"] },
      OR: [{ expiresAt: null }, { expiresAt: { gt: now } }],
    },
    orderBy: { discountPercent: "desc" },
    take: 20,
  });

  const data = coupons
    .filter((c) => c.maxRedemptions === null || c.currentRedemptions < c.maxRedemptions)
    .map((c) => ({
      code: c.code,
      discountPercent: Number(c.discountPercent),
      expiresAt: c.expiresAt ? c.expiresAt.toISOString() : null,
    }));

  return NextResponse.json({ data });
}
