import { resultsPublishableFrom } from "@/lib/festival-date-rules";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireResultsAccess, getOrganizerFestival } from "@/lib/organizer-auth";

export async function PATCH(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { organizerId, error } = await requireResultsAccess("manage");
  if (error) return error;

  const { id } = await params;
  const festival = await getOrganizerFestival(organizerId);
  const result = festival ? await prisma.festivalResult.findUnique({ where: { id } }) : null;
  if (!result || !festival || result.festivalId !== festival.id) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Result not found." } }, { status: 404 });
  }

  // Draft must clear publishedAt, not just flip status — the public query
  // (FESTIVAL_PUBLIC_INCLUDE in src/app/api/v1/festivals/route.ts) filters
  // on status directly now, but this keeps "most recently published" a
  // meaningful ordering if a festival ever accumulates more than one row.
  const nowPublishing = result.status !== "Published";
  const publishableFrom = resultsPublishableFrom(festival);
  if (nowPublishing && publishableFrom && Date.now() < publishableFrom.getTime()) {
    return NextResponse.json({
      error: { code: "RESULTS_TOO_EARLY", message: "Publish after the event and voting have both ended." },
    }, { status: 400 });
  }
  const updated = await prisma.festivalResult.update({
    where: { id },
    data: {
      status: nowPublishing ? "Published" : "Draft",
      publishedAt: nowPublishing ? new Date() : null,
    },
  });

  return NextResponse.json({ data: updated });
}
