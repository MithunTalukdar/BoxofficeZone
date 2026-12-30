import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireCreatorAccess } from "@/lib/creator-auth";
import { getUrlChangeState, submitUrlChange, cancelUrlChange } from "@/lib/server/url-change-requests";

async function requireOwnedProject(id: string, userId: string) {
  const project = await prisma.project.findUnique({ where: { id }, select: { id: true, creatorId: true } });
  if (!project) return { error: NextResponse.json({ error: { code: "NOT_FOUND", message: "Project not found." } }, { status: 404 }) };
  if (project.creatorId !== userId) {
    return { error: NextResponse.json({ error: { code: "FORBIDDEN", message: "You do not own this project." } }, { status: 403 }) };
  }
  return { project };
}

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { creatorId, error } = await requireCreatorAccess("projects", "view");
  if (error) return error;

  const owned = await requireOwnedProject(id, creatorId!);
  if (owned.error) return owned.error;

  const state = await getUrlChangeState("project-slug", id);
  return NextResponse.json({ data: state });
}

const bodySchema = z.object({ requestedValue: z.string().min(1) });

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { creatorId, error } = await requireCreatorAccess("projects", "manage");
  if (error) return error;

  const owned = await requireOwnedProject(id, creatorId!);
  if (owned.error) return owned.error;

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid payload." } }, { status: 400 });
  }

  const result = await submitUrlChange("project-slug", id, parsed.data.requestedValue);
  if (result.outcome === "invalid") {
    return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Enter a valid URL." } }, { status: 400 });
  }
  if (result.outcome === "taken") {
    return NextResponse.json({ error: { code: "CONFLICT", message: "That URL is already taken." } }, { status: 409 });
  }

  return NextResponse.json({ data: result });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { creatorId, error } = await requireCreatorAccess("projects", "manage");
  if (error) return error;

  const owned = await requireOwnedProject(id, creatorId!);
  if (owned.error) return owned.error;

  const cancelled = await cancelUrlChange("project-slug", id);
  if (!cancelled) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "No pending request to cancel." } }, { status: 404 });
  }
  return NextResponse.json({ data: { cancelled: true } });
}
