"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import type { Project } from "@/lib/data";
import InviteToSubmitModal from "@/app/projects/components/InviteToSubmitModal";
import { useUser } from "@/context/UserContext";
import { MembershipBadge } from "@/components/MembershipBadge";
import { usePageDict } from "@/context/LanguageContext";
import { pageDictionaries } from "@/lib/i18n/pages/projectDetail";
import { isSafeExternalUrl } from "@/lib/url-safety";
import { useVideoReadiness } from "@/hooks/useVideoReadiness";
import { projectMediaLink } from "@/lib/project-media-link";
import { ProjectMediaPreview } from "@/components/ProjectMediaPreview";
import { isBunnyUrl } from "@/lib/bunny-shared";

/* ─────────────────────────── Icons ─────────────────────────── */
function IconArrowLeft() {
  return (
    <svg
      className="w-4 h-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      viewBox="0 0 24 24"
    >
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
    </svg>
  );
}
function IconCheck() {
  return (
    <svg
      className="w-3.5 h-3.5"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      viewBox="0 0 24 24"
    >
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}
function IconStar() {
  return (
    <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
    </svg>
  );
}
function IconAward() {
  return (
    <svg
      className="w-6 h-6 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      viewBox="0 0 24 24"
    >
      <circle cx="12" cy="8" r="6" />
      <path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11" />
    </svg>
  );
}
function IconTrophy() {
  return (
    <svg
      className="w-4 h-4 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      viewBox="0 0 24 24"
    >
      <path d="M6 9H4.5a2.5 2.5 0 010-5H6M18 9h1.5a2.5 2.5 0 000-5H18" />
      <path d="M4 22h16M9 22v-4M15 22v-4M6 2h12v10a6 6 0 01-12 0V2z" />
    </svg>
  );
}
function IconUser() {
  return (
    <svg
      className="w-4 h-4 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      viewBox="0 0 24 24"
    >
      <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  );
}
function IconGlobe() {
  return (
    <svg
      className="w-4 h-4 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      viewBox="0 0 24 24"
    >
      <circle cx="12" cy="12" r="10" />
      <path d="M2 12h20M12 2a15.3 15.3 0 014 10 15.3 15.3 0 01-4 10 15.3 15.3 0 01-4-10 15.3 15.3 0 014-10z" />
    </svg>
  );
}
function IconClock() {
  return (
    <svg
      className="w-4 h-4 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      viewBox="0 0 24 24"
    >
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  );
}
function IconTag() {
  return (
    <svg
      className="w-4 h-4 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      viewBox="0 0 24 24"
    >
      <path d="M20.59 13.41l-7.17 7.17a2 2 0 01-2.83 0L2 12V2h10l8.59 8.59a2 2 0 010 2.82z" />
      <line x1="7" y1="7" x2="7.01" y2="7" />
    </svg>
  );
}
function IconFilm() {
  return (
    <svg
      className="w-5 h-5 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      viewBox="0 0 24 24"
    >
      <line x1="7" y1="2" x2="7" y2="22" />
      <line x1="17" y1="2" x2="17" y2="22" />
      <line x1="2" y1="12" x2="22" y2="12" />
      <line x1="2" y1="7" x2="7" y2="7" />
      <line x1="2" y1="17" x2="7" y2="17" />
      <line x1="17" y1="17" x2="22" y2="17" />
      <line x1="17" y1="7" x2="22" y2="7" />
    </svg>
  );
}
function IconSliders() {
  return (
    <svg
      className="w-4 h-4 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      viewBox="0 0 24 24"
    >
      <line x1="4" y1="21" x2="4" y2="14" />
      <line x1="4" y1="10" x2="4" y2="3" />
      <line x1="12" y1="21" x2="12" y2="12" />
      <line x1="12" y1="8" x2="12" y2="3" />
      <line x1="20" y1="21" x2="20" y2="16" />
      <line x1="20" y1="12" x2="20" y2="3" />
      <line x1="1" y1="14" x2="7" y2="14" />
      <line x1="9" y1="8" x2="15" y2="8" />
      <line x1="17" y1="16" x2="23" y2="16" />
    </svg>
  );
}
function IconSend() {
  return (
    <svg
      className="w-4 h-4"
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
function IconShare() {
  return (
    <svg
      className="w-4 h-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      viewBox="0 0 24 24"
    >
      <circle cx="18" cy="5" r="3" />
      <circle cx="6" cy="12" r="3" />
      <circle cx="18" cy="19" r="3" />
      <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
      <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
    </svg>
  );
}
function IconExternalLink() {
  return (
    <svg
      className="w-4 h-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      viewBox="0 0 24 24"
    >
      <path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6" />
      <polyline points="15 3 21 3 21 9" />
      <line x1="10" y1="14" x2="21" y2="3" />
    </svg>
  );
}
function IconBookmark() {
  return (
    <svg
      className="w-4 h-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      viewBox="0 0 24 24"
    >
      <path d="M19 21l-7-5-7 5V5a2 2 0 012-2h10a2 2 0 012 2z" />
    </svg>
  );
}
function IconPin() {
  return (
    <svg
      className="w-4 h-4 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      viewBox="0 0 24 24"
    >
      <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" />
    </svg>
  );
}
function IconSearch() {
  return (
    <svg
      className="w-4 h-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      viewBox="0 0 24 24"
    >
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.35-4.35" />
    </svg>
  );
}
function IconMail() {
  return (
    <svg
      className="w-4 h-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      viewBox="0 0 24 24"
    >
      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
      <polyline points="22,6 12,13 2,6" />
    </svg>
  );
}
function IconVideo() {
  return (
    <svg
      className="w-4 h-4 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      viewBox="0 0 24 24"
    >
      <path d="M23 7l-7 5 7 5V7z" />
      <rect x="1" y="5" width="15" height="14" rx="2" ry="2" />
    </svg>
  );
}
function IconImage() {
  return (
    <svg
      className="w-4 h-4 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      viewBox="0 0 24 24"
    >
      <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
      <circle cx="8.5" cy="8.5" r="1.5" />
      <polyline points="21 15 16 10 5 21" />
    </svg>
  );
}
function IconBookOpen() {
  return (
    <svg
      className="w-4 h-4 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      viewBox="0 0 24 24"
    >
      <path d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
    </svg>
  );
}
function IconPaperclip() {
  return (
    <svg
      className="w-4 h-4 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      viewBox="0 0 24 24"
    >
      <path d="M21.44 11.05l-9.19 9.19a6 6 0 01-8.49-8.49l9.19-9.19a4 4 0 015.66 5.66l-9.2 9.19a2 2 0 01-2.83-2.83l8.49-8.48" />
    </svg>
  );
}
function IconDownload() {
  return (
    <svg
      className="w-4 h-4 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      viewBox="0 0 24 24"
    >
      <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3" />
    </svg>
  );
}
function IconList() {
  return (
    <svg
      className="w-4 h-4 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      viewBox="0 0 24 24"
    >
      <line x1="8" y1="6" x2="21" y2="6" />
      <line x1="8" y1="12" x2="21" y2="12" />
      <line x1="8" y1="18" x2="21" y2="18" />
      <line x1="3" y1="6" x2="3.01" y2="6" />
      <line x1="3" y1="12" x2="3.01" y2="12" />
      <line x1="3" y1="18" x2="3.01" y2="18" />
    </svg>
  );
}

function IconInstagram() {
  return (
    <svg
      className="w-4 h-4 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      viewBox="0 0 24 24"
    >
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1112.63 8 4 4 0 0116 11.37z" />
      <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
    </svg>
  );
}

function IconFacebook() {
  return (
    <svg
      className="w-4 h-4 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      viewBox="0 0 24 24"
    >
      <path d="M18 2h-3a5 5 0 00-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 011-1h3z" />
    </svg>
  );
}

function IconX() {
  return (
    <svg className="w-4 h-4 shrink-0" fill="currentColor" viewBox="0 0 24 24">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

function IconYouTube() {
  return (
    <svg
      className="w-4 h-4 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      viewBox="0 0 24 24"
    >
      <path d="M22.54 6.42a2.78 2.78 0 00-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 00-1.94 2A29 29 0 001 11.75a29 29 0 00.46 5.33 2.78 2.78 0 001.94 2C5.12 19.5 12 19.5 12 19.5s6.88 0 8.6-.46a2.78 2.78 0 001.94-2 29 29 0 00.46-5.25 29 29 0 00-.46-5.37z" />
      <polygon
        points="9.75 15.02 15.5 11.75 9.75 8.48 9.75 15.02"
        fill="currentColor"
      />
    </svg>
  );
}

function IconLinkedIn() {
  return (
    <svg
      className="w-4 h-4 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      viewBox="0 0 24 24"
    >
      <path d="M16 8a6 6 0 016 6v7h-4v-7a2 2 0 00-2-2 2 2 0 00-2 2v7h-4v-7a6 6 0 016-6z" />
      <rect x="2" y="9" width="4" height="12" />
      <circle cx="4" cy="4" r="2" />
    </svg>
  );
}

function getSocialIcon(platform: string) {
  switch (platform.toLowerCase()) {
    case "instagram":
      return IconInstagram;
    case "facebook":
      return IconFacebook;
    case "x":
    case "twitter":
      return IconX;
    case "youtube":
      return IconYouTube;
    case "linkedin":
      return IconLinkedIn;
    default:
      return IconGlobe;
  }
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="font-sans tracking-tight text-2xl md:text-2xl text-slate-900 dark:text-white mb-2 flex items-center gap-2.5">
      {children}
    </h2>
  );
}

function IconImageSection() {
  return (
    <svg
      className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      viewBox="0 0 24 24"
    >
      <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
      <circle cx="8.5" cy="8.5" r="1.5" />
      <polyline points="21 15 16 10 5 21" />
    </svg>
  );
}

function IconUserSection() {
  return (
    <svg
      className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      viewBox="0 0 24 24"
    >
      <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  );
}

export default function ProjectPageClient({ project }: { project: Project }) {
  const t = usePageDict(pageDictionaries).detail;
  const { user } = useUser() as { user: Record<string, unknown> | null };

  const isOwnProject = useMemo(() => {
    if (!user) return false;
    if (user.role !== "creator") return true;
    return project.creatorId === (user.id as string | undefined);
  }, [user, project]);

  useEffect(() => {
    if (user?.role === "creator" && !isOwnProject) {
      window.location.href = "/";
    }
  }, [user, isOwnProject]);

  const creatorUsername = project.creatorUsername || "";

  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const previewType = project.previewType;
  const fileAccess = project.fileAccess ?? "granted";
  const [unlockedFileUrl, setUnlockedFileUrl] = useState<string | null>(null);
  const mainProjectUrl = project.mainProjectUrl || unlockedFileUrl || "";
  const isViewerOrganizer = !!(user as { hasOrganizerAccount?: boolean; role?: string } | null)?.hasOrganizerAccount;
  const [filePassword, setFilePassword] = useState("");
  const [filePasswordError, setFilePasswordError] = useState("");
  const [filePasswordBusy, setFilePasswordBusy] = useState(false);
  const [passwordRequestSent, setPasswordRequestSent] = useState(false);
  const [passwordRequestBusy, setPasswordRequestBusy] = useState(false);

  const handleUnlockFile = async (e: React.FormEvent) => {
    e.preventDefault();
    setFilePasswordBusy(true);
    setFilePasswordError("");
    try {
      const res = await fetch(`/api/v1/projects/${project.slug}/file-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: filePassword }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setFilePasswordError(json?.error?.message ?? "Incorrect password.");
        return;
      }
      setUnlockedFileUrl(json.data.mainProjectUrl);
    } finally {
      setFilePasswordBusy(false);
    }
  };

  const handleRequestFilePassword = async () => {
    setPasswordRequestBusy(true);
    try {
      const res = await fetch(`/api/v1/projects/${project.slug}/request-file-password`, { method: "POST" });
      if (res.ok) setPasswordRequestSent(true);
    } finally {
      setPasswordRequestBusy(false);
    }
  };
  const [isVideoPlaying, setIsVideoPlaying] = useState(false);
  const [isTrailerPlaying, setIsTrailerPlaying] = useState(false);
  // Whether Bunny has actually finished encoding a just-uploaded video —
  // resolves instantly to "ready" for pasted (YouTube/Vimeo/external) links,
  // only ever a real check for our own uploads. See
  // src/hooks/useVideoReadiness.ts.
  const mainVideoReadiness = useVideoReadiness(mainProjectUrl || null, isVideoPlaying);
  const trailerReadiness = useVideoReadiness(project.trailerUrl || null, isTrailerPlaying);
  const [synopsisLang, setSynopsisLang] = useState<"english" | "original">("english");

  // Invite to Submit modal (festival organisers invite this project to one of their festivals)
  const [isInviteOpen, setIsInviteOpen] = useState(false);
  const openInvite = () => setIsInviteOpen(true);

  const handleShare = async () => {
    if (navigator.share) {
      await navigator.share({
        title: project.title,
        url: window.location.href,
      });
    } else {
      navigator.clipboard.writeText(window.location.href);
    }
  };

  const awards = project.awards ?? [];
  const credits = project.credits ?? [];
  const specs = project.specs ?? [];
  const gallery = project.gallery ?? [];

  // Determine initial tab based on data presence
  const hasCredits = credits.length > 0;
  const hasSpecs = specs.length > 0;
  const hasAwards = awards.length > 0;

  const defaultTab = hasCredits
    ? "credits"
    : hasSpecs
      ? "specs"
      : hasAwards
        ? "awards"
        : "credits";

  const [activeInfoTab, setActiveInfoTab] = useState<
    "credits" | "specs" | "awards"
  >(defaultTab);

  const awardTypeConfig = {
    won: {
      label: t.awardTypes.won,
      className:
        "bg-amber-500/20 text-amber-600 dark:text-amber-400 border-amber-500/40",
    },
    nominated: {
      label: t.awardTypes.nominated,
      className:
        "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/30",
    },
    "official-selection": {
      label: t.awardTypes.officialSelection,
      className:
        "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30",
    },
  };

  if (user?.role === "creator" && !isOwnProject) {
    return null;
  }

  return (
    <div className="has-dark-hero">
      <Navbar />

      {/* ── Hero Banner ── */}
      <div
        className="relative w-full overflow-hidden"
        style={{ minHeight: 420 }}
      >
        {/* Background blurred cover */}
        <div
          className="absolute inset-0 bg-center bg-cover scale-105 blur-sm bg-gradient-to-br from-slate-800 via-indigo-950/60 to-slate-950"
          style={project.coverImage ? { backgroundImage: `url(${project.coverImage})` } : undefined}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-slate-900/55 via-slate-900/75 to-slate-950/98" />
        <div className="absolute inset-0 bg-linear-to-r from-slate-950/60 via-transparent to-slate-950/60" />

        {/* Hero Content */}
        <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-32 pb-10">
          {/* Breadcrumb */}
          <nav className="flex items-center gap-1.5 text-xs text-slate-400 mb-4">
            <Link href="/" className="hover:text-white transition-colors">
              {t.breadcrumbHome}
            </Link>
            <span className="text-slate-600">/</span>
            <Link
              href="/projects"
              className="hover:text-white transition-colors"
            >
              {t.breadcrumbProjects}
            </Link>
            <span className="text-slate-600">/</span>
            <span className="text-slate-300 truncate max-w-xs">
              {project.title}
            </span>
          </nav>

          <div className="flex flex-col items-start md:flex-row gap-8 md:items-end">
            {/* Cover Poster */}
            <div className="relative shrink-0">
              <div className="w-36 md:w-43 aspect-[2/2.8] rounded-lg overflow-hidden border-2 border-white/20 shadow-2xl bg-slate-800">
                {project.coverImage ? (
                  <img
                    src={project.coverImage}
                    alt={t.posterAlt.replace("{title}", project.title)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-slate-800 via-slate-900 to-indigo-950 text-slate-300 px-3 text-center">
                    <IconImage />
                    <span className="text-xs font-semibold line-clamp-2 opacity-80">{project.title}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Info */}
            <div className="flex-1 min-w-0 pb-2">
              {/* Badges */}
              <div className="flex flex-wrap items-center gap-2 mb-1">
                {project.isVerified && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-500 text-white shadow-lg">
                    <IconCheck /> {t.verified}
                  </span>
                )}
                {/* <span className={`ml-1.0 text-[9px] font-bold border px-1.5 py-0.5 rounded-full inline-flex items-center gap-0.5 ${project.badgeColor}`}>
                  {project.badge}
                </span> */}
                <MembershipBadge membership={project.membership} size="lg" />
                {project.isSponsored && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-semibold bg-linear-to-r from-[#8a6110] via-[#b8860b] to-[#e0b84d] text-white shadow-md">
                    <IconStar /> {t.sponsored}
                  </span>
                )}
              </div>

              {/* Title */}
              <h1 className="font-serif tracking-tight text-3xl md:text-4xl lg:text-4xl font-bold text-white leading-tight mb-1">
                {project.title}
                {project.showOriginalTitle && project.hasOriginalTitle && project.titleOriginal && (
                  <span className="text-slate-300 font-normal text-xl md:text-2xl lg:text-2xl ml-2">
                    ({project.titleOriginal})
                  </span>
                )}
              </h1>

              {/* Creator */}
              <p className="text-slate-300 text-base mb-1.5 flex items-center gap-2">
                <IconUser />
                <span>
                  {t.byLabel}{" "}
                  <span className="font-semibold text-white">
                    {project.creatorName}
                  </span>
                </span>
              </p>

              {/* Meta row */}
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-slate-300 mb-3">
                <span className="flex items-center gap-1.5">
                  <IconTag />
                  {project.category}
                </span>
                <span className="text-slate-600">•</span>
                <span className="flex items-center gap-1.5">
                  <IconClock />
                  {project.duration}
                </span>
                <span className="text-slate-600">•</span>
                <span className="flex items-center gap-1.5">
                  <IconGlobe />
                  {project.language}
                </span>
                <span className="text-slate-600">•</span>
                <span className="flex items-center gap-1.5">
                  <IconPin />
                  {[project.city, project.country].filter(Boolean).join(", ")}
                </span>
              </div>

              {/* Genre Tags
              <div className="flex flex-wrap gap-1.5 mb-6">
                {project.tags.map((tag) => (
                  <span key={tag} className="px-2.5 py-1 rounded-full text-[11px] font-medium bg-white/10 text-white/80 border border-white/15">
                    {tag}
                  </span>
                ))}
              </div> */}

              {/* CTA Buttons */}
              <div className="flex flex-wrap items-center gap-3">
                <button onClick={openInvite} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-bold text-white btn-red shadow-lg transition-all duration-200">
                  <IconSend /> {t.inviteToFestival}
                </button>
                <Link
                  href={creatorUsername ? `/creators/${creatorUsername}` : "/profile"}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-500 transition-all duration-200 shadow-lg shadow-emerald-900/30"
                >
                  <IconUser /> {t.viewProfile}
                </Link>
                <button
                  onClick={() => setIsSaved(!isSaved)}
                  className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold border transition-all duration-200 ${
                    isSaved
                      ? "text-white bg-white/20 border-white/30"
                      : "text-slate-300 bg-white/10 hover:bg-white/20 border-white/15"
                  }`}
                >
                  <IconBookmark />
                  {isSaved ? t.saved : t.save}
                </button>
                <button
                  onClick={handleShare}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold text-slate-300 bg-white/10 hover:bg-white/20 border border-white/15 transition-all duration-200"
                  title={t.shareTitle}
                >
                  <IconShare />
                  <span className="hidden sm:inline">{t.share}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── Page Body ── */}
      <main className="editorial max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* ── Main Column ── */}
          <div className="lg:col-span-8 space-y-10">
            {/* Locked / password-gated file preview */}
            {!mainProjectUrl && (fileAccess === "denied" || fileAccess === "password_required") && (
              <section id="section-preview" className="animate-fadeIn">
                <div className="glass rounded-lg border border-slate-100 dark:border-slate-800/60 shadow-xl p-8 flex flex-col items-center text-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                    </svg>
                  </div>
                  {fileAccess === "denied" ? (
                    <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm">
                      {project.filePrivacy === "festival"
                        ? "This project's file is only visible to festival organizers it has been submitted to."
                        : "This project's file is private."}
                    </p>
                  ) : (
                    <>
                      <p className="text-sm text-slate-500 dark:text-slate-400 max-w-sm">
                        This project&apos;s file is password-protected.
                      </p>
                      <form onSubmit={handleUnlockFile} className="flex flex-col sm:flex-row items-center gap-2 w-full max-w-sm">
                        <input
                          type="password"
                          value={filePassword}
                          onChange={(e) => setFilePassword(e.target.value)}
                          placeholder="Enter password"
                          className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/40"
                        />
                        <button
                          type="submit"
                          disabled={filePasswordBusy || !filePassword.trim()}
                          className="shrink-0 px-4 py-2 rounded-lg text-sm font-bold text-white bg-primary hover:bg-[#0166b3] transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                        >
                          {filePasswordBusy ? "Checking…" : "Unlock"}
                        </button>
                      </form>
                      {filePasswordError && <p className="text-xs text-red-500 font-semibold">{filePasswordError}</p>}
                      {isViewerOrganizer && (
                        <button
                          onClick={handleRequestFilePassword}
                          disabled={passwordRequestBusy || passwordRequestSent}
                          className="text-xs font-bold text-accent hover:underline disabled:opacity-60 disabled:cursor-not-allowed"
                        >
                          {passwordRequestSent ? "Password request sent to the creator" : passwordRequestBusy ? "Sending…" : "Request password from creator"}
                        </button>
                      )}
                    </>
                  )}
                </div>
              </section>
            )}

            {/* Project Preview */}
            {previewType && mainProjectUrl && projectMediaLink(mainProjectUrl) && (
              <section id="section-preview" className="animate-fadeIn">
                {/* <SectionTitle icon={previewType === "photo" ? <IconImage /> : <IconVideo />}>
                  Project Preview
                </SectionTitle> */}

                {/* Dynamic Preview Container */}
                <div className="glass rounded-lg overflow-hidden border border-slate-100 dark:border-slate-800/60 shadow-xl transition-all duration-300">
                  {previewType === "video" ? (
                    /* Video Player */
                    <div className="relative w-full aspect-video bg-slate-950 flex items-center justify-center group overflow-hidden">
                      {isVideoPlaying ? (
                        (() => {
                          const bunny = isBunnyUrl(mainProjectUrl);
                          if (bunny && mainVideoReadiness === "processing") {
                            return (
                              <div className="flex flex-col items-center justify-center gap-2 text-center px-6">
                                <svg className="w-6 h-6 text-slate-300 animate-spin" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" /><path className="opacity-75" d="M4 12a8 8 0 018-8" /></svg>
                                <p className="text-sm text-slate-300">This video is still processing — check back in a few minutes.</p>
                              </div>
                            );
                          } else if (bunny && mainVideoReadiness === "failed") {
                            return (
                              <p className="text-sm text-slate-300 px-6 text-center">This video couldn&rsquo;t be processed.</p>
                            );
                          }
                          return <ProjectMediaPreview autoPlay link={mainProjectUrl} title={t.videoTrailerTitle} />;
                        })()
                      ) : (
                        /* Video Thumbnail Cover with Play Button */
                        <div className="absolute inset-0 w-full h-full bg-gradient-to-br from-slate-900 via-slate-950 to-indigo-950/80">
                          {(project.gallery?.[1] || project.coverImage) && (
                            <img
                              src={project.gallery?.[1] || project.coverImage}
                              alt={t.videoThumbnailAlt}
                              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                            />
                          )}
                          <div className="absolute inset-0 bg-slate-950/40 group-hover:bg-slate-950/50 transition-colors duration-300" />

                          {/* Play Button */}
                          <button
                            aria-label="Preview full project"
                            onClick={() => setIsVideoPlaying(true)}
                            className="absolute inset-0 m-auto w-16 h-16 md:w-20 md:h-20 rounded-full flex items-center justify-center bg-white/20 hover:bg-white/30 dark:bg-slate-900/60 dark:hover:bg-slate-900/80 backdrop-blur-md text-white border border-white/40 hover:border-white shadow-2xl hover:scale-110 active:scale-95 transition-all duration-300"
                          >
                            <svg
                              className="w-8 h-8 md:w-10 md:h-10 fill-current translate-x-0.5"
                              viewBox="0 0 24 24"
                            >
                              <path d="M8 5v14l11-7z" />
                            </svg>
                          </button>
                        </div>
                      )}
                    </div>
                  ) : (
                    /* Photo Viewer */
                    <div className="relative w-full aspect-video bg-slate-950 group overflow-hidden">
                      <img
                        src={mainProjectUrl}
                        alt={t.projectPreviewPhotoAlt}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-linear-to-t from-slate-950/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

                      {/* Hover controls for Photo */}
                      <div className="absolute bottom-4 left-4 right-4 flex justify-between items-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                        <div className="flex items-center gap-2 bg-slate-900/80 backdrop-blur-xs px-3 py-1.5 rounded-lg border border-white/10">
                          <IconImage />
                          <span className="text-xs font-semibold text-white">
                            {t.featuredPreviewImage}
                          </span>
                        </div>

                        <button
                          onClick={() => setSelectedImage(mainProjectUrl)}
                          className="p-2 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 text-white transition-all backdrop-blur-xs"
                          title={t.viewFullscreen}
                        >
                          <svg
                            className="w-4 h-4"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M15 3h6m0 0v6m0-6L14 10M9 21H3m0 0v-6m0 6l7-7"
                            />
                          </svg>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </section>
            )}

            {/* Synopsis */}
            {project.about && (
              <section id="section-about">
                {project.showOriginalSynopsis && project.hasOriginalSynopsis && project.synopsisOriginal && (
                  <div className="flex justify-end mb-3">
                    <select
                      value={synopsisLang}
                      onChange={(e) => setSynopsisLang(e.target.value as "english" | "original")}
                      className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 focus:outline-none focus:border-primary transition-all"
                    >
                      <option value="english">{t.englishOption}</option>
                      <option value="original">{t.originalLanguageOption}</option>
                    </select>
                  </div>
                )}
                <p className="text-slate-600 dark:text-slate-300 text-base leading-relaxed max-w-6xl">
                  {synopsisLang === "original" && project.synopsisOriginal ? project.synopsisOriginal : project.about}
                </p>
              </section>
            )}
            {/* Gallery */}
            {gallery.length > 0 && (
              <section id="section-gallery" className="pb-6">
                <SectionTitle>
                  <IconImageSection /> <span>{t.images}</span>
                </SectionTitle>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-5">
                  {(isExpanded ? gallery.slice(0, 6) : gallery.slice(0, 3)).map(
                    (img, i) => {
                      const isLastItemAndHasMore =
                        i === 2 && gallery.length > 3 && !isExpanded;
                      const remainingCount = gallery.length - 3;
                      return (
                        <div
                          key={i}
                          onClick={() => {
                            if (isLastItemAndHasMore) {
                              setIsExpanded(true);
                            } else {
                              setSelectedImage(img);
                            }
                          }}
                          className="relative aspect-video rounded-lg overflow-hidden cursor-pointer group"
                        >
                          {img && (
                            <img
                              src={img}
                              alt={t.galleryImageAlt.replace("{n}", String(i + 1))}
                              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                            />
                          )}
                          {isLastItemAndHasMore ? (
                            /* "View All +Remaining" overlay */
                            <div className="absolute inset-0 bg-slate-950/40 group-hover:bg-slate-950/70 transition-all duration-300 rounded-lg flex flex-col items-center justify-center p-3 text-center">
                              <span className="text-slate-300 text-base md:text-lg font-light tracking-wide transition-all duration-300 opacity-0 group-hover:opacity-100 drop-shadow-sm transform translate-y-1 group-hover:translate-y-0">
                                {t.viewAllMore.replace("{count}", String(remainingCount))}
                              </span>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setIsExpanded(true);
                                }}
                                className="mt-2 px-3 py-1.5 border border-white/50 hover:border-white hover:bg-white/10 text-white rounded-lg text-[10px] md:text-xs font-semibold transition-all transform translate-y-1 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 duration-300 cursor-pointer"
                              >
                                {t.viewAll}
                              </button>
                            </div>
                          ) : (
                            /* Regular hover overlay */
                            <div className="absolute inset-0 bg-slate-900/0 group-hover:bg-slate-900/30 transition-colors duration-300 rounded-lg flex items-center justify-center">
                              <svg
                                className="w-8 h-8 text-white opacity-0 group-hover:opacity-100 transition-opacity duration-300 drop-shadow-lg"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                viewBox="0 0 24 24"
                              >
                                <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
                              </svg>
                            </div>
                          )}
                        </div>
                      );
                    },
                  )}
                </div>
                {isExpanded && gallery.length > 3 && (
                  <div className="mt-6 flex justify-center">
                    <button
                      onClick={() => setIsExpanded(false)}
                      className="px-5 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors shadow-sm text-xs cursor-pointer"
                    >
                      {t.showLess}
                    </button>
                  </div>
                )}
              </section>
            )}

            {/* Project Details Tabs (Credits, Specifications, Awards) */}
            <section id="section-project-info" className="animate-fadeIn">
              {/* Tabs Folder-Style Control */}
              <div className="flex flex-wrap gap-2 border-b border-slate-200 mb-6">
                {hasCredits && (
                  <button
                    onClick={() => setActiveInfoTab("credits")}
                    className={`inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold transition-all duration-300 border-t border-x rounded-t-lg relative -mb-px ${
                      activeInfoTab === "credits"
                        ? "border-slate-200 bg-white text-slate-900 z-10"
                        : "border-transparent text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
                    }`}
                  >
                    <IconUser />
                    <span>{t.tabs.credits}</span>
                  </button>
                )}
                {hasSpecs && (
                  <button
                    onClick={() => setActiveInfoTab("specs")}
                    className={`inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold transition-all duration-300 border-t border-x rounded-t-lg relative -mb-px ${
                      activeInfoTab === "specs"
                        ? "border-slate-200 bg-white text-slate-900 z-10"
                        : "border-transparent text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
                    }`}
                  >
                    <IconSliders />
                    <span>{t.tabs.specs}</span>
                  </button>
                )}
                {hasAwards && (
                  <button
                    onClick={() => setActiveInfoTab("awards")}
                    className={`inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold transition-all duration-300 border-t border-x rounded-t-lg relative -mb-px ${
                      activeInfoTab === "awards"
                        ? "border-slate-200 bg-white text-slate-900 z-10"
                        : "border-transparent text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
                    }`}
                  >
                    <IconTrophy />
                    <span>{t.tabs.awards}</span>
                  </button>
                )}
              </div>

              {/* Tab content area */}
              <div className="transition-all duration-350 ease-in-out">
                {activeInfoTab === "credits" && hasCredits && (
                  <div className="glass rounded-lg overflow-hidden animate-fadeIn">
                    {credits.map((credit, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between px-5 py-3.5 text-sm"
                      >
                        <span className="text-slate-500 dark:text-slate-400 font-medium w-44 shrink-0">
                          {credit.role}
                        </span>
                        <span className="text-slate-800 dark:text-white font-semibold text-right">
                          {credit.name}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {activeInfoTab === "specs" && hasSpecs && (
                  <div className="glass rounded-lg overflow-hidden animate-fadeIn">
                    {specs.map((spec, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between px-5 py-3.5 text-sm"
                      >
                        <span className="text-slate-500 dark:text-slate-400 font-medium w-44 shrink-0">
                          {spec.label}
                        </span>
                        <span className="text-slate-800 dark:text-white font-semibold text-right">
                          {spec.value}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {activeInfoTab === "awards" && hasAwards && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 animate-fadeIn">
                    {awards.map((award, i) => {
                      const cfg = awardTypeConfig[award.type];
                      return (
                        <div
                          key={i}
                          className="glass rounded-lg p-4 flex items-start gap-3 hover:shadow-md transition-shadow"
                        >
                          <div
                            className={`mt-0.5 shrink-0 rounded-full p-2.5 border ${cfg.className}`}
                          >
                            <IconAward />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-slate-800 dark:text-white">
                              {award.festival}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                              {award.category}
                            </p>
                            {(award.place || award.country) && (
                              <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1 flex items-center gap-1">
                                <IconPin />
                                {[award.place, award.country]
                                  .filter(Boolean)
                                  .join(", ")}
                              </p>
                            )}
                            <p className="text-[10px] text-slate-400 mt-1">
                              {award.date ?? award.year}
                            </p>
                            <span
                              className={`inline-block mt-1.5 text-[10px] font-bold px-2 py-0.5 rounded-full border ${cfg.className}`}
                            >
                              {cfg.label}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

              </div>
            </section>
          </div>

          {/* ── Sidebar ── */}
          <div className="lg:col-span-4 space-y-6">
            {/* Quick Actions Card */}
            <div className="glass rounded-lg p-5">
              <h3 className="text-sm font-bold text-slate-800 dark:text-white mb-4 flex items-center gap-2">
                <IconSend />
                <span>{t.projectActions}</span>
              </h3>

              {/* Small Embedded Project Trailer/Video in the middle of the title and invite button */}
              {project.trailerUrl && projectMediaLink(project.trailerUrl) && (
                <div className="mb-4">
                  <div className="relative w-full aspect-video rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-950 flex items-center justify-center shadow-inner">
                    {isTrailerPlaying && project.trailerType === "video" ? (
                      (() => {
                        const bunny = isBunnyUrl(project.trailerUrl);
                        if (bunny && trailerReadiness === "processing") {
                          return (
                            <div className="flex flex-col items-center justify-center gap-2 text-center px-4">
                              <svg className="w-5 h-5 text-slate-300 animate-spin" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" /><path className="opacity-75" d="M4 12a8 8 0 018-8" /></svg>
                              <p className="text-xs text-slate-300">Still processing — check back shortly.</p>
                            </div>
                          );
                        } else if (bunny && trailerReadiness === "failed") {
                          return <p className="text-xs text-slate-300 px-4 text-center">This video couldn&rsquo;t be processed.</p>;
                        }
                        return <ProjectMediaPreview autoPlay link={project.trailerUrl ?? ""} title={t.videoTrailerTitle} />;
                      })()
                    ) : (
                      <button type="button" aria-label="Preview project demo"
                        className="absolute inset-0 w-full h-full cursor-pointer group"
                        onClick={() => {
                          if (project.trailerType === "video") {
                            setIsTrailerPlaying(true);
                          } else {
                            setSelectedImage(project.trailerUrl || null);
                          }
                        }}
                      >
                        {(project.trailerType === "photo" ? (project.trailerUrl || project.coverImage) : (project.gallery?.[1] || project.coverImage)) && (
                          <img
                            src={project.trailerType === "photo" ? (project.trailerUrl || project.coverImage) : (project.gallery?.[1] || project.coverImage)}
                            alt={t.trailerThumbnailAlt}
                            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                        )}
                        <span className="absolute inset-0 bg-slate-950/40 group-hover:bg-slate-950/50 transition-colors duration-200" />

                        {/* Dynamic Trailer Title overlay on bottom-left corner */}
                        <span className="absolute bottom-2.5 left-2.5 flex items-center gap-1.5 bg-slate-950/80 backdrop-blur-xs px-2.5 py-1 rounded-md border border-white/10 select-none z-10">
                          {project.trailerType === "video" ? (
                            <svg
                              className="w-3.5 h-3.5 text-slate-300 shrink-0"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                              viewBox="0 0 24 24"
                            >
                              <path d="M23 7l-7 5 7 5V7z" />
                              <rect
                                x="1"
                                y="5"
                                width="15"
                                height="14"
                                rx="2"
                                ry="2"
                              />
                            </svg>
                          ) : (
                            <svg
                              className="w-3.5 h-3.5 text-slate-300 shrink-0"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                              viewBox="0 0 24 24"
                            >
                              <rect
                                x="3"
                                y="3"
                                width="18"
                                height="18"
                                rx="2"
                                ry="2"
                              />
                              <circle cx="8.5" cy="8.5" r="1.5" />
                              <polyline points="21 15 16 10 5 21" />
                            </svg>
                          )}
                          <span className="text-[9px] font-bold text-white uppercase tracking-wider">
                            {project.trailerTitle || t.officialTrailer}
                          </span>
                        </span>

                        {/* Play Button (Only for Video type) */}
                        {project.trailerType === "video" && (
                          <span className="absolute inset-0 m-auto w-10 h-10 rounded-full flex items-center justify-center bg-white/20 dark:bg-slate-900/60 backdrop-blur-md text-white border border-white/40 shadow-lg group-hover:scale-110 transition-all duration-200">
                            <svg
                              className="w-5 h-5 fill-current translate-x-0.5"
                              viewBox="0 0 24 24"
                            >
                              <path d="M8 5v14l11-7z" />
                            </svg>
                          </span>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              )}

              <div className="flex flex-col gap-2.5">
                <button onClick={openInvite} className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-bold text-white btn-red shadow-lg transition-all duration-200">
                  <IconSend /> {t.inviteToFestival}
                </button>

                <Link
                  href={creatorUsername ? `/creators/${creatorUsername}?contact=1` : "/profile"}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-bold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                >
                  <IconMail /> {t.contactCreator}
                </Link>
              </div>

              {/* Searchability note */}
              <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800/60 flex items-start gap-2.5">
                <IconSearch />
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  {t.searchabilityNote}
                </p>
              </div>
            </div>

            {/* Project Details Card */}
            <div className="glass rounded-lg p-5">
              <h3 className="text-sm font-bold text-slate-800 dark:text-white mb-4 flex items-center gap-2">
                <IconList />
                {t.projectDetails}
              </h3>
              <div className="space-y-3">
                <div className="flex items-center gap-3 text-sm">
                  <span className="text-slate-400 dark:text-slate-500 shrink-0 w-28">
                    {t.category}
                  </span>
                  <span className="text-slate-700 dark:text-slate-200 font-medium">
                    {project.category}
                  </span>
                </div>
                <div className="flex items-center gap-3 text-sm">
                  <span className="text-slate-400 dark:text-slate-500 shrink-0 w-28">
                    {t.type}
                  </span>
                  <span className="text-slate-700 dark:text-slate-200 font-medium">
                    {project.projectType}
                  </span>
                </div>
                <div className="flex items-center gap-3 text-sm">
                  <span className="text-slate-400 dark:text-slate-500 shrink-0 w-28">
                    {t.duration}
                  </span>
                  <span className="text-slate-700 dark:text-slate-200 font-medium flex items-center gap-1">
                    {project.duration}
                  </span>
                </div>
                <div className="flex items-center gap-3 text-sm">
                  <span className="text-slate-400 dark:text-slate-500 shrink-0 w-28">
                    {t.language}
                  </span>
                  <span className="text-slate-700 dark:text-slate-200 font-medium flex items-center gap-1">
                    {project.language}
                  </span>
                </div>
                {project.city && (
                  <div className="flex items-center gap-3 text-sm">
                    <span className="text-slate-400 dark:text-slate-500 shrink-0 w-28">
                      {t.city}
                    </span>
                    <span className="text-slate-700 dark:text-slate-200 font-medium flex items-center gap-1">
                      {project.city}
                    </span>
                  </div>
                )}
                <div className="flex items-center gap-3 text-sm">
                  <span className="text-slate-400 dark:text-slate-500 shrink-0 w-28">
                    {t.country}
                  </span>
                  <span className="text-slate-700 dark:text-slate-200 font-medium flex items-center gap-1">
                    {project.country}
                  </span>
                </div>
                {/* <div className="flex items-center gap-3 text-sm">
                  <span className="text-slate-400 dark:text-slate-500 shrink-0 w-28">Produced By</span>
                  <span className="text-slate-700 dark:text-slate-200 font-medium">{project.producedBy}</span>
                </div> */}
                {/* <div className="flex items-center gap-3 text-sm">
                  <span className="text-slate-400 dark:text-slate-500 shrink-0 w-28">Submitted By</span>
                  <span className="text-slate-700 dark:text-slate-200 font-medium">{project.submittedBy}</span>
                </div> */}
                {project.completionYear && (
                  <div className="flex items-center gap-3 text-sm">
                    <span className="text-slate-400 dark:text-slate-500 shrink-0 w-28">
                      {t.completionYear}
                    </span>
                    <span className="text-slate-700 dark:text-slate-200 font-medium">
                      {project.completionYear}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Project Links Card */}
            {(project.projectWebsite ||
              (project.socialLinks && project.socialLinks.length > 0)) && (
              <div className="glass rounded-lg p-5">
                <h3 className="text-sm font-bold text-slate-800 dark:text-white mb-4 flex items-center gap-2">
                  <IconExternalLink />
                  {t.projectLinks}
                </h3>
                <div className="space-y-4">
                  {project.projectWebsite && isSafeExternalUrl(project.projectWebsite) && (
                    <a
                      href={project.projectWebsite}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-bold text-white bg-blue-600 hover:bg-blue-500 transition-all duration-200 shadow-md shadow-blue-900/20"
                    >
                      <IconGlobe /> {t.visitWebsite}
                    </a>
                  )}
                  {project.socialLinks && project.socialLinks.length > 0 && (
                    <div
                      className={`flex flex-wrap items-center gap-3 justify-center ${project.projectWebsite ? "pt-4 border-t border-slate-100 dark:border-slate-800/60" : ""}`}
                    >
                      {project.socialLinks.filter((link) => isSafeExternalUrl(link.url)).map((link, i) => {
                        const Icon = getSocialIcon(link.platform);
                        return (
                          <a
                            key={i}
                            href={link.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="w-10 h-10 rounded-full bg-slate-50/50 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 hover:border-blue-300 dark:hover:border-blue-700 shadow-xs hover:shadow-sm transition-all duration-200"
                            title={link.platform}
                          >
                            <Icon />
                          </a>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Membership Badge */}
            {/* <div className={`glass rounded-lg p-5 border ${project.membership === "Premium"
              ? "border-purple-200/50 dark:border-purple-800/30"
              : "border-blue-200/50 dark:border-blue-800/30"
              }`}>
              <div className="flex items-center gap-3 mb-3">
                <div className={`p-2 rounded-lg ${project.membership === "Premium"
                  ? "bg-purple-500/10 text-purple-600 dark:text-purple-400"
                  : "bg-blue-500/10 text-blue-600 dark:text-blue-400"
                  }`}>
                  {project.membership === "Premium" ? <IconCrown /> : <IconStar />}
                </div>
                <div>
                  <p className={`text-sm font-bold ${project.membership === "Premium"
                    ? "text-purple-700 dark:text-purple-300"
                    : "text-blue-700 dark:text-blue-300"
                    }`}>{project.membership} Member</p>
                  <p className="text-xs text-slate-500">BoxOfficeZone Verified</p>
                </div>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                {project.membership === "Premium"
                  ? "This project benefits from premium visibility, priority placement in search results, and exclusive access to top-tier festival invitations."
                  : "This project has Pro-level visibility and access to a wide network of film festivals and industry opportunities on BoxOfficeZone."}
              </p>
            </div> */}

            {/* Tags */}
            {project.tags.length > 0 && (
              <div className="glass rounded-lg p-5">
                <h3 className="text-sm font-bold text-slate-800 dark:text-white mb-3 flex items-center gap-2">
                  <IconTag /> {t.genres}
                </h3>
                <div className="flex flex-wrap gap-2">
                  {project.tags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-blue-300 dark:hover:border-blue-700 transition-colors cursor-pointer"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* News */}
            {project.news && project.news.length > 0 && (
              <div className="glass rounded-lg p-5 animate-fadeIn">
                <h3 className="text-sm font-bold text-slate-800 dark:text-white mb-4 flex items-center gap-2">
                  <IconBookOpen />
                  <span>{t.news}</span>
                </h3>
                <div className="space-y-4">
                  {project.news.map((item, i) => (
                    <a
                      key={i}
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group block"
                    >
                      <div className="flex gap-3">
                        {item.imageUrl && (
                          <div className="w-16 h-12 rounded-md overflow-hidden shrink-0 bg-slate-100 dark:bg-slate-900 border border-slate-200/20 dark:border-slate-800">
                            <img
                              src={item.imageUrl}
                              alt={item.title}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-slate-800 dark:text-slate-100 group-hover:text-blue-600 dark:group-hover:text-blue-450 transition-colors line-clamp-2 leading-snug">
                            {item.title}
                          </p>
                          <div className="flex items-center gap-1.5 text-[10px] text-slate-400 dark:text-slate-500 mt-1">
                            <span className="font-semibold text-slate-500 dark:text-slate-400">
                              {item.source}
                            </span>
                            <span>•</span>
                            <span>{item.date}</span>
                          </div>
                        </div>
                      </div>
                    </a>
                  ))}
                </div>
              </div>
            )}

            {/* Files & Attachments */}
            {project.attachments && project.attachments.length > 0 && (
              <div className="glass rounded-lg p-5 animate-fadeIn">
                <h3 className="text-sm font-bold text-slate-800 dark:text-white mb-4 flex items-center gap-2">
                  <IconPaperclip />
                  <span>{t.filesAndAttachments}</span>
                </h3>
                <div className="space-y-3">
                  {project.attachments.map((attachment, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between p-3 rounded-lg bg-slate-50/50 dark:bg-slate-900/40 border border-slate-100 dark:border-slate-800/80 group"
                    >
                      <div className="min-w-0 flex-1 pr-3">
                        <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate leading-snug">
                          {attachment.title}
                        </p>
                        {(attachment.fileSize || attachment.fileType) && (
                          <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5">
                            {attachment.fileType && (
                              <span className="font-semibold uppercase mr-1.5 px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/40 dark:border-slate-700/45 text-[9px]">
                                {attachment.fileType}
                              </span>
                            )}
                            {attachment.fileSize}
                          </p>
                        )}
                      </div>
                      <a
                        href={attachment.url}
                        download
                        className="p-2 rounded-md bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 border border-slate-200/60 dark:border-slate-700/60 hover:border-blue-300 dark:hover:border-blue-700 shadow-xs hover:shadow-sm active:scale-95 transition-all duration-200 shrink-0"
                        title={t.downloadTitle.replace("{title}", attachment.title)}
                      >
                        <IconDownload />
                      </a>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ── Creator / Director Bio ── */}
        <section id="section-creator">
          <SectionTitle>
            <IconUserSection /> <span>{t.aboutCreator}</span>
          </SectionTitle>
          <div className="glass rounded-lg p-6 md:p-8 mt-5">
            <div className="flex flex-col sm:flex-row gap-6 items-start">
              {/* Avatar */}
              <div className="shrink-0">
                <div className="w-20 h-20 rounded-full overflow-hidden border-2 border-white/20 dark:border-slate-700 shadow-lg bg-slate-200 dark:bg-slate-800">
                  {project.creatorAvatar ? (
                    <img
                      src={project.creatorAvatar}
                      alt={project.creatorName}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xl font-bold text-slate-500">
                      {project.creatorName.charAt(0)}
                    </div>
                  )}
                </div>
              </div>

              {/* Bio content */}
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-3 mb-1">
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                    {project.creatorName}
                  </h3>
                  {project.isVerified && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                      <IconCheck /> {t.verifiedCreator}
                    </span>
                  )}
                </div>
                {project.creatorDesignation && (
                  <p className="text-xs font-semibold text-blue-600 dark:text-blue-400 mb-1">
                    {project.creatorDesignation}
                  </p>
                )}
                <p className="text-xs text-slate-400 flex items-center gap-1.5 mb-4">
                  <IconPin /> {project.creatorPlace ?? project.country}
                </p>
                <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed">
                  {project.creatorBio}
                </p>
                <div className="flex flex-wrap gap-3 mt-5">
                  <Link
                    href={
                      creatorUsername
                        ? `/creators/${creatorUsername}`
                        : "/profile"
                    }
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 transition-colors"
                  >
                    <IconExternalLink /> {t.viewProfile}
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Back to projects */}
        <div className="pt-6 border-slate-100 dark:border-slate-800/60">
          <Link
            href="/projects"
            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-white transition-colors"
          >
            <IconArrowLeft /> {t.backToProjects}
          </Link>
        </div>
      </main>

      {/* ── Invite to Submit Modal ── */}
      <InviteToSubmitModal
        open={isInviteOpen}
        onClose={() => setIsInviteOpen(false)}
        projectId={String(project.id)}
        projectTitle={project.title}
      />

      {/* ── Lightbox ── */}
      {selectedImage && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedImage(null)}
        >
          <div
            className="relative max-w-4xl max-h-[90vh] w-full"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={selectedImage}
              alt={t.galleryLightboxAlt}
              className="w-full h-full object-contain rounded-lg"
            />
            <button
              onClick={() => setSelectedImage(null)}
              className="absolute top-3 right-3 w-8 h-8 rounded-full bg-slate-900/80 flex items-center justify-center text-white hover:bg-slate-800 transition-colors"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}
