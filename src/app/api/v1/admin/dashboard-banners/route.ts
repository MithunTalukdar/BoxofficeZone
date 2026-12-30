import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";

function isDashboard(v: string): v is "creator" | "organizer" {
  return v === "creator" || v === "organizer";
}

export async function GET(req: Request) {
  const { error } = await requireChannelPermission("featured-content", "view");
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const dashboard = searchParams.get("dashboard") ?? "";
  if (!isDashboard(dashboard)) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid dashboard." } }, { status: 400 });
  }

  const rows = await prisma.dashboardBanner.findMany({
    where: { dashboard },
    orderBy: { sortOrder: "asc" },
    include: {
      project: { select: { id: true, title: true, coverImage: true, creator: { select: { name: true } } } },
      festival: { select: { id: true, name: true, logo: true, coverImage: true, organizer: { select: { name: true } } } },
    },
  });

  const data = rows.map((r) => ({
    id: r.id,
    entityId: r.projectId ?? r.festivalId,
    entityType: r.entityType,
    entityTitle: r.project?.title ?? r.festival?.name ?? "",
    entityImage: r.project?.coverImage || r.festival?.logo || r.festival?.coverImage || null,
    ownerName: r.project?.creator.name ?? r.festival?.organizer.name ?? "",
    imageOverride: r.imageOverride,
    badgeText: r.badgeText,
    title: r.title,
    subtitle: r.subtitle,
    metaText: r.metaText,
    metaHighlight: r.metaHighlight,
    ctaText: r.ctaText,
    ctaUrl: r.ctaUrl,
    startAt: r.startAt,
    endAt: r.endAt,
    sortOrder: r.sortOrder,
  }));

  return NextResponse.json({ data });
}

const postSchema = z.object({
  dashboard: z.enum(["creator", "organizer"]),
  entityType: z.enum(["project", "festival"]),
  entityId: z.string().min(1),
});

export async function POST(req: Request) {
  const { error } = await requireChannelPermission("featured-content", "edit");
  if (error) return error;

  const parsed = postSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid payload." } }, { status: 400 });
  }
  const b = parsed.data;

  let title: string;
  if (b.entityType === "project") {
    const project = await prisma.project.findUnique({ where: { id: b.entityId }, select: { title: true } });
    if (!project) return NextResponse.json({ error: { code: "NOT_FOUND", message: "Project not found." } }, { status: 404 });
    title = project.title;
  } else {
    const festival = await prisma.festival.findUnique({ where: { id: b.entityId }, select: { name: true } });
    if (!festival) return NextResponse.json({ error: { code: "NOT_FOUND", message: "Festival not found." } }, { status: 404 });
    title = festival.name;
  }

  const maxOrder = await prisma.dashboardBanner.aggregate({
    where: { dashboard: b.dashboard },
    _max: { sortOrder: true },
  });

  const created = await prisma.dashboardBanner.create({
    data: {
      dashboard: b.dashboard,
      entityType: b.entityType,
      ...(b.entityType === "project" ? { projectId: b.entityId } : { festivalId: b.entityId }),
      title,
      ctaText: b.entityType === "project" ? "View Project" : "View Festival",
      sortOrder: (maxOrder._max.sortOrder ?? -1) + 1,
    },
  });

  return NextResponse.json({ data: { id: created.id } }, { status: 201 });
}
