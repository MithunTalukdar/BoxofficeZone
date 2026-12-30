"use client";

import { useEffect, useState } from "react";
import { SkeletonList } from "./Skeleton";
import { formatMoney } from "@/lib/currency";

type RefundRequestRow = {
  id: string;
  entityType: string;
  entityId: string;
  status: string;
  reason: string | null;
  requestedByRole: string;
  requestedAmount: string;
  requestedAmountRaw: number;
  approvedAmount: string | null;
  currency: string;
  gateway: string | null;
  createdAt: string;
  organizerDecisionAt: string | null;
  adminDecisionAt: string | null;
  refundedAt: string | null;
  failureReason: string | null;
  organizerName: string | null;
  organizerWalletDebt: number | null;
  organizerAvailableBalance: number | null;
  organizerPendingBalance: number | null;
  festivalId: string | null;
  festivalName: string | null;
  festivalSlug: string | null;
  requesterName: string | null;
  requesterEmail: string | null;
  summary: string | null;
  protected: boolean | null;
  purchasedAt: string | null;
  fullAmount: number | null;
};

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });
}

const STATUS_FILTERS = [
  { id: "pending_admin", label: "Pending My Review" },
  { id: "refunded", label: "Refunded" },
  { id: "rejected_by_admin", label: "Rejected" },
  { id: "failed", label: "Failed" },
  { id: "", label: "All" },
] as const;

const ENTITY_FILTERS = [
  { id: "", label: "All" },
  { id: "TicketOrder", label: "Tickets" },
  { id: "Submission", label: "Submissions" },
  { id: "MembershipSubscription", label: "Memberships" },
  { id: "MarketingBooking", label: "Marketing" },
  { id: "Donation", label: "Donations" },
] as const;

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    pending_organizer: "bg-amber-500/10 text-amber-500",
    pending_admin: "bg-primary/10 text-accent",
    rejected_by_organizer: "bg-slate-200/60 dark:bg-slate-800 text-slate-400",
    rejected_by_admin: "bg-slate-200/60 dark:bg-slate-800 text-slate-400",
    refunded: "bg-[#1cac78]/10 text-[#1cac78]",
    failed: "bg-[#e22635]/10 text-[#e22635]",
  };
  const label: Record<string, string> = {
    pending_organizer: "Awaiting Organizer",
    pending_admin: "Pending My Review",
    rejected_by_organizer: "Rejected by Organizer",
    rejected_by_admin: "Rejected by Admin",
    refunded: "Refunded",
    failed: "Failed",
  };
  return <span className={`text-[9px] font-black px-2 py-0.5 rounded-full whitespace-nowrap ${map[status] ?? "bg-slate-200/60 text-slate-400"}`}>{label[status] ?? status}</span>;
}

