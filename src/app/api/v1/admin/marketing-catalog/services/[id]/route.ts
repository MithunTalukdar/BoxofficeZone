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

const patchSchema = z.object({
  category: z.string().min(1).max(60).optional(),
  targetRole: z.enum(TARGET_ROLE).optional(),
  title: z.string().min(1).max(120).optional(),
  tagline: z.string().min(1).max(200).optional(),
  description: z.string().min(1).max(4000).optional(),
  iconName: z.string().max(60).nullish(),
  logoUrl: z.string().startsWith("data:image/").nullish(),
  highlights: z.array(z.string().min(1).max(160)).max(20).optional(),
  images: z.array(z.string().startsWith("data:image/")).max(10).optional(),
  units: z.array(z.enum(UNIT)).min(1).optional(),
  tiers: z.array(tierSchema).min(1).optional(),
  deliveryNotes: deliveryNotesSchema.optional(),
  reachNote: z.string().max(160).optional().nullable(),
  slotsPerUnit: z.number().int().min(1).max(1000).optional(),
  recommended: z.boolean().optional(),
  isActive: z.boolean().optional(),
  sortOrder: z.number().int().optional(),
});

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireChannelPermission("marketing-catalog", "edit");
  if (error) return error;
  const { id } = await params;

  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid service payload.", details: parsed.error.issues } },
      { status: 400 },
    );
  }

  if (parsed.data.category) {
    const category = await prisma.marketingServiceCategory.findUnique({ where: { key: parsed.data.category } });
    if (!category) {
      return NextResponse.json(
        { error: { code: "INVALID_CATEGORY", message: "Category not found." } },
        { status: 400 },
      );
    }
  }

  const { iconName, logoUrl, ...rest } = parsed.data;
  const updated = await prisma.marketingService.update({
    where: { id },
    data: {
      ...rest,
      ...(iconName !== undefined ? { iconName: iconName ?? null } : {}),
      ...(logoUrl !== undefined ? { logoUrl: logoUrl ?? null } : {}),
    },
  });
  return NextResponse.json({ data: updated });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireChannelPermission("marketing-catalog", "delete");
  if (error) return error;
  const { id } = await params;

  await prisma.marketingService.delete({ where: { id } });
  return NextResponse.json({ data: { id } });
}
