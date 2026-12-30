"use client";

import { useState } from "react";

export default function OrgOnDemandPayoutModal({
  onClose, availableBalance, feePct, onSubmitted,
}: {
  onClose: () => void;
  availableBalance: number;
  feePct: number;
  onSubmitted: () => void;
}) {
  const [amount, setAmount] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const parsedAmount = Number(amount);
  const isValidAmount = amount.trim() !== "" && Number.isFinite(parsedAmount) && parsedAmount > 0 && parsedAmount <= availableBalance;
  const feeAmount = isValidAmount ? Math.round(parsedAmount * (feePct / 100) * 100) / 100 : 0;
  const netAmount = isValidAmount ? Math.round((parsedAmount - feeAmount) * 100) / 100 : 0;

  const handleSubmit = async () => {
    if (!isValidAmount) return;
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/v1/organizer/on-demand-payout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount: parsedAmount }),
      });
      if (res.ok) {
        onSubmitted();
        onClose();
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" />
      <div
        className="relative bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-md p-6 space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-black text-slate-900 dark:text-white">Request On-Demand Payout</h2>
            <p className="text-xs text-slate-400 mt-0.5">Withdraw part of your available balance right now.</p>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 p-4 flex items-center justify-between">
          <p className="text-xs font-bold text-slate-500 uppercase tracking-wide">Available Balance</p>
          <p className="text-xl font-black text-slate-900 dark:text-white">${availableBalance.toFixed(2)}</p>
        </div>

        <div>
          <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Amount to withdraw</label>
          <div className="relative mt-1">
            <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-slate-400 font-bold">$</span>
            <input
              type="number"
              min="0"
              max={availableBalance}
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              className="w-full pl-7 pr-3 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
          </div>
          {amount.trim() !== "" && !isValidAmount && (
            <p className="text-xs text-red-500 mt-1.5">
              {parsedAmount > availableBalance
                ? `That's more than your available balance of $${availableBalance.toFixed(2)}.`
                : "Enter a valid amount greater than $0."}
            </p>
          )}
        </div>

        <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 text-xs text-slate-600 dark:text-slate-300 space-y-1.5">
          <p>A <span className="font-bold">{feePct}% on-demand fee</span> is deducted from every withdrawal.</p>
          {isValidAmount && (
            <div className="pt-1.5 border-t border-amber-500/20 space-y-1">
              <div className="flex justify-between"><span className="text-slate-500 dark:text-slate-400">Requested amount</span><span className="font-semibold">${parsedAmount.toFixed(2)}</span></div>
              <div className="flex justify-between"><span className="text-slate-500 dark:text-slate-400">On-demand fee ({feePct}%)</span><span className="font-semibold text-red-500">-${feeAmount.toFixed(2)}</span></div>
              <div className="flex justify-between font-black text-slate-800 dark:text-white"><span>You&apos;ll receive</span><span>${netAmount.toFixed(2)}</span></div>
            </div>
          )}
        </div>

        {error && <p className="text-xs text-red-500">{error}</p>}

        <div className="flex gap-3 pt-1">
          <button onClick={onClose} className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all">
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={!isValidAmount || submitting}
            className="flex-1 py-2.5 rounded-xl bg-primary text-white text-sm font-bold hover:bg-primary/90 transition-all disabled:opacity-50"
          >
            {submitting ? "Requesting…" : "Request Payout"}
          </button>
        </div>
      </div>
    </div>
  );
}
