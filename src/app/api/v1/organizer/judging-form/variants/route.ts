import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireOrganizerAccess, getOrganizerFestival } from "@/lib/organizer-auth";

// All configured judging-form variants for this festival — used by the
// builder to show which project types already have a form saved, and which
// one (if any) is the fallback default for types with no dedicated variant.
export async function GET() {
  const { organizerId, error } = await requireOrganizerAccess("judges", "view");
  if (error) return error;

  const festival = await getOrganizerFestival(organizerId!);
  if (!festival) return NextResponse.json({ data: [] });

  const forms = await prisma.judgingForm.findMany({
    where: { festivalId: festival.id },
    select: { projectType: true, isDefaultVariant: true },
    orderBy: { projectType: "asc" },
  });
  return NextResponse.json({ data: forms });
}
