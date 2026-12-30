"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useLanguage } from "@/context/LanguageContext";
import BlogPostCard, { type BlogCardPost } from "@/components/BlogPostCard";

export default function NewsPageClient({
  posts,
  categories,
}: {
  posts: BlogCardPost[];
  categories: { name: string; slug: string }[];
}) {
  const { t } = useLanguage();
  const searchParams = useSearchParams();
  const initialCategory = searchParams.get("category") ?? "all";
  const [activeCategory, setActiveCategory] = useState(initialCategory);

  const filtered = useMemo(() => {
    if (activeCategory === "all") return posts;
    return posts.filter((p) => p.category?.slug === activeCategory);
  }, [posts, activeCategory]);

  return (
    <main className="editorial pt-28 pb-24">
      <section className="px-6 lg:px-8 relative overflow-hidden">
        <div className="orb w-[400px] h-[400px] bg-primary right-[-100px] top-[-100px]" style={{ opacity: 0.12 }} />
        <div className="max-w-4xl mx-auto text-center relative z-10">
          <div className="section-label mb-4 mx-auto">{t("news.label")}</div>
          <h1 className="font-serif text-4xl md:text-5xl font-bold text-slate-900 dark:text-white mb-4">{t("news.title")}</h1>
          <p className="text-slate-600 dark:text-slate-400 max-w-2xl mx-auto text-lg">{t("news.subtitle")}</p>
        </div>
      </section>

      <section className="px-6 lg:px-8 mt-10">
        <div className="max-w-6xl mx-auto flex flex-wrap justify-center gap-2">
          <button
            onClick={() => setActiveCategory("all")}
            className={`px-4 py-2 rounded-full text-xs font-bold border transition-all ${activeCategory === "all" ? "border-primary bg-primary/10 text-accent" : "border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-600"}`}
          >
            {t("news.allCategories")}
          </button>
          {categories.map((c) => (
            <button
              key={c.slug}
              onClick={() => setActiveCategory(c.slug)}
              className={`px-4 py-2 rounded-full text-xs font-bold border transition-all ${activeCategory === c.slug ? "border-primary bg-primary/10 text-accent" : "border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-600"}`}
            >
              {c.name}
            </button>
          ))}
        </div>
      </section>

      <section className="px-6 lg:px-8 mt-12">
        <div className="max-w-6xl mx-auto">
          {filtered.length === 0 ? (
            <p className="text-center text-slate-400 py-20">{t("news.empty")}</p>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
              {filtered.map((post, i) => (
                <BlogPostCard key={post.slug} post={post} featured={i === 0 && activeCategory === "all"} />
              ))}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
