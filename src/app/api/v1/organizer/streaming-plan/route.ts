import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireOrganizerAccess } from "@/lib/organizer-auth";

export async function GET() {
  const { session, organizerId, error } = await requireOrganizerAccess("screening", "view");
  if (error) return error;

  const plan = await prisma.organizerStreamingPlan.findUnique({
    where: { organizerId },
    ...(session!.user.id === organizerId ? {} : { select: { planId: true, storageGB: true } }),
  });

  return NextResponse.json({ data: plan }, { headers: { "Cache-Control": "private, no-store" } });
}
