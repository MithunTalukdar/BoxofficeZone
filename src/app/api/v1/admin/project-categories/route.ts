import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";

// Category options belong to a Project Type (see ProjectTypeOption).
export async function GET(req: Request) {
  const { error } = await requireChannelPermission("project-taxonomy", "view");
  if (error) return error;

  const projectTypeId = new URL(req.url).searchParams.get("projectTypeId");
  const rows = await prisma.projectCategoryOption.findMany({
    where: projectTypeId ? { projectTypeId } : {},
    orderBy: { sortOrder: "asc" },
  });
  return NextResponse.json({ data: rows });
}

const bodySchema = z.object({
  projectTypeId: z.string().min(1),
  name: z.string().trim().min(1).max(120),
});

export async function POST(req: Request) {
  const { error } = await requireChannelPermission("project-taxonomy", "edit");
  if (error) return error;

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid payload.", details: parsed.error.issues } }, { status: 400 });
  }
  const b = parsed.data;

  const type = await prisma.projectTypeOption.findUnique({ where: { id: b.projectTypeId }, select: { id: true } });
  if (!type) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Project type not found." } }, { status: 404 });
  }

  const existing = await prisma.projectCategoryOption.findFirst({ where: { projectTypeId: b.projectTypeId, name: b.name } });
  if (existing) {
    return NextResponse.json({ error: { code: "CONFLICT", message: "A category with this name already exists for this project type." } }, { status: 409 });
  }

  const maxOrder = await prisma.projectCategoryOption.aggregate({ where: { projectTypeId: b.projectTypeId }, _max: { sortOrder: true } });

  const created = await prisma.projectCategoryOption.create({
    data: {
      projectTypeId: b.projectTypeId,
      name: b.name,
      sortOrder: (maxOrder._max.sortOrder ?? -1) + 1,
    },
  });

  return NextResponse.json({ data: created });
}
