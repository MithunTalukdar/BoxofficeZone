"use client";

import { useState } from "react";
import { usePanelRequest } from "@/hooks/usePanelRequest";
import { SkeletonList } from "./Skeleton";

export const DEADLINE_WAIVERS_UPDATED_EVENT = "deadline-waivers-updated";

type WaiverRow = {
  id: string;
  code: string;
  status: string;
  festivalId: string;
  festivalName: string;
  festivalSlug: string;
  organizerName: string | null;
  organizerEmail: string | null;
  appliesTo: string;
  appliesToDeadlineLabel: string | null;
  requestedExtendDays: number | null;
  extendDays: number | null;
  hasDiscountValue: boolean;
  discountSummary: string | null;
  maxUses: number | null;
  currentUses: number;
  expiryDate: string | null;
  createdAt: string;
  adminNote: string | null;
  adminDecisionAt: string | null;
};

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    pending_admin: "bg-amber-500/10 text-amber-500 border-amber-500/25",
    active: "bg-[#1cac78]/10 text-[#1cac78] border-[#1cac78]/25",
    rejected: "bg-red-500/10 text-red-500 border-red-500/25",
    paused: "bg-slate-500/10 text-slate-400 border-slate-500/25",
  };
  const labels: Record<string, string> = { pending_admin: "Pending Review", active: "Approved", rejected: "Rejected", paused: "Paused" };
  return (
    <span className={`text-[10px] font-black px-2 py-0.5 rounded-full border ${styles[status] ?? styles.paused}`}>
      {labels[status] ?? status}
    </span>
  );
}

