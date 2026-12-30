import Link from "next/link";
import { cookies } from "next/headers";
import { getHomeBlogPosts, mergeBlogPostLocale, mergeBlogCategoryLocale } from "@/lib/blog-server";
import { DEFAULT_LOCALE, LOCALE_COOKIE, getDictionary, isSupportedLocale } from "@/lib/i18n";
import BlogPostCard from "@/components/BlogPostCard";

export default async function LatestNews() {
  const posts = await getHomeBlogPosts();
  if (posts.length === 0) return null;

  const cookieStore = await cookies();
  const localeCookie = cookieStore.get(LOCALE_COOKIE)?.value;
  const locale = isSupportedLocale(localeCookie) ? localeCookie! : DEFAULT_LOCALE;
  const t = getDictionary(locale).news;
  const localized = posts.map((p) => mergeBlogPostLocale(p, locale));

  return (
    <section className="relative py-20 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-6 flex-wrap mb-12 reveal">
          <div>
            <div className="section-label mb-4">{t.label}</div>
            <h2 className="font-serif text-4xl md:text-5xl font-bold text-slate-900 dark:text-white">
              {t.title}
            </h2>
            <p className="text-slate-600 dark:text-slate-400 mt-3 max-w-xl">{t.subtitle}</p>
          </div>
          <Link prefetch={false}
            href="/news"
            className="btn-ghost inline-flex items-center justify-center gap-2 px-6 py-2.5 text-sm self-start md:self-auto whitespace-nowrap"
          >
            {t.viewAll}
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14m-7-7 7 7-7 7" />
            </svg>
          </Link>
        </div>

        <div className="grid md:grid-cols-3 gap-5">
          {localized.slice(0, 3).map((post) => (
            <BlogPostCard
              key={post.id}
              post={{
                slug: post.slug,
                title: post.title,
                excerpt: post.excerpt,
                coverImage: post.coverImage,
                category: post.category ? mergeBlogCategoryLocale(post.category, locale) : null,
                authorName: post.authorName,
                publishedAt: post.publishedAt,
                content: post.content,
              }}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
