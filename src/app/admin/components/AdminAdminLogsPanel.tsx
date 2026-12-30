"use client";

import { Fragment, useEffect, useState } from "react";
import { SkeletonList } from "./Skeleton";
import { exportWorkbook } from "@/lib/xlsx-export";

type LogRow = {
  id: string;
  action: string;
  category: string;
  actorId: string | null;
  actorName: string | null;
  actorEmail: string | null;
  adminRoleLabel: string;
  entityType: string | null;
  entityId: string | null;
  summary: string;
  metadata: Record<string, unknown> | null;
  ipAddress: string | null;
  createdAt: string;
};

type AdminOption = { id: string; name: string; email: string; roleLabel: string };

const ACTION_LABELS: Record<string, string> = {
  "admin.user_suspend": "User Suspended",
  "admin.user_unsuspend": "User Unsuspended",
  "admin.user_edit": "User Edited",
  "admin.activity_logs_clear": "Activity Logs Cleared",
  "admin.auto_membership_update": "Auto Membership Updated",
  "admin.membership_gifted": "Membership Gifted",
  "admin.role_create": "Admin Role Created",
  "admin.home_capacity": "Homepage Capacity Changed",
  "admin.role_update": "Admin Role Updated",
  "admin.role_delete": "Admin Role Deleted",
  "admin.access_granted": "Admin Access Granted",
  "admin.access_updated": "Admin Access Updated",
  "admin.access_revoked": "Admin Access Revoked",
};

const ROLE_BADGE_CLASS: Record<string, string> = {
  Superadmin: "bg-[#e22635]/10 text-[#e22635]",
  "Full Access": "bg-primary/10 text-accent",
};
const ROLE_BADGE_FALLBACK = "bg-amber-500/10 text-amber-600";

function formatTime(iso: string) {
  const d = new Date(iso);
  return { relative: d.toLocaleString(), title: d.toISOString() };
}

export default function AdminAdminLogsPanel() {
  const [rows, setRows] = useState<LogRow[]>([]);
  const [admins, setAdmins] = useState<AdminOption[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const [query, setQuery] = useState("");
  const [adminId, setAdminId] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  useEffect(() => {
    fetch("/api/v1/admin/admin-logs/filters")
      .then((r) => r.json().catch(() => null).then((json) => ({ ok: r.ok, json })))
      .then(({ ok, json }) => { if (ok && Array.isArray(json?.data)) setAdmins(json.data); })
      .catch(() => {});
  }, []);

  const buildParams = (withCursor: string | null) => {
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (adminId) params.set("adminId", adminId);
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
    fetch(`/api/v1/admin/admin-logs?${params.toString()}`)
      .then((r) => r.json().catch(() => null).then((json) => ({ ok: r.ok, json })))
      .then(({ ok, json }) => {
        if (!ok || !json?.data) {
          if (reset) setRows([]);
          setLoadError(json?.error?.message ?? "Could not load admin logs.");
          return;
        }
        const data = json.data;
        setRows((prev) => (reset ? data.rows : [...prev, ...data.rows]));
        setCursor(data.nextCursor);
        setHasMore(!!data.nextCursor);
      })
      .catch(() => {
        if (reset) setRows([]);
        setLoadError("Could not load admin logs.");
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
  }, [query, adminId, from, to]);

  const handleExport = () => {
    exportWorkbook(`boxofficezone-admin-logs-${new Date().toISOString().slice(0, 10)}.xlsx`, [
      {
        name: "Admin Logs",
        rows: rows.map((r) => ({
          Time: new Date(r.createdAt).toISOString(),
          Admin: r.actorName ?? "",
          Email: r.actorEmail ?? "",
          Role: r.adminRoleLabel,
          Action: ACTION_LABELS[r.action] ?? r.action,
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
          <h1 className="text-2xl font-black text-slate-900 dark:text-white">Admin Logs</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Every action taken by an admin — who did it, their current role, and what they did.
          </p>
        </div>
        <button
          onClick={handleExport}
          disabled={rows.length === 0}
          className="text-xs font-bold px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60 disabled:opacity-50 disabled:cursor-not-allowed transition-all shrink-0"
        >
          Export XLSX
        </button>
      </div>

      <div className="glass rounded-lg p-4 flex flex-col sm:flex-row flex-wrap gap-3">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by name, email, or summary…"
          className="flex-1 min-w-[200px] bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
        />
        <select
          value={adminId}
          onChange={(e) => setAdminId(e.target.value)}
          className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
        >
          <option value="">All Admins</option>
          {admins.map((a) => (
            <option key={a.id} value={a.id}>{a.name} — {a.roleLabel}</option>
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
        <div className="glass rounded-lg p-8 text-center text-sm text-slate-500">No admin activity found.</div>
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
                  <th className="px-4 py-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Admin</th>
                  <th className="px-4 py-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Role</th>
                  <th className="px-4 py-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Action</th>
                  <th className="px-4 py-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Entity</th>
                  <th className="px-4 py-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Summary</th>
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
                        </td>
                        <td className="px-4 py-3">
                          <span className={`inline-block text-[9px] font-black px-1.5 py-0.5 rounded-full uppercase ${ROLE_BADGE_CLASS[r.adminRoleLabel] ?? ROLE_BADGE_FALLBACK}`}>
                            {r.adminRoleLabel}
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
