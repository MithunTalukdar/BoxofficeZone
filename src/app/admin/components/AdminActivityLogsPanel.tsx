"use client";

import { Fragment, useEffect, useState } from "react";
import { SkeletonList } from "./Skeleton";
import { exportWorkbook } from "@/lib/xlsx-export";

type LogRow = {
  id: string;
  action: string;
  category: string;
  actorId: string | null;
  actorRole: string;
  actorName: string | null;
  actorEmail: string | null;
  entityType: string | null;
  entityId: string | null;
  summary: string;
  metadata: Record<string, unknown> | null;
  ipAddress: string | null;
  createdAt: string;
};

const CATEGORIES = ["auth", "purchase", "festival", "submission", "wallet", "moderation", "hosting"] as const;
const ROLES = ["organizer", "creator", "user", "admin", "system"] as const;

const ACTION_LABELS: Record<string, string> = {
  "auth.signup": "Signed Up",
  "auth.signin": "Signed In",
  "ticket.purchase": "Ticket Purchase",
  "streaming_plan.purchase": "Streaming Plan Purchase",
  "donation.purchase": "Donation",
  "membership.purchase": "Membership Purchase",
  "invite_credits.purchase": "Invite Credits Purchase",
  "marketing.booking": "Marketing Booking",
  "prize.award": "Prize Awarded",
  "ticket.manual_sale": "Box Office Sale",
  "ticket.manual_refund": "Manual Ticket Refund",
  "wallet.debit": "Wallet Payment",
  "membership.cancel_request": "Membership Cancel Requested",
  "membership.cancel_approve": "Membership Cancel Approved",
  "membership.cancel_reject": "Membership Cancel Rejected",
  "membership.downgrade": "Membership Downgraded",
  "marketing.booking_approve": "Marketing Booking Approved",
  "marketing.booking_reject": "Marketing Booking Rejected",
  "marketing.booking_auto_refund": "Marketing Auto-Refund",
  "refund.request": "Refund Requested",
  "refund.organizer_approve": "Refund Approved (Organizer)",
  "refund.organizer_reject": "Refund Rejected (Organizer)",
  "refund.gateway_webhook": "Gateway Refund Webhook",
  "admin.ticket_refund": "Admin Ticket Refund",
  "payout.request": "Payout Requested",
  "payout.generate": "Payout Generated",
  "payout.approve": "Payout Approved",
  "payout.reject": "Payout Rejected",
  "payout.paid": "Payout Paid",
  "creator_payout.request": "Creator Withdrawal Requested",
  "creator_payout.approve": "Creator Withdrawal Approved",
  "creator_payout.reject": "Creator Withdrawal Rejected",
  "creator_payout.paid": "Creator Withdrawal Paid",
  "festival.create": "Festival Created",
  "festival.update": "Festival Updated",
  "festival.approve": "Festival Approved",
  "festival.reject": "Festival Rejected",
  "festival.suspend": "Festival Suspended",
  "festival.unsuspend": "Festival Unsuspended",
  "submission.create": "Submission Created",
  "wallet.adjust": "Wallet Adjusted",
  "hosting.screening_access_verified": "Screening Access Verified",
  "admin.user_suspend": "User Suspended",
  "admin.user_unsuspend": "User Unsuspended",
  "admin.user_edit": "User Edited",
  "admin.activity_logs_clear": "Activity Logs Cleared",
};

const ROLE_BADGE_CLASS: Record<string, string> = {
  organizer: "bg-primary/10 text-accent",
  creator: "bg-[#1cac78]/10 text-[#1cac78]",
  user: "bg-slate-200/60 dark:bg-slate-700/60 text-slate-600 dark:text-slate-300",
  admin: "bg-[#e22635]/10 text-[#e22635]",
  system: "bg-amber-500/10 text-amber-600",
};

function formatTime(iso: string) {
  const d = new Date(iso);
  return { relative: d.toLocaleString(), title: d.toISOString() };
}

