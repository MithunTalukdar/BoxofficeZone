"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { OrgNavSection } from "../types";
import { StatusBadge } from "./shared";

const VISIBILITY_STYLES: Record<string, string> = {
  public: "bg-[#1cac78]/10 text-[#1cac78] border-[#1cac78]/25",
  private: "bg-slate-500/10 text-slate-500 border-slate-500/25",
  unlisted: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25",
  draft: "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25",
  creator: "bg-primary/10 text-accent border-primary/25",
};

const PUBLISH_ICON = "M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z";

const OTHER_QUICK_ACTIONS: { label: string; action?: OrgNavSection; icon: string }[] = [
  { label: "Add Category", action: "manage-festivals", icon: "M12 4v16m8-8H4" },
  { label: "Add Venue", action: "manage-festivals", icon: "M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" },
  { label: "Submissions", action: "submissions", icon: "M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" },
  { label: "Sell Tickets", action: "manage-tickets", icon: "M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z" },
  { label: "Discount", action: "discount-waiver", icon: "M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" },
  { label: "Add Judge", action: "manage-judges", icon: "M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" },
  { label: "Marketing", action: "marketing", icon: "M11 5.882V19.24a1.76 1.76 0 01-3.417.592l-2.147-6.15M18 13a3 3 0 100-6M5.436 13.683A4.001 4.001 0 017 6h1.832c4.1 0 7.625-1.234 9.168-3v14c-1.543-1.766-5.067-3-9.168-3H7a3.988 3.988 0 01-1.564-.317z" },
  { label: "Design", action: "design-services", icon: "M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" },
  { label: "Email", action: "festival-email", icon: "M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" },
];

function scoreMeta(score: number) {
  if (score >= 90) return { text: "Excellent", color: "#1cac78" };
  if (score >= 75) return { text: "Great", color: "#1cac78" };
  if (score >= 60) return { text: "Good", color: "#0177cf" };
  if (score >= 40) return { text: "Needs Attention", color: "#e2a825" };
  return { text: "Getting Started", color: "#e22635" };
}

