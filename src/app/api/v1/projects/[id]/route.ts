import { projectPasswordPatch } from "@/lib/server/project-password";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireCreatorAccess } from "@/lib/creator-auth";
import { projectEditSchema, projectScalarData, projectNestedCreateData } from "@/lib/project-mapper";
import { LOCKED_PROJECT_FIELDS, getProjectLockStatus, lockErrorMessage } from "@/lib/server/project-lock";
import { cleanupReplacedMedia, validateProjectUploads } from "@/lib/server/project-media";

async function requireOwnedProject(id: string, userId: string) {
  const project = await prisma.project.findUnique({ where: { id } });
  if (!project) return { error: NextResponse.json({ error: { code: "NOT_FOUND", message: "Project not found." } }, { status: 404 }) };
  if (project.creatorId !== userId) {
    return { error: NextResponse.json({ error: { code: "FORBIDDEN", message: "You do not own this project." } }, { status: 403 }) };
  }
  return { project };
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { creatorId, creator, error } = await requireCreatorAccess("projects", "manage");
  if (error) return error;

  const owned = await requireOwnedProject(id, creatorId!);
  if (owned.error) return owned.error;

  const parsed = projectEditSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid request body.", details: parsed.error.issues } },
      { status: 400 },
    );
  }
  const b = parsed.data;

  if (b.filePrivacy === "password" && owned.project.filePrivacy !== "password") {
    const creatorMembership = creator!.creatorMembership;
    if (creatorMembership !== "pro" && creatorMembership !== "premium") {
      return NextResponse.json(
        { error: { code: "PRO_REQUIRED", message: "Project Password Protection is available on the Pro plan and above. Upgrade your plan to use it." } },
        { status: 403 },
      );
    }
  }

  if (b.visibility === "public" || b.visibility === "festival") {
    const profile = await prisma.creatorProfile.findUnique({ where: { userId: creatorId! }, select: { isVerified: true } });
    if (!profile?.isVerified) {
      return NextResponse.json(
        { error: { code: "FORBIDDEN", message: "Verify your creator account before using this visibility." } },
        { status: 403 },
      );
    }
  }

  const uploadError = await validateProjectUploads(b, creatorId!);
  if (uploadError) return uploadError;
  const incomingScalar = projectScalarData(b);
  const attemptsLockedChange = LOCKED_PROJECT_FIELDS.some((field) => incomingScalar[field] !== owned.project[field]);
  if (attemptsLockedChange) {
    const lock = await getProjectLockStatus(id);
    if (lock.locked) {
      return NextResponse.json(
        { error: { code: "PROJECT_LOCKED", message: lockErrorMessage(lock), lockedFields: LOCKED_PROJECT_FIELDS, lockedUntil: lock.lockedUntil, festivalNames: lock.festivalNames } },
        { status: 403 },
      );
    }
  }

  if (b.filePrivacy === "password" && !b.filePassword?.trim() &&
      (owned.project.filePrivacy !== "password" || !owned.project.filePassword)) {
    return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Enter a project password." } }, { status: 400 });
  }
  const passwordPatch = await projectPasswordPatch(b.filePrivacy, b.filePassword);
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
      data: {
        ...incomingScalar,
        ...passwordPatch,
        ...projectNestedCreateData(b),
      },
    });
  });

  cleanupReplacedMedia(owned.project.trailerUrl, project.trailerUrl, owned.project.creatorId);
  cleanupReplacedMedia(owned.project.mainProjectUrl, project.mainProjectUrl, owned.project.creatorId);

  return NextResponse.json({ data: project });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { creatorId, error } = await requireCreatorAccess("projects", "manage");
  if (error) return error;

  const owned = await requireOwnedProject(id, creatorId!);
  if (owned.error) return owned.error;

  const lock = await getProjectLockStatus(id);
  if (lock.locked) {
    return NextResponse.json(
      { error: { code: "PROJECT_LOCKED", message: lockErrorMessage(lock), lockedUntil: lock.lockedUntil, festivalNames: lock.festivalNames } },
      { status: 403 },
    );
  }

  await prisma.project.delete({ where: { id } });

  // Best-effort — actually free the Bunny video(s) too, not just the DB
  // row, so storage that's freed-up-on-delete (see
  // src/lib/server/creator-storage.ts) matches reality. Never blocks the
  // response on Bunny being slow/down; deleteOwnedVideo already swallows
  // its own errors.
  cleanupReplacedMedia(owned.project.trailerUrl, null, owned.project.creatorId);
  cleanupReplacedMedia(owned.project.mainProjectUrl, null, owned.project.creatorId);

  return NextResponse.json({ data: { id } });
}
