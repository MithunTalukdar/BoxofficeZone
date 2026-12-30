"use client";

import { useEffect, useState } from "react";
import { SkeletonList } from "./Skeleton";

type TicketOrderRow = {
  id: string;
  bookingRef: string;
  buyerName: string;
  buyerEmail: string;
  quantity: number;
  // How many of `quantity` are still active (not yet refunded) — the cap for
  // a further partial refund. `quantity` itself stays the original purchase.
  activeQuantity: number;
  unitPrice: string;
  total: string;
  refundAmount: string | null;
  currency: string;
  status: "Confirmed" | "Refunded" | "Partially Refunded" | "Cancelled" | string;
  discountCode: string | null;
  createdAt: string;
  source: "checkout" | "manual";
  paidVia: string | null;
  cancellationStatus: string | null;
  festival: { id: string; name: string; slug: string };
  ticketType: { name: string; type: string };
};

const STATUS_FILTER_OPTIONS = ["Confirmed", "Partially Refunded", "Refunded", "Cancelled"] as const;

function money(n: number, currency = "USD") {
  // `currency` is often stored as a display string like "CAD (C$)" rather
  // than a bare ISO 4217 code, and Intl throws on anything else.
  const code = currency.match(/^[A-Za-z]{3}/)?.[0].toUpperCase() ?? "USD";
  try {
    return n.toLocaleString(undefined, { style: "currency", currency: code, maximumFractionDigits: 2 });
  } catch {
    return `${code} ${n.toFixed(2)}`;
  }
}

