import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";
import type { UrlChangeKind } from "@/lib/server/url-change-requests";

const VALID_KINDS: UrlChangeKind[] = ["festival-slug", "creator-username", "project-slug", "ticket-url"];

export async function GET(req: Request, { params }: { params: Promise<{ kind: string }> }) {
  const { error } = await requireChannelPermission("url-requests", "view");
  if (error) return error;

  const { kind } = await params;
  if (!VALID_KINDS.includes(kind as UrlChangeKind)) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Unknown request kind." } }, { status: 400 });
  }

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");
  const where = status ? { status } : {};

  const data = await (async () => {
    switch (kind as UrlChangeKind) {
      case "festival-slug": {
        const rows = await prisma.festivalSlugChangeRequest.findMany({
          where,
          orderBy: { submittedAt: "desc" },
          take: 200,
          include: { festival: { select: { name: true, organizer: { select: { name: true, email: true, image: true } } } } },
        });
        return rows.map((r) => ({
          id: r.id,
          status: r.status,
          currentValue: r.currentValue,
          requestedValue: r.requestedValue,
          submittedAt: r.submittedAt,
          reviewNote: r.reviewNote,
          subject: { name: r.festival.organizer.name, email: r.festival.organizer.email, avatar: r.festival.organizer.image },
          entityLabel: r.festival.name,
        }));
      }
      case "creator-username": {
        const rows = await prisma.creatorUsernameChangeRequest.findMany({
          where,
          orderBy: { submittedAt: "desc" },
          take: 200,
          include: { user: { select: { name: true, email: true, image: true } } },
        });
        return rows.map((r) => ({
          id: r.id,
          status: r.status,
          currentValue: r.currentValue,
          requestedValue: r.requestedValue,
          submittedAt: r.submittedAt,
          reviewNote: r.reviewNote,
          subject: { name: r.user.name, email: r.user.email, avatar: r.user.image },
          entityLabel: r.user.name,
        }));
      }
      case "project-slug": {
        const rows = await prisma.projectSlugChangeRequest.findMany({
          where,
          orderBy: { submittedAt: "desc" },
          take: 200,
          include: { project: { select: { title: true, creator: { select: { name: true, email: true, image: true } } } } },
        });
        return rows.map((r) => ({
          id: r.id,
          status: r.status,
          currentValue: r.currentValue,
          requestedValue: r.requestedValue,
          submittedAt: r.submittedAt,
          reviewNote: r.reviewNote,
          subject: { name: r.project.creator.name, email: r.project.creator.email, avatar: r.project.creator.image },
          entityLabel: r.project.title,
        }));
      }
      case "ticket-url": {
        const rows = await prisma.festivalTicketUrlChangeRequest.findMany({
          where,
          orderBy: { submittedAt: "desc" },
          take: 200,
          include: { festival: { select: { name: true, organizer: { select: { name: true, email: true, image: true } } } } },
        });
        return rows.map((r) => ({
          id: r.id,
          status: r.status,
          currentValue: r.currentValue,
          requestedValue: r.requestedValue,
          submittedAt: r.submittedAt,
          reviewNote: r.reviewNote,
          subject: { name: r.festival.organizer.name, email: r.festival.organizer.email, avatar: r.festival.organizer.image },
          entityLabel: r.festival.name,
        }));
      }
    }
  })();

  return NextResponse.json({ data });
}
