import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import LandingPageClient from "@/components/LandingPageClient";
import BlogPostCard from "@/components/BlogPostCard";
import {
  getBlogPostBySlug,
  getRelatedBlogPosts,
  mergeBlogPostLocale,
  mergeBlogCategoryLocale,
  estimateReadMinutes,
  type BlogBlock,
} from "@/lib/blog-server";
import { DEFAULT_LOCALE, LOCALE_COOKIE, getDictionary, isSupportedLocale } from "@/lib/i18n";

async function loadLocale() {
  const cookieStore = await cookies();
  const localeCookie = cookieStore.get(LOCALE_COOKIE)?.value;
  return isSupportedLocale(localeCookie) ? localeCookie! : DEFAULT_LOCALE;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const row = await getBlogPostBySlug(slug);
  if (!row || row.status !== "published") return {};
  const locale = await loadLocale();
  const post = mergeBlogPostLocale(row, locale);

  return {
    title: `${post.title} — BoxOfficeZone`,
    description: post.excerpt,
    openGraph: { images: post.coverImage ? [post.coverImage] : undefined },
  };
}

function BlockRenderer({ block }: { block: BlogBlock }) {
  if (block.type === "paragraph") {
    return <p className="text-slate-700 dark:text-slate-300 leading-relaxed text-[17px] mb-6 whitespace-pre-line">{block.text}</p>;
  }
  if (block.type === "heading") {
    return <h2 className="font-serif text-2xl font-bold text-slate-900 dark:text-white mt-10 mb-4">{block.text}</h2>;
  }
  if (block.type === "image") {
    return (
      <figure className="my-8">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={block.url} alt={block.caption ?? ""} className="w-full rounded-xl object-cover" />
        {block.caption && <figcaption className="text-center text-xs text-slate-400 mt-2">{block.caption}</figcaption>}
      </figure>
    );
  }
  // gallery
  return (
    <figure className="my-8">
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        {block.images.map((url, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={i} src={url} alt={block.caption ?? ""} className="w-full aspect-square rounded-lg object-cover" />
        ))}
      </div>
      {block.caption && <figcaption className="text-center text-xs text-slate-400 mt-2">{block.caption}</figcaption>}
    </figure>
  );
}

export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const row = await getBlogPostBySlug(slug);
  if (!row || row.status !== "published") notFound();

  const locale = await loadLocale();
  const t = getDictionary(locale).news;
  const post = mergeBlogPostLocale(row, locale);
  const category = post.category ? mergeBlogCategoryLocale(post.category, locale) : null;
  const minutes = estimateReadMinutes(post.content);
  const date = post.publishedAt ? new Date(post.publishedAt) : null;

  const related = await getRelatedBlogPosts(row);
  const localizedRelated = related.map((r) => {
    const m = mergeBlogPostLocale(r, locale);
    return {
      slug: m.slug,
      title: m.title,
      excerpt: m.excerpt,
      coverImage: m.coverImage,
      category: m.category ? mergeBlogCategoryLocale(m.category, locale) : null,
      authorName: m.authorName,
      publishedAt: m.publishedAt,
      content: m.content,
    };
  });

  return (
    <>
      <Navbar />
      <main className="pt-28 pb-24">
        <article className="px-6 lg:px-8">
          <div className="max-w-3xl mx-auto">
            <Link prefetch={false} href="/news" className="text-xs font-bold text-accent hover:underline">← {t.backToNews}</Link>

            <div className="mt-5 flex items-center gap-2 flex-wrap">
              {category && (
                <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wide bg-primary/10 text-accent">
                  {category.name}
                </span>
              )}
              {post.tags.map((tag) => (
                <span key={tag} className="px-2.5 py-1 rounded-full text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                  {tag}
                </span>
              ))}
            </div>

            <h1 className="font-serif text-3xl md:text-4xl font-bold text-slate-900 dark:text-white mt-4 mb-6 leading-tight">
              {post.title}
            </h1>

            <div className="flex items-center gap-3 text-sm text-slate-500 dark:text-slate-400 mb-8">
              {post.authorAvatar ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={post.authorAvatar} alt={post.authorName} className="w-9 h-9 rounded-full object-cover" />
              ) : (
                <div className="w-9 h-9 rounded-full bg-primary/10 text-accent flex items-center justify-center text-xs font-bold">
                  {post.authorName[0]?.toUpperCase() ?? "?"}
                </div>
              )}
              <span className="font-semibold text-slate-700 dark:text-slate-300">{post.authorName}</span>
              {date && (
                <>
                  <span>·</span>
                  <span>{date.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}</span>
                </>
              )}
              <span>·</span>
              <span>{minutes} {t.minRead}</span>
            </div>
          </div>

          <div className="max-w-4xl mx-auto mb-10">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={post.coverImage} alt={post.title} className="w-full aspect-video object-cover rounded-2xl" />
          </div>

          <div className="max-w-3xl mx-auto">
            {post.content.map((block, i) => (
              <BlockRenderer key={i} block={block} />
            ))}
          </div>
        </article>

        {localizedRelated.length > 0 && (
          <section className="px-6 lg:px-8 mt-20">
            <div className="max-w-6xl mx-auto">
              <h2 className="font-serif text-2xl font-bold text-slate-900 dark:text-white mb-8 text-center">{t.relatedPosts}</h2>
              <div className="grid md:grid-cols-3 gap-5">
                {localizedRelated.map((p) => (
                  <BlogPostCard key={p.slug} post={p} />
                ))}
              </div>
            </div>
          </section>
        )}
      </main>
      <Footer />
      <LandingPageClient />
    </>
  );
}
