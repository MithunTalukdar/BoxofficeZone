"use client";

import { useState, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useSearchParams } from "next/navigation";
import OrgReportsPanel from "./OrgReportsPanel";
import OrgFestivalHistoryPanel from "./OrgFestivalHistoryPanel";
import { SkeletonCard } from "./Skeleton";
import { OrgNavSection } from "./types";
import type { FestivalOverviewResponse } from "@/app/api/v1/organizer/festivals/overview/route";
import FestivalHeader from "./myFestival/FestivalHeader";
import OverviewStats from "./myFestival/OverviewStats";
import RecommendationsPanel from "./myFestival/RecommendationsPanel";
import TaskCenter from "./myFestival/TaskCenter";
import InsightsPanel from "./myFestival/InsightsPanel";
import TimelinePanel from "./myFestival/TimelinePanel";
import SubmissionSnapshot from "./myFestival/SubmissionSnapshot";
import TicketSnapshot from "./myFestival/TicketSnapshot";
import JudgeSummary from "./myFestival/JudgeSummary";
import AwardsProgress from "./myFestival/AwardsProgress";
import FinancialSnapshot from "./myFestival/FinancialSnapshot";
// Unused while the "Marketing & Audience" tab is commented out below.
// import AudienceInsights from "./myFestival/AudienceInsights";
// import MarketingSummary from "./myFestival/MarketingSummary";
// import CommunicationCenter from "./myFestival/CommunicationCenter";
import ActivityFeed from "./myFestival/ActivityFeed";
import { AnimatedCard } from "./myFestival/shared";

type Tab = "overview" | "submissions" | "tickets" | "marketing" | "activity" | "reports" | "history";

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: "overview", label: "Overview", icon: "M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" },
  { id: "submissions", label: "Submissions & Judging", icon: "M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" },
  { id: "tickets", label: "Tickets & Finance", icon: "M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z" },
  // "Marketing & Audience" tab hidden for now — its panels (AudienceInsights/
  // MarketingSummary/CommunicationCenter) are all still sample data with no
  // real backing source. Re-enable once at least some of that is wired up
  // (see the real-data survey: Votes/Notifications/Announcements/
  // SupportTickets/MarketingBooking are queryable today; visitor analytics,
  // email open/click tracking, and organizer<->creator DMs are not).
  // { id: "marketing", label: "Marketing & Audience", icon: "M11 5.882V19.24a1.76 1.76 0 01-3.417.592l-2.147-6.15M18 13a3 3 0 100-6M5.436 13.683A4.001 4.001 0 017 6h1.832c4.1 0 7.625-1.234 9.168-3v14c-1.543-1.766-5.067-3-9.168-3H7a3.988 3.988 0 01-1.564-.317z" },
  { id: "activity", label: "Activity", icon: "M13 10V3L4 14h7v7l9-11h-7z" },
  { id: "reports", label: "Reports", icon: "M9 17v-2a4 4 0 014-4h4M9 17H5a2 2 0 01-2-2V5a2 2 0 012-2h10a2 2 0 012 2v2m-4 10v-4m0 4h4m-4 0H9" },
  { id: "history", label: "Festival History", icon: "M3 3v5h5M3.05 13A9 9 0 106 5.3L3 8m9 1v4l3 3" },
];

