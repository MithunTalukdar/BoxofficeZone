"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Clock, Globe, Sparkles, UserRound } from "lucide-react";
import { useUser } from "@/context/UserContext";

type SpotlightProject = {
  id: string;
  slug: string;
  title: string;
  synopsis: string;
  coverImage: string | null;
  projectType: string;
  runtime: string | null;
  country: string | null;
  language: string | null;
  completionYear: string | null;
  genres: string[];
  creatorName: string;
};

export default function ProjectSpotlight() {
  const { user } = useUser();
  const [project, setProject] = useState<SpotlightProject | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/v1/home/project-spotlight")
      .then((r) => r.json())
      .then((json) => {
        if (active) setProject(json?.data ?? null);
      })
      .catch(() => {
        if (active) setProject(null);
      });
    return () => {
      active = false;
    };
  }, []);

  if (user?.role === "creator" || !project) return null;

  return (
    <section aria-label="Project Spotlight" className="relative py-12 md:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="cinema-card-holo glass relative overflow-hidden rounded-[28px] border border-slate-200/80 dark:border-violet-400/30 p-6 sm:p-10 shadow-[0_28px_80px_-28px_rgba(109,40,217,0.28)]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-fuchsia-500/15 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-24 -bottom-24 h-72 w-72 rounded-full bg-cyan-500/15 blur-3xl"
          />

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Poster */}
            <Link
              href={`/projects/${encodeURIComponent(project.slug || project.id)}`}
              className="lg:col-span-4 group block"
            >
              <div className="relative aspect-[3/4] max-w-xs mx-auto overflow-hidden rounded-2xl border border-slate-200/80 dark:border-white/15 bg-slate-200 dark:bg-slate-900 shadow-2xl">
                {project.coverImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={project.coverImage}
                    alt={project.title}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-violet-600/25 to-cyan-500/20 text-5xl font-black text-violet-400">
                    {project.title[0]?.toUpperCase() ?? "P"}
                  </div>
                )}
                <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-slate-950/80 border border-amber-300/45 px-3 py-1 text-[10px] font-black uppercase tracking-[0.16em] text-amber-200 backdrop-blur-md">
                  <Sparkles className="h-3 w-3" /> Project Spotlight
                </span>
              </div>
            </Link>

            {/* Details */}
            <div className="lg:col-span-8 space-y-5 text-center lg:text-left">
              <div className="inline-flex items-center gap-2 rounded-full border border-violet-500/30 bg-violet-500/10 px-4 py-1 text-[10.5px] font-bold uppercase tracking-[0.2em] text-violet-700 dark:text-cyan-300">
                <Sparkles className="h-3.5 w-3.5" /> Featured Creator Work
              </div>

              <h2 className="font-serif text-3xl sm:text-5xl font-bold tracking-tight text-slate-900 dark:text-white leading-[1.06]">
                {project.title}
              </h2>

              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-x-4 gap-y-2 text-xs sm:text-sm font-semibold text-slate-600 dark:text-slate-300">
                <span className="inline-flex items-center gap-1.5">
                  <UserRound className="h-4 w-4 text-violet-500 dark:text-cyan-300" />
                  {project.creatorName}
                </span>
                <span className="rounded-full bg-violet-500/10 border border-violet-500/25 px-3 py-0.5 text-xs text-violet-700 dark:text-violet-200">
                  {project.projectType}
                </span>
                {project.runtime && (
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5 text-amber-500" />
                    {project.runtime}
                  </span>
                )}
                {(project.country || project.language) && (
                  <span className="inline-flex items-center gap-1">
                    <Globe className="h-3.5 w-3.5 text-emerald-500" />
                    {[project.country, project.language, project.completionYear].filter(Boolean).join(" · ")}
                  </span>
                )}
              </div>

              {project.synopsis && (
                <p className="text-sm sm:text-base leading-relaxed text-slate-600 dark:text-slate-300 max-w-2xl mx-auto lg:mx-0 line-clamp-3">
                  {project.synopsis}
                </p>
              )}

              {project.genres.length > 0 && (
                <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2">
                  {project.genres.map((g) => (
                    <span
                      key={g}
                      className="rounded-full border border-slate-200/80 dark:border-white/10 bg-white/75 dark:bg-white/[0.04] px-3 py-1 text-[11px] font-bold text-slate-700 dark:text-slate-200"
                    >
                      {g}
                    </span>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3 pt-2">
                <Link
                  href={`/projects/${encodeURIComponent(project.slug || project.id)}`}
                  className="btn-red inline-flex items-center gap-2 px-6 py-3 text-sm font-bold text-white shadow-xl shadow-violet-600/25"
                >
                  View Project Spotlight <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/projects"
                  className="inline-flex items-center gap-2 rounded-full border border-slate-300 dark:border-white/15 bg-white/80 dark:bg-white/[0.05] px-6 py-3 text-sm font-bold text-slate-800 dark:text-white hover:border-cyan-400/70 transition-all"
                >
                  Browse All Projects
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
