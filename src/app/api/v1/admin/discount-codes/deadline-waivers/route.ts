import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";

// Deadline Waiver discount codes require admin sign-off before they're
// usable (see POST /api/v1/organizer/discount-codes and the isDeadlineWaiver
// gate in POST /api/v1/submissions) — this lists them for that review queue.
export async function GET(request: Request) {
  const { error } = await requireChannelPermission("deadline-waivers", "view");
  if (error) return error;

  const url = new URL(request.url);
  const status = url.searchParams.get("status"); // "pending_admin" | "active" | "rejected" | null (all)

  const codes = await prisma.discountCode.findMany({
    where: {
      isDeadlineWaiver: true,
      ...(status ? { status } : {}),
    },
    include: {
      festival: { select: { id: true, name: true, slug: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  const organizerIds = [...new Set(codes.map((c) => c.organizerId))];
  const organizers = organizerIds.length
    ? await prisma.user.findMany({ where: { id: { in: organizerIds } }, select: { id: true, name: true, email: true } })
    : [];
  const organizerById = new Map(organizers.map((o) => [o.id, o]));

  return NextResponse.json({
    data: codes.map((c) => {
      const organizer = organizerById.get(c.organizerId);
      return {
        id: c.id,
        code: c.code,
        status: c.status,
        festivalId: c.festival.id,
        festivalName: c.festival.name,
        festivalSlug: c.festival.slug,
        organizerName: organizer?.name ?? null,
        organizerEmail: organizer?.email ?? null,
        appliesTo: c.appliesTo,
        appliesToDeadlineLabel: c.appliesToDeadlineLabel,
        requestedExtendDays: c.requestedExtendDays,
        extendDays: c.extendDays,
        // A non-pure Deadline Waiver (e.g. a Discount code with "Also a
        // Deadline Waiver" checked) still carries a real discount value —
        // surfaced so the admin isn't reviewing it blind to that.
        hasDiscountValue: Number(c.value) > 0,
        discountSummary: Number(c.value) > 0 ? (c.type === "percentage" ? `${Number(c.value)}%` : `$${Number(c.value)} off`) : null,
        maxUses: c.maxUses,
        currentUses: c.currentUses,
        expiryDate: c.expiryDate ? c.expiryDate.toISOString() : null,
        createdAt: c.createdAt.toISOString(),
        adminNote: c.adminNote,
        adminDecisionAt: c.adminDecisionAt ? c.adminDecisionAt.toISOString() : null,
      };
    }),
  });
}
