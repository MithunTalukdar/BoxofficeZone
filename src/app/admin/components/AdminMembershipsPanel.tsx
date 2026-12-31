"use client";

import { Fragment, useEffect, useState } from "react";
import { SkeletonList } from "./Skeleton";
import { REJECT_TEMPLATES, approveTemplateBody } from "@/lib/admin-membership-templates";
import { MembershipBadge } from "@/components/MembershipBadge";

type SubRow = {
  id: string;
  invoiceNumber: string;
  user: { id: string; name: string; email: string; image: string | null };
  role: string;
  planId: string;
  billing: string;
  paidVia: string;
  amount: number;
  couponCode: string | null;
  status: string;
  purchasedAt: string;
  expiresAt: string;
  cancelledAt: string | null;
  refundAmount: number | null;
  cancellationStatus: string | null;
  cancellationRequestedAt: string | null;
  cancellationRejectionReason: string | null;
};

type RefundPreview = { billing: string; paidVia: string; destination: "wallet" | "bank"; standard: number; full: number; accessUntil: string };

const PLAN_LABEL: Record<string, string> = { pro: "Pro", premium: "Premium", free: "Standard" };

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    active: "bg-[#1cac78]/10 text-[#1cac78]",
    cancelled: "bg-slate-400/10 text-slate-500",
    downgraded: "bg-amber-400/10 text-amber-600 dark:text-amber-400",
    expired: "bg-red-400/10 text-red-500",
  };
  return <span className={`text-[10px] font-black px-2 py-0.5 rounded-full capitalize ${map[status] ?? "bg-slate-400/10 text-slate-500"}`}>{status}</span>;
}

