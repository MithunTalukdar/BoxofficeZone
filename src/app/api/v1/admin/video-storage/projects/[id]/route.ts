import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";
import { logActivity, requestMeta } from "@/lib/activity-log";
import { cleanupReplacedMedia } from "@/lib/server/project-media";
import { notifyUser } from "@/lib/server/admin-video-notify";

const patchSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("suspend"),
    reason: z.string().trim().max(500).optional(),
    notify: z.boolean().optional(),
    message: z.string().trim().max(1000).optional(),
  }),
  z.object({ action: z.literal("unsuspend"), notify: z.boolean().optional() }),
  z.object({
    action: z.literal("notice"),
    title: z.string().trim().min(1).max(120),
    body: z.string().trim().min(1).max(1000),
  }),
]);

async function loadProject(id: string) {
  return prisma.project.findUnique({
    where: { id },
    select: {
      id: true,
      title: true,
      slug: true,
      suspended: true,
      creatorId: true,
      trailerUrl: true,
      mainProjectUrl: true,
    },
  });
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { session, error } = await requireChannelPermission("video-storage", "edit");
  if (error) return error;

  const { id } = await params;
  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid request body.", details: parsed.error.issues } },
      { status: 400 },
    );
  }

  const project = await loadProject(id);
  if (!project) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Project not found." } }, { status: 404 });
  }

  const admin = session!.user;
  const reqMeta = requestMeta(await headers());
  const link = `/projects/${project.slug}`;
  const b = parsed.data;

  if (b.action === "notice") {
    await notifyUser({ userId: project.creatorId, audience: "creator", adminId: admin.id, title: b.title, body: b.body, link });
    await logActivity(prisma, {
      action: "admin.project_notice",
      actor: { id: admin.id, role: "admin", name: admin.name, email: admin.email },
      entityType: "Project",
      entityId: project.id,
      summary: `${admin.name} sent a notice to the creator of "${project.title}".`,
      request: reqMeta,
    });
    return NextResponse.json({ data: { ok: true } });
  }

  const suspend = b.action === "suspend";
  const reason = b.action === "suspend" ? b.reason?.trim() || null : null;
  const customMessage = b.action === "suspend" ? b.message?.trim() : undefined;
  await prisma.project.update({
    where: { id: project.id },
    data: { suspended: suspend, suspendReason: reason },
  });

  if (suspend !== project.suspended && b.notify !== false) {
    const title = suspend ? "Project Suspended" : "Project Unsuspended";
    const body = suspend
      ? customMessage ||
        `Your project "${project.title}" has been suspended and is no longer visible to the public.${reason ? ` Reason: ${reason}` : ""}`
      : `Your project "${project.title}" has been unsuspended and is visible again.`;
    await notifyUser({ userId: project.creatorId, audience: "creator", adminId: admin.id, title, body, link });
  }

  await logActivity(prisma, {
    action: suspend ? "admin.project_suspend" : "admin.project_unsuspend",
    actor: { id: admin.id, role: "admin", name: admin.name, email: admin.email },
    entityType: "Project",
    entityId: project.id,
    summary: `${admin.name} ${suspend ? "suspended" : "unsuspended"} the project "${project.title}".`,
    metadata: reason ? { reason } : undefined,
    request: reqMeta,
  });

  return NextResponse.json({ data: { id: project.id, suspended: suspend } });
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { session, error } = await requireChannelPermission("video-storage", "delete");
  if (error) return error;

  const { id } = await params;
  const target = new URL(req.url).searchParams.get("target");
  if (target !== "trailer" && target !== "main") {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "target must be 'trailer' or 'main'." } }, { status: 400 });
  }

  const project = await loadProject(id);
  if (!project) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Project not found." } }, { status: 404 });
  }

  const url = target === "trailer" ? project.trailerUrl : project.mainProjectUrl;
  if (!url) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "No video to delete." } }, { status: 404 });
  }

  await prisma.project.update({
    where: { id: project.id },
    data:
      target === "trailer"
        ? { trailerUrl: null, trailerSizeMB: null }
        : { mainProjectUrl: null, mainFileSizeMB: null },
  });

  cleanupReplacedMedia(url, null, project.creatorId);
  const admin = session!.user;
  await notifyUser({
    userId: project.creatorId,
    audience: "creator",
    adminId: admin.id,
    title: "Project Video Removed",
    body: `The ${target === "trailer" ? "trailer" : "main file"} on your project "${project.title}" was removed by the BoxOfficeZone team.`,
    link: `/projects/${project.slug}`,
  });
  await logActivity(prisma, {
    action: "admin.project_video_delete",
    actor: { id: admin.id, role: "admin", name: admin.name, email: admin.email },
    entityType: "Project",
    entityId: project.id,
    summary: `${admin.name} deleted the ${target} video on the project "${project.title}".`,
    request: requestMeta(await headers()),
  });

  return NextResponse.json({ data: { ok: true } });
}
