import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission, requireSuperAdmin } from "@/lib/admin-auth";
import {
  listTrashRecords,
  moveToTrash,
  permanentlyDeleteFromTrash,
  restoreFromTrash,
} from "@/lib/server/trash";

export const dynamic = "force-dynamic";
const NO_STORE = { "Cache-Control": "private, no-store" };

export async function GET() {
  const { error } = await requireChannelPermission("festivals", "view");
  if (error) return error;
  const items = await listTrashRecords();
  return NextResponse.json({ data: items }, { headers: NO_STORE });
}

const moveSchema = z.object({
  entityType: z.enum(["project", "festival"]),
  entityId: z.string().trim().min(2).max(80),
  reason: z.string().trim().max(400).optional().default(""),
});

export async function POST(req: Request) {
  const { session, error } = await requireChannelPermission("festivals", "edit");
  if (error) return error;
  const parsed = moveSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid trash request." } }, { status: 400, headers: NO_STORE });
  }
  const { entityType, entityId, reason } = parsed.data;
  if (entityType === "project") {
    const project = await prisma.project.findUnique({
      where: { id: entityId },
      select: { id: true, title: true, creatorId: true, visibility: true },
    });
    if (!project) return NextResponse.json({ error: { code: "NOT_FOUND", message: "Project not found." } }, { status: 404, headers: NO_STORE });
    const rec = await moveToTrash({
      entityType: "project",
      entityId: project.id,
      title: project.title,
      ownerUserId: project.creatorId,
      deletedByUserId: session!.user.id,
      reason,
      snapshot: { visibility: project.visibility },
    });
    return NextResponse.json({ data: rec }, { status: 201, headers: NO_STORE });
  }
  const fest = await prisma.festival.findUnique({
    where: { id: entityId },
    select: { id: true, name: true, organizerId: true, visibility: true },
  });
  if (!fest) return NextResponse.json({ error: { code: "NOT_FOUND", message: "Festival not found." } }, { status: 404, headers: NO_STORE });
  const rec = await moveToTrash({
    entityType: "festival",
    entityId: fest.id,
    title: fest.name,
    ownerUserId: fest.organizerId,
    deletedByUserId: session!.user.id,
    reason,
    snapshot: { visibility: fest.visibility },
  });
  return NextResponse.json({ data: rec }, { status: 201, headers: NO_STORE });
}

const actionSchema = z.object({
  id: z.string().trim().min(4).max(80),
  action: z.enum(["restore", "permanent_delete"]),
});

export async function PATCH(req: Request) {
  const parsed = actionSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid trash action." } }, { status: 400, headers: NO_STORE });
  }
  if (parsed.data.action === "permanent_delete") {
    const { error } = await requireSuperAdmin();
    if (error) return error;
    const ok = await permanentlyDeleteFromTrash(parsed.data.id);
    return ok
      ? NextResponse.json({ data: { deleted: true } }, { headers: NO_STORE })
      : NextResponse.json({ error: { code: "NOT_FOUND", message: "Trash item not found." } }, { status: 404, headers: NO_STORE });
  }
  const { error } = await requireChannelPermission("festivals", "edit");
  if (error) return error;
  const restored = await restoreFromTrash(parsed.data.id);
  return restored
    ? NextResponse.json({ data: restored }, { headers: NO_STORE })
    : NextResponse.json({ error: { code: "NOT_FOUND", message: "Trash item not found." } }, { status: 404, headers: NO_STORE });
}
