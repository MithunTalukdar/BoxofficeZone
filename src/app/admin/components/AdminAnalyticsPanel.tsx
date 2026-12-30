"use client";

import { useEffect, useState } from "react";
import { SkeletonCard } from "./Skeleton";
import { StackedBar } from "./charts/AdminCharts";
import SubmissionsTicketsTab from "./analytics/SubmissionsTicketsTab";
import RevenueExpensesTab from "./analytics/RevenueExpensesTab";
import RefundsApprovalsTab from "./analytics/RefundsApprovalsTab";
import TopPerformersTab from "./analytics/TopPerformersTab";

type PeopleData = {
  festivals: { total: number; active: number; deactivated: number; verified: number; unverified: number; byTier: { free: number; pro: number; premium: number } };
  creators: { total: number; active: number; deactivated: number; verified: number; unverified: number; byTier: { free: number; pro: number; premium: number } };
  organizers: { total: number; active: number; deactivated: number; verified: number; unverified: number; byTier: { free: number; pro: number; premium: number } };
  activeToday: { creators: number; organizers: number };
};

const TABS = [
  { key: "people", label: "People" },
  { key: "submissions-tickets", label: "Submissions & Tickets" },
  { key: "revenue-expenses", label: "Revenue & Expenses" },
  { key: "refunds-approvals", label: "Refunds & Approvals" },
  { key: "top-performers", label: "Top Performers" },
] as const;
type TabKey = typeof TABS[number]["key"];

function StatCard({ label, value, color }: { label: string; value: string | number; color?: string }) {
  return (
    <div className="glass rounded-lg p-4">
      <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5">{label}</p>
      <p className="text-lg font-black" style={{ color: color ?? undefined }}>{value}</p>
    </div>
  );
}

function PeopleTab() {
  const [data, setData] = useState<PeopleData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/v1/admin/analytics/people")
      .then(r => r.json())
      .then(json => setData(json.data ?? null))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {Array.from({ length: 8 }).map((_, i) => <SkeletonCard key={i} />)}
      </div>
    );
  }

  if (!data) {
    return (
      <div className="glass rounded-lg p-8 text-center">
        <p className="text-sm text-slate-500">Couldn&apos;t load people analytics.</p>
      </div>
    );
  }

  const sections: { title: string; d: PeopleData["festivals"] }[] = [
    { title: "Festivals", d: data.festivals },
    { title: "Creators", d: data.creators },
    { title: "Organizers", d: data.organizers },
  ];

  return (
    <div className="space-y-6">
      {sections.map(s => (
        <div key={s.title} className="space-y-3">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{s.title}</p>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
            <StatCard label="Total" value={s.d.total} />
            <StatCard label="Active" value={s.d.active} color="#1cac78" />
            <StatCard label="Deactivated" value={s.d.deactivated} color="#e22635" />
            <StatCard label="Verified" value={s.d.verified} color="#0177cf" />
            <StatCard label="Unverified" value={s.d.unverified} color="#f59e0b" />
          </div>
          <div className="glass rounded-lg p-4">
            <StackedBar
              label="By Membership Tier"
              segments={[
                { key: "free", label: "Standard", value: s.d.byTier.free, className: "bg-slate-300 dark:bg-slate-600" },
                { key: "pro", label: "Pro", value: s.d.byTier.pro, className: "bg-[#2a78d6] dark:bg-[#3987e5]" },
                { key: "premium", label: "Premium", value: s.d.byTier.premium, className: "bg-[#eb6834] dark:bg-[#d95926]" },
              ]}
            />
          </div>
        </div>
      ))}

      <div className="space-y-3">
        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Active Today</p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <StatCard label="Active Creators Today" value={data.activeToday.creators} color="#1cac78" />
          <StatCard label="Active Organizers Today" value={data.activeToday.organizers} color="#1cac78" />
        </div>
      </div>
    </div>
  );
}

export default function AdminAnalyticsPanel() {
  const [tab, setTab] = useState<TabKey>("people");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">Analytics & Reports</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Platform-wide reporting across people, submissions, tickets, revenue, and performance.</p>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-slate-100 dark:border-slate-800/80 pb-3">
        {TABS.map(t => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
              tab === t.key
                ? "bg-primary/10 text-accent"
                : "text-slate-500 dark:text-slate-400 hover:bg-slate-100/60 dark:hover:bg-slate-800/60"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "people" && <PeopleTab />}
      {tab === "submissions-tickets" && <SubmissionsTicketsTab />}
      {tab === "revenue-expenses" && <RevenueExpensesTab />}
      {tab === "refunds-approvals" && <RefundsApprovalsTab />}
      {tab === "top-performers" && <TopPerformersTab />}
    </div>
  );
}
