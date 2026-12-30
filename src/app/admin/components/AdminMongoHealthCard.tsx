"use client";

import { useEffect, useState } from "react";
import { Database, RefreshCw } from "lucide-react";

type HealthResponse = {
  activeDriver: string;
  configured: boolean;
  databaseName?: string | null;
  overview?: { users?: number; festivals?: number; ticketTypes?: number } | null;
  reconciliation?: { status?: string } | null;
};

export default function AdminMongoHealthCard() {
  const [data, setData] = useState<HealthResponse | null>(null);
  const [hidden, setHidden] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let active = true;
    const t = setTimeout(() => {
      setLoadError("");
      fetch("/api/v1/admin/mongodb/health")
        .then(async (res) => {
          if (res.status === 403) {
            if (active) setHidden(true);
            return;
          }
          const json = await res.json().catch(() => null);
          if (!res.ok) throw new Error(json?.error?.message || "Database status check failed.");
          if (active) setData(json?.data ?? json ?? null);
        })
        .catch((err) => {
          if (active) setLoadError(err instanceof Error ? err.message : "Database status check failed.");
        });
    }, 0);
    return () => {
      active = false;
      clearTimeout(t);
    };
  }, [tick]);

  if (hidden) return null;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Database className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
          <h3 className="text-sm font-black text-slate-900 dark:text-white">Database &amp; MongoDB Cutover Health</h3>
        </div>
        <button
          type="button"
          onClick={() => setTick((n) => n + 1)}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-bold hover:border-indigo-400 dark:border-slate-700"
        >
          <RefreshCw className="h-3 w-3" /> Refresh
        </button>
      </div>
      {loadError ? (
        <p className="mt-2 text-xs font-semibold text-red-600 dark:text-red-400">{loadError}</p>
      ) : !data ? (
        <p className="mt-2 text-xs text-slate-500">Checking runtime database status...</p>
      ) : (
        <div className="mt-3 grid grid-cols-1 gap-3 text-xs sm:grid-cols-3">
          <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
            <span className="block text-slate-500">Active Driver</span>
            <strong className="uppercase">{data.activeDriver}</strong>
          </div>
          <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
            <span className="block text-slate-500">MongoDB Atlas Configured</span>
            <strong>{data.configured ? "Yes" : "No (awaiting rotated MONGODB_URI)"}</strong>
          </div>
          <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
            <span className="block text-slate-500">Cutover Parity Status</span>
            <strong>{data.configured ? data.reconciliation?.status ?? "Ready for Phase 6" : "Phase 0–5 Core Ready"}</strong>
          </div>
        </div>
      )}
    </div>
  );
}
