import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";

export async function GET() {
  const { error } = await requireChannelPermission("project-taxonomy", "view");
  if (error) return error;

  const types = await prisma.projectTypeOption.findMany({ orderBy: { sortOrder: "asc" } });
  return NextResponse.json({ data: types });
}

const bodySchema = z.object({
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

  const existing = await prisma.projectTypeOption.findUnique({ where: { name: b.name } });
  if (existing) {
    return NextResponse.json({ error: { code: "CONFLICT", message: "A project type with this name already exists." } }, { status: 409 });
  }

  const maxOrder = await prisma.projectTypeOption.aggregate({ _max: { sortOrder: true } });

  const created = await prisma.projectTypeOption.create({
    data: {
      name: b.name,
      sortOrder: (maxOrder._max.sortOrder ?? -1) + 1,
    },
  });

  return NextResponse.json({ data: created });
}
