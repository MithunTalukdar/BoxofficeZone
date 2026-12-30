import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";

export async function GET() {
  const { error } = await requireChannelPermission("testimonials", "view");
  if (error) return error;

  const testimonials = await prisma.testimonial.findMany({ orderBy: { order: "asc" } });

  return NextResponse.json({ data: testimonials });
}

const translationsSchema = z.record(z.string(), z.object({ quote: z.string().trim().max(2000) }));

/** Drops locale entries with an empty quote so they cleanly fall back to the base English quote. */
function cleanTranslations(translations: Record<string, { quote: string }> | undefined) {
  if (!translations) return undefined;
  const entries = Object.entries(translations).filter(([, v]) => v.quote.trim().length > 0);
  return entries.length > 0 ? Object.fromEntries(entries) : null;
}

const bodySchema = z.object({
  name: z.string().trim().min(1).max(120),
  role: z.string().trim().min(1).max(120),
  location: z.string().trim().min(1).max(120),
  image: z.string().trim().min(1),
  quote: z.string().trim().min(1).max(2000),
  targetLabel: z.string().trim().min(1).max(60),
  targetValue: z.string().trim().min(1).max(200),
  category: z.enum(["filmmaker", "screenwriter", "organizer"]),
  iconType: z.enum(["trophy", "camera", "pen", "clapper", "document", "globe"]),
  rating: z.coerce.number().int().min(1).max(5).optional().nullable(),
  featured: z.boolean().optional(),
  isOnHome: z.boolean().optional(),
  translations: translationsSchema.optional(),
});

export async function POST(req: Request) {
  const { error } = await requireChannelPermission("testimonials", "edit");
  if (error) return error;

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid payload.", details: parsed.error.issues } }, { status: 400 });
  }
  const b = parsed.data;

  const maxOrder = await prisma.testimonial.aggregate({ _max: { order: true } });

  const created = await prisma.testimonial.create({
    data: {
      name: b.name,
      role: b.role,
      location: b.location,
      image: b.image,
      quote: b.quote,
      targetLabel: b.targetLabel,
      targetValue: b.targetValue,
      category: b.category,
      iconType: b.iconType,
      rating: b.rating ?? null,
      featured: b.featured ?? false,
      isOnHome: b.isOnHome ?? false,
      order: (maxOrder._max.order ?? -1) + 1,
      translations: cleanTranslations(b.translations) ?? undefined,
    },
  });

  revalidatePath("/");
  revalidatePath("/testimonials");

  return NextResponse.json({ data: { id: created.id } });
}
