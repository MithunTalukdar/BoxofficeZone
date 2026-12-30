"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import type { Project } from "@/lib/data";
import { useUser } from "@/context/UserContext";
import { MembershipBadge } from "@/components/MembershipBadge";
import { useLanguage } from "@/context/LanguageContext";

function IconStar() {
  return (
    <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 24 24">
      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
    </svg>
  );
}

type SpotlightCardItem = {
  id: string;
  slug?: string | null;
  title: string;
  coverImage?: string | null;
  creatorName?: string | null;
  projectType?: string | null;
  membership?: Project["membership"];
  isSponsored?: boolean;
};

export default function FeaturedEvents() {
  const { t } = useLanguage();
  //protect creator view
  const { user } = useUser();
  const [homeProjects, setHomeProjects] = useState<SpotlightCardItem[] | null>(null);
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/v1/home/projects");
        const json = res.ok ? await res.json() : { data: [] };
        const pinned: SpotlightCardItem[] = Array.isArray(json.data) ? json.data : [];
        if (pinned.length > 0) {
          if (active) setHomeProjects(pinned);
          return;
        }
        const featRes = await fetch("/api/v1/featured/projects");
        const featJson = featRes.ok ? await featRes.json() : { data: [] };
        const featured: SpotlightCardItem[] = Array.isArray(featJson.data)
          ? featJson.data.map((f: { id: string; name?: string; slug?: string | null; poster?: string | null }) => ({
              id: f.id,
              slug: f.slug ?? f.id,
              title: f.name ?? "",
              coverImage: f.poster ?? null,
            }))
          : [];
        if (active) setHomeProjects(featured);
      } catch {
        if (active) setHomeProjects([]);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Hidden for creators only; guests and organizers always see Buy Projects
  // entry, while the spotlight card grid renders whenever projects are curated.
  if (user?.role === "creator") {
    return null;
  }

  return (
    <section id="events" className="relative py-20">
      {/* <div className="divider mx-auto mb-16 w-full max-w-7xl" /> */}

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="cinema-card-holo glass rounded-3xl p-6 sm:p-8 mb-10 flex flex-col gap-5 reveal md:flex-row md:items-center md:justify-between border-violet-400/20">
          <div className="cine-reveal cine-left">
            <div className="section-label cine-kicker mb-3">{t("home.projects.label")}</div>
            <h2 className="cine-title font-serif text-4xl font-bold text-slate-900 md:text-5xl dark:text-white">
              {t("home.projects.titleLine1")}
              <br />
              <span className="text-gradient">{t("home.projects.titleLine2")}</span>
            </h2>
          </div>
          <Link
            href="/projects"
            className="btn-red inline-flex items-center justify-center gap-2 self-start md:self-auto px-7 py-3.5 text-sm font-bold whitespace-nowrap shadow-xl shadow-violet-600/25"
          >
            {t("home.projects.browse")} →
          </Link>
        </div>

        {homeProjects && homeProjects.length > 0 && (
        <div className="grid grid-cols-2 gap-x-2 gap-y-6 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
          {homeProjects.map((project, index) => (
            <article
              key={project.id}
              className="group reveal"
              style={{ transitionDelay: `${0.05 * (index + 1)}s` }}
            >
              <Link href={`/projects/${project.slug ?? project.id}`} className="block">
                <div className="cinema-card-holo relative mb-4 aspect-[2/2.8] overflow-hidden rounded-2xl border border-slate-200/80 bg-slate-100 shadow-[0_14px_35px_rgba(15,23,42,0.12)] dark:border-violet-400/20 dark:bg-slate-900/90">
                  {project.coverImage ? (
                    <Image
                      src={project.coverImage}
                      alt={project.title}
                      fill
                      sizes="(max-width: 640px) 45vw, (max-width: 1024px) 30vw, (max-width: 1280px) 22vw, 16vw"
                      className="object-cover transition-transform duration-500 group-hover:scale-[1.06]"
                    />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center bg-linear-to-br from-violet-500/15 via-slate-900/10 to-pink-500/15 text-4xl font-black text-violet-400 dark:text-violet-300">
                      {project.title[0]?.toUpperCase() ?? "?"}
                    </div>
                  )}
                  <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/55 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

                  {project.isSponsored && (
                    <div className="absolute -left-8.5 top-6.25 z-10 -rotate-45">
                      <span className="flex min-w-37.5 items-center justify-center gap-1.5 bg-linear-to-r from-[#8a6110] via-[#b8860b] to-[#e0b84d] px-4 py-1.5 text-[9px] font-black tracking-[0.22em] text-white shadow-lg">
                        <IconStar />
                        {t("home.projects.sponsored")}
                      </span>
                    </div>
                  )}
                </div>

                <div className="space-y-3 px-1">
                  <div>
                    <h3 className="text-lg font-bold leading-snug text-slate-900 dark:text-white group-hover:text-red transition-colors line-clamp-1">
                      {project.title}
                    </h3>
                    {project.creatorName && (
                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 truncate">
                      {project.creatorName}
                    </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {project.projectType && (
                    <span className="rounded-full border border-red/15 bg-red/5 px-2 py-1 text-[8px] sm:text-[9px] font-bold uppercase tracking-[0.12em] text-red whitespace-nowrap">
                      {project.projectType}
                    </span>
                    )}

                    {project.membership && (
                      <MembershipBadge membership={project.membership} size="md" showStandard />
                    )}
                  </div>
                </div>
              </Link>
            </article>
          ))}
        </div>
        )}
      </div>
    </section>
  );
}
