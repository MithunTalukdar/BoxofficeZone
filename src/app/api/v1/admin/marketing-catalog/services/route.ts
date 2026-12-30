import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";

const TARGET_ROLE = ["creator", "organizer", "both"] as const;
const UNIT = ["day", "week", "month"] as const;

const tierSchema = z.object({
  key: z.string().min(1).max(40),
  label: z.string().min(1).max(60),
  prices: z.object({
    day: z.number().min(0).optional(),
    week: z.number().min(0).optional(),
    month: z.number().min(0).optional(),
  }),
});

const deliveryNotesSchema = z.object({
  day: z.string().max(160).optional(),
  week: z.string().max(160).optional(),
  month: z.string().max(160).optional(),
});

const createSchema = z.object({
  category: z.string().min(1).max(60),
  targetRole: z.enum(TARGET_ROLE).default("both"),
  title: z.string().min(1).max(120),
  tagline: z.string().min(1).max(200),
  description: z.string().min(1).max(4000),
  iconName: z.string().max(60).nullish(),
  logoUrl: z.string().startsWith("data:image/").nullish(),
  highlights: z.array(z.string().min(1).max(160)).max(20).default([]),
  images: z.array(z.string().startsWith("data:image/")).max(10).default([]),
  units: z.array(z.enum(UNIT)).min(1),
  tiers: z.array(tierSchema).min(1),
  deliveryNotes: deliveryNotesSchema.default({}),
  reachNote: z.string().max(160).optional().nullable(),
  slotsPerUnit: z.number().int().min(1).max(1000).default(1),
  recommended: z.boolean().default(false),
  isActive: z.boolean().default(true),
  sortOrder: z.number().int().default(0),
});

export async function POST(req: Request) {
  const { error } = await requireChannelPermission("marketing-catalog", "edit");
  if (error) return error;

  const parsed = createSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid service payload.", details: parsed.error.issues } },
      { status: 400 },
    );
  }

  const category = await prisma.marketingServiceCategory.findUnique({ where: { key: parsed.data.category } });
  if (!category) {
    return NextResponse.json(
      { error: { code: "INVALID_CATEGORY", message: "Category not found." } },
      { status: 400 },
    );
  }

  const created = await prisma.marketingService.create({
    data: { ...parsed.data, iconName: parsed.data.iconName ?? null, logoUrl: parsed.data.logoUrl ?? null },
  });
  return NextResponse.json({ data: created }, { status: 201 });
}