function ReviewRow({ row, onDecided }: { row: WaiverRow; onDecided: () => void }) {
  const [expanded, setExpanded] = useState(false);
  const [extendDays, setExtendDays] = useState(String(row.requestedExtendDays ?? ""));
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const canReview = row.status === "pending_admin";

  const decide = async (decision: "approve" | "reject") => {
    setSubmitting(true);
    setError("");
    try {
      const body: { decision: string; note?: string; extendDays?: number } = { decision, note: note || undefined };
      if (decision === "approve") {
        const n = Number(extendDays);
        if (!Number.isFinite(n) || n <= 0) {
          setError("Enter how many days to extend (1 or more).");
          setSubmitting(false);
          return;
        }
        body.extendDays = n;
      }
      const res = await fetch(`/api/v1/admin/discount-codes/deadline-waivers/${row.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (res.ok) {
        onDecided();
        if (typeof window !== "undefined") window.dispatchEvent(new Event(DEADLINE_WAIVERS_UPDATED_EVENT));
      } else {
        const json = await res.json().catch(() => null);
        setError(json?.error?.message ?? "Something went wrong.");
      }
    } catch {
      setError("Something went wrong.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="rounded-xl border border-slate-100 dark:border-slate-800/80 px-4 py-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="text-sm font-bold text-slate-800 dark:text-white font-mono">{row.code}</p>
            <StatusBadge status={row.status} />
            {row.hasDiscountValue && (
              <span className="text-[9px] font-black px-1.5 py-0.5 rounded-full bg-primary/10 text-accent">
                Also {row.discountSummary} off
              </span>
            )}
          </div>
          <p className="text-[11px] text-slate-400 mt-0.5">
            <a href={`/festivals/${row.festivalSlug}`} target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">
              {row.festivalName} ↗
            </a>
            {" · "}Organizer: <strong className="text-slate-600 dark:text-slate-300">{row.organizerName ?? "—"}</strong>
            {" · "}Requested {formatDateTime(row.createdAt)}
          </p>
        </div>
        <div className="text-right shrink-0">
          <p className="text-sm font-black text-slate-800 dark:text-white">
            {row.status === "pending_admin" ? `${row.requestedExtendDays} days requested` : row.extendDays ? `${row.extendDays} days` : "—"}
          </p>
          <p className="text-[10px] text-slate-400">{row.appliesToDeadlineLabel ?? "—"}</p>
        </div>
      </div>

      {row.adminNote && (
        <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400 italic">Admin note: &ldquo;{row.adminNote}&rdquo;</p>
      )}

      {canReview && (
        <div className="mt-3">
          {!expanded ? (
            <button onClick={() => setExpanded(true)} className="text-xs font-bold text-accent hover:underline">
              Review
            </button>
          ) : (
            <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800/60">
              <div className="flex items-end gap-3 flex-wrap">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1 uppercase tracking-wide">
                    Days to Extend <span className="normal-case font-medium text-slate-400">(organizer asked for {row.requestedExtendDays})</span>
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={extendDays}
                    onChange={(e) => setExtendDays(e.target.value)}
                    className="w-32 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1.5 text-xs text-slate-800 dark:text-white"
                  />
                </div>
                <div className="flex-1 min-w-[180px]">
                  <label className="block text-[10px] font-bold text-slate-500 mb-1 uppercase tracking-wide">Note (shown to organizer)</label>
                  <input
                    type="text"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1.5 text-xs text-slate-800 dark:text-white"
                  />
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => decide("approve")}
                  disabled={submitting}
                  className="text-xs font-bold px-3 py-1.5 rounded-lg bg-[#1cac78] text-white hover:bg-[#179163] disabled:opacity-50"
                >
                  Approve
                </button>
                <button
                  onClick={() => decide("reject")}
                  disabled={submitting}
                  className="text-xs font-bold px-3 py-1.5 rounded-lg text-red-500 border border-red-500/30 hover:bg-red-500/10 disabled:opacity-50"
                >
                  Reject
                </button>
                <button onClick={() => setExpanded(false)} className="text-xs font-bold text-slate-400 hover:text-slate-600">
                  Cancel
                </button>
              </div>
              {error && <p className="text-xs text-red-500">{error}</p>}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function AdminDeadlineWaiversPanel() {
  const [rows, setRows] = useState<WaiverRow[]>([]);
  const [loadError, setLoadError] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("pending_admin");

  const { loading, failed, reload: load } = usePanelRequest(statusFilter, async signal => {
    const params = new URLSearchParams();
    if (statusFilter) params.set("status", statusFilter);
    const res = await fetch(`/api/v1/admin/discount-codes/deadline-waivers?${params.toString()}`, { signal });
    const j = await res.json().catch(() => null);
    if (signal.aborted) return;
    if (!res.ok || !j?.data) {
      setLoadError(j?.error?.message ?? "Could not load deadline waiver requests.");
      throw new Error("Deadline waivers load failed");
    }
    setLoadError("");
    setRows(j.data as WaiverRow[]);
  }, () => setRows([]));


  const STATUS_TABS = [
    { key: "pending_admin", label: "Pending" },
    { key: "active", label: "Approved" },
    { key: "rejected", label: "Rejected" },
    { key: "", label: "All" },
  ];

  return (
    <div className="space-y-6">
      <div className="glass rounded-lg p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="font-serif text-xl font-bold text-slate-900 dark:text-white">Deadline Waivers</h2>
            <p className="text-sm text-slate-400 mt-0.5">
              An organizer&rsquo;s deadline-waiver code lets a creator submit past the closed deadline — review the requested extension before it becomes usable.
            </p>
          </div>
          <div className="flex items-center gap-1.5 flex-wrap">
            {STATUS_TABS.map((t) => (
              <button
                key={t.key}
                onClick={() => setStatusFilter(t.key)}
                className={`text-xs font-bold px-3 py-1.5 rounded-lg border transition-colors ${statusFilter === t.key ? "bg-primary border-primary text-white" : "border-slate-200 dark:border-slate-700 text-slate-500 hover:border-primary/50"}`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <SkeletonList rows={4} />
        ) : failed ? (
          <div className="p-4 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 flex items-center justify-between gap-3">
            <p className="text-xs text-red-600 dark:text-red-400">{loadError || "Could not load deadline waiver requests."}</p>
            <button type="button" onClick={load} className="px-3 py-1.5 rounded-lg text-xs font-bold border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300">Retry</button>
          </div>
        ) : rows.length === 0 ? (
          <p className="text-sm text-slate-400 text-center py-10">No deadline waiver requests here.</p>
        ) : (
          <div className="space-y-3">
            {rows.map((row) => (
              <ReviewRow key={row.id} row={row} onDecided={load} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