export default function AdminActivityLogsPanel() {
  const [rows, setRows] = useState<LogRow[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [clearError, setClearError] = useState("");

  const [query, setQuery] = useState("");
  const [role, setRole] = useState("");
  const [category, setCategory] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const buildParams = (withCursor: string | null) => {
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (role) params.set("role", role);
    if (category) params.set("category", category);
    if (from) params.set("from", from);
    if (to) params.set("to", to);
    if (withCursor) params.set("cursor", withCursor);
    return params;
  };

  const load = (reset: boolean) => {
    if (reset) setLoading(true);
    else setLoadingMore(true);
    setLoadError("");
    const params = buildParams(reset ? null : cursor);
    fetch(`/api/v1/admin/activity-logs?${params.toString()}`)
      .then((r) => r.json().catch(() => null).then((json) => ({ ok: r.ok, json })))
      .then(({ ok, json }) => {
        if (!ok || !json?.data) {
          if (reset) setRows([]);
          setLoadError(json?.error?.message ?? "Could not load activity logs.");
          return;
        }
        const data = json.data;
        setRows((prev) => (reset ? data.rows : [...prev, ...data.rows]));
        setCursor(data.nextCursor);
        setHasMore(!!data.nextCursor);
      })
      .catch(() => {
        if (reset) setRows([]);
        setLoadError("Could not load activity logs.");
      })
      .finally(() => {
        setLoading(false);
        setLoadingMore(false);
      });
  };

  useEffect(() => {
    const t = setTimeout(() => load(true), 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, role, category, from, to]);

  const handleClearAll = async () => {
    setClearing(true);
    setClearError("");
    try {
      const res = await fetch("/api/v1/admin/activity-logs", { method: "DELETE" });
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        setClearError(json?.error?.message ?? "Couldn't clear the logs. Please try again.");
        setClearing(false);
        return;
      }
      setConfirmClearOpen(false);
      setClearing(false);
      load(true);
    } catch {
      setClearError("Couldn't reach the server. Check your connection and try again.");
      setClearing(false);
    }
  };

  const handleExport = () => {
    exportWorkbook(`boxofficezone-activity-logs-${new Date().toISOString().slice(0, 10)}.xlsx`, [
      {
        name: "Activity Logs",
        rows: rows.map((r) => ({
          Time: new Date(r.createdAt).toISOString(),
          Actor: r.actorName ?? "",
          Email: r.actorEmail ?? "",
          Role: r.actorRole,
          Action: ACTION_LABELS[r.action] ?? r.action,
          Category: r.category,
          EntityType: r.entityType ?? "",
          EntityId: r.entityId ?? "",
          Summary: r.summary,
          IP: r.ipAddress ?? "",
        })),
      },
    ]);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white">Activity Logs</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            A unified audit trail of sign-ups, sign-ins, purchases, festival lifecycle events, submissions, wallet adjustments, and moderation actions.
          </p>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            onClick={handleExport}
            disabled={rows.length === 0}
            className="text-xs font-bold px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
          >
            Export XLSX
          </button>
          <button
            onClick={() => { setClearError(""); setConfirmClearOpen(true); }}
            disabled={rows.length === 0}
            className="text-xs font-bold px-3.5 py-2 rounded-lg border border-[#e22635]/30 text-[#e22635] hover:bg-[#e22635]/10 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
          >
            Clear All Logs
          </button>
        </div>
      </div>

      {confirmClearOpen && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-slate-950/70 backdrop-blur-sm" onClick={() => !clearing && setConfirmClearOpen(false)} />
          <div className="relative w-full max-w-sm bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden animate-[fadeSlide_0.25s_ease_forwards]">
            <div className="px-6 pt-6 pb-2">
              <h2 className="text-base font-black text-slate-900 dark:text-white">Clear all activity logs?</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                This permanently deletes every activity log entry — sign-ups, purchases, festival and submission events, wallet adjustments, everything. This cannot be undone.
              </p>
              {clearError && <p className="text-xs text-red-500 mt-2">{clearError}</p>}
            </div>
            <div className="px-6 py-4 flex gap-2.5">
              <button
                type="button"
                disabled={clearing}
                onClick={() => setConfirmClearOpen(false)}
                className="flex-1 text-xs font-bold px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60 disabled:opacity-50 transition-all"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={clearing}
                onClick={handleClearAll}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-xs font-black text-white shadow-md transition-all bg-[#e22635] hover:bg-[#c81f2c] disabled:opacity-60"
              >
                {clearing ? "Clearing…" : "Clear All Logs"}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="glass rounded-lg p-4 flex flex-col sm:flex-row flex-wrap gap-3">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by name, email, or summary…"
          className="flex-1 min-w-[200px] bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
        />
        <select
          value={role}
          onChange={(e) => setRole(e.target.value)}
          className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
        >
          <option value="">All Roles</option>
          {ROLES.map((r) => (
            <option key={r} value={r} className="capitalize">
              {r[0].toUpperCase() + r.slice(1)}
            </option>
          ))}
        </select>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
        >
          <option value="">All Categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c[0].toUpperCase() + c.slice(1)}
            </option>
          ))}
        </select>
        <input
          type="date"
          value={from}
          onChange={(e) => setFrom(e.target.value)}
          className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
        />
        <input
          type="date"
          value={to}
          onChange={(e) => setTo(e.target.value)}
          className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
        />
      </div>

      {loading ? (
        <div className="glass rounded-lg p-6">
          <SkeletonList rows={6} />
        </div>
      ) : loadError && rows.length === 0 ? (
        <div className="p-4 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 flex items-center justify-between gap-3">
          <p className="text-xs text-red-600 dark:text-red-400">{loadError}</p>
          <button type="button" onClick={() => load(true)} className="px-3 py-1.5 rounded-lg text-xs font-bold border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300">Retry</button>
        </div>
      ) : rows.length === 0 ? (
        <div className="glass rounded-lg p-8 text-center text-sm text-slate-500">No activity found.</div>
      ) : (
        <div className="glass rounded-lg overflow-hidden">
          {loadError && (
            <div className="p-3 border-b border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 flex items-center justify-between gap-3">
              <p className="text-xs text-red-600 dark:text-red-400">{loadError}</p>
              <button type="button" onClick={() => load(false)} className="px-2.5 py-1 rounded-lg text-xs font-bold border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300">Retry</button>
            </div>
          )}
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 text-left">
                  <th className="px-4 py-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Time</th>
                  <th className="px-4 py-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Actor</th>
                  <th className="px-4 py-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Action</th>
                  <th className="px-4 py-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Entity</th>
                  <th className="px-4 py-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Summary</th>
                  <th className="px-4 py-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">IP</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const time = formatTime(r.createdAt);
                  const expanded = expandedId === r.id;
                  return (
                    <Fragment key={r.id}>
                      <tr
                        onClick={() => setExpandedId(expanded ? null : r.id)}
                        className="border-b border-slate-50 dark:border-slate-800/60 last:border-0 cursor-pointer hover:bg-slate-50/60 dark:hover:bg-slate-800/30"
                      >
                        <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap" title={time.title}>
                          {time.relative}
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-bold text-slate-800 dark:text-white">{r.actorName ?? "—"}</p>
                          <p className="text-xs text-slate-400">{r.actorEmail ?? ""}</p>
                          <span className={`inline-block mt-1 text-[9px] font-black px-1.5 py-0.5 rounded-full uppercase ${ROLE_BADGE_CLASS[r.actorRole] ?? ROLE_BADGE_CLASS.user}`}>
                            {r.actorRole}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{ACTION_LABELS[r.action] ?? r.action}</td>
                        <td className="px-4 py-3 text-xs text-slate-500">
                          {r.entityType ? (
                            <span>
                              {r.entityType}
                              <span className="text-slate-300 dark:text-slate-700"> · </span>
                              {r.entityId?.slice(0, 10)}…
                            </span>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-300 max-w-md truncate">{r.summary}</td>
                        <td className="px-4 py-3 text-xs text-slate-400 font-mono">{r.ipAddress ?? "—"}</td>
                      </tr>
                      {expanded && (
                        <tr className="bg-slate-50/60 dark:bg-slate-800/30">
                          <td colSpan={6} className="px-4 py-3">
                            <pre className="text-xs text-slate-600 dark:text-slate-300 whitespace-pre-wrap break-all">
                              {r.metadata ? JSON.stringify(r.metadata, null, 2) : "No additional metadata."}
                            </pre>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
          {hasMore && (
            <div className="p-4 flex justify-center border-t border-slate-100 dark:border-slate-800">
              <button
                onClick={() => load(false)}
                disabled={loadingMore}
                className="text-xs font-bold px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60 disabled:opacity-50 transition-all"
              >
                {loadingMore ? "Loading…" : "Load more"}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