function ReviewRow({ row, onDecided }: { row: RefundRequestRow; onDecided: () => void }) {
  const [expanded, setExpanded] = useState(false);
  const [note, setNote] = useState("");
  const [amount, setAmount] = useState(String(row.requestedAmountRaw));
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  // Memberships keep their own dedicated approval flow (refundMode: standard
  // vs full — a choice that doesn't map onto a plain approvedAmount field)
  // on the existing Memberships panel. This row still shows up here for
  // visibility, but review happens there so there's exactly one place that
  // can act on a given request.
  const reviewsElsewhere = row.entityType === "MembershipSubscription";
  // "failed" is included so a request whose gateway call previously errored
  // can be retried through this same row — safe even if the gateway had
  // actually processed it despite the error, since the retry reuses the
  // same idempotency key and gets the already-processed result back
  // instead of a second charge (see claimRefundRequest).
  const canReview = (row.status === "pending_admin" || row.status === "failed") && !reviewsElsewhere;
  const isRetry = row.status === "failed";

  const decide = async (decision: "approve" | "reject") => {
    setSubmitting(true);
    setError("");
    try {
      const body: { decision: string; note?: string; approvedAmount?: number } = { decision, note: note || undefined };
      if (decision === "approve") {
        const n = Number(amount);
        if (!Number.isFinite(n) || n < 0) {
          setError("Enter a valid refund amount (0 or more).");
          setSubmitting(false);
          return;
        }
        if (row.fullAmount !== null && n > row.fullAmount) {
          setError(`Approved amount can't exceed the paid amount (${formatMoney(row.fullAmount, row.currency)}).`);
          setSubmitting(false);
          return;
        }
        body.approvedAmount = n;
      }
      const res = await fetch(`/api/v1/admin/refund-requests/${row.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (res.ok) {
        onDecided();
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
            <p className="text-sm font-bold text-slate-800 dark:text-white truncate">{row.requesterName ?? row.entityId}</p>
            <StatusBadge status={row.status} />
            {row.protected && (
              <span className="text-[9px] font-black px-1.5 py-0.5 rounded-full bg-[#1cac78]/10 text-[#1cac78]">Protected</span>
            )}
            {row.requestedByRole === "organizer" && (
              <span className="text-[9px] font-black px-1.5 py-0.5 rounded-full bg-primary/10 text-accent">From Organizer</span>
            )}
          </div>
          <p className="text-[11px] text-slate-400 mt-0.5">
            {row.entityType} · {row.summary ?? row.entityId}
            {row.festivalName && (
              <>
                {" · "}
                {row.festivalSlug ? (
                  <a href={`/festivals/${row.festivalSlug}`} target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">
                    {row.festivalName} ↗
                  </a>
                ) : (
                  row.festivalName
                )}
              </>
            )}
            {row.purchasedAt && <> · Purchased {formatDateTime(row.purchasedAt)}</>}
          </p>
          {row.reason && <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 italic">&ldquo;{row.reason}&rdquo;</p>}
        </div>
        <div className="text-right shrink-0">
          <p className="text-sm font-black text-slate-800 dark:text-white">
            {row.status !== "pending_admin" && row.approvedAmount !== null ? row.approvedAmount : row.requestedAmount}
          </p>
          <p className="text-[10px] text-slate-400">
            {row.status !== "pending_admin" && row.approvedAmount !== null && row.approvedAmount !== row.requestedAmount
              ? `${row.gateway ?? "—"} · requested ${row.requestedAmount}`
              : row.gateway ?? "—"}
          </p>
        </div>
      </div>

      {(row.organizerName || row.failureReason) && (
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-400">
          {row.organizerName && (
            <span>
              Organizer: <strong className="text-slate-600 dark:text-slate-300">{row.organizerName}</strong>
              {row.organizerWalletDebt !== null && (
                <> · Wallet: <strong className={row.organizerWalletDebt > 0 ? "text-amber-500" : "text-[#1cac78]"}>{formatMoney(row.organizerWalletDebt, "USD")}</strong></>
              )}
              {row.organizerAvailableBalance !== null && row.organizerPendingBalance !== null && (() => {
                // What the organizer could actually be clawed back for —
                // available (already net of wallet debt) plus what's still
                // pending payout — so "Wallet: $0.00" alone doesn't read as
                // "this organizer has nothing" when they have real earnings
                // a wallet-refund clawback would draw against.
                const total = row.organizerAvailableBalance! + row.organizerPendingBalance!;
                const covers = total >= row.requestedAmountRaw;
                return (
                  <>
                    {" "}· Earnings: <strong className={covers ? "text-[#1cac78]" : "text-amber-500"}>{formatMoney(total, "USD")}</strong>
                    <span className="text-slate-400"> ({formatMoney(row.organizerAvailableBalance!, "USD")} available + {formatMoney(row.organizerPendingBalance!, "USD")} pending)</span>
                  </>
                );
              })()}
            </span>
          )}
          {row.failureReason && <span className="text-[#e22635]">Failed: {row.failureReason}</span>}
        </div>
      )}

      {row.status === "pending_admin" && reviewsElsewhere && (
        <p className="mt-3 text-[11px] text-slate-400">Review this on the <strong>Memberships</strong> panel.</p>
      )}

      {canReview && (
        <div className="mt-3">
          {!expanded ? (
            <button onClick={() => setExpanded(true)} className="text-xs font-bold text-accent hover:underline">
              {isRetry ? "Retry" : "Review"}
            </button>
          ) : (
            <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800/60">
              {row.fullAmount !== null && row.fullAmount > 0 && (
                <>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide mr-1">Quick set:</span>
                    <button
                      type="button"
                      onClick={() => setAmount(String(row.fullAmount))}
                      className={`text-[10px] font-bold px-2.5 py-1 rounded-full border transition-colors ${Number(amount) === row.fullAmount ? "bg-[#1cac78] border-[#1cac78] text-white" : "border-slate-200 dark:border-slate-700 text-slate-500 hover:border-[#1cac78]/50"}`}
                    >
                      Full — 100% ({formatMoney(row.fullAmount, row.currency)})
                    </button>
                    <button
                      type="button"
                      onClick={() => setAmount(String(row.requestedAmountRaw))}
                      className={`text-[10px] font-bold px-2.5 py-1 rounded-full border transition-colors ${Number(amount) === row.requestedAmountRaw ? "bg-primary border-primary text-white" : "border-slate-200 dark:border-slate-700 text-slate-500 hover:border-primary/50"}`}
                    >
                      Policy Cutoff — {Math.round((row.requestedAmountRaw / row.fullAmount) * 100)}% ({row.requestedAmount})
                    </button>
                    <button
                      type="button"
                      onClick={() => setAmount("0")}
                      className={`text-[10px] font-bold px-2.5 py-1 rounded-full border transition-colors ${Number(amount) === 0 ? "bg-[#e22635] border-[#e22635] text-white" : "border-slate-200 dark:border-slate-700 text-slate-500 hover:border-[#e22635]/50"}`}
                    >
                      None — 0%
                    </button>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 mb-1 uppercase tracking-wide">Or set a custom %</label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="1"
                        placeholder="e.g. 50"
                        onChange={(e) => {
                          const pct = Number(e.target.value);
                          if (Number.isFinite(pct) && row.fullAmount !== null) {
                            setAmount(String(Math.round(row.fullAmount * (pct / 100) * 100) / 100));
                          }
                        }}
                        className="w-20 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1.5 text-xs text-slate-800 dark:text-white"
                      />
                      <span className="text-[10px] text-slate-400">% of full amount → sets the approve amount below</span>
                    </div>
                  </div>
                </>
              )}
              <div className="flex items-end gap-3 flex-wrap">
                <div>
                  <label className="block text-[10px] font-bold text-slate-500 mb-1 uppercase tracking-wide">
                    Approve Amount ({row.currency})
                    {row.fullAmount !== null && <span className="normal-case font-medium text-slate-400"> · max {formatMoney(row.fullAmount, row.currency)}</span>}
                  </label>
                  <input
                    type="number"
                    min="0"
                    max={row.fullAmount ?? undefined}
                    step="0.01"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-32 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1.5 text-xs text-slate-800 dark:text-white"
                  />
                </div>
                <div className="flex-1 min-w-[180px]">
                  <label className="block text-[10px] font-bold text-slate-500 mb-1 uppercase tracking-wide">Note (shown to requester)</label>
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
                  {isRetry ? "Retry Refund" : "Approve & Refund"}
                </button>
                <button
                  onClick={() => decide("reject")}
                  disabled={submitting}
                  className="text-xs font-bold px-3 py-1.5 rounded-lg text-amber-500 border border-amber-500/30 hover:bg-amber-500/10 disabled:opacity-50"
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

export default function AdminRefundsPanel() {
  const [rows, setRows] = useState<RefundRequestRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("pending_admin");
  const [entityFilter, setEntityFilter] = useState<string>("");
  const [festivalFilter, setFestivalFilter] = useState<string>("");
  // Populated from whatever's loaded so far (across every fetch, not reset
  // per-filter) so the dropdown keeps every festival an admin has seen,
  // rather than collapsing to one entry once a festival filter is applied.
  const [festivalOptions, setFestivalOptions] = useState<{ id: string; name: string }[]>([]);

  const load = () => {
    setLoading(true);
    setLoadError("");
    const params = new URLSearchParams();
    if (statusFilter) params.set("status", statusFilter);
    if (entityFilter) params.set("entityType", entityFilter);
    if (festivalFilter) params.set("festivalId", festivalFilter);
    fetch(`/api/v1/admin/refund-requests?${params.toString()}`)
      .then((r) => r.json().catch(() => null).then((json) => ({ ok: r.ok, json })))
      .then(({ ok, json }) => {
        if (!ok || !json?.data) {
          setRows([]);
          setLoadError(json?.error?.message ?? "Could not load refund requests.");
          return;
        }
        const data = json.data as RefundRequestRow[];
        setRows(data);
        setFestivalOptions((prev) => {
          const byId = new Map(prev.map((f) => [f.id, f.name]));
          for (const r of data) {
            if (r.festivalId && r.festivalName) byId.set(r.festivalId, r.festivalName);
          }
          return Array.from(byId.entries()).map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name));
        });
      })
      .catch(() => {
        setRows([]);
        setLoadError("Could not load refund requests.");
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const t = setTimeout(load, 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter, entityFilter, festivalFilter]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-base font-black text-slate-900 dark:text-white">Refunds</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Every refund/cancellation request across the platform funnels through here — your decision is the only step that
          actually moves money (gateway refund or wallet credit).
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {STATUS_FILTERS.map((f) => (
          <button
            key={f.id}
            onClick={() => setStatusFilter(f.id)}
            className={`text-xs font-bold px-3 py-1.5 rounded-full transition-colors ${
              statusFilter === f.id ? "bg-primary text-white" : "bg-slate-100 dark:bg-slate-800 text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        {ENTITY_FILTERS.map((f) => (
          <button
            key={f.id}
            onClick={() => setEntityFilter(f.id)}
            className={`text-[11px] font-bold px-2.5 py-1 rounded-full transition-colors ${
              entityFilter === f.id ? "bg-slate-700 text-white dark:bg-slate-200 dark:text-slate-900" : "bg-slate-50 dark:bg-slate-800/50 text-slate-400 hover:text-slate-600"
            }`}
          >
            {f.label}
          </button>
        ))}
        {festivalOptions.length > 0 && (
          <select
            value={festivalFilter}
            onChange={(e) => setFestivalFilter(e.target.value)}
            className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-slate-50 dark:bg-slate-800/50 text-slate-500 dark:text-slate-300 border border-slate-200 dark:border-slate-700"
          >
            <option value="">All Festivals</option>
            {festivalOptions.map((f) => (
              <option key={f.id} value={f.id}>{f.name}</option>
            ))}
          </select>
        )}
      </div>

      {loading ? (
        <SkeletonList rows={4} />
      ) : loadError ? (
        <div className="p-4 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 flex items-center justify-between gap-3">
          <p className="text-xs text-red-600 dark:text-red-400">{loadError}</p>
          <button type="button" onClick={load} className="px-3 py-1.5 rounded-lg text-xs font-bold border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300">Retry</button>
        </div>
      ) : rows.length === 0 ? (
        <div className="glass rounded-lg p-8 text-center">
          <p className="text-sm text-slate-500">No refund requests match this filter.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {rows.map((row) => (
            <ReviewRow key={row.id} row={row} onDecided={load} />
          ))}
        </div>
      )}
    </div>
  );
}