function RefundRow({ order, onDone }: { order: TicketOrderRow; onDone: () => void }) {
  const [expanded, setExpanded] = useState(false);
  const [type, setType] = useState<"full" | "partial">("full");
  const [quantity, setQuantity] = useState(1);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const canRefund = order.source !== "manual" && !!order.paidVia && order.cancellationStatus !== "Pending" && order.status !== "Refunded";

  const submit = async () => {
    setSubmitting(true);
    setError("");
    try {
      const body: { type: "full" | "partial"; quantity?: number; amount?: number; note?: string } = { type, note: note || undefined };
      if (type === "partial") body.quantity = quantity;
      if (amount.trim()) {
        const n = Number(amount);
        if (!Number.isFinite(n) || n < 0) {
          setError("Enter a valid amount (0 or more).");
          setSubmitting(false);
          return;
        }
        body.amount = n;
      }
      const res = await fetch(`/api/v1/admin/tickets/${order.id}/refund`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (res.ok) {
        setExpanded(false);
        onDone();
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

  if (!expanded) {
    return (
      <button
        onClick={() => setExpanded(true)}
        disabled={!canRefund}
        title={!canRefund ? (order.source === "manual" ? "Manually-added ticket — refund it from the organizer's dashboard." : order.cancellationStatus === "Pending" ? "Already has a pending cancellation request." : "Already refunded.") : undefined}
        className="text-xs font-bold text-accent hover:underline disabled:text-slate-300 dark:disabled:text-slate-600 disabled:no-underline disabled:cursor-not-allowed"
      >
        Refund
      </button>
    );
  }

  return (
    <div className="space-y-2.5 min-w-[260px]">
      <div className="flex items-center gap-2">
        <select
          value={type}
          onChange={(e) => setType(e.target.value as "full" | "partial")}
          className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-md px-2 py-1 text-xs font-bold"
        >
          <option value="full">Full refund</option>
          <option value="partial">Partial</option>
        </select>
        {type === "partial" && (
          <input
            type="number"
            min={1}
            max={order.activeQuantity}
            value={quantity}
            onChange={(e) => setQuantity(Math.min(order.activeQuantity, Math.max(1, Number(e.target.value) || 1)))}
            className="w-16 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-md px-2 py-1 text-xs"
          />
        )}
      </div>
      <input
        type="number"
        min="0"
        step="0.01"
        placeholder="Amount (defaults to policy amount)"
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
        className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-md px-2 py-1.5 text-xs"
      />
      <input
        type="text"
        placeholder="Note (optional)"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-md px-2 py-1.5 text-xs"
      />
      <div className="flex items-center gap-2">
        <button onClick={submit} disabled={submitting} className="text-xs font-bold px-3 py-1.5 rounded-lg bg-[#1cac78] text-white hover:bg-[#179163] disabled:opacity-50">
          {submitting ? "Refunding…" : "Confirm Refund"}
        </button>
        <button onClick={() => setExpanded(false)} className="text-xs font-bold text-slate-400 hover:text-slate-600">
          Cancel
        </button>
      </div>
      {error && <p className="text-xs text-red-500 max-w-[240px]">{error}</p>}
    </div>
  );
}

export default function AdminTicketsPanel() {
  const [orders, setOrders] = useState<TicketOrderRow[] | null>(null);
  const [totals, setTotals] = useState<{ totalRevenue: number; totalOrders: number } | null>(null);
  const [festivals, setFestivals] = useState<{ id: string; name: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"" | typeof STATUS_FILTER_OPTIONS[number]>("");
  const [festivalFilter, setFestivalFilter] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    setLoadError("");
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (statusFilter) params.set("status", statusFilter);
    if (festivalFilter) params.set("festivalId", festivalFilter);
    fetch(`/api/v1/admin/tickets?${params.toString()}`)
      .then((r) => r.json().then((json) => ({ ok: r.ok, json })))
      .then(({ ok, json }) => {
        if (!ok || !json?.data) {
          setOrders(null);
          setTotals(null);
          setLoadError(json?.error?.message ?? "Could not load ticket orders.");
          return;
        }
        setOrders(json.data.orders ?? []);
        setTotals({ totalRevenue: json.data.totalRevenue, totalOrders: json.data.totalOrders });
        if (json.data.festivals) setFestivals(json.data.festivals);
      })
      .catch(() => { setOrders(null); setTotals(null); setLoadError("Could not load ticket orders."); })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, statusFilter, festivalFilter]);

  const patchStatus = async (orderId: string, status: "Confirmed" | "Cancelled") => {
    setBusyId(orderId);
    setActionError("");
    try {
      const res = await fetch("/api/v1/admin/tickets", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId, status }),
      });
      if (res.ok) {
        setOrders(prev => prev?.map(o => o.id === orderId ? { ...o, status } : o) ?? prev);
      } else {
        const json = await res.json().catch(() => null);
        setActionError(json?.error?.message ?? "Could not update ticket order.");
      }
    } catch {
      setActionError("Could not update ticket order.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">Tickets</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">All ticket orders across every festival — confirm, refund, or cancel.</p>
      </div>

      {totals && (
        <div className="grid grid-cols-2 gap-4">
          <div className="glass rounded-lg p-4">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5">Total Orders</p>
            <p className="text-xl font-black text-slate-800 dark:text-white">{totals.totalOrders}</p>
          </div>
          <div className="glass rounded-lg p-4">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5">Total Ticket Revenue</p>
            <p className="text-xl font-black text-[#1cac78]">{money(totals.totalRevenue)}</p>
          </div>
        </div>
      )}

      <div className="glass rounded-lg p-4 flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder="Search by buyer name, email, or booking ref…"
          className="flex-1 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
        />
        <select
          value={festivalFilter}
          onChange={e => setFestivalFilter(e.target.value)}
          className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
        >
          <option value="">All Festivals</option>
          {festivals.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
        </select>
        <select
          value={statusFilter}
          onChange={e => setStatusFilter(e.target.value as typeof statusFilter)}
          className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
        >
          <option value="">All Statuses</option>
          {STATUS_FILTER_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      {actionError && (
        <div className="p-3 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 text-xs text-red-600 dark:text-red-400">{actionError}</div>
      )}

      {loading ? (
        <div className="glass rounded-lg p-6"><SkeletonList rows={5} /></div>
      ) : loadError ? (
        <div className="p-4 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 flex items-center justify-between gap-3">
          <p className="text-xs text-red-600 dark:text-red-400">{loadError}</p>
          <button type="button" onClick={load} className="px-3 py-1.5 rounded-lg text-xs font-bold border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300">Retry</button>
        </div>
      ) : !orders || orders.length === 0 ? (
        <div className="glass rounded-lg p-8 text-center text-sm text-slate-500">No ticket orders found.</div>
      ) : (
        <div className="glass rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 text-left">
                  <th className="px-4 py-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Buyer</th>
                  <th className="px-4 py-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Festival</th>
                  <th className="px-4 py-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Ticket</th>
                  <th className="px-4 py-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Qty</th>
                  <th className="px-4 py-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Total</th>
                  <th className="px-4 py-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Status</th>
                  <th className="px-4 py-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody>
                {orders.map(o => (
                  <tr key={o.id} className="border-b border-slate-50 dark:border-slate-800/60 last:border-0 align-top">
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-800 dark:text-white">{o.buyerName}</p>
                      <p className="text-xs text-slate-400">{o.buyerEmail} · {o.bookingRef}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{o.festival.name}</td>
                    <td className="px-4 py-3 text-slate-500">{o.ticketType.name}</td>
                    <td className="px-4 py-3 text-slate-500">{o.quantity}</td>
                    <td className="px-4 py-3 font-bold">
                      {o.refundAmount ? (
                        <span className="text-slate-500 dark:text-slate-400">
                          {o.total !== o.refundAmount && <span className="line-through opacity-60 mr-1.5">{money(Number(o.total), o.currency)}</span>}
                          <span className="text-amber-500">{money(Number(o.refundAmount), o.currency)} refunded</span>
                        </span>
                      ) : (
                        <span className="text-slate-800 dark:text-white">{money(Number(o.total), o.currency)}</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${o.status === "Confirmed" ? "bg-[#1cac78]/10 text-[#1cac78]" : o.status === "Refunded" || o.status === "Partially Refunded" ? "bg-amber-400/10 text-amber-600 dark:text-amber-400" : "bg-[#e22635]/10 text-[#e22635]"}`}>
                        {o.status}
                      </span>
                      {o.cancellationStatus === "Pending" && (
                        <p className="text-[10px] font-bold text-accent mt-1">Cancellation pending — see Refunds</p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col gap-2">
                        <RefundRow order={o} onDone={load} />
                        {o.status !== "Cancelled" && (
                          <button
                            onClick={() => patchStatus(o.id, "Cancelled")}
                            disabled={busyId === o.id}
                            className="text-xs font-bold text-slate-400 hover:text-[#e22635] text-left disabled:opacity-50"
                          >
                            Mark Cancelled
                          </button>
                        )}
                        {o.status === "Cancelled" && (
                          <button
                            onClick={() => patchStatus(o.id, "Confirmed")}
                            disabled={busyId === o.id}
                            className="text-xs font-bold text-slate-400 hover:text-[#1cac78] text-left disabled:opacity-50"
                          >
                            Restore
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
