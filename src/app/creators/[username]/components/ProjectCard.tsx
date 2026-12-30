"use client";

import { creatorProject } from "@/lib/creators";
import { usePageDict } from "@/context/LanguageContext";
import { pageDictionaries } from "@/lib/i18n/pages/creators";

interface ProjectCardProps {
  project: creatorProject;
}

export default function ProjectCard({ project }: ProjectCardProps) {
  const t = usePageDict(pageDictionaries);
  return (
    <article className="glass backdrop-blur-md bg-white/40 dark:bg-slate-900/20 border border-slate-200/50 dark:border-slate-800/40 rounded-lg overflow-hidden transition-all duration-300 hover:shadow-2xl hover:shadow-primary/5">
      <div className="flex flex-col sm:flex-row gap-0">
        {/* Poster */}
        <div className="relative shrink-0 sm:w-36 sm:h-52 h-44 overflow-hidden rounded-l-lg bg-gradient-to-br from-slate-800 via-slate-900 to-indigo-950">
          {project.coverImage ? (
            <img
              src={project.coverImage}
              alt={project.title}
              className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 hover:scale-105"
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center px-3 text-center text-slate-300">
              <span className="text-xs font-semibold line-clamp-3 opacity-85">{project.title}</span>
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent sm:bg-gradient-to-r" />

          {/* Category badge over image */}
          <div className="absolute top-3 left-3">
            <span className="inline-flex px-2.5 py-1 rounded-md text-[10px] font-black uppercase tracking-wider bg-black/70 text-white backdrop-blur-sm shadow-md">
              {project.projectType}
            </span>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 p-4 sm:p-5 flex flex-col justify-between">
          <div className="space-y-2">
            {/* Title + year & View Project Button */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-2 border-b border-slate-200/10 dark:border-slate-800/10">
              <div className="flex-1 min-w-0">
                <a
                  href={`/projects/${project.slug}`}
                  className="group/title inline-block"
                >
                  <h3 className="font-serif text-lg font-bold text-slate-900 dark:text-white leading-snug group-hover/title:text-primary transition-colors duration-200">
                    {project.title}
                  </h3>
                </a>
                <p className="text-xs font-semibold text-slate-400 dark:text-slate-500 mt-0.5">
                  {t.projects.releasedIn} {project.completionYear}
                </p>
              </div>

              {/* View Project Button */}
              <a
                href={`/projects/${project.slug}`}
                className="shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold text-white btn-red shadow-md shadow-red/10 transition-all duration-200"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                </svg>
                {t.projects.viewProject}
              </a>
            </div>

            {/* Spec pills row - ONLY remain project type */}
            <div className="flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-slate-100/60 dark:bg-slate-800/30 text-[10px] font-bold text-slate-500 dark:text-slate-400">
                <svg className="w-3 h-3 text-primary shrink-0" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M7 4v16M17 4v16M3 8h4m10 0h4M3 12h18M3 16h4m10 0h4M4 20h16a1 1 0 001-1V5a1 1 0 00-1-1H4a1 1 0 00-1 1v14a1 1 0 001 1z" />
                </svg>
                {project.projectType}
              </span>
            </div>

            {/* Description */}
            <p className="text-xs md:text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
              {project.description}
            </p>
          </div>
        </div>
      </div>
    </article>
  );
}
