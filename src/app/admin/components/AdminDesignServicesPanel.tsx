"use client";

import { useEffect, useState } from "react";
import { SkeletonList } from "./Skeleton";

type RequestRow = {
  id: string;
  serviceId: string;
  serviceTitle: string;
  designName: string | null;
  description: string;
  referenceImage: string | null;
  references: { id: string }[];
  requesterRole: "creator" | "organizer" | string;
  status: string;
  createdAt: string;
  requester: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    image: string | null;
    creatorProfile: { username: string } | null;
    organizerProfile: { orgName: string | null } | null;
  };
};

const STATUS_OPTIONS = ["New", "Contacted", "In Progress", "Completed", "Closed"] as const;
const ROLE_TABS = [
  { id: "" as const, label: "All" },
  { id: "organizer" as const, label: "Organizer" },
  { id: "creator" as const, label: "Creator" },
];

const STATUS_COLOR: Record<string, string> = {
  New: "bg-primary/10 text-accent",
  Contacted: "bg-amber-400/10 text-amber-600 dark:text-amber-400",
  "In Progress": "bg-violet-400/10 text-violet-600 dark:text-violet-400",
  Completed: "bg-[#1cac78]/10 text-[#1cac78]",
  Closed: "bg-slate-400/10 text-slate-500",
};

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function RequestCard({
  row,
  busy,
  onStatusChange,
}: {
  row: RequestRow;
  busy: boolean;
  onStatusChange: (status: typeof STATUS_OPTIONS[number]) => void;
}) {
  const orgName = row.requester.organizerProfile?.orgName;
  const username = row.requester.creatorProfile?.username;

  return (
    <div className="glass rounded-xl p-5 space-y-3">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-3 min-w-0">
          {row.requester.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={row.requester.image} alt="" className="w-10 h-10 rounded-full object-cover shrink-0 border border-slate-100 dark:border-slate-800" />
          ) : (
            <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-[11px] font-black text-slate-400 shrink-0">
              {row.requester.name?.[0]?.toUpperCase() ?? "?"}
            </div>
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <p className="font-bold text-sm text-slate-800 dark:text-white truncate">{row.requester.name}</p>
              <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full shrink-0 ${row.requesterRole === "organizer" ? "bg-amber-400/10 text-amber-600 dark:text-amber-400" : "bg-blue-400/10 text-blue-600 dark:text-blue-400"}`}>
                {row.requesterRole}
              </span>
            </div>
            <p className="text-xs text-slate-400 truncate">{row.requester.email}</p>
            {(orgName || username) && (
              <p className="text-[11px] text-slate-400 truncate">{orgName ?? `@${username}`}</p>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className={`text-[10px] font-black uppercase tracking-wide px-2.5 py-1 rounded-full ${STATUS_COLOR[row.status] ?? "bg-slate-400/10 text-slate-500"}`}>
            {row.status}
          </span>
          <span className="text-[11px] text-slate-400">Submitted {formatDate(row.createdAt)}</span>
        </div>
      </div>

      <p className="text-xs text-slate-500 dark:text-slate-400">
        {row.serviceTitle}{row.designName ? ` — ${row.designName}` : ""}
      </p>

      {row.references?.length > 0 && (
        <div className="flex flex-wrap gap-3">
          {row.references.map(({ id }, i) => {
            const src = "/api/v1/admin/design-services/references/" + id;
            return (
              <a key={id} href={src} target="_blank" rel="noopener noreferrer" className="rounded-xl overflow-hidden border border-slate-400/50">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} loading="lazy" alt={"Reference image " + (i + 1)} className="size-24 object-contain" />
              </a>
            );
          })}
        </div>
      )}
      <div className="flex flex-col sm:flex-row gap-4">
        {row.referenceImage && (
          <div className="w-full sm:w-32 h-32 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 shrink-0 overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={row.referenceImage} alt="Reference" className="w-full h-full object-contain" />
          </div>
        )}
        <div className="space-y-1.5 min-w-0 flex-1">
          <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap">{row.description}</p>
          {row.requester.phone && <p className="text-xs text-slate-400">Phone: {row.requester.phone}</p>}
        </div>
      </div>

      <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center gap-2">
        <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wide">Update status</span>
        <select
          value={row.status}
          disabled={busy}
          onChange={(e) => onStatusChange(e.target.value as typeof STATUS_OPTIONS[number])}
          className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-md px-2.5 py-1.5 text-xs font-bold disabled:opacity-50"
        >
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
      </div>
    </div>
  );
}

export default function AdminDesignServicesPanel() {
  const [requests, setRequests] = useState<RequestRow[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"" | typeof STATUS_OPTIONS[number]>("");
  const [roleTab, setRoleTab] = useState<"" | "creator" | "organizer">("");
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    setLoadError("");
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (statusFilter) params.set("status", statusFilter);
    if (roleTab) params.set("role", roleTab);
    fetch(`/api/v1/admin/design-services?${params.toString()}`)
      .then((r) => r.json().catch(() => null).then((json) => ({ ok: r.ok, json })))
      .then(({ ok, json }) => {
        if (!ok || !json?.data) {
          setRequests(null);
          setLoadError(json?.error?.message ?? "Could not load design service requests.");
          return;
        }
        setRequests(json.data.requests ?? []);
      })
      .catch(() => {
        setRequests(null);
        setLoadError("Could not load design service requests.");
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, statusFilter, roleTab]);

  const patchStatus = async (requestId: string, status: typeof STATUS_OPTIONS[number]) => {
    setError("");
    setBusyId(requestId);
    try {
      const res = await fetch("/api/v1/admin/design-services", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requestId, status }),
      });
      if (!res.ok) throw new Error();
      setRequests((prev) => prev?.map((r) => (r.id === requestId ? { ...r, status } : r)) ?? prev);
    } catch {
      setError("Could not update the request. Refresh and try again.");
      load();
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      {error && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{error}</p>}
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">Design Requests</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          &quot;Get a Quote&quot; and custom brief requests from organizer and creator dashboards.
        </p>
      </div>

      {requests && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="glass rounded-lg p-4">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5">Total Requests</p>
            <p className="text-xl font-black text-slate-800 dark:text-white">{requests.length}</p>
          </div>
          <div className="glass rounded-lg p-4">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5">New</p>
            <p className="text-xl font-black text-accent">{requests.filter((r) => r.status === "New").length}</p>
          </div>
          <div className="glass rounded-lg p-4">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5">In Progress</p>
            <p className="text-xl font-black text-violet-500">{requests.filter((r) => r.status === "In Progress").length}</p>
          </div>
          <div className="glass rounded-lg p-4">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5">Completed</p>
            <p className="text-xl font-black text-[#1cac78]">{requests.filter((r) => r.status === "Completed").length}</p>
          </div>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden shrink-0">
          {ROLE_TABS.map((t, i) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setRoleTab(t.id)}
              className={`px-4 py-2.5 text-sm font-bold transition-all whitespace-nowrap ${i > 0 ? "border-l border-slate-200 dark:border-slate-700" : ""} ${roleTab === t.id
                ? "bg-primary text-white"
                : "bg-white dark:bg-slate-900 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800"}`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="flex flex-col sm:flex-row gap-3 flex-1">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name, email, service, or description…"
            className="flex-1 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as "" | typeof STATUS_OPTIONS[number])}
            className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
          >
            <option value="">All Statuses</option>
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <div className="glass rounded-lg p-6"><SkeletonList rows={4} /></div>
      ) : loadError ? (
        <div className="p-4 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 flex items-center justify-between gap-3">
          <p className="text-xs text-red-600 dark:text-red-400">{loadError}</p>
          <button type="button" onClick={load} className="px-3 py-1.5 rounded-lg text-xs font-bold border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300">Retry</button>
        </div>
      ) : !requests || requests.length === 0 ? (
        <div className="glass rounded-lg p-8 text-center text-sm text-slate-500">No design service requests found.</div>
      ) : (
        <div className="space-y-3">
          {requests.map((r) => (
            <RequestCard key={r.id} row={r} busy={busyId === r.id} onStatusChange={(status) => patchStatus(r.id, status)} />
          ))}
        </div>
      )}
    </div>
  );
}
