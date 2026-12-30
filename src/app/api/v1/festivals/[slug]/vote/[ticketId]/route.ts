import { ACTIVE_ACCOUNT } from "@/lib/account-active";
import type { Prisma } from "@/generated/prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { festivalDirectLinkOr } from "@/lib/server/public-festivals";

function eligibleSubmissions(festivalId: string) {
  return {
    festivalId, isArchived: false, submissionStatus: { not: "Withdrawn" },
    project: { visibility: "public", suspended: false, creator: ACTIVE_ACCOUNT },
  };
}

async function getFestivalAndTicket(slug: string, ticketId: string, db: Prisma.TransactionClient = prisma) {
  const festival = await db.festival.findFirst({
    where: { slug, OR: festivalDirectLinkOr() },
    select: {
      id: true,
      name: true,
      coverImage: true,
      logo: true,
      votingStartAt: true,
      votingEndAt: true,
      organizer: { select: { organizerMembership: true } },
    },
  });
  if (!festival) return { festival: null, ticket: null };

  // All rows from the same booking share the emailed voting link. A resend
  // or a different database row order must not grant an additional ballot.
  const tickets = await db.ticketOrder.findMany({
    where: { bookingRef: ticketId.trim().toUpperCase(), festivalId: festival.id },
    orderBy: { id: "asc" },
    select: { id: true, quantity: true, refundedQuantity: true, status: true, buyerName: true, vote: { select: { submissionId: true } } },
  });
  const ticket = tickets.find(t => t.vote) ?? tickets.find(t => t.status === "Confirmed" && t.quantity > t.refundedQuantity) ?? tickets[0];
  return { festival, ticket };
}

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string; ticketId: string }> }) {
  const { slug, ticketId } = await params;
  const { festival, ticket } = await getFestivalAndTicket(slug, ticketId);

  if (!festival) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Festival not found." } }, { status: 404 });
  }
  if (!ticket) {
    return NextResponse.json({ error: { code: "INVALID_TICKET", message: "We couldn't find a ticket for this voting link." } }, { status: 404 });
  }
  if (ticket.status !== "Confirmed" || ticket.refundedQuantity >= ticket.quantity) {
    return NextResponse.json({ error: { code: "INVALID_TICKET", message: "This ticket isn't valid for voting." } }, { status: 403 });
  }
  if (festival.organizer.organizerMembership !== "pro" && festival.organizer.organizerMembership !== "premium") {
    return NextResponse.json({ error: { code: "VOTING_UNAVAILABLE", message: "Audience voting isn't available for this festival." } }, { status: 403 });
  }

  const submissions = await prisma.submission.findMany({
    where: eligibleSubmissions(festival.id),
    select: {
      id: true,
      project: { select: { title: true, coverImage: true, projectType: true } },
      creator: { select: { name: true } },
      category: { select: { name: true } },
    },
    orderBy: { submittedAt: "asc" },
  });

  return NextResponse.json({
    data: {
      festival: {
        name: festival.name,
        coverImage: festival.coverImage,
        logo: festival.logo,
        votingStartAt: festival.votingStartAt,
        votingEndAt: festival.votingEndAt,
      },
      buyerName: ticket.buyerName,
      votedSubmissionId: ticket.vote?.submissionId ?? null,
      submissions: submissions.map((s) => ({
        id: s.id,
        project: s.project.title,
        projectImage: s.project.coverImage,
        projectType: s.project.projectType,
        category: s.category.name,
        creator: s.creator.name,
      })),
    },
  });
}

const bodySchema = z.object({ submissionId: z.string().min(1) });

export async function POST(req: Request, { params }: { params: Promise<{ slug: string; ticketId: string }> }) {
  const { slug, ticketId } = await params;
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Invalid request." } }, { status: 400 });
  }

  return prisma.$transaction(async tx => {
    const ref = ticketId.trim().toUpperCase();
    await tx.$queryRaw`SELECT id FROM ticket_order WHERE "bookingRef" = ${ref} ORDER BY id FOR UPDATE`;
    const { festival, ticket } = await getFestivalAndTicket(slug, ticketId, tx);

    if (!festival) {
      return NextResponse.json({ error: { code: "NOT_FOUND", message: "Festival not found." } }, { status: 404 });
    }
    if (!ticket) {
      return NextResponse.json({ error: { code: "INVALID_TICKET", message: "We couldn't find a ticket for this voting link." } }, { status: 404 });
    }
    if (ticket.status !== "Confirmed" || ticket.refundedQuantity >= ticket.quantity) {
      return NextResponse.json({ error: { code: "INVALID_TICKET", message: "This ticket isn't valid for voting." } }, { status: 403 });
    }

    const organizerMembership = festival.organizer.organizerMembership;
    if (organizerMembership !== "pro" && organizerMembership !== "premium") {
      return NextResponse.json({ error: { code: "VOTING_UNAVAILABLE", message: "Audience voting isn't available for this festival." } }, { status: 403 });
    }

    const now = new Date();
    if (!festival.votingStartAt || now < festival.votingStartAt) {
      return NextResponse.json({ error: { code: "VOTING_NOT_STARTED", message: "Voting hasn't opened yet." } }, { status: 403 });
    }
    if (festival.votingEndAt && now > festival.votingEndAt) {
      return NextResponse.json({ error: { code: "VOTING_CLOSED", message: "Voting has closed." } }, { status: 403 });
    }

    const submission = await tx.submission.findFirst({
      where: { id: parsed.data.submissionId, ...eligibleSubmissions(festival.id) },
      select: { id: true },
    });
    if (!submission) {
      return NextResponse.json({ error: { code: "NOT_FOUND", message: "That project isn't available for voting." } }, { status: 404 });
    }

    if (ticket.vote) {
      return NextResponse.json({ error: { code: "ALREADY_VOTED", message: "This ticket has already voted." } }, { status: 409 });
    }
    const vote = await tx.vote.create({
      data: { festivalId: festival.id, submissionId: submission.id, ticketOrderId: ticket.id },
    });
    return NextResponse.json({ data: { votedSubmissionId: vote.submissionId } });
  });
}
