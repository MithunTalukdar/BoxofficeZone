import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";

function announcementStatus(a: { disabled: boolean; startAt: Date; endAt: Date | null }) {
  if (a.disabled) return "stopped";
  const now = new Date();
  if (now < a.startAt) return "scheduled";
  if (a.endAt && now > a.endAt) return "ended";
  return "running";
}

export async function GET() {
  const { error } = await requireChannelPermission("alerts", "view");
  if (error) return error;

  const announcements = await prisma.announcement.findMany({
    orderBy: { startAt: "desc" },
    include: { creator: { select: { name: true } } },
  });

  return NextResponse.json({
    data: announcements.map(a => ({
      id: a.id,
      message: a.message,
      source: a.source,
      audience: a.audience,
      link: a.link,
      startAt: a.startAt.toISOString(),
      endAt: a.endAt ? a.endAt.toISOString() : null,
      disabled: a.disabled,
      status: announcementStatus(a),
      createdByName: a.creator.name,
      createdAt: a.createdAt.toISOString(),
    })),
  });
}

const bodySchema = z.object({
  message: z.string().trim().min(1).max(200),
  source: z.string().trim().min(1).max(60).default("Platform Admin"),
  audience: z.enum(["all", "creators", "organizers"]).default("all"),
  link: z.string().optional(),
  startAt: z.coerce.date(),
  endAt: z.coerce.date().optional().nullable(),
});

export async function POST(req: Request) {
  const { session, error } = await requireChannelPermission("alerts", "edit");
  if (error) return error;

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid payload.", details: parsed.error.issues } }, { status: 400 });
  }
  const b = parsed.data;

  if (b.endAt && b.endAt <= b.startAt) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "End time must be after the start time." } }, { status: 400 });
  }

  const created = await prisma.announcement.create({
    data: {
      message: b.message,
      source: b.source,
      audience: b.audience,
      link: b.link || null,
      startAt: b.startAt,
      endAt: b.endAt ?? null,
      createdBy: session!.user.id,
    },
  });

  return NextResponse.json({ data: { id: created.id } });
}
