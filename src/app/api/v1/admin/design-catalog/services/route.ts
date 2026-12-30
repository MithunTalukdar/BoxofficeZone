import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";

const AUDIENCE = ["creator", "organizer", "both"] as const;

const createSchema = z.object({
  slug: z.string().min(1).max(80),
  categoryId: z.string().min(1),
  title: z.string().min(1).max(80),
  tagline: z.string().min(1).max(160),
  description: z.string().min(1).max(2000),
  deliverables: z.array(z.string().min(1).max(120)).max(20).default([]),
  turnaround: z.string().min(1).max(60),
  priceFrom: z.number().int().min(0),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Must be a hex color like #0177cf"),
  imageUrl: z.string().startsWith("data:image/").optional().nullable(),
  recommended: z.boolean().default(false),
  audience: z.enum(AUDIENCE).default("both"),
  order: z.number().int().default(0),
  active: z.boolean().default(true),
});

export async function POST(req: Request) {
  const { error } = await requireChannelPermission("design-catalog", "edit");
  if (error) return error;

  const parsed = createSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid service payload.", details: parsed.error.issues } },
      { status: 400 },
    );
  }

  const existing = await prisma.service.findUnique({ where: { slug: parsed.data.slug } });
  if (existing) {
    return NextResponse.json(
      { error: { code: "DUPLICATE_SLUG", message: "A service with this slug already exists." } },
      { status: 400 },
    );
  }

  const category = await prisma.serviceCategory.findUnique({ where: { id: parsed.data.categoryId } });
  if (!category) {
    return NextResponse.json(
      { error: { code: "INVALID_CATEGORY", message: "Category not found." } },
      { status: 400 },
    );
  }

  const created = await prisma.service.create({ data: parsed.data });
  return NextResponse.json({ data: created }, { status: 201 });
}
