import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireOrganizerAccess, getOrganizerFestival } from "@/lib/organizer-auth";

// Backs the organizer sidebar's "My Tickets" badge for new orders — how many
// online-checkout ticket orders have come in since `since` (the last time the
// organizer opened My Tickets, tracked by the dashboard client). Box Office
// (manual) sales are the organizer's own entries, so they don't count as "new".
export async function GET(request: Request) {
  const { organizerId, error } = await requireOrganizerAccess("ticketing", "view");
  if (error) return error;

  const sinceParam = new URL(request.url).searchParams.get("since");
  const since = sinceParam ? new Date(sinceParam) : null;
  if (!since || Number.isNaN(since.getTime())) return NextResponse.json({ data: { count: 0 } });

  const festival = await getOrganizerFestival(organizerId);
  if (!festival) return NextResponse.json({ data: { count: 0 } });

  const count = await prisma.ticketOrder.count({
    where: { festivalId: festival.id, source: "checkout", createdAt: { gt: since } },
  });
  return NextResponse.json({ data: { count } });
}
