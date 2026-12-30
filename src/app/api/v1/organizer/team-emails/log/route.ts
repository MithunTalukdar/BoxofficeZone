import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireOrganizerMailOwner } from "@/lib/organizer-auth";

export async function GET(request: Request) {
  const { session, error } = await requireOrganizerMailOwner();
  if (error) return error;

  const { searchParams } = new URL(request.url);
  const groupKey = searchParams.get("groupKey");

  const log = await prisma.organizerEmailLog.findMany({
    where: { organizerId: session!.user.id, source: "team", ...(groupKey ? { groupKey } : {}) },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  return NextResponse.json({ data: log });
}
