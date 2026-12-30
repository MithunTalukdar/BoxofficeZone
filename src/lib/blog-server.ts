import { hasConfiguredDatabase } from "@/lib/db-configured";
import { prisma } from "@/lib/auth";
import type { BlogBlock } from "@/lib/blog-blocks";

export type { BlogBlock } from "@/lib/blog-blocks";
export { estimateReadMinutes } from "@/lib/blog-blocks";

export type BlogPostTranslation = Partial<{
  title: string;
  excerpt: string;
  content: BlogBlock[];
}>;

export type BlogCategoryTranslation = Partial<{ name: string }>;

export type BlogCategory = {
  id: string;
  name: string;
  slug: string;
  order: number;
  translations: Record<string, BlogCategoryTranslation> | null;
};

export type BlogPostRow = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  coverImage: string;
  categoryId: string | null;
  category: BlogCategory | null;
  tags: string[];
  authorName: string;
  authorAvatar: string | null;
  content: BlogBlock[];
  status: string;
  isOnHome: boolean;
  order: number;
  publishedAt: Date | null;
  translations: Record<string, BlogPostTranslation> | null;
};

export type BlogPost = Omit<BlogPostRow, "translations">;

function mapCategory(c: {
  id: string;
  name: string;
  slug: string;
  order: number;
  translations: unknown;
}): BlogCategory {
  return {
    id: c.id,
    name: c.name,
    slug: c.slug,
    order: c.order,
    translations: (c.translations as Record<string, BlogCategoryTranslation> | null) ?? null,
  };
}

function mapPost(p: {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  coverImage: string;
  categoryId: string | null;
  category: Parameters<typeof mapCategory>[0] | null;
  tags: string[];
  authorName: string;
  authorAvatar: string | null;
  content: unknown;
  status: string;
  isOnHome: boolean;
  order: number;
  publishedAt: Date | null;
  translations: unknown;
}): BlogPostRow {
  return {
    id: p.id,
    slug: p.slug,
    title: p.title,
    excerpt: p.excerpt,
    coverImage: p.coverImage,
    categoryId: p.categoryId,
    category: p.category ? mapCategory(p.category) : null,
    tags: p.tags,
    authorName: p.authorName,
    authorAvatar: p.authorAvatar,
    content: (p.content as BlogBlock[]) ?? [],
    status: p.status,
    isOnHome: p.isOnHome,
    order: p.order,
    publishedAt: p.publishedAt,
    translations: (p.translations as Record<string, BlogPostTranslation> | null) ?? null,
  };
}

export async function getBlogCategories(): Promise<BlogCategory[]> {
  if (!hasConfiguredDatabase()) return [];
  try {
    const rows = await prisma.blogCategory.findMany({ orderBy: { order: "asc" } });
    return rows.map(mapCategory);
  } catch {
    return [];
  }
}

export function mergeBlogCategoryLocale(category: BlogCategory, locale: string): { id: string; name: string; slug: string } {
  const t = category.translations?.[locale];
  return { id: category.id, slug: category.slug, name: t?.name?.trim() || category.name };
}

export async function getPublishedBlogPosts(opts?: { categorySlug?: string }): Promise<BlogPostRow[]> {
  if (!hasConfiguredDatabase()) return [];
  try {
    const rows = await prisma.blogPost.findMany({
      where: {
        status: "published",
        ...(opts?.categorySlug ? { category: { slug: opts.categorySlug } } : {}),
      },
      include: { category: true },
      orderBy: { publishedAt: "desc" },
    });
    return rows.map(mapPost);
  } catch {
    return [];
  }
}

export async function getHomeBlogPosts(): Promise<BlogPostRow[]> {
  if (!hasConfiguredDatabase()) return [];
  try {
    const rows = await prisma.blogPost.findMany({
      where: { status: "published", isOnHome: true },
      include: { category: true },
      orderBy: [{ order: "asc" }, { publishedAt: "desc" }],
      take: 3,
    });
    return rows.map(mapPost);
  } catch {
    return [];
  }
}

export async function getBlogPostBySlug(slug: string): Promise<BlogPostRow | null> {
  if (!hasConfiguredDatabase()) return null;
  try {
    const row = await prisma.blogPost.findUnique({ where: { slug }, include: { category: true } });
    return row ? mapPost(row) : null;
  } catch {
    return null;
  }
}

export async function getRelatedBlogPosts(post: BlogPostRow, limit = 3): Promise<BlogPostRow[]> {
  if (!post.categoryId || !hasConfiguredDatabase()) return [];
  try {
    const rows = await prisma.blogPost.findMany({
      where: { status: "published", categoryId: post.categoryId, id: { not: post.id } },
      include: { category: true },
      orderBy: { publishedAt: "desc" },
      take: limit,
    });
    return rows.map(mapPost);
  } catch {
    return [];
  }
}

/** Merges a locale's translation overrides onto the base (English) post fields. */
export function mergeBlogPostLocale(post: BlogPostRow, locale: string): BlogPost {
  const t = post.translations?.[locale];
  const { translations, ...base } = post;
  void translations;
  if (!t) return base;
  return {
    ...base,
    title: t.title?.trim() || base.title,
    excerpt: t.excerpt?.trim() || base.excerpt,
    content: t.content && t.content.length > 0 ? t.content : base.content,
  };
}
