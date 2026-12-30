import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireOrganizerAccess } from "@/lib/organizer-auth";

// Lightweight "who is this organizer account" lookup for the navbar and the
// organizer dashboard header: the name, logo and slug of the account's first
// festival (same festival /api/v1/organizer/festivals/mine returns, without
// its heavy includes), plus its event format so the dashboard sidebar can show
// online-only sections. data is null when no festival exists yet.
export async function GET() {
  const { organizerId, error } = await requireOrganizerAccess("festivals", "none");
  if (error) return error;

  const festival = await prisma.festival.findFirst({
    where: { organizerId },
    orderBy: { createdAt: "asc" },
    select: { visibility:true,approvalStatus:true,suspended:true,name: true, logo: true, slug: true, eventMode: true, isOnline: true },
  });

  return NextResponse.json({
    data: festival
      ? {
          name: festival.name?.trim() || null,
          logo: festival.logo || null,
          slug: festival.slug ?? null,
          eventMode: festival.eventMode ?? (festival.isOnline ? "online" : "physical"),
          live:!festival.suspended && (festival.visibility==="unlisted" || (festival.visibility==="public" && festival.approvalStatus==="approved")),
        }
      : null,
  });
}
