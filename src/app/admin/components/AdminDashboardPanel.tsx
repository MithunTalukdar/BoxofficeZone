"use client";

import { useEffect, useState } from "react";
import { SkeletonCard, SkeletonList } from "./Skeleton";
import type { AdminNavSection } from "./types";
import { Sparkline, AreaTrendChart, MiniLineChart, HorizontalBarChart, TierBar } from "./charts/AdminCharts";
import AdminMongoHealthCard from "./AdminMongoHealthCard";

type Kpi = { total: number; deltaPct: number };

type DashboardData = {
  festivals: { total: number; active: number; pending: number; suspended: number };
  users: { total: number; creators: number; organizers: number; suspended: number };
  submissions: { total: number };
  revenue: {
    submissionRevenue: number;
    ticketRevenue: number;
    gross: number;
    commissionEarned: number;
    defaultCommissionRate: number;
  };
  topCategories: { name: string; count: number }[];
  kpis: { users: Kpi; festivals: Kpi; submissions: Kpi; revenue: Kpi };
  trend: {
    days: string[];
    submissionRevenue: number[];
    ticketRevenue: number[];
    newUsers: number[];
    newFestivals: number[];
    newSubmissions: number[];
  };
  membershipTiers: {
    creator: { free: number; pro: number; premium: number };
    organizer: { free: number; pro: number; premium: number };
  };
  actionQueue: {
    verifications: number;
    urlRequests: number;
    support: number;
    marketingRequests: number;
    designServices: number;
    memberships: number;
    feedback: number;
  };
  recentActivity: { summary: string; actorName: string | null; category: string; createdAt: string }[];
};

function money(n: number) {
  return n.toLocaleString(undefined, { style: "currency", currency: "USD", maximumFractionDigits: 0 });
}

