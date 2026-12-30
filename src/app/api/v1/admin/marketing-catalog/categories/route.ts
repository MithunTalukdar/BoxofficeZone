import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";

const createSchema = z.object({
  key: z.string().min(1).max(60).regex(/^[a-z0-9-]+$/, "Lowercase letters, numbers and dashes only."),
  label: z.string().min(1).max(80),
  description: z.string().max(200).default(""),
  iconName: z.string().min(1).max(60),
  logoUrl: z.string().startsWith("data:image/").nullish(),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Must be a hex color like #0177cf"),
  order: z.number().int().default(0),
});

export async function POST(req: Request) {
  const { error } = await requireChannelPermission("marketing-catalog", "edit");
  if (error) return error;

  const parsed = createSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid category payload.", details: parsed.error.issues } },
      { status: 400 },
    );
  }

  const existing = await prisma.marketingServiceCategory.findUnique({ where: { key: parsed.data.key } });
  if (existing) {
    return NextResponse.json(
      { error: { code: "DUPLICATE_KEY", message: "A category with this key already exists." } },
      { status: 400 },
    );
  }

  const created = await prisma.marketingServiceCategory.create({
    data: { ...parsed.data, logoUrl: parsed.data.logoUrl ?? null },
  });
  return NextResponse.json({ data: created }, { status: 201 });
}
