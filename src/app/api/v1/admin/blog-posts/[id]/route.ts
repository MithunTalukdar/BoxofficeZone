import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";
import { notifyNewsPublished } from "@/lib/server/news-notifications";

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

function cleanTranslations(translations: Record<string, z.infer<typeof translationSchema>> | null | undefined) {
  if (!translations) return undefined;
  const entries = Object.entries(translations).filter(([, v]) =>
    !!v.title?.trim() || !!v.excerpt?.trim() || (v.content && v.content.length > 0),
  );
  return entries.length > 0 ? Object.fromEntries(entries) : null;
}

const bodySchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  excerpt: z.string().trim().min(1).max(600).optional(),
  coverImage: z.string().trim().min(1).optional(),
  categoryId: z.string().trim().min(1).optional().nullable(),
  tags: z.array(z.string().trim().min(1).max(40)).max(12).optional(),
  authorName: z.string().trim().min(1).max(120).optional(),
  authorAvatar: z.string().trim().optional().nullable(),
  content: z.array(blockSchema).min(1).optional(),
  status: z.enum(["draft", "published"]).optional(),
  isOnHome: z.boolean().optional(),
  order: z.number().int().optional(),
  // A brand-new post sends `null` (no translations yet) — treat that like "not provided".
  translations: z.record(z.string(), translationSchema).nullish(),
});

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireChannelPermission("news", "edit");
  if (error) return error;

  const { id } = await params;
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "BAD_REQUEST", message: "Invalid payload.", details: parsed.error.issues } }, { status: 400 });
  }
  const b = parsed.data;

  const existing = await prisma.blogPost.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: { code: "NOT_FOUND", message: "Not found." } }, { status: 404 });

  const willPublish = b.status === "published" && existing.status !== "published";

  const updated = await prisma.blogPost.update({
    where: { id },
    data: {
      ...(b.title !== undefined ? { title: b.title } : {}),
      ...(b.excerpt !== undefined ? { excerpt: b.excerpt } : {}),
      ...(b.coverImage !== undefined ? { coverImage: b.coverImage } : {}),
      ...(b.categoryId !== undefined ? { categoryId: b.categoryId || null } : {}),
      ...(b.tags !== undefined ? { tags: b.tags } : {}),
      ...(b.authorName !== undefined ? { authorName: b.authorName } : {}),
      ...(b.authorAvatar !== undefined ? { authorAvatar: b.authorAvatar || null } : {}),
      ...(b.content !== undefined ? { content: b.content } : {}),
      ...(b.status !== undefined ? { status: b.status } : {}),
      ...(b.isOnHome !== undefined ? { isOnHome: b.isOnHome } : {}),
      ...(b.order !== undefined ? { order: b.order } : {}),
      ...(willPublish ? { publishedAt: new Date() } : {}),
      ...(b.translations !== undefined ? { translations: cleanTranslations(b.translations) ?? undefined } : {}),
    },
  });

  revalidatePath("/news");
  revalidatePath(`/news/${existing.slug}`);
  revalidatePath("/");

  if (willPublish) {
    notifyNewsPublished(updated).catch((err) => console.error("[blog-posts] publish notification failed:", err));
  }

  return NextResponse.json({ data: { ok: true } });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { error } = await requireChannelPermission("news", "delete");
  if (error) return error;

  const { id } = await params;
  const existing = await prisma.blogPost.findUnique({ where: { id } });
  await prisma.blogPost.delete({ where: { id } });

  revalidatePath("/news");
  if (existing) revalidatePath(`/news/${existing.slug}`);
  revalidatePath("/");

  return NextResponse.json({ data: { ok: true } });
}
