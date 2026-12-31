"use client";

import { useEffect, useState } from "react";
import { SkeletonList } from "./Skeleton";

type DonationRow = {
  id: string;
  bookingRef: string;
  donor: { id: string; name: string; email: string } | null;
  donorName: string | null;
  donorEmail: string | null;
  message: string | null;
  amount: number;
  currency: string;
  paidVia: string;
  status: string;
  festival: { id: string; name: string; slug: string; organizerName: string };
  payoutStatus: "Pending" | "Paid";
  payoutReference: string | null;
  createdAt: string;
};

const GATEWAY_LABEL: Record<string, string> = {
  wallet: "Wallet",
  razorpay: "Razorpay",
  paypal: "PayPal",
  stripe: "Stripe",
  cashfree: "Cashfree",
  card: "Credit / Debit Card",
};

function money(n: number, currency = "USD") {
  const code = currency.match(/^[A-Za-z]{3}/)?.[0].toUpperCase() ?? "USD";
  try {
    return n.toLocaleString(undefined, { style: "currency", currency: code, maximumFractionDigits: 2 });
  } catch {
    return `${code} ${n.toFixed(2)}`;
  }
}

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export default function AdminDonationsPanel() {
  const [rows, setRows] = useState<DonationRow[] | null>(null);
  const [totals, setTotals] = useState<{ totalCount: number; totalAmount: number } | null>(null);
  const [festivalOptions, setFestivalOptions] = useState<{ id: string; name: string }[]>([]);
  const [truncated, setTruncated] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");

  const [query, setQuery] = useState("");
  const [festivalFilter, setFestivalFilter] = useState("");
  const [gatewayFilter, setGatewayFilter] = useState("");
  const [refundingId, setRefundingId] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    setLoadError("");
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (festivalFilter) params.set("festivalId", festivalFilter);
    if (gatewayFilter) params.set("paidVia", gatewayFilter);
    fetch(`/api/v1/admin/donations?${params.toString()}`)
      .then((r) => r.json().catch(() => null).then((json) => ({ ok: r.ok, json })))
      .then(({ ok, json }) => {
        if (!ok || !json?.data) {
          setRows(null);
          setTotals(null);
          setTruncated(false);
          setLoadError(json?.error?.message ?? "Could not load donations.");
          return;
        }
        setRows(json.data.donations ?? []);
        setTotals(json.data.totals ?? null);
        setFestivalOptions(json.data.festivalOptions ?? []);
        setTruncated(!!json.data.truncated);
      })
      .catch(() => {
        setRows(null);
        setTotals(null);
        setTruncated(false);
        setLoadError("Could not load donations.");
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, festivalFilter, gatewayFilter]);

  const pendingCount = rows?.filter((r) => r.payoutStatus === "Pending").length ?? 0;
  const paidCount = rows?.filter((r) => r.payoutStatus === "Paid").length ?? 0;

  const refundDonation = async (d: DonationRow) => {
    if (!window.confirm(`Refund ${money(d.amount, d.currency)} to ${d.donor?.name ?? d.donorName ?? "this donor"}?`)) return;
    setRefundingId(d.id);
    setActionError("");
    try {
      const res = await fetch(`/api/v1/admin/donations/${d.id}/refund`, { method: "POST" });
      if (res.ok) {
        load();
      } else {
        const json = await res.json().catch(() => null);
        setActionError(json?.error?.message ?? "Could not refund donation.");
      }
    } catch {
      setActionError("Could not refund donation.");
    } finally {
      setRefundingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">Festival Donations</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Every donation across every festival — who gave, how they paid, and whether it&apos;s landed in a real payout yet.
        </p>
      </div>

      {totals && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="glass rounded-lg p-3.5">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1">Total Donations</p>
            <p className="text-lg font-black text-slate-800 dark:text-white">{totals.totalCount}</p>
          </div>
          <div className="glass rounded-lg p-3.5">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1">Total Amount</p>
            <p className="text-lg font-black text-amber-500">{money(totals.totalAmount)}</p>
          </div>
          <div className="glass rounded-lg p-3.5">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1">Pending Payout</p>
            <p className="text-lg font-black text-amber-500">{pendingCount}</p>
          </div>
          <div className="glass rounded-lg p-3.5">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1">Already Paid Out</p>
            <p className="text-lg font-black text-[#1cac78]">{paidCount}</p>
          </div>
        </div>
      )}

      <div className="glass rounded-lg p-4 flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by donor, email, festival, or reference…"
          className="flex-1 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
        />
        <select
          value={festivalFilter}
          onChange={(e) => setFestivalFilter(e.target.value)}
          className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all max-w-[220px]"
        >
          <option value="">All Festivals</option>
          {festivalOptions.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
        </select>
        <select
          value={gatewayFilter}
          onChange={(e) => setGatewayFilter(e.target.value)}
          className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
        >
          <option value="">All Gateways</option>
          <option value="wallet">Wallet</option>
          <option value="razorpay">Razorpay</option>
          <option value="paypal">PayPal</option>
          <option value="stripe">Stripe</option>
          <option value="cashfree">Cashfree</option>
          <option value="card">Credit / Debit Card</option>
        </select>
      </div>

      {truncated && (
        <p className="text-xs text-amber-600 dark:text-amber-400">
          Showing the 500 most recent matching donations — narrow your search or filters to see more specific results.
        </p>
      )}

      {actionError && (
        <div className="p-3 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 text-xs text-red-600 dark:text-red-400">
          {actionError}
        </div>
      )}

      {loading ? (
        <div className="glass rounded-lg p-6"><SkeletonList rows={6} /></div>
      ) : loadError ? (
        <div className="p-4 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 flex items-center justify-between gap-3">
          <p className="text-xs text-red-600 dark:text-red-400">{loadError}</p>
          <button type="button" onClick={load} className="px-3 py-1.5 rounded-lg text-xs font-bold border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300">Retry</button>
        </div>
      ) : !rows || rows.length === 0 ? (
        <div className="glass rounded-lg p-8 text-center text-sm text-slate-500">No donations found.</div>
      ) : (
        <div className="glass rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 text-left">
                  <th className="px-4 py-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Donor</th>
                  <th className="px-4 py-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Festival</th>
                  <th className="px-4 py-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Amount</th>
                  <th className="px-4 py-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Gateway</th>
                  <th className="px-4 py-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Status</th>
                  <th className="px-4 py-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Payout Reference</th>
                  <th className="px-4 py-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Date</th>
                  <th className="px-4 py-3 text-[10px] font-black text-slate-400 uppercase tracking-wider"></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((d) => (
                  <tr key={d.id} className="border-b border-slate-50 dark:border-slate-800/60 last:border-0">
                    <td className="px-4 py-3">
                      {d.donor ? (
                        <>
                          <p className="font-bold text-slate-800 dark:text-white">{d.donor.name}</p>
                          <p className="text-xs text-slate-400">{d.donor.email}</p>
                        </>
                      ) : (
                        <>
                          <p className="font-bold text-slate-800 dark:text-white flex items-center gap-1.5">
                            {d.donorName || "Anonymous"}
                            <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-slate-400/10 text-slate-500">GUEST</span>
                          </p>
                          <p className="text-xs text-slate-400">{d.donorEmail || "No email provided"}</p>
                        </>
                      )}
                      <p className="text-[11px] text-slate-400 font-mono mt-0.5">{d.bookingRef}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-slate-700 dark:text-slate-200">{d.festival.name}</p>
                      <p className="text-xs text-slate-400">{d.festival.organizerName}</p>
                    </td>
                    <td className="px-4 py-3 font-bold text-slate-800 dark:text-white whitespace-nowrap">{money(d.amount, d.currency)}</td>
                    <td className="px-4 py-3 text-slate-500">{GATEWAY_LABEL[d.paidVia] ?? d.paidVia}</td>
                    <td className="px-4 py-3">
                      <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${d.status === "Refunded" ? "bg-[#e22635]/10 text-[#e22635]" : "bg-[#1cac78]/10 text-[#1cac78]"}`}>
                        {d.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {d.payoutStatus === "Paid" ? (
                        <span className="text-xs font-bold text-slate-700 dark:text-slate-300">{d.payoutReference}</span>
                      ) : (
                        <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-400/10 text-amber-600 dark:text-amber-400">Pending</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-400 text-xs whitespace-nowrap">{fmtDate(d.createdAt)}</td>
                    <td className="px-4 py-3 text-right">
                      {d.status !== "Refunded" && (
                        <button
                          onClick={() => refundDonation(d)}
                          disabled={refundingId === d.id}
                          className="text-[11px] font-bold text-[#e22635] hover:underline disabled:opacity-50"
                        >
                          {refundingId === d.id ? "Refunding…" : "Refund"}
                        </button>
                      )}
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