function relativeTime(iso: string) {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.round(diffMs / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(iso).toLocaleDateString();
}

function DeltaBadge({ pct }: { pct: number }) {
  const flat = Math.abs(pct) < 0.05;
  const up = pct >= 0;
  return (
    <span
      className={`inline-flex items-center gap-0.5 text-[10px] font-black px-1.5 py-0.5 rounded-full ${
        flat ? "bg-slate-200/60 dark:bg-slate-700/60 text-slate-500" : up ? "bg-[#1cac78]/10 text-[#1cac78]" : "bg-[#e22635]/10 text-[#e22635]"
      }`}
    >
      {flat ? "–" : up ? "▲" : "▼"} {Math.abs(pct).toFixed(1)}%
    </span>
  );
}

function KpiTile({
  label,
  value,
  deltaPct,
  trend,
  onClick,
}: {
  label: string;
  value: string | number;
  deltaPct: number;
  trend: number[];
  onClick?: () => void;
}) {
  return (
    <div onClick={onClick} className={`glass rounded-lg p-4 ${onClick ? "cursor-pointer hover:border-primary/40 transition-all" : ""}`}>
      <div className="flex items-start justify-between gap-2">
        <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5">{label}</p>
        <DeltaBadge pct={deltaPct} />
      </div>
      <div className="flex items-end justify-between gap-2">
        <p className="text-2xl font-black text-slate-900 dark:text-white">{value}</p>
        <Sparkline data={trend} />
      </div>
      <p className="text-[9px] font-bold text-slate-400 mt-1">vs. previous 7 days</p>
    </div>
  );
}

const QUEUE_ITEMS: { key: keyof DashboardData["actionQueue"]; label: string; section: AdminNavSection }[] = [
  { key: "verifications", label: "Pending Verifications", section: "verifications" },
  { key: "urlRequests", label: "URL Change Requests", section: "url-requests" },
  { key: "support", label: "Unread Support Tickets", section: "support" },
  { key: "marketingRequests", label: "Marketing Booking Requests", section: "marketing-requests" },
  { key: "designServices", label: "New Design Requests", section: "design-services" },
  { key: "memberships", label: "Cancellation Requests", section: "memberships" },
  { key: "feedback", label: "New Feedback", section: "feedback" },
];

function ActionQueue({ data, onNavigate }: { data: DashboardData["actionQueue"]; onNavigate?: (section: AdminNavSection) => void }) {
  const pending = QUEUE_ITEMS.filter(item => data[item.key] > 0);
  return (
    <div className="glass rounded-lg p-6">
      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Needs Attention</p>
      {pending.length === 0 ? (
        <p className="text-sm text-slate-500 dark:text-slate-400 py-2">All caught up — nothing pending review.</p>
      ) : (
        <div className="space-y-1">
          {pending.map(item => (
            <button
              key={item.key}
              onClick={() => onNavigate?.(item.section)}
              className="w-full flex items-center justify-between gap-3 py-2.5 px-2 -mx-2 rounded-lg text-left hover:bg-slate-100/60 dark:hover:bg-slate-800/60 transition-colors"
            >
              <span className="text-sm font-bold text-slate-700 dark:text-slate-300">{item.label}</span>
              <span className="text-xs font-black text-white bg-amber-500 rounded-full min-w-[22px] h-[22px] px-1.5 flex items-center justify-center shrink-0">
                {data[item.key]}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function AdminDashboardPanel({ onNavigate }: { onNavigate?: (section: AdminNavSection) => void }) {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const load = () => {
    setLoading(true);
    setLoadError("");
    fetch("/api/v1/admin/dashboard")
      .then((r) => r.json().catch(() => null).then((json) => ({ ok: r.ok, json })))
      .then(({ ok, json }) => {
        if (!ok || !json?.data) {
          setData(null);
          setLoadError(json?.error?.message ?? "Couldn't load dashboard data.");
          return;
        }
        setData(json.data);
      })
      .catch(() => {
        setData(null);
        setLoadError("Couldn't load dashboard data.");
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const t = setTimeout(load, 0);
    return () => clearTimeout(t);
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white">Admin Dashboard</h1>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
        <SkeletonList rows={3} />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="p-4 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 flex items-center justify-between gap-3">
        <p className="text-xs text-red-600 dark:text-red-400">{loadError || "Couldn't load dashboard data."}</p>
        <button type="button" onClick={load} className="px-3 py-1.5 rounded-lg text-xs font-bold border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300">Retry</button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">Admin Dashboard</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Real-time overview of platform health and activity.</p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <KpiTile label="Total Users" value={data.kpis.users.total} deltaPct={data.kpis.users.deltaPct} trend={data.trend.newUsers} onClick={() => onNavigate?.("users")} />
        <KpiTile label="Total Festivals" value={data.kpis.festivals.total} deltaPct={data.kpis.festivals.deltaPct} trend={data.trend.newFestivals} onClick={() => onNavigate?.("festivals")} />
        <KpiTile label="Total Submissions" value={data.kpis.submissions.total} deltaPct={data.kpis.submissions.deltaPct} trend={data.trend.newSubmissions} onClick={() => onNavigate?.("transactions")} />
        <KpiTile label="Gross Revenue" value={money(data.kpis.revenue.total)} deltaPct={data.kpis.revenue.deltaPct} trend={data.trend.submissionRevenue.map((v, i) => v + data.trend.ticketRevenue[i])} onClick={() => onNavigate?.("transactions")} />
      </div>

      <ActionQueue data={data.actionQueue} onNavigate={onNavigate} />

      <div className="glass rounded-lg p-4">
        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Revenue Trend — Last 30 Days</p>
        <AreaTrendChart
          days={data.trend.days}
          series={[
            { name: "Submission Fees", data: data.trend.submissionRevenue },
            { name: "Ticket Sales", data: data.trend.ticketRevenue },
          ]}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="glass rounded-lg p-4">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">New Users — Last 30 Days</p>
          <MiniLineChart days={data.trend.days} data={data.trend.newUsers} />
        </div>
        <div className="glass rounded-lg p-4">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">New Festivals — Last 30 Days</p>
          <MiniLineChart days={data.trend.days} data={data.trend.newFestivals} />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {data.topCategories.length > 0 && (
          <div className="glass rounded-lg p-6">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Top Performing Categories</p>
            <HorizontalBarChart items={data.topCategories} />
          </div>
        )}
        <div className="glass rounded-lg p-6 space-y-5">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest -mb-1">Membership Tiers</p>
          <TierBar label="Creator" {...data.membershipTiers.creator} />
          <TierBar label="Organizer" {...data.membershipTiers.organizer} />
        </div>
      </div>

      <div>
        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Details</p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <StatCard label="Active Festivals" value={data.festivals.active} color="#1cac78" onClick={() => onNavigate?.("festivals")} />
          <StatCard label="Pending Approval" value={data.festivals.pending} color="#f59e0b" onClick={() => onNavigate?.("festivals")} />
          <StatCard label="Suspended Festivals" value={data.festivals.suspended} color="#e22635" onClick={() => onNavigate?.("festivals")} />
          <StatCard label="Flagged / Suspended Users" value={data.users.suspended} color="#e22635" onClick={() => onNavigate?.("users")} />
          <StatCard label="Submission Fees" value={money(data.revenue.submissionRevenue)} onClick={() => onNavigate?.("transactions")} />
          <StatCard label="Ticket Sales" value={money(data.revenue.ticketRevenue)} onClick={() => onNavigate?.("transactions")} />
          <StatCard label="Platform Commission" value={money(data.revenue.commissionEarned)} color="#0177cf" onClick={() => onNavigate?.("transactions")} />
          <StatCard label="Default Commission Rate" value={`${data.revenue.defaultCommissionRate}%`} />
        </div>
      </div>

      <AdminMongoHealthCard />

      <div className="glass rounded-lg p-6">
        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Recent Activity</p>
        {data.recentActivity.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400 py-2">No activity recorded yet.</p>
        ) : (
          <div className="space-y-3">
            {data.recentActivity.map((a, i) => (
              <div key={i} className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800/60 last:border-0 last:pb-0">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-700 dark:text-slate-300 truncate">{a.summary}</p>
                  <p className="text-xs text-slate-400 mt-0.5">{a.actorName ?? "System"} · {a.category}</p>
                </div>
                <span className="text-[10px] font-bold text-slate-400 shrink-0 whitespace-nowrap">{relativeTime(a.createdAt)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({ label, value, color, onClick }: { label: string; value: string | number; color?: string; onClick?: () => void }) {
  return (
    <div
      onClick={onClick}
      className={`glass rounded-lg p-4 ${onClick ? "cursor-pointer hover:border-primary/40 transition-all" : ""}`}
    >
      <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5">{label}</p>
      <p className="text-lg font-black" style={{ color: color ?? undefined }}>{value}</p>
    </div>
  );
}
