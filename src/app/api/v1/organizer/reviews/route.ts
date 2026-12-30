import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireOrganizerAccess, getOrganizerFestival } from "@/lib/organizer-auth";

function formatDate(d: Date) {
  return d.toISOString().split("T")[0];
}

export async function GET() {
  const { organizerId, error } = await requireOrganizerAccess("submissions", "view");
  if (error) return error;

  const festival = await getOrganizerFestival(organizerId);
  if (!festival) return NextResponse.json({ data: [] });

  const reviews = await prisma.review.findMany({
    where: { festivalId: festival.id },
    include: { creator: true, submission: { include: { project: true } } },
    orderBy: { createdAt: "desc" },
  });

  const data = reviews.map((r) => ({
    id: r.id,
    reviewer: r.creator.name,
    project: r.submission.project.title,
    rating: r.overall,
    overall: r.overall,
    categoryRatings: r.categoryRatings as Record<string, number>,
    date: formatDate(r.createdAt),
    text: r.text,
    reply: r.response ?? "",
    visible: !r.hiddenByOrganizer,
  }));

  return NextResponse.json({ data });
}