export default function FestivalHeader({
  festival,
  score,
  onNavigate,
  canOpenSection,
  canEditFestival = true,
}: {
  festival: {
    name: string;
    slug: string;
    logo: string;
    coverImage: string;
    visibility: string;
    isOnline: boolean;
    isVerified?: boolean;
    status: string;
  };
  score: number;
  onNavigate?: (section: OrgNavSection) => void;
  canOpenSection?: (section: OrgNavSection) => boolean;
  canEditFestival?: boolean;
}) {
  const { text, color } = scoreMeta(score);
  const deg = Math.round((score / 100) * 360);

  // A festival is live once it's out of Draft (mirrors the `visibility !==
  // "draft"` convention OrgManageFestivalsPanel already uses for its own
  // "isPublished" flag) — the "Publish" quick action should stop being an
  // actionable CTA once that's true, instead of staying clickable forever.
  const isPublished = festival.status !== "Draft" && festival.visibility !== "draft";
  const allQuickActions: { label: string; action?: OrgNavSection; icon: string; done?: boolean }[] = [
    isPublished
      ? { label: "Published", icon: PUBLISH_ICON, done: true }
      : { label: "Publish", action: "manage-festivals", icon: PUBLISH_ICON },
    ...OTHER_QUICK_ACTIONS,
  ];
  const quickActions = allQuickActions.filter((qa) => {
    if (!qa.action) return true;
    if (qa.action === "manage-festivals" && !canEditFestival) return false;
    return !canOpenSection || canOpenSection(qa.action);
  });
  const showManageButton = !canOpenSection || canOpenSection("manage-festivals");

  return (
    <div className="space-y-4">
      {/* Hero */}
      <div className="glass rounded-xl overflow-hidden">
        <div className="h-36 sm:h-44 bg-slate-200 dark:bg-slate-800 relative">
          {festival.coverImage && <img src={festival.coverImage} alt="" className="w-full h-full object-cover" />}
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-r from-black/40 via-transparent to-transparent" />
        </div>

        <div className="px-5 sm:px-6 pb-6">
          <div className="flex flex-col lg:flex-row lg:items-end gap-5">
            {/* Logo straddles the banner edge — pulled up just enough to
                overlap, but sitting mostly below so it's never lost against
                the cover image. z-10 keeps it above the banner gradients. */}
            <div className="relative z-10 -mt-4 w-20 h-20 rounded-xl bg-white dark:bg-slate-800 border-2 border-white dark:border-slate-950 shrink-0 overflow-hidden shadow-lg p-1.5">
              {festival.logo ? (
                <img src={festival.logo} alt="" className="w-full h-full object-contain" />
              ) : (
                <div className="w-full h-full rounded-lg bg-slate-100 dark:bg-slate-700" />
              )}
            </div>

            <div className="flex-1 min-w-0 pt-1 lg:pt-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-xl font-serif font-bold text-slate-900 dark:text-white">{festival.name}</h2>
                <StatusBadge status={festival.status} />
                {festival.status.toLowerCase() !== festival.visibility.toLowerCase() && (
                  <span className={`px-2.5 py-0.5 rounded-md text-[10px] font-bold border capitalize ${VISIBILITY_STYLES[festival.visibility] ?? VISIBILITY_STYLES.draft}`}>
                    {festival.visibility}
                  </span>
                )}
                {festival.isVerified && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[10px] font-bold border bg-primary/10 text-accent border-primary/25">
                    <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                    </svg>
                    Verified
                  </span>
                )}
                {festival.isOnline && (
                  <span className="px-2.5 py-0.5 rounded-md text-[10px] font-bold border bg-primary/10 text-accent border-primary/25">
                    Online Event
                  </span>
                )}
              </div>
            </div>

            <div className="grid gap-2 text-center sm:flex sm:flex-wrap lg:shrink-0 [&>*]:min-h-10 [&>*]:justify-center">
              {showManageButton && (
                <button onClick={() => onNavigate?.("manage-festivals")} className="btn-ghost text-xs px-4 py-2 border">
                  {canEditFestival ? "Edit Festival" : "Festival Settings"}
                </button>
              )}
              <Link prefetch={false} href={`/festivals/${festival.slug}`} target="_blank" rel="noreferrer" className="btn-red text-xs px-4 py-2">
                View Public Page
              </Link>
              <Link prefetch={false} href="/festivals" className="btn-ghost text-xs px-4 py-2 border">
                Browse Festivals
              </Link>
            </div>
          </div>

          {/* Performance gauge, inline within the hero */}
          <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800/80 flex flex-col sm:flex-row sm:items-center gap-5">
            <div className="flex items-center gap-4 shrink-0">
              <div
                className="relative w-20 h-20 rounded-full shrink-0"
                style={{ background: `conic-gradient(${color} ${deg}deg, rgb(226 232 240) ${deg}deg)` }}
              >
                <div className="absolute inset-1.5 rounded-full bg-white dark:bg-slate-950 flex flex-col items-center justify-center">
                  <span className="text-lg font-black text-slate-900 dark:text-white">{score}</span>
                  <span className="text-[9px] text-slate-400">/100</span>
                </div>
              </div>
              <div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Performance Score</p>
                <span className="px-2.5 py-1 rounded-md text-xs font-bold" style={{ backgroundColor: `${color}1A`, color }}>
                  {text}
                </span>
              </div>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 sm:border-l sm:border-slate-200 sm:dark:border-slate-800 sm:pl-5 flex-1">
              Completeness, submission growth, review pace, ticket sales, engagement, and responsiveness — all in one number. Keep submissions flowing, judges reviewing, and tickets selling to push this higher.
            </p>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      {quickActions.length > 0 && (
      <div className="glass rounded-xl p-4 sm:p-5">
        <h3 className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-3">Quick Actions</h3>
        <div className="flex flex-wrap gap-2">
          {quickActions.map((qa) => (
            <motion.button
              key={qa.label}
              disabled={!qa.action}
              title={qa.done ? "Already published" : !qa.action ? "Coming soon" : undefined}
              onClick={() => qa.action && onNavigate?.(qa.action)}
              whileHover={qa.action ? { scale: 1.04 } : undefined}
              whileTap={qa.action ? { scale: 0.97 } : undefined}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg border text-xs font-bold transition-colors ${
                qa.done
                  ? "border-[#1cac78]/25 bg-[#1cac78]/8 text-[#1cac78] cursor-default"
                  : qa.action
                  ? "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-primary/40 hover:text-accent hover:bg-primary/5"
                  : "border-slate-100 dark:border-slate-800 text-slate-300 dark:text-slate-600 cursor-not-allowed"
              }`}
            >
              <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d={qa.icon} />
              </svg>
              {qa.label}
            </motion.button>
          ))}
        </div>
      </div>
      )}
    </div>
  );
}
