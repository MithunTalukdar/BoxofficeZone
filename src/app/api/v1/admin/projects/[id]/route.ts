import { projectPasswordPatch } from "@/lib/server/project-password";
import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";
import { createNotification } from "@/lib/notifications";
import { isNotificationCategoryEnabled } from "@/lib/notification-preferences";
import { sendEmail } from "@/lib/email";
import { adminAlertEmail } from "@/lib/email-templates";
import { getSiteUrl } from "@/lib/site-url";
import { logActivity, requestMeta } from "@/lib/activity-log";
import { cleanupReplacedMedia, validateProjectUploads } from "@/lib/server/project-media";
import { projectEditSchema, projectScalarData, projectNestedCreateData } from "@/lib/project-mapper";

const patchSchema = z.object({
  suspended: z.boolean(),
  suspendReason: z.string().optional(),
});

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireChannelPermission("creators", "edit");
  if (error) return error;

  const { id } = await params;
  const body = await req.json().catch(() => null);
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid payload." } }, { status: 400 });
  }
  const { suspended, suspendReason } = parsed.data;

  const before = await prisma.project.findUnique({ where: { id }, select: { suspended: true } });
  if (!before) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Project not found." } }, { status: 404 });
  }

  const project = await prisma.project.update({
    where: { id },
    data: { suspended, suspendReason: suspended ? (suspendReason ?? null) : null },
    select: { id: true, title: true, slug: true, suspended: true, suspendReason: true, creatorId: true },
  });

  if (suspended !== before.suspended) {
    const creator = await prisma.user.findUnique({ where: { id: project.creatorId }, select: { email: true } });

    const title = suspended ? "Project Suspended" : "Project Unsuspended";
    const body = suspended
      ? `Your project "${project.title}" has been suspended and is no longer visible to the public.${project.suspendReason ? ` Reason: ${project.suspendReason}` : ""}`
      : `Your project "${project.title}" has been unsuspended and is visible again.`;
    const link = `/projects/${project.slug}`;

    await createNotification(prisma, {
      userId: project.creatorId,
      source: "Super Admin",
      title,
      body,
      link,
      audience: "creator",
      category: "project_updates",
    });

    if (creator?.email && (await isNotificationCategoryEnabled(prisma, project.creatorId, "creator", "project_updates"))) {
      const linkUrl = `${getSiteUrl()}${link}`;
      try {
        await sendEmail({ to: creator.email, subject: title, html: adminAlertEmail({ title, body, linkUrl }) });
      } catch (err) {
        console.error("Failed to send project suspension email:", err);
      }
    }
  }

  return NextResponse.json({ data: project });
}

// Full-parity admin override — same schema/mapper the creator-facing route
// (src/app/api/v1/projects/[id]/route.ts) uses for its own PUT, so an admin
// can edit every field a creator can (title, media, credits, specs, awards,
// accreditations, news, attachments, social links, gallery, privacy
// settings...), on any project, regardless of the submission lock (see
// src/lib/server/project-lock.ts) — that lock is a creator-side restriction
// only and is deliberately never checked here.
export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { session, error } = await requireChannelPermission("creators", "edit");
  if (error) return error;

  const { id } = await params;
  const parsed = projectEditSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid request body.", details: parsed.error.issues } },
      { status: 400 },
    );
  }
  const b = parsed.data;

  const existing = await prisma.project.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Project not found." } }, { status: 404 });
  }

  if (b.filePrivacy === "password" && !b.filePassword?.trim() &&
      (existing.filePrivacy !== "password" || !existing.filePassword)) {
    return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Enter a project password." } }, { status: 400 });
  }
  // The admin detail response hides protected URLs. An unrelated edit
  // must preserve an unseen screener. Do not silently publish it either.
  if (existing.filePrivacy !== "public" && existing.mainProjectUrl && !b.mainProjectUrl) {
    if (b.filePrivacy === "public") {
      return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Provide the file link to make it public." } }, { status: 400 });
    }
    b.mainProjectUrl = existing.mainProjectUrl;
  }
  const uploadError = await validateProjectUploads(b, existing.creatorId);
  if (uploadError) return uploadError;
  const passwordPatch = await projectPasswordPatch(b.filePrivacy, b.filePassword);
  const admin = session!.user;
  const project = await prisma.$transaction(async (tx) => {
    await Promise.all([
      tx.projectCredit.deleteMany({ where: { projectId: id } }),
      tx.projectSpec.deleteMany({ where: { projectId: id } }),
      tx.projectAward.deleteMany({ where: { projectId: id } }),
      tx.projectAccreditation.deleteMany({ where: { projectId: id } }),
      tx.projectNews.deleteMany({ where: { projectId: id } }),
      tx.projectGallery.deleteMany({ where: { projectId: id } }),
      tx.projectAttachment.deleteMany({ where: { projectId: id } }),
      tx.projectSocialLink.deleteMany({ where: { projectId: id } }),
    ]);
    return tx.project.update({
      omit: { filePassword: true },
      where: { id },
      data: { ...projectScalarData(b), ...passwordPatch, ...projectNestedCreateData(b) },
    });
  });

  cleanupReplacedMedia(existing.trailerUrl, project.trailerUrl, existing.creatorId);
  cleanupReplacedMedia(existing.mainProjectUrl, project.mainProjectUrl, existing.creatorId);

  await logActivity(prisma, {
    action: "admin.project_edit",
    actor: { id: admin.id, role: "admin", name: admin.name, email: admin.email },
    entityType: "Project",
    entityId: project.id,
    summary: `${admin.name} edited the project "${project.title}".`,
    request: requestMeta(await headers()),
  });

  return NextResponse.json({ data: { ...project, mainProjectUrl: project.filePrivacy === "public" ? project.mainProjectUrl : null } });
}

const deleteSchema = z.object({ reason: z.string().trim().max(500).optional() });

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { session, error } = await requireChannelPermission("creators", "delete");
  if (error) return error;

  const { id } = await params;
  const parsed = deleteSchema.safeParse(await req.json().catch(() => ({})));
  const reason = parsed.success ? parsed.data.reason : undefined;

  const existing = await prisma.project.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Project not found." } }, { status: 404 });
  }

  const admin = session!.user;
  await prisma.project.delete({ where: { id } });

  cleanupReplacedMedia(existing.trailerUrl, null, existing.creatorId);
  cleanupReplacedMedia(existing.mainProjectUrl, null, existing.creatorId);

  const title = "Project Removed";
  const body = `Your project "${existing.title}" has been removed by an admin.${reason ? ` Reason: ${reason}` : ""}`;
  await createNotification(prisma, { userId: existing.creatorId, source: "Super Admin", title, body, audience: "creator", category: "project_updates" });
  const creator = await prisma.user.findUnique({ where: { id: existing.creatorId }, select: { email: true } });
  if (creator?.email && (await isNotificationCategoryEnabled(prisma, existing.creatorId, "creator", "project_updates"))) {
    try {
      await sendEmail({ to: creator.email, subject: title, html: adminAlertEmail({ title, body, linkUrl: getSiteUrl() }) });
    } catch (err) {
      console.error("Failed to send project deletion email:", err);
    }
  }

  await logActivity(prisma, {
    action: "admin.project_delete",
    actor: { id: admin.id, role: "admin", name: admin.name, email: admin.email },
    entityType: "Project",
    entityId: id,
    summary: `${admin.name} deleted the project "${existing.title}".`,
    metadata: reason ? { reason } : undefined,
    request: requestMeta(await headers()),
  });

  return NextResponse.json({ data: { id } });
}
