import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireOrganizerMailOwner, getOrganizerFestival } from "@/lib/organizer-auth";

export async function GET() {
  const { session, error } = await requireOrganizerMailOwner();
  if (error) return error;

  const festival = await getOrganizerFestival(session!.user.id);
  if (!festival) {
    return NextResponse.json({ data: { festivalName: null, allAttendees: [], ticketTypes: [] } });
  }

  const [ticketTypes, orders] = await Promise.all([
    prisma.ticketType.findMany({ where: { festivalId: festival.id, archived: false }, orderBy: { sortOrder: "asc" } }),
    prisma.ticketOrder.findMany({ where: { festivalId: festival.id, status: "Confirmed" } }),
  ]);

  type Recipient = { id: string; name: string; email: string };
  const byType = new Map<string, { id: string; name: string; recipients: Recipient[] }>();
  const seenPerType = new Map<string, Set<string>>();
  for (const tt of ticketTypes) byType.set(tt.id, { id: tt.id, name: tt.name, recipients: [] });

  const allAttendees: Recipient[] = [];
  const seenAll = new Set<string>();

  for (const o of orders) {
    const emailKey = o.buyerEmail.toLowerCase();
    if (!seenAll.has(emailKey)) {
      seenAll.add(emailKey);
      allAttendees.push({ id: o.id, name: o.buyerName, email: o.buyerEmail });
    }
    const bucket = byType.get(o.ticketTypeId);
    if (!bucket) continue;
    const seenForType = seenPerType.get(o.ticketTypeId) ?? new Set<string>();
    seenPerType.set(o.ticketTypeId, seenForType);
    if (seenForType.has(emailKey)) continue;
    seenForType.add(emailKey);
    bucket.recipients.push({ id: o.id, name: o.buyerName, email: o.buyerEmail });
  }

  return NextResponse.json({
    data: {
      festivalName: festival.name,
      allAttendees,
      ticketTypes: Array.from(byType.values()),
    },
  });
}
