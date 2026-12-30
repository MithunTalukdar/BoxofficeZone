import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";
import { Prisma } from "@/generated/prisma/client";

const translationsSchema = z.record(z.string(), z.object({ quote: z.string().trim().max(2000) }));

/** Drops locale entries with an empty quote so they cleanly fall back to the base English quote. */
function cleanTranslations(translations: Record<string, { quote: string }> | undefined) {
  if (!translations) return undefined;
  const entries = Object.entries(translations).filter(([, v]) => v.quote.trim().length > 0);
  return entries.length > 0 ? Object.fromEntries(entries) : null;
}

const patchSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  role: z.string().trim().min(1).max(120).optional(),
  location: z.string().trim().min(1).max(120).optional(),
  image: z.string().trim().min(1).optional(),
  quote: z.string().trim().min(1).max(2000).optional(),
  targetLabel: z.string().trim().min(1).max(60).optional(),
  targetValue: z.string().trim().min(1).max(200).optional(),
  category: z.enum(["filmmaker", "screenwriter", "organizer"]).optional(),
  iconType: z.enum(["trophy", "camera", "pen", "clapper", "document", "globe"]).optional(),
  rating: z.coerce.number().int().min(1).max(5).optional().nullable(),
  featured: z.boolean().optional(),
  isOnHome: z.boolean().optional(),
  order: z.coerce.number().int().optional(),
  translations: translationsSchema.optional(),
});

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireChannelPermission("testimonials", "edit");
  if (error) return error;
  const { id } = await params;

  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid payload.", details: parsed.error.issues } }, { status: 400 });
  }
  const b = parsed.data;

  const existing = await prisma.testimonial.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Testimonial not found." } }, { status: 404 });
  }

  await prisma.testimonial.update({
    where: { id },
    data: {
      ...(b.name !== undefined ? { name: b.name } : {}),
      ...(b.role !== undefined ? { role: b.role } : {}),
      ...(b.location !== undefined ? { location: b.location } : {}),
      ...(b.image !== undefined ? { image: b.image } : {}),
      ...(b.quote !== undefined ? { quote: b.quote } : {}),
      ...(b.targetLabel !== undefined ? { targetLabel: b.targetLabel } : {}),
      ...(b.targetValue !== undefined ? { targetValue: b.targetValue } : {}),
      ...(b.category !== undefined ? { category: b.category } : {}),
      ...(b.iconType !== undefined ? { iconType: b.iconType } : {}),
      ...(b.rating !== undefined ? { rating: b.rating } : {}),
      ...(b.featured !== undefined ? { featured: b.featured } : {}),
      ...(b.isOnHome !== undefined ? { isOnHome: b.isOnHome } : {}),
      ...(b.order !== undefined ? { order: b.order } : {}),
      ...(b.translations !== undefined ? { translations: cleanTranslations(b.translations) ?? Prisma.JsonNull } : {}),
    },
  });

  revalidatePath("/");
  revalidatePath("/testimonials");

  return NextResponse.json({ data: { ok: true } });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireChannelPermission("testimonials", "delete");
  if (error) return error;
  const { id } = await params;

  await prisma.testimonial.delete({ where: { id } }).catch(() => null);

  revalidatePath("/");
  revalidatePath("/testimonials");

  return NextResponse.json({ data: { ok: true } });
}
