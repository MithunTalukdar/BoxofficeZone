"use client";

import { useLanguage } from "@/context/LanguageContext";
import type { BlogBlock } from "@/lib/blog-blocks";
import { estimateReadMinutes } from "@/lib/blog-blocks";

export type BlogCardPost = {
  slug: string;
  title: string;
  excerpt: string;
  coverImage: string;
  category: { name: string; slug: string } | null;
  authorName: string;
  publishedAt: Date | string | null;
  content: BlogBlock[];
};

export default function BlogPostCard({ post, featured = false }: { post: BlogCardPost; featured?: boolean }) {
  const { t } = useLanguage();
  const minutes = estimateReadMinutes(post.content);
  const date = post.publishedAt ? new Date(post.publishedAt) : null;

  return (
    <a
      href={`/news/${post.slug}`}
      className={`group block rounded-xl overflow-hidden glass card-hover reveal ${featured ? "md:col-span-2" : ""}`}
    >
      <div className={`relative overflow-hidden ${featured ? "aspect-[21/9]" : "aspect-video"}`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={post.coverImage} alt={post.title} className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
        {post.category && (
          <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wide bg-white/90 dark:bg-slate-900/90 text-accent backdrop-blur-sm">
            {post.category.name}
          </span>
        )}
      </div>
      <div className="p-5">
        <h3 className={`font-serif font-bold text-slate-900 dark:text-white mb-2 leading-snug group-hover:text-accent transition-colors ${featured ? "text-xl" : "text-base"}`}>
          {post.title}
        </h3>
        <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed line-clamp-2 mb-4">{post.excerpt}</p>
        <div className="flex items-center gap-2 text-xs text-slate-400">
          <span className="font-semibold text-slate-600 dark:text-slate-300">{post.authorName}</span>
          {date && (
            <>
              <span>·</span>
              <span>{date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</span>
            </>
          )}
          <span>·</span>
          <span>{minutes} {t("news.minRead")}</span>
        </div>
      </div>
    </a>
  );
}
