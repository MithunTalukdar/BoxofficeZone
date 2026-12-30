import { hasConfiguredDatabase } from "@/lib/db-configured";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { mapTicketTypesToConfig } from "@/lib/ticket-mapper";
import { getFestivalTicketFeePct } from "@/lib/server/ticket-fee";
import { festivalDirectLinkOr } from "@/lib/server/public-festivals";

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  if (!hasConfiguredDatabase()) {
    return NextResponse.json({ error: { code: "UNAVAILABLE", message: "Cannot check ticket availability." } }, { status: 503 });
  }

  const festival = await prisma.festival.findFirst({
    where: { slug, OR: festivalDirectLinkOr() },
    select: {
      id: true,
      membership: true,
      organizerId: true,
      venues: {
        orderBy: { sortOrder: "asc" },
        select: { id: true, name: true, address: true, assignedDates: true },
      },
    },
  });

  if (!festival) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Festival not found." } }, { status: 404 });
  }

  const [ticketTypes, orders, programs, holds] = await Promise.all([
    prisma.ticketType.findMany({
      where: { festivalId: festival.id, archived: false },
      orderBy: { sortOrder: "asc" },
      include: { venueDates: { select: { venueId: true, title: true, date: true, time: true, timeTo: true } } },
    }),
    prisma.ticketOrder.groupBy({
      by: ["ticketTypeId"],
      where: { festivalId: festival.id, status: { not: "Refunded" } },
      _sum: { quantity: true, refundedQuantity: true },
    }),
    prisma.festivalProgram.findMany({
      where: { festivalId: festival.id, fileUrl: { not: null } },
      orderBy: { sortOrder: "asc" },
      select: { id: true, name: true, fileName: true, fileUrl: true },
    }),
    prisma.ticketHold.groupBy({
      by: ["ticketTypeId"],
      where: { ticketType: { festivalId: festival.id }, expiresAt: { gt: new Date() } },
      _sum: { quantity: true },
    }),
  ]);

  const orderedQtyByType: Record<string, number> = {};
  for (const o of orders) {
    orderedQtyByType[o.ticketTypeId] = (o._sum.quantity ?? 0) - (o._sum.refundedQuantity ?? 0);
  }

  for (const hold of holds) {
    orderedQtyByType[hold.ticketTypeId] = (orderedQtyByType[hold.ticketTypeId] ?? 0) + (hold._sum.quantity ?? 0);
  }

  const feePct = await getFestivalTicketFeePct(prisma, festival);
  const config = mapTicketTypesToConfig(
    ticketTypes.map((t) => ({ ...t, price: t.price.toString() })),
    orderedQtyByType,
    false,
    feePct,
  );

  return NextResponse.json({
    data: {
      festivalId: festival.id,
      venues: festival.venues,
      programs: programs.map((p) => ({ id: p.id, name: p.name, fileName: p.fileName ?? "", fileUrl: p.fileUrl ?? "" })),
      ...config,
    },
  });
}
