"use client";

import Link from "next/link";
import { type Project } from "@/lib/data";
import { usePageDict } from "@/context/LanguageContext";
import { pageDictionaries } from "@/lib/i18n/pages/projectsListing";

type SponsoredGridProps = {
  projects: Project[];
};

export default function SponsoredGrid({ projects }: SponsoredGridProps) {
  const t = usePageDict(pageDictionaries).sponsoredGrid;
  return (
    <section className="mb-12">
      {/* Mobile: Swipeable 1-Row Horizontal Carousel | Desktop: Static 1-Row 6-Col Grid */}
      <div className="-mx-4 px-4 overflow-x-auto snap-x flex lg:grid lg:grid-cols-6 gap-3 sm:gap-4 no-scrollbar pb-4 lg:pb-0 lg:-mx-0 lg:px-0">
        {projects.map((project) => (
          <div
            key={project.id}
            className="w-28 sm:w-36 md:w-40 lg:w-auto shrink-0 snap-start lg:shrink-1 lg:snap-none group transition-all duration-300"
          >
            {/* Project Image Container */}
            <Link
              href={`/projects/${project.slug ?? project.id}`}
              className="group relative aspect-[2/2.8] rounded-lg overflow-hidden block border border-slate-200/80 bg-slate-100 shadow-[0_8px_20px_rgba(15,23,42,0.06)] lg:shadow-[0_14px_35px_rgba(15,23,42,0.08)] transition-all duration-300 group-hover:shadow-[0_20px_40px_rgba(15,23,42,0.12)] dark:border-slate-800 dark:bg-slate-900"
            >
              {project.coverImage ? (
                <img
                  src={project.coverImage}
                  alt={project.title}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-slate-800 via-slate-900 to-indigo-950 text-slate-300 px-3 text-center">
                  <span className="text-xs font-semibold line-clamp-2 opacity-80">{project.title}</span>
                </div>
              )}
              <div className="absolute inset-0 bg-black/80 dark:bg-black/90 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-3 text-center">
                <div className="mb-auto mt-auto">
                  <p className="text-white font-serif text-sm font-semibold line-clamp-2 leading-tight mb-1">
                    {project.title}
                  </p>
                  <p className="text-slate-300 text-[10px] font-medium truncate w-full mb-3">
                    {t.byPrefix} {project.creatorName}
                  </p>
                  <span className="inline-block text-white font-bold text-[10px] uppercase tracking-wider border border-white/40 hover:border-white hover:bg-white/10 transition-all duration-300 px-3 py-1.5 rounded backdrop-blur-xs shadow-md">
                    {t.viewProject}
                  </span>
                </div>
              </div>
            </Link>
          </div>
        ))}
      </div>
    </section>
  );
}

