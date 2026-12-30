import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireOrganizer } from "@/lib/organizer-auth";
import { getFestivalCreationQuota } from "@/lib/server/festival-limits";

export async function GET() {
  const { session, error } = await requireOrganizer();
  if (error) return error;

  const quota = await getFestivalCreationQuota(
    prisma,
    session!.user.id,
    (session!.user as { organizerMembership?: string }).organizerMembership,
  );
  return NextResponse.json({ data: quota });
}
