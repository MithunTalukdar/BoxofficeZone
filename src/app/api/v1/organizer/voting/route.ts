import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireOrganizerProAccess, getOrganizerFestival, toDateOrNull } from "@/lib/organizer-auth";

export async function GET() {
  const { organizerId, permissions, error } = await requireOrganizerProAccess("judges", "view");
  if (error) return error;

  const festival = await getOrganizerFestival(organizerId!);
  if (!festival) {
    return NextResponse.json({ data: { festival: null, submissions: [], totalTickets: 0, canManage: permissions?.judges === "manage" } }, { headers: { "Cache-Control": "private, no-store" } });
  }

  const [submissions, totalTickets] = await Promise.all([
    prisma.submission.findMany({
      where: { festivalId: festival.id, isArchived: false, submissionStatus: { not: "Withdrawn" } },
      include: {
        project: { select: { title: true, coverImage: true, projectType: true } },
        creator: { select: { name: true } },
        category: { select: { name: true } },
        _count: { select: { votes: true } },
      },
      orderBy: { submittedAt: "asc" },
    }),
    prisma.ticketOrder.count({ where: { festivalId: festival.id, status: "Confirmed" } }),
  ]);

  const totalVotes = submissions.reduce((sum, s) => sum + s._count.votes, 0);

  return NextResponse.json({
    data: {
      festival: {
        id: festival.id,
        slug: festival.slug,
        name: festival.name,
        votingStartAt: festival.votingStartAt,
        votingEndAt: festival.votingEndAt,
        showVoting: festival.showVoting,
      },
      submissions: submissions
        .map((s) => ({
          id: s.id,
          project: s.project.title,
          projectImage: s.project.coverImage,
          projectType: s.project.projectType,
          category: s.category.name,
          creator: s.creator.name,
          votes: s._count.votes,
        }))
        .sort((a, b) => b.votes - a.votes),
      totalVotes,
      totalTickets,
      canManage: permissions?.judges === "manage",
    },
  }, { headers: { "Cache-Control": "private, no-store" } });
}

const patchSchema = z.object({
  votingStartAt: z.string().nullable().optional(),
  votingEndAt: z.string().nullable().optional(),
  showVoting: z.boolean().optional(),
});

export async function PATCH(req: Request) {
  const { organizerId, error } = await requireOrganizerProAccess("judges", "manage");
  if (error) return error;

  const festival = await getOrganizerFestival(organizerId!);
  if (!festival) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "No festival found." } }, { status: 404 });
  }

  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid request body.", details: parsed.error.issues } },
      { status: 400 },
    );
  }
  const b = parsed.data;

  const votingStartAt = "votingStartAt" in b ? toDateOrNull(b.votingStartAt) : undefined;
  const votingEndAt = "votingEndAt" in b ? toDateOrNull(b.votingEndAt) : undefined;

  if (votingStartAt && votingEndAt && votingEndAt <= votingStartAt) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Voting end time must be after the start time." } },
      { status: 400 },
    );
  }

  const updated = await prisma.festival.update({
    where: { id: festival.id },
    data: { votingStartAt, votingEndAt, ...(b.showVoting !== undefined ? { showVoting: b.showVoting } : {}) },
    select: { votingStartAt: true, votingEndAt: true, showVoting: true },
  });

  return NextResponse.json({ data: updated });
}
