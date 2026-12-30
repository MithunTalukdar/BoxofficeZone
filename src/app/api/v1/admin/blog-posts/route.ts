import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";
import { notifyNewsPublished } from "@/lib/server/news-notifications";

function slugify(input: string) {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

const blockSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("paragraph"), text: z.string().trim().min(1).max(8000) }),
  z.object({ type: z.literal("heading"), text: z.string().trim().min(1).max(300) }),
  z.object({ type: z.literal("image"), url: z.string().trim().min(1), caption: z.string().trim().max(300).optional() }),
  z.object({ type: z.literal("gallery"), images: z.array(z.string().trim().min(1)).min(1).max(20), caption: z.string().trim().max(300).optional() }),
]);

const translationSchema = z.object({
  title: z.string().trim().max(200).optional(),
  excerpt: z.string().trim().max(600).optional(),
  content: z.array(blockSchema).optional(),
});

export async function GET() {
  const { error } = await requireChannelPermission("news", "view");
  if (error) return error;

  const posts = await prisma.blogPost.findMany({
    include: { category: true },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ data: posts });
}

const bodySchema = z.object({
  title: z.string().trim().min(1).max(200),
  excerpt: z.string().trim().min(1).max(600),
  coverImage: z.string().trim().min(1),
  categoryId: z.string().trim().min(1).optional().nullable(),
  tags: z.array(z.string().trim().min(1).max(40)).max(12).optional(),
  authorName: z.string().trim().min(1).max(120),
  authorAvatar: z.string().trim().optional().nullable(),
  content: z.array(blockSchema).min(1),
  status: z.enum(["draft", "published"]).optional(),
  isOnHome: z.boolean().optional(),
  order: z.number().int().optional(),
  // A brand-new post sends `null` (no translations yet) — treat that like "not provided".
  translations: z.record(z.string(), translationSchema).nullish(),
});

function cleanTranslations(translations: Record<string, z.infer<typeof translationSchema>> | null | undefined) {
  if (!translations) return undefined;
  const entries = Object.entries(translations).filter(([, v]) =>
    !!v.title?.trim() || !!v.excerpt?.trim() || (v.content && v.content.length > 0),
  );
  return entries.length > 0 ? Object.fromEntries(entries) : null;
}

export async function POST(req: Request) {
  const { error } = await requireChannelPermission("news", "edit");
  if (error) return error;

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid payload.", details: parsed.error.issues } }, { status: 400 });
  }
  const b = parsed.data;

  const baseSlug = slugify(b.title) || "post";
  let slug = baseSlug;
  let n = 1;
  while (await prisma.blogPost.findUnique({ where: { slug } })) {
    slug = `${baseSlug}-${++n}`;
  }

  const status = b.status ?? "draft";

  const created = await prisma.blogPost.create({
    data: {
      slug,
      title: b.title,
      excerpt: b.excerpt,
      coverImage: b.coverImage,
      categoryId: b.categoryId || null,
      tags: b.tags ?? [],
      authorName: b.authorName,
      authorAvatar: b.authorAvatar || null,
      content: b.content,
      status,
      isOnHome: b.isOnHome ?? false,
      order: b.order ?? 0,
      publishedAt: status === "published" ? new Date() : null,
      translations: cleanTranslations(b.translations) ?? undefined,
    },
  });

  revalidatePath("/news");
  revalidatePath("/");

  if (status === "published") {
    notifyNewsPublished(created).catch((err) => console.error("[blog-posts] publish notification failed:", err));
  }

  return NextResponse.json({ data: { id: created.id, slug: created.slug } });
}
