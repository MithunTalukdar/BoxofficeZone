"use client";

import { panelJson, usePanelRequest } from "@/hooks/usePanelRequest";

import { useState } from "react";
import { SkeletonCard } from "../Skeleton";
import { toCsv, downloadCsv } from "@/lib/csv";

type RefundRequestEntry = { id: string; entityType: string; label: string; party: string; context: string | null; method: string | null };

type RefundData = {
  summary: { refundedOrders: number; refundedAmount: number; totalOrders: number; refundRate: number };
  pendingRequests: (RefundRequestEntry & { requestedAt: string | null; estimatedRefund: number })[];
  history: (RefundRequestEntry & { amount: number; date: string | null })[];
};

type ApprovalData = {
  festivals: { pendingCount: number; oldestPendingDays: number; queue: { id: string; name: string; organizerName: string; pendingDays: number }[] };
  creatorVerifications: { pendingCount: number; avgTurnaroundHours: number | null };
  organizerVerifications: { pendingCount: number; avgTurnaroundHours: number | null };
};

function money(n: number) {
  return n.toLocaleString(undefined, { style: "currency", currency: "USD", maximumFractionDigits: 2 });
}

function hours(n: number | null) {
  if (n === null) return "No data yet";
  if (n < 24) return `${n.toFixed(1)}h avg`;
  return `${(n / 24).toFixed(1)}d avg`;
}

function StatCard({ label, value, color }: { label: string; value: string | number; color?: string }) {
  return (
    <div className="glass rounded-lg p-4">
      <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5">{label}</p>
      <p className="text-lg font-black" style={{ color: color ?? undefined }}>{value}</p>
    </div>
  );
}

const DAY_MS = 24 * 60 * 60 * 1000;

export default function RefundsApprovalsTab() {
  const [from, setFrom] = useState(() => new Date(Date.now() - 90 * DAY_MS).toISOString().slice(0, 10));
  const [to, setTo] = useState(() => new Date().toISOString().slice(0, 10));

  const [refunds, setRefunds] = useState<RefundData | null>(null);
  const [approvals, setApprovals] = useState<ApprovalData | null>(null);

  const { loading } = usePanelRequest(JSON.stringify([from, to]), async signal => {
    const params = new URLSearchParams({ from: new Date(from).toISOString(), to: new Date(to).toISOString() });
    const [ref, appr] = await Promise.all([
      panelJson(`/api/v1/admin/analytics/refunds?${params.toString()}`, signal),
      panelJson(`/api/v1/admin/analytics/approvals?${params.toString()}`, signal),
    ]);
    if (signal.aborted) return; setRefunds(ref.data ?? null); setApprovals(appr.data ?? null);
  }, () => { setRefunds(null); setApprovals(null); });

  const exportRefundHistory = () => {
    if (!refunds || refunds.history.length === 0) return;
    downloadCsv(
      `boxofficezone-refunds-${new Date().toISOString().slice(0, 10)}.csv`,
      toCsv(refunds.history, [
        { header: "Type", value: r => r.label },
        { header: "Party", value: r => r.party },
        { header: "Festival / Plan", value: r => r.context ?? "" },
        { header: "Amount", value: r => r.amount.toFixed(2) },
        { header: "Method", value: r => r.method ?? "" },
        { header: "Date", value: r => r.date ?? "" },
      ])
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end gap-3">
        <label className="text-xs font-bold text-slate-500 flex flex-col gap-1">
          From
          <input type="date" value={from} onChange={e => setFrom(e.target.value)} className="text-xs px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900" />
        </label>
        <label className="text-xs font-bold text-slate-500 flex flex-col gap-1">
          To
          <input type="date" value={to} onChange={e => setTo(e.target.value)} className="text-xs px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900" />
        </label>
        <button
          onClick={exportRefundHistory}
          disabled={!refunds || refunds.history.length === 0}
          className="ml-auto text-xs font-bold px-3 py-2 rounded-lg bg-primary text-white hover:bg-[#0166b3] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          Download Refund History CSV
        </button>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => <SkeletonCard key={i} />)}
        </div>
      ) : !refunds || !approvals ? (
        <div className="glass rounded-lg p-8 text-center">
          <p className="text-sm text-slate-500">Couldn&apos;t load refunds/approvals analytics.</p>
        </div>
      ) : (
        <>
          <div className="space-y-3">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Refunds</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <StatCard label="Refunded Orders" value={refunds.summary.refundedOrders} color="#e22635" />
              <StatCard label="Refunded Amount" value={money(refunds.summary.refundedAmount)} color="#e22635" />
              <StatCard label="Refund Rate" value={`${refunds.summary.refundRate.toFixed(1)}%`} />
              <StatCard label="Pending Refund Requests" value={refunds.pendingRequests.length} color="#f59e0b" />
            </div>
          </div>

          <div className="glass rounded-lg p-6">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Refund History</p>
            {refunds.history.length === 0 ? (
              <p className="text-sm text-slate-500 py-2">No refunds in this range.</p>
            ) : (
              <div className="space-y-2 max-h-80 overflow-y-auto">
                {refunds.history.map(r => (
                  <div key={r.id} className="flex items-center justify-between gap-3 py-2 border-b border-slate-100 dark:border-slate-800/60 last:border-0">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-700 dark:text-slate-200 truncate">{r.party}{r.context ? <> · <span className="text-slate-400 font-normal">{r.context}</span></> : null}</p>
                      <p className="text-[10px] text-slate-400">{r.label}{r.method ? ` · ${r.method}` : ""}</p>
                    </div>
                    <span className="text-sm font-black text-[#e22635] shrink-0">{money(r.amount)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-3">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Approvals</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              <StatCard label="Pending Festival Approvals" value={approvals.festivals.pendingCount} color="#f59e0b" />
              <StatCard label="Oldest Pending (days)" value={approvals.festivals.oldestPendingDays} color={approvals.festivals.oldestPendingDays > 7 ? "#e22635" : undefined} />
              <StatCard label="Pending Verifications" value={approvals.creatorVerifications.pendingCount + approvals.organizerVerifications.pendingCount} color="#f59e0b" />
              <StatCard label="Creator Verification Turnaround" value={hours(approvals.creatorVerifications.avgTurnaroundHours)} />
              <StatCard label="Organizer Verification Turnaround" value={hours(approvals.organizerVerifications.avgTurnaroundHours)} />
            </div>
          </div>

          {approvals.festivals.queue.length > 0 && (
            <div className="glass rounded-lg p-6">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Pending Festival Approval Queue</p>
              <div className="space-y-2">
                {approvals.festivals.queue.map(f => (
                  <div key={f.id} className="flex items-center justify-between gap-3 py-2 border-b border-slate-100 dark:border-slate-800/60 last:border-0">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-700 dark:text-slate-200 truncate">{f.name}</p>
                      <p className="text-[10px] text-slate-400">by {f.organizerName}</p>
                    </div>
                    <span className={`text-xs font-black shrink-0 ${f.pendingDays > 7 ? "text-[#e22635]" : "text-slate-500"}`}>{f.pendingDays}d pending</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
