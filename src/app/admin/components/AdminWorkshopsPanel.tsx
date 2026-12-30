"use client";

import { useEffect, useState } from "react";
import { RefreshCw, ShieldCheck } from "lucide-react";
import {
  WORKSHOP_ADMIN_TRANSITIONS,
  WORKSHOP_STATUS_LABELS,
  type WorkshopStatus,
} from "@/lib/workshops/constants";

type AdminWorkshop = {
  id: string;
  slug: string;
  title: string;
  category: string;
  formatType: string;
  mode: string;
  targetAudience: string;
  status: WorkshopStatus;
  paidCommissionPct: number;
  adminNote: string | null;
  provider: { displayName: string; contactEmail: string; verificationStatus: string };
  counts: { bookings: number; attendees: number; certificates: number };
};

type AdminProvider = {
  id: string;
  displayName: string;
  providerType: string;
  contactEmail: string;
  payoutMethod: string;
  verificationStatus: string;
  _count: { workshops: number };
};

export default function AdminWorkshopsPanel() {
  const [workshops, setWorkshops] = useState<AdminWorkshop[]>([]);
  const [providers, setProviders] = useState<AdminProvider[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");

  const load = async () => {
    setLoading(true);
    setLoadError("");
    try {
      const res = await fetch("/api/v1/admin/workshops");
      const json = await res.json().catch(() => null);
      if (!res.ok) throw new Error(json?.error?.message || "Failed to load workshops queue.");
      setWorkshops(json.data.workshops ?? []);
      setProviders(json.data.providers ?? []);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Failed to load workshops queue.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(() => void load(), 0);
    return () => clearTimeout(t);
  }, []);

  const act = async (payload: Record<string, unknown>) => {
    setActionError("");
    try {
      const res = await fetch("/api/v1/admin/workshops", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) throw new Error(json?.error?.message || "Action failed.");
      await load();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Action failed.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white">Workshops &amp; Providers</h1>
          <p className="text-sm text-slate-500">Verify service providers, approve/suspend workshops, and manage settlements.</p>
        </div>
        <button type="button" onClick={() => void load()} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold dark:border-slate-700">
          <RefreshCw className="h-3.5 w-3.5" /> Refresh
        </button>
      </div>

      {loadError && (
        <div role="alert" className="flex items-center justify-between rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
          <span>{loadError}</span>
          <button type="button" onClick={() => void load()} className="font-bold underline">Retry</button>
        </div>
      )}
      {actionError && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700">{actionError}</p>}

      {loading ? (
        <div className="h-40 animate-pulse rounded-2xl bg-slate-100 dark:bg-slate-800/50" />
      ) : (
        <>
          <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-base font-black flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-emerald-600" /> Provider Verifications ({providers.length})</h2>
            {providers.length === 0 ? (
              <p className="text-xs text-slate-500">No workshop providers registered yet.</p>
            ) : (
              <div className="space-y-2">
                {providers.map((p) => (
                  <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 p-3 text-xs dark:border-slate-800">
                    <div>
                      <strong>{p.displayName}</strong> ({p.providerType}) · {p.contactEmail} · Payout: {p.payoutMethod} · Status: <span className="font-bold uppercase">{p.verificationStatus}</span>
                    </div>
                    <div className="flex gap-2">
                      <button type="button" onClick={() => void act({ kind: "provider_verification", providerId: p.id, verificationStatus: "verified" })} className="rounded-lg bg-emerald-600 px-3 py-1 font-bold text-white">Verify</button>
                      <button type="button" onClick={() => void act({ kind: "provider_verification", providerId: p.id, verificationStatus: "rejected" })} className="rounded-lg bg-amber-600 px-3 py-1 font-bold text-white">Reject</button>
                      <button type="button" onClick={() => void act({ kind: "provider_verification", providerId: p.id, verificationStatus: "suspended" })} className="rounded-lg bg-red-600 px-3 py-1 font-bold text-white">Suspend</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-base font-black">Workshop Listings ({workshops.length})</h2>
            {workshops.length === 0 ? (
              <p className="text-xs text-slate-500">No workshops submitted yet.</p>
            ) : (
              <div className="space-y-3">
                {workshops.map((w) => {
                  const nextStates = WORKSHOP_ADMIN_TRANSITIONS[w.status] ?? [];
                  return (
                    <div key={w.id} className="rounded-xl border border-slate-100 p-4 space-y-2 text-xs dark:border-slate-800">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-bold uppercase text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
                            {WORKSHOP_STATUS_LABELS[w.status] ?? w.status}
                          </span>
                          <strong className="ml-2 text-sm">{w.title}</strong>
                          <p className="text-slate-500 mt-0.5">{w.provider.displayName} · {w.category} · {w.formatType} · Commission: {w.paidCommissionPct}% · Bookings: {w.counts.bookings}</p>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {nextStates.map((ns) => (
                            <button key={ns} type="button" onClick={() => void act({ kind: "workshop_status", workshopId: w.id, nextStatus: ns })} className="rounded-lg border border-slate-200 px-2.5 py-1 font-bold hover:border-indigo-500 dark:border-slate-700">
                              → {WORKSHOP_STATUS_LABELS[ns]}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
