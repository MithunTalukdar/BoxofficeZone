"use client";

import Artwork from "@/components/Artwork";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Project } from "@/lib/data";
import { MembershipBadge } from "@/components/MembershipBadge";
import InviteToSubmitModal from "./InviteToSubmitModal";
import { usePageDict } from "@/context/LanguageContext";
import { pageDictionaries } from "@/lib/i18n/pages/projectsListing";

/* ── SVG icons ── */
function IconCheck() {
  return (
    <svg
      className="w-3 h-3"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      viewBox="0 0 24 24"
    >
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}
function IconHeart() {
  return (
    <svg
      className="w-4 h-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      viewBox="0 0 24 24"
    >
      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
    </svg>
  );
}
function IconHeartFilled() {
  return (
    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
    </svg>
  );
}
function IconExternalLink() {
  return (
    <svg
      className="w-3.5 h-3.5"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      viewBox="0 0 24 24"
    >
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
      <polyline points="15 3 21 3 21 9" />
      <line x1="10" y1="14" x2="21" y2="3" />
    </svg>
  );
}
function IconStar() {
  return (
    <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 24 24">
      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
    </svg>
  );
}
function IconSend() {
  return (
    <svg
      className="w-3.5 h-3.5"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      viewBox="0 0 24 24"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z"
      />
    </svg>
  );
}
function IconUser() {
  return (
    <svg
      className="w-3 h-3"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      viewBox="0 0 24 24"
    >
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  );
}
function IconGlobe() {
  return (
    <svg
      className="w-3 h-3"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      viewBox="0 0 24 24"
    >
      <circle cx="12" cy="12" r="10" />
      <path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
    </svg>
  );
}
function IconClock() {
  return (
    <svg
      className="w-3.5 h-3.5"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      viewBox="0 0 24 24"
    >
      <circle cx="12" cy="12" r="10" />
      <path d="M12 6v6l4 2" />
    </svg>
  );
}
function IconTag() {
  return (
    <svg
      className="w-3 h-3"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      viewBox="0 0 24 24"
    >
      <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
      <line x1="7" y1="7" x2="7.01" y2="7" />
    </svg>
  );
}
function IconPin() {
  return (
    <svg
      className="w-3 h-3 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      viewBox="0 0 24 24"
    >
      <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" />
    </svg>
  );
}

export default function ProjectCard({
  project,
  initialFav = false,
  isFavorite,
  onFavToggle,
}: {
  project: Project;
  initialFav?: boolean;
  isFavorite?: boolean;
  onFavToggle?: (fav: boolean) => void;
}) {
  const t = usePageDict(pageDictionaries).projectCard;
  const router = useRouter();
  const [localFav, setLocalFav] = useState(initialFav);
  const isFav = isFavorite !== undefined ? isFavorite : localFav;
  const setIsFav = (val: boolean) => {
    if (onFavToggle) onFavToggle(val);
    setLocalFav(val);
  };
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const creator = project.creatorUsername;

  const openInvite = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsInviteOpen(true);
  };

  return (
    <div
      className="result-card relative glass rounded-3xl overflow-hidden group cursor-pointer transition-all duration-300 flex flex-col h-full border border-slate-200/80 dark:border-white/12 hover:-translate-y-1 hover:border-violet-400/50 hover:shadow-[0_20px_50px_rgba(124,58,237,0.18)]"
      onClick={() => router.push(`/projects/${project.slug ?? project.id}`)}
    >
      {project.isSponsored && (
        <div className="absolute -left-7 top-4 z-20 -rotate-45 pointer-events-none">
          <span className="flex min-w-28 items-center justify-center gap-1 bg-linear-to-r from-[#8a6110] via-[#b8860b] to-[#e0b84d] px-3 py-1 text-[8px] font-black tracking-[0.18em] text-white shadow-lg">
            <IconStar />
            {t.sponsored}
          </span>
        </div>
      )}

      {/* ── Top 16:10 Media Header ── */}
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-900 border-b border-slate-200/60 dark:border-white/10 shrink-0">
        <Artwork
          src={project.coverImage}
          alt={`${project.title} cover`}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-[#070816]/85 via-transparent to-black/35" />

        <div className={`absolute top-3 ${project.isSponsored ? "left-14" : "left-3"} z-10`}>
          <MembershipBadge membership={project.membership} size="sm" />
        </div>

        {project.isVerified && (
          <span className="absolute top-3 right-3 z-10 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold border bg-slate-950/75 text-emerald-400 border-emerald-400/35 backdrop-blur-md shadow-sm">
            <IconCheck />
            {t.verified}
          </span>
        )}

        <div className="absolute bottom-3 left-3 right-3 z-10 flex items-center justify-between gap-2 text-[10px] font-semibold text-white">
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-black/55 backdrop-blur-md border border-white/15">
            <IconTag />
            {project.category}
          </span>
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-black/55 backdrop-blur-md border border-white/15">
            <IconClock />
            {project.duration}
          </span>
        </div>
      </div>

      {/* ── Body ── */}
      <div className="flex-1 p-5 flex flex-col gap-3 min-w-0">
        <div>
          <h3 className="text-base font-extrabold text-slate-900 dark:text-white leading-snug line-clamp-2 group-hover:text-accent transition-colors">
            {project.title}
          </h3>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-1.5 text-xs text-slate-500 dark:text-slate-400">
            <span className="flex items-center gap-1 truncate max-w-[140px]">
              <IconUser />
              <span className="truncate">{project.creatorName}</span>
            </span>
            <span className="text-slate-300 dark:text-slate-600">•</span>
            <span className="flex items-center gap-1 truncate">
              <IconPin />
              <span className="truncate">{[project.city, project.country].filter(Boolean).join(", ")}</span>
            </span>
          </div>
        </div>

        {/* Language + Tags */}
        <div className="flex flex-wrap items-center gap-1.5">
          {project.language && (
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-violet-500/10 text-violet-600 dark:text-violet-300 border border-violet-500/25 inline-flex items-center gap-1">
              <IconGlobe />
              {project.language}
            </span>
          )}
          {project.tags.slice(0, 3).map((tag) => (
            <span
              key={tag}
              className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100/90 dark:bg-white/[0.06] text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-white/10"
            >
              {tag}
            </span>
          ))}
        </div>

        {/* Footer CTA Bar */}
        <div className="mt-auto pt-3 border-t border-slate-200/70 dark:border-white/10 flex items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
            <button
              type="button"
              className="btn-red inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-[11px] font-bold text-white"
              onClick={openInvite}
            >
              <IconSend /> {t.inviteToFestival}
            </button>
            <a
              href={`/projects/${project.slug ?? project.id}`}
              className="inline-flex items-center gap-1 px-2.5 py-2 rounded-full text-[11px] font-bold text-slate-700 dark:text-slate-200 bg-slate-100/90 dark:bg-white/[0.08] border border-slate-200/80 dark:border-white/12 hover:border-violet-400/50 transition-colors"
              onClick={(e) => e.stopPropagation()}
            >
              <IconExternalLink /> {t.viewProject}
            </a>
            {creator && (
              <a
                href={`/creators/${creator}`}
                className="inline-flex items-center gap-1 px-2.5 py-2 rounded-full text-[11px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 border border-emerald-500/25 hover:bg-emerald-500/20 transition-colors"
                onClick={(e) => e.stopPropagation()}
              >
                <IconUser /> {t.viewProfile}
              </a>
            )}
          </div>
          <button
            onClick={(e) => {
              e.stopPropagation();
              setIsFav(!isFav);
            }}
            aria-label={`Save ${project.title}`}
            aria-pressed={isFav}
            className={`shrink-0 w-9 h-9 rounded-full flex items-center justify-center border transition-all duration-200 cursor-pointer ${isFav ? "bg-red text-white border-red shadow-md shadow-red/20" : "bg-slate-100 dark:bg-white/[0.06] text-slate-400 border-slate-200 dark:border-white/12 hover:text-red hover:border-red"}`}
          >
            {isFav ? <IconHeartFilled /> : <IconHeart />}
          </button>
        </div>
      </div>

      <InviteToSubmitModal
        open={isInviteOpen}
        onClose={() => setIsInviteOpen(false)}
        projectId={String(project.id)}
        projectTitle={project.title}
      />
    </div>
  );
}
