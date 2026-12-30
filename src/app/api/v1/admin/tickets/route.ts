import { NextResponse } from "next/server";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";

export async function GET(req: Request) {
  const { error } = await requireChannelPermission("tickets", "view");
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim() ?? "";
  const status = searchParams.get("status");
  const festivalId = searchParams.get("festivalId");

  const orders = await prisma.ticketOrder.findMany({
    where: {
      ...(status ? { status } : {}),
      ...(festivalId ? { festivalId } : {}),
      ...(q
        ? {
            OR: [
              { buyerName: { contains: q, mode: "insensitive" } },
              { buyerEmail: { contains: q, mode: "insensitive" } },
              { bookingRef: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    select: {
      id: true,
      bookingRef: true,
      buyerName: true,
      buyerEmail: true,
      quantity: true,
      refundedQuantity: true,
      unitPrice: true,
      total: true,
      // quantity/total above are always the ORIGINAL purchase (never shrunk
      // by a refund — see the schema comment on TicketOrder.refundedQuantity);
      // refundAmount is what actually moved. The UI shows both — the
      // original struck through next to the refunded amount — rather than
      // reading a refunded booking as if it were simply worth $0.
      refundAmount: true,
      currency: true,
      status: true,
      discountCode: true,
      createdAt: true,
      source: true,
      paidVia: true,
      cancellationStatus: true,
      festival: { select: { id: true, name: true, slug: true } },
      ticketType: { select: { name: true, type: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 300,
  });

  const ordersWithActiveQty = orders.map((o) => ({ ...o, activeQuantity: o.quantity - o.refundedQuantity }));

  // Net (still-active) revenue — total minus the face value of whatever's
  // since been refunded — computed in SQL since it needs each row's own
  // unitPrice, across every order ever placed (not just the 300 shown above).
  const [totals] = await prisma.$queryRaw<{ totalRevenue: unknown; totalOrders: bigint }[]>(
    Prisma.sql`SELECT COALESCE(SUM("total" - "unitPrice" * "refundedQuantity"), 0) AS "totalRevenue", COUNT(*) AS "totalOrders" FROM "ticket_order"`,
  );

  // Populated from whatever's loaded so far, not reset per-filter — mirrors
  // AdminRefundsPanel's own festival dropdown so the list keeps every
  // festival seen this session rather than collapsing to one entry once a
  // festival filter narrows the underlying query.
  const festivals = await prisma.festival.findMany({
    select: { id: true, name: true },
    where: { ticketOrders: { some: {} } },
    orderBy: { name: "asc" },
  });

  return NextResponse.json({
    data: { orders: ordersWithActiveQty, totalRevenue: Number(totals?.totalRevenue ?? 0), totalOrders: Number(totals?.totalOrders ?? 0), festivals },
  });
}

// "Refunded" deliberately isn't accepted here — flipping the status string
// alone moves no real money and leaves refundedQuantity/refundAmount
// untouched, which is exactly the fake-refund gap this used to allow (see
// POST /api/v1/admin/tickets/[id]/refund for the real, gateway-calling
// version). "Cancelled" carries no such implication (no money is claimed to
// have moved), so it's still a safe plain status flip.
const patchSchema = z.object({
  orderId: z.string().min(1),
  status: z.enum(["Confirmed", "Cancelled"]),
});

export async function PATCH(req: Request) {
  const { error } = await requireChannelPermission("tickets", "edit");
  if (error) return error;

  const body = await req.json().catch(() => null);
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid payload." } }, { status: 400 });
  }

  const updated = await prisma.ticketOrder.update({
    where: { id: parsed.data.orderId },
    data: { status: parsed.data.status },
    select: { id: true, status: true },
  });

  return NextResponse.json({ data: updated });
}
