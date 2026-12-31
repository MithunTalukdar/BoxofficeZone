"use client";

import { useEffect, useState } from "react";
import { SkeletonList } from "./Skeleton";
import { formatMoney } from "@/lib/currency";

type Purchase = {
  id: string;
  organizer: { id: string; name: string; email: string };
  credits: number;
  creditsUsed: number;
  billing: "monthly" | "annual";
  amount: number;
  // What the gateway charged in the buyer's region currency (amount is always the USD value).
  currency?: string;
  chargedAmount?: number | null;
  paidVia: string;
  purchasedAt: string;
  expiresAt: string;
  status: "active" | "expired";
};

const PAID_VIA_LABEL: Record<string, string> = {
  wallet: "Wallet (Pay Later)",
  razorpay: "Razorpay",
  paypal: "PayPal",
  stripe: "Stripe",
  cashfree: "Cashfree",
  card: "Credit / Debit Card",
};

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export default function AdminInviteCreditPurchasesPanel() {
  const [purchases, setPurchases] = useState<Purchase[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [q, setQ] = useState("");

  const load = (query: string) => {
    setLoading(true);
    setLoadError("");
    fetch(`/api/v1/admin/invite-credits/purchases${query ? `?q=${encodeURIComponent(query)}` : ""}`)
      .then((r) => r.json().catch(() => null).then((json) => ({ ok: r.ok, json })))
      .then(({ ok, json }) => {
        if (!ok || !Array.isArray(json?.data)) {
          setPurchases(null);
          setLoadError(json?.error?.message ?? "Could not load invite credit purchases.");
          return;
        }
        setPurchases(json.data);
      })
      .catch(() => {
        setPurchases(null);
        setLoadError("Could not load invite credit purchases.");
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const t = setTimeout(() => load(q), 300);
    return () => clearTimeout(t);
  }, [q]);

  const totalRevenue = purchases?.reduce((sum, p) => sum + p.amount, 0) ?? 0;
  const totalCredits = purchases?.reduce((sum, p) => sum + p.credits, 0) ?? 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-black text-slate-900 dark:text-white">Invite Credit Purchases</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">Every Submitter Invite Credit pack purchased across all organizers.</p>
      </div>

      {!loading && purchases && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/40">
            <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Total Purchases</p>
            <p className="text-xl font-black text-slate-900 dark:text-white mt-1">{purchases.length}</p>
          </div>
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/40">
            <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Total Credits Sold</p>
            <p className="text-xl font-black text-slate-900 dark:text-white mt-1">{totalCredits.toLocaleString()}</p>
          </div>
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/40">
            <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Total Revenue</p>
            <p className="text-xl font-black text-slate-900 dark:text-white mt-1">${totalRevenue.toFixed(2)}</p>
          </div>
        </div>
      )}

      <input
        type="text"
        placeholder="Search by organizer name or email…"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        className="w-full max-w-sm bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
      />

      {loading ? (
        <SkeletonList rows={6} />
      ) : loadError || !purchases ? (
        <div className="p-4 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 flex items-center justify-between gap-3">
          <p className="text-xs text-red-600 dark:text-red-400">{loadError || "Could not load invite credit purchases."}</p>
          <button type="button" onClick={() => load(q)} className="px-3 py-1.5 rounded-lg text-xs font-bold border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300">Retry</button>
        </div>
      ) : purchases.length === 0 ? (
        <p className="text-sm text-slate-400 py-6 text-center">No credit purchases yet.</p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
          <table className="w-full text-left border-collapse min-w-[820px]">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800">
                <th className="py-2.5 px-3 text-[10px] font-black uppercase tracking-wide text-slate-500 dark:text-slate-400">Organizer</th>
                <th className="py-2.5 px-3 text-[10px] font-black uppercase tracking-wide text-slate-500 dark:text-slate-400">Credits</th>
                <th className="py-2.5 px-3 text-[10px] font-black uppercase tracking-wide text-slate-500 dark:text-slate-400">Used</th>
                <th className="py-2.5 px-3 text-[10px] font-black uppercase tracking-wide text-slate-500 dark:text-slate-400">Validity</th>
                <th className="py-2.5 px-3 text-[10px] font-black uppercase tracking-wide text-slate-500 dark:text-slate-400">Amount</th>
                <th className="py-2.5 px-3 text-[10px] font-black uppercase tracking-wide text-slate-500 dark:text-slate-400">Paid Via</th>
                <th className="py-2.5 px-3 text-[10px] font-black uppercase tracking-wide text-slate-500 dark:text-slate-400">Purchased</th>
                <th className="py-2.5 px-3 text-[10px] font-black uppercase tracking-wide text-slate-500 dark:text-slate-400">Expires</th>
                <th className="py-2.5 px-3 text-[10px] font-black uppercase tracking-wide text-slate-500 dark:text-slate-400">Status</th>
              </tr>
            </thead>
            <tbody>
              {purchases.map((p, i) => (
                <tr key={p.id} className={i % 2 === 1 ? "bg-slate-50/60 dark:bg-slate-800/40" : ""}>
                  <td className="py-2.5 px-3">
                    <p className="text-xs font-bold text-slate-800 dark:text-white">{p.organizer.name}</p>
                    <p className="text-[11px] text-slate-400">{p.organizer.email}</p>
                  </td>
                  <td className="py-2.5 px-3 text-xs font-semibold text-slate-700 dark:text-slate-200">{p.credits}</td>
                  <td className="py-2.5 px-3 text-xs text-slate-500 dark:text-slate-400">{p.creditsUsed} / {p.credits}</td>
                  <td className="py-2.5 px-3 text-xs text-slate-500 dark:text-slate-400">{p.billing === "annual" ? "1 Year" : "30 Days"}</td>
                  <td className="py-2.5 px-3 text-xs font-bold text-slate-700 dark:text-slate-200">
                    {p.currency && p.currency !== "USD" && p.chargedAmount != null ? (
                      <>
                        {formatMoney(p.chargedAmount, p.currency)}
                        <span className="block text-[10px] font-semibold text-slate-400">≈ ${p.amount.toFixed(2)} USD</span>
                      </>
                    ) : (
                      <>${p.amount.toFixed(2)}</>
                    )}
                  </td>
                  <td className="py-2.5 px-3 text-xs text-slate-500 dark:text-slate-400">{PAID_VIA_LABEL[p.paidVia] ?? p.paidVia}</td>
                  <td className="py-2.5 px-3 text-xs text-slate-500 dark:text-slate-400">{fmtDate(p.purchasedAt)}</td>
                  <td className="py-2.5 px-3 text-xs text-slate-500 dark:text-slate-400">{fmtDate(p.expiresAt)}</td>
                  <td className="py-2.5 px-3">
                    <span className={`text-[10px] font-black px-2 py-1 rounded-full uppercase tracking-wide ${p.status === "active" ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" : "bg-slate-200 dark:bg-slate-700 text-slate-500"}`}>
                      {p.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