function ApproveRejectRow({ row, onResolved }: { row: SubRow; onResolved: () => void }) {
  const [mode, setMode] = useState<"approve" | "reject">("approve");
  const [refundMode, setRefundMode] = useState<"standard" | "full">("standard");
  const [preview, setPreview] = useState<RefundPreview | null>(null);
  const [message, setMessage] = useState("");
  const [rejectTemplateId, setRejectTemplateId] = useState(REJECT_TEMPLATES[0].id);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const buildApproveMessage = (mode: "standard" | "full", data: RefundPreview) =>
    approveTemplateBody({
      planName: PLAN_LABEL[row.planId] ?? row.planId,
      billing: row.billing as "monthly" | "annual",
      paidVia: row.paidVia as "wallet" | "razorpay" | "paypal" | "stripe" | "cashfree" | "card",
      accessUntilLabel: fmtDate(row.expiresAt),
      refundAmount: mode === "full" ? data.full : data.standard,
      newWalletBalance: null,
    });

  useEffect(() => {
    fetch(`/api/v1/admin/memberships/${row.id}/refund-preview`)
      .then((r) => r.json().catch(() => null).then((json) => ({ ok: r.ok, json })))
      .then(({ ok, json }) => {
        if (!ok || !json?.data) {
          setPreview(null);
          setError(json?.error?.message ?? "Could not load refund preview.");
          return;
        }
        const data = json.data;
        setPreview(data);
        setMessage(buildApproveMessage("standard", data));
      })
      .catch(() => {
        setPreview(null);
        setError("Could not load refund preview.");
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [row.id]);

  const selectRefundMode = (nextMode: "standard" | "full") => {
    setRefundMode(nextMode);
    if (preview) setMessage(buildApproveMessage(nextMode, preview));
  };

  const selectMode = (nextMode: "approve" | "reject") => {
    setMode(nextMode);
    if (nextMode === "approve" && preview) {
      setMessage(buildApproveMessage(refundMode, preview));
    } else if (nextMode === "reject") {
      const tpl = REJECT_TEMPLATES.find((t) => t.id === rejectTemplateId);
      setMessage(tpl?.reason ?? "");
    }
  };

  const selectRejectTemplate = (id: string) => {
    setRejectTemplateId(id);
    const tpl = REJECT_TEMPLATES.find((t) => t.id === id);
    setMessage(tpl?.reason ?? "");
  };

  const submitApprove = async () => {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/v1/admin/memberships/${row.id}/approve-cancellation`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refundMode, message }),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        setError(json?.error?.message ?? "Couldn't approve this request.");
        return;
      }
      onResolved();
    } catch {
      setError("Couldn't approve this request.");
    } finally {
      setBusy(false);
    }
  };

  const submitReject = async () => {
    if (!message.trim()) {
      setError("A reason is required.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const res = await fetch(`/api/v1/admin/memberships/${row.id}/reject-cancellation`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: message.trim(), message }),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        setError(json?.error?.message ?? "Couldn't reject this request.");
        return;
      }
      onResolved();
    } catch {
      setError("Couldn't reject this request.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <button
          onClick={() => selectMode("approve")}
          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${mode === "approve" ? "bg-[#1cac78] text-white" : "bg-slate-100 dark:bg-slate-800 text-slate-500"}`}
        >
          Approve
        </button>
        <button
          onClick={() => selectMode("reject")}
          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${mode === "reject" ? "bg-red-500 text-white" : "bg-slate-100 dark:bg-slate-800 text-slate-500"}`}
        >
          Reject
        </button>
      </div>

      {mode === "approve" && row.billing === "annual" && preview && (
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-300">
            <input type="radio" checked={refundMode === "standard"} onChange={() => selectRefundMode("standard")} />
            Standard — ${preview.standard.toFixed(2)} (current month excluded)
          </label>
          <label className="flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-300">
            <input type="radio" checked={refundMode === "full"} onChange={() => selectRefundMode("full")} />
            Full — ${preview.full.toFixed(2)} (including current month)
          </label>
          <span className="text-[10px] font-black uppercase text-slate-400">→ {preview.destination === "wallet" ? "Wallet Credit" : "Bank Refund"}</span>
        </div>
      )}

      {mode === "reject" && (
        <select
          value={rejectTemplateId}
          onChange={(e) => selectRejectTemplate(e.target.value)}
          className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-md px-2.5 py-1.5 text-xs font-bold"
        >
          {REJECT_TEMPLATES.map((t) => (
            <option key={t.id} value={t.id}>{t.label}</option>
          ))}
        </select>
      )}

      <textarea
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        rows={4}
        placeholder="Edit the email message before sending…"
        className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-xs text-slate-700 dark:text-slate-200 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20"
      />

      {error && <p className="text-xs text-red-500">{error}</p>}

      <div className="flex justify-end">
        {mode === "approve" ? (
          <button onClick={submitApprove} disabled={busy} className="px-5 py-2 rounded-lg text-xs font-bold bg-[#1cac78] text-white disabled:opacity-60">
            {busy ? "Approving…" : "Confirm Approval"}
          </button>
        ) : (
          <button onClick={submitReject} disabled={busy} className="px-5 py-2 rounded-lg text-xs font-bold bg-red-500 text-white disabled:opacity-60">
            {busy ? "Rejecting…" : "Confirm Rejection"}
          </button>
        )}
      </div>
    </div>
  );
}

export default function AdminMembershipsPanel() {
  const [tab, setTab] = useState<"pending" | "all">("pending");
  const [rows, setRows] = useState<SubRow[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<"" | "creator" | "organizer">("");
  const [statusFilter, setStatusFilter] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    setLoadError("");
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (roleFilter) params.set("role", roleFilter);
    if (tab === "pending") params.set("pendingOnly", "1");
    else if (statusFilter) params.set("status", statusFilter);
    fetch(`/api/v1/admin/memberships?${params.toString()}`)
      .then((r) => r.json().catch(() => null).then((json) => ({ ok: r.ok, json })))
      .then(({ ok, json }) => {
        if (!ok || !json?.data) {
          setRows(null);
          setLoadError(json?.error?.message ?? "Could not load memberships.");
          return;
        }
        setRows(json.data.subscriptions ?? []);
      })
      .catch(() => {
        setRows(null);
        setLoadError("Could not load memberships.");
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, roleFilter, statusFilter, tab]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">Memberships</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Review cancellation requests and track every membership purchase.</p>
      </div>

      <div className="flex items-center gap-2">
        <button onClick={() => setTab("pending")} className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${tab === "pending" ? "bg-primary text-white" : "bg-slate-100 dark:bg-slate-800 text-slate-500"}`}>
          Pending Requests
        </button>
        <button onClick={() => setTab("all")} className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${tab === "all" ? "bg-primary text-white" : "bg-slate-100 dark:bg-slate-800 text-slate-500"}`}>
          All Purchases
        </button>
      </div>

      <div className="glass rounded-lg p-4 flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by name, email, or invoice ID…"
          className="flex-1 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
        />
        <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value as typeof roleFilter)} className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white">
          <option value="">Creator & Organizer</option>
          <option value="creator">Creator</option>
          <option value="organizer">Organizer</option>
        </select>
        {tab === "all" && (
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white">
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="cancelled">Cancelled</option>
            <option value="downgraded">Downgraded</option>
            <option value="expired">Expired</option>
          </select>
        )}
      </div>

      {loading ? (
        <div className="glass rounded-lg p-6"><SkeletonList rows={5} /></div>
      ) : loadError ? (
        <div className="p-4 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 flex items-center justify-between gap-3">
          <p className="text-xs text-red-600 dark:text-red-400">{loadError}</p>
          <button type="button" onClick={load} className="px-3 py-1.5 rounded-lg text-xs font-bold border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300">Retry</button>
        </div>
      ) : !rows || rows.length === 0 ? (
        <div className="glass rounded-lg p-8 text-center text-sm text-slate-500">
          {tab === "pending" ? "No pending cancellation requests." : "No membership purchases found."}
        </div>
      ) : (
        <div className="glass rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 text-left">
                  <th className="px-4 py-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">User</th>
                  <th className="px-4 py-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Invoice</th>
                  <th className="px-4 py-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Plan</th>
                  <th className="px-4 py-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Billing</th>
                  <th className="px-4 py-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Payment</th>
                  <th className="px-4 py-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Amount</th>
                  <th className="px-4 py-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Purchased</th>
                  <th className="px-4 py-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Status</th>
                  <th className="px-4 py-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const isExpanded = expandedId === r.id;
                  return (
                    <Fragment key={r.id}>
                      <tr className="border-b border-slate-50 dark:border-slate-800/60 last:border-0">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2.5">
                            {r.user.image ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={r.user.image} alt="" className="w-8 h-8 rounded-full object-cover shrink-0" />
                            ) : (
                              <div className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-[10px] font-black text-slate-400 shrink-0">
                                {r.user.name?.[0]?.toUpperCase() ?? "?"}
                              </div>
                            )}
                            <div className="min-w-0">
                              <p className="font-bold text-slate-800 dark:text-white truncate">{r.user.name}</p>
                              <p className="text-xs text-slate-400 truncate">{r.user.email}</p>
                              <span className={`text-[9px] font-black px-1.5 py-0.5 rounded capitalize ${r.role === "organizer" ? "bg-amber-400/10 text-amber-600 dark:text-amber-400" : "bg-blue-400/10 text-blue-600 dark:text-blue-400"}`}>{r.role}</span>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-slate-500">{r.invoiceNumber}</td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-300 font-bold">
                          {r.planId === "pro" || r.planId === "premium" ? (
                            <MembershipBadge membership={r.planId === "pro" ? "Pro" : "Premium"} size="sm" />
                          ) : (
                            PLAN_LABEL[r.planId] ?? r.planId
                          )}
                        </td>
                        <td className="px-4 py-3 text-slate-500 capitalize">{r.billing}</td>
                        <td className="px-4 py-3 text-slate-500 capitalize">{r.paidVia}</td>
                        <td className="px-4 py-3 text-slate-700 dark:text-slate-200 font-bold">${r.amount.toFixed(2)}</td>
                        <td className="px-4 py-3 text-slate-500 whitespace-nowrap">{fmtDate(r.purchasedAt)}</td>
                        <td className="px-4 py-3">
                          <div className="flex flex-col gap-1 items-start">
                            <StatusBadge status={r.status} />
                            {r.cancellationStatus === "Pending" && (
                              <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-amber-400/10 text-amber-600 dark:text-amber-400 animate-pulse">Cancellation Requested</span>
                            )}
                            {r.cancellationStatus === "Rejected" && (
                              <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-slate-400/10 text-slate-500">Request Declined</span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <button onClick={() => setExpandedId(isExpanded ? null : r.id)} className="text-xs font-bold text-accent hover:underline whitespace-nowrap">
                            {isExpanded ? "Hide" : r.cancellationStatus === "Pending" ? "Review" : "View"}
                          </button>
                        </td>
                      </tr>
                      {isExpanded && (
                        <tr className="border-b border-slate-50 dark:border-slate-800/60 last:border-0 bg-slate-50/60 dark:bg-slate-900/40">
                          <td colSpan={9} className="px-4 py-4">
                            {r.cancellationStatus === "Pending" ? (
                              <ApproveRejectRow row={r} onResolved={() => { setExpandedId(null); load(); }} />
                            ) : (
                              <div className="text-xs text-slate-500 space-y-1">
                                <p>Expires: {fmtDate(r.expiresAt)}</p>
                                {r.cancelledAt && <p>Cancelled: {fmtDate(r.cancelledAt)}</p>}
                                {r.refundAmount != null && <p>Refund/Credit: ${r.refundAmount.toFixed(2)}</p>}
                                {r.cancellationRejectionReason && <p>Last rejection reason: {r.cancellationRejectionReason}</p>}
                                {r.couponCode && <p>Coupon: {r.couponCode}</p>}
                              </div>
                            )}
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
