import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";

function slugify(input: string) {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export async function GET() {
  const { error } = await requireChannelPermission("news", "view");
  if (error) return error;

  const categories = await prisma.blogCategory.findMany({ orderBy: { order: "asc" } });
  return NextResponse.json({ data: categories });
}

const translationsSchema = z.record(z.string(), z.object({ name: z.string().trim().max(120) }));

function cleanTranslations(translations: Record<string, { name: string }> | null | undefined) {
  if (!translations) return undefined;
  const entries = Object.entries(translations).filter(([, v]) => v.name.trim().length > 0);
  return entries.length > 0 ? Object.fromEntries(entries) : null;
}

const bodySchema = z.object({
  name: z.string().trim().min(1).max(120),
  translations: translationsSchema.nullish(),
});

export async function POST(req: Request) {
  const { error } = await requireChannelPermission("news", "edit");
  if (error) return error;

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid payload.", details: parsed.error.issues } }, { status: 400 });
  }
  const b = parsed.data;

  const baseSlug = slugify(b.name) || "category";
  let slug = baseSlug;
  let n = 1;
  while (await prisma.blogCategory.findUnique({ where: { slug } })) {
    slug = `${baseSlug}-${++n}`;
  }

  const maxOrder = await prisma.blogCategory.aggregate({ _max: { order: true } });

  const created = await prisma.blogCategory.create({
    data: {
      name: b.name,
      slug,
      order: (maxOrder._max.order ?? -1) + 1,
      translations: cleanTranslations(b.translations) ?? undefined,
    },
  });

  revalidatePath("/news");

  return NextResponse.json({ data: created });
}
