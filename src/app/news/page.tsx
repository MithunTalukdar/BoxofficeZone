import type { Metadata } from "next";
import { cookies } from "next/headers";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import LandingPageClient from "@/components/LandingPageClient";
import NewsPageClient from "./NewsPageClient";
import { getPublishedBlogPosts, getBlogCategories, mergeBlogPostLocale, mergeBlogCategoryLocale } from "@/lib/blog-server";
import { DEFAULT_LOCALE, LOCALE_COOKIE, getDictionary, isSupportedLocale } from "@/lib/i18n";

export async function generateMetadata(): Promise<Metadata> {
  const cookieStore = await cookies();
  const localeCookie = cookieStore.get(LOCALE_COOKIE)?.value;
  const locale = isSupportedLocale(localeCookie) ? localeCookie! : DEFAULT_LOCALE;
  const t = getDictionary(locale).news;

  return {
    title: `${t.title} — BoxOfficeZone`,
    description: t.subtitle,
  };
}

export default async function NewsPage() {
  const cookieStore = await cookies();
  const localeCookie = cookieStore.get(LOCALE_COOKIE)?.value;
  const locale = isSupportedLocale(localeCookie) ? localeCookie! : DEFAULT_LOCALE;

  const [posts, categories] = await Promise.all([getPublishedBlogPosts(), getBlogCategories()]);
  const localizedPosts = posts.map((p) => {
    const merged = mergeBlogPostLocale(p, locale);
    return {
      slug: merged.slug,
      title: merged.title,
      excerpt: merged.excerpt,
      coverImage: merged.coverImage,
      category: merged.category ? mergeBlogCategoryLocale(merged.category, locale) : null,
      authorName: merged.authorName,
      publishedAt: merged.publishedAt,
      content: merged.content,
    };
  });
  const localizedCategories = categories.map((c) => mergeBlogCategoryLocale(c, locale));

  return (
    <>
      <Navbar />
      <NewsPageClient posts={localizedPosts} categories={localizedCategories} />
      <Footer />
      <LandingPageClient />
    </>
  );
}