export default function OrgMyFestivalsPanel({
  onNavigate,
  canOpenSection,
  canEditFestival = true,
}: {
  onNavigate?: (section: OrgNavSection) => void;
  canOpenSection?: (section: OrgNavSection) => boolean;
  canEditFestival?: boolean;
}) {
  const [data, setData] = useState<FestivalOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  // `?tab=history` lets other screens (e.g. after Start New Festival) land straight on a tab.
  const tabParam = useSearchParams().get("tab");
  const [tab, setTab] = useState<Tab>(TABS.some((t) => t.id === tabParam) ? (tabParam as Tab) : "overview");

  useEffect(() => {
    (async () => {
      try {
        const response = await fetch("/api/v1/organizer/festivals/overview");
        if (!response.ok) {
          setLoadError(
            response.status === 403
              ? "You don't have permission to view this festival in this workspace."
              : "Couldn't load your festival overview. Please try again.",
          );
          setData(null);
          return;
        }
        const res = await response.json();
        setData(res.data);
      } catch {
        setLoadError("Couldn't load your festival overview. Please try again.");
        setData(null);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <SkeletonCard />
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div role="alert" className="glass rounded-lg p-8 text-center">
        <h1 className="text-2xl font-black text-slate-900 dark:text-white mb-2">My Festival</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">{loadError}</p>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="space-y-6">
        <div className="glass rounded-lg p-8 text-center">
          <h1 className="text-2xl font-black text-slate-900 dark:text-white mb-2">My Festival</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-5">
            You haven&apos;t set up a festival yet. Get started in Manage Festivals.
          </p>
          <button onClick={() => onNavigate?.("manage-festivals")} className="btn-red text-sm px-5 py-2.5">
            Set Up Your Festival
          </button>
        </div>
        {/* Festival History lives here now — keep it reachable even before a new festival is set up. */}
        <OrgFestivalHistoryPanel />
      </div>
    );
  }

  const visibleTabs = TABS.filter((item) => {
    if (item.id === "submissions") return Boolean(data.submissionSnapshot || data.judgeSummary || data.awardsProgress);
    if (item.id === "tickets") return Boolean(data.ticketSnapshot || data.financials);
    if (item.id === "reports") return data.access.canFinance;
    if (item.id === "history") return data.access.canFestivals || data.access.canFinance;
    return true;
  }).map((item) =>
    item.id === "tickets" && !data.access.canFinance
      ? { ...item, label: "Tickets" }
      : item,
  );
  const activeTab = visibleTabs.some((item) => item.id === tab) ? tab : "overview";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-black text-slate-900 dark:text-white">My Festival</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          A command center for the festival you organize on BoxOfficeZone.
        </p>
      </div>

      <FestivalHeader
        festival={data.festival}
        score={data.performanceScore ?? 0}
        onNavigate={onNavigate}
        canOpenSection={canOpenSection}
        canEditFestival={canEditFestival}
      />

      {/* Tab bar */}
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
        {visibleTabs.map((t) => {
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap border transition-all shrink-0 ${
                active
                  ? "bg-primary text-white border-primary shadow"
                  : "border-slate-200 dark:border-slate-700 text-slate-500 hover:border-primary/40"
              }`}
            >
              <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d={t.icon} />
              </svg>
              {t.label}
            </button>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.2 }}
          className="space-y-6"
        >
          {activeTab === "overview" && (
            <div className="grid gap-6 lg:grid-cols-3 items-start">
              <div className="lg:col-span-2 space-y-6">
                <AnimatedCard index={0}>
                  <OverviewStats overviewStats={data.overviewStats} performanceScore={data.performanceScore ?? 0} lifetime={data.lifetime ?? undefined} currency={data.festival.currency} onNavigate={onNavigate} />
                </AnimatedCard>
                {data.timeline.length > 0 && (
                  <AnimatedCard index={1}>
                    <TimelinePanel timeline={data.timeline} />
                  </AnimatedCard>
                )}
              </div>
              <div className="space-y-6">
                <AnimatedCard index={1}>
                  <TaskCenter tasks={data.taskCenter} onNavigate={onNavigate} />
                </AnimatedCard>
                <AnimatedCard index={2}>
                  <RecommendationsPanel recommendations={data.recommendations} />
                </AnimatedCard>
                {data.insights && (
                  <AnimatedCard index={3}>
                    <InsightsPanel insights={data.insights} currency={data.festival.currency} />
                  </AnimatedCard>
                )}
              </div>
            </div>
          )}

          {activeTab === "submissions" && (
            <div className="space-y-6">
              {data.submissionSnapshot && (
                <AnimatedCard index={0}>
                  <SubmissionSnapshot snapshot={data.submissionSnapshot} onNavigate={onNavigate} />
                </AnimatedCard>
              )}
              <div className="grid gap-6 lg:grid-cols-2 items-start">
                {data.judgeSummary && (
                  <AnimatedCard index={1}>
                    <JudgeSummary judgeSummary={data.judgeSummary} onNavigate={onNavigate} />
                  </AnimatedCard>
                )}
                {data.awardsProgress && (
                  <AnimatedCard index={2}>
                    <AwardsProgress awardsProgress={data.awardsProgress} onNavigate={onNavigate} />
                  </AnimatedCard>
                )}
              </div>
            </div>
          )}

          {activeTab === "tickets" && (
            <div className="space-y-6">
              {data.ticketSnapshot && (
                <AnimatedCard index={0}>
                  <TicketSnapshot ticketSnapshot={data.ticketSnapshot} currency={data.festival.currency} onNavigate={onNavigate} />
                </AnimatedCard>
              )}
              {data.financials && (
                <AnimatedCard index={1}>
                  <FinancialSnapshot financials={data.financials} currency={data.festival.currency} />
                </AnimatedCard>
              )}
              {!data.ticketSnapshot && !data.financials && (
                <div className="glass rounded-xl p-6 text-sm text-slate-500 dark:text-slate-400">
                  You don&apos;t have permission to view ticket or financial details in this workspace.
                </div>
              )}
            </div>
          )}

          {/* "Marketing & Audience" tab hidden for now — see the TABS array
              above for why. Left in place, commented out, so it's easy to
              bring back once the panels have real data behind them.
          {tab === "marketing" && (
            <div className="space-y-6">
              <div className="rounded-xl border border-amber-400/25 bg-amber-400/5 p-3 flex items-center gap-2.5">
                <svg className="w-4 h-4 text-amber-500 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
                <p className="text-xs font-bold text-amber-700 dark:text-amber-400">These panels show sample data — they&apos;re not yet wired to real marketing/audience sources.</p>
              </div>
              <div className="grid gap-6 lg:grid-cols-2 items-start">
                <AnimatedCard index={0}>
                  <AudienceInsights />
                </AnimatedCard>
                <AnimatedCard index={1}>
                  <MarketingSummary onNavigate={onNavigate} />
                </AnimatedCard>
              </div>
              <AnimatedCard index={2}>
                <CommunicationCenter />
              </AnimatedCard>
            </div>
          )}
          */}

          {activeTab === "activity" && (
            <AnimatedCard index={0}>
              <ActivityFeed activity={data.activityFeed} />
            </AnimatedCard>
          )}

          {activeTab === "reports" && data.access.canFinance && <OrgReportsPanel />}

          {activeTab === "history" && (data.access.canFestivals || data.access.canFinance) && <OrgFestivalHistoryPanel />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
