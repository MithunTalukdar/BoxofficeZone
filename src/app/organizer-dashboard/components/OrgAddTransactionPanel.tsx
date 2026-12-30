"use client";

import { useState } from "react";

const TXN_TYPES = ["Submission Fees", "Ticket Sales", "Marketing Services", "Design Services", "Membership Plans", "Awards/Prize Amount"] as const;
const TXN_STATUSES = ["Received", "Paid", "Refunded", "Processing"] as const;

type AddedTxn = {
  id: string;
  date: string;
  type: (typeof TXN_TYPES)[number];
  project: string;
  festival: string;
  amount: string;
  status: (typeof TXN_STATUSES)[number];
};

export default function OrgAddTransactionPanel() {
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [type, setType] = useState<(typeof TXN_TYPES)[number]>("Submission Fees");
  const [project, setProject] = useState("");
  const [festival, setFestival] = useState("");
  const [amount, setAmount] = useState("");
  const [status, setStatus] = useState<(typeof TXN_STATUSES)[number]>("Received");
  const [added, setAdded] = useState<AddedTxn[]>([]);
  const [saved, setSaved] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const inp = "w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-slate-850 dark:text-white focus:outline-none focus:border-primary";
  const lbl = "block text-xs font-bold text-slate-650 dark:text-slate-400 mb-1.5";

  const handleAdd = async () => {
    const parsedAmount = parseFloat(amount.replace(/[^0-9.-]/g, ""));
    if (!project.trim() || !amount.trim() || !Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError("Enter a project/detail description and a valid amount.");
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/v1/organizer/transactions/manual", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date, type, project: project.trim(), festival: festival.trim() || undefined, amount: parsedAmount, status }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json?.error?.message ?? "Couldn't add that transaction.");
        return;
      }
      const t = json.data;
      setAdded(prev => [{ id: t.id, date: t.date, type: t.type, project: t.project, festival: t.festival, amount: t.amount, status: t.status }, ...prev]);
      setProject(""); setFestival(""); setAmount("");
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch {
      setError("Couldn't reach the server. Try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">Add Transactions</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Manually record a transaction that isn&apos;t generated automatically by the platform. It shows up in Transactions and Payouts right away.</p>
      </div>

      <div className="glass rounded-lg p-4 sm:p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className={lbl}>Date</label>
            <input type="date" value={date} onChange={e => setDate(e.target.value)} className={inp} />
          </div>
          <div>
            <label className={lbl}>Type</label>
            <select value={type} onChange={e => setType(e.target.value as typeof type)} className={inp}>
              {TXN_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <label className={lbl}>Project / Details</label>
            <input type="text" value={project} onChange={e => setProject(e.target.value)} placeholder="e.g. A. Green — The Last Dawn" className={inp} />
          </div>
          <div>
            <label className={lbl}>Festival</label>
            <input type="text" value={festival} onChange={e => setFestival(e.target.value)} placeholder="e.g. Berlin International" className={inp} />
          </div>
          <div>
            <label className={lbl}>Amount</label>
            <input type="number" min="0" step="0.01" value={amount} onChange={e => setAmount(e.target.value)} placeholder="e.g. 42.75" className={inp} />
          </div>
          <div>
            <label className={lbl}>Status</label>
            <select value={status} onChange={e => setStatus(e.target.value as typeof status)} className={inp}>
              {TXN_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
        </div>
        {error && <p className="text-xs font-semibold text-red-500 mt-4">{error}</p>}
        <div className="flex justify-end mt-5">
          <button
            onClick={handleAdd}
            disabled={submitting}
            className={`btn-red text-sm px-6 py-2.5 transition-all disabled:opacity-60 ${saved ? "bg-[#1cac78]" : ""}`}
          >
            {saved ? "Transaction Added!" : submitting ? "Adding…" : "Add Transaction"}
          </button>
        </div>
      </div>

      {added.length > 0 && (
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl overflow-hidden">
          <div className="px-6 py-4">
            <h2 className="font-bold text-slate-800 dark:text-white">Recently Added</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs font-bold text-slate-400 uppercase tracking-wide bg-slate-50 dark:bg-slate-800/50">
                  <th className="px-6 py-3 whitespace-nowrap">Transaction ID</th>
                  <th className="px-6 py-3">Date</th>
                  <th className="px-6 py-3">Type</th>
                  <th className="px-6 py-3">Details</th>
                  <th className="px-6 py-3">Festival</th>
                  <th className="px-6 py-3">Amount</th>
                  <th className="px-6 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {added.map(t => (
                  <tr key={t.id}>
                    <td className="px-6 py-3.5 font-mono text-xs text-accent">{t.id}</td>
                    <td className="px-6 py-3.5 text-slate-500">{t.date}</td>
                    <td className="px-6 py-3.5 font-semibold text-slate-700 dark:text-slate-300">{t.type}</td>
                    <td className="px-6 py-3.5 text-slate-600 dark:text-slate-400">{t.project}</td>
                    <td className="px-6 py-3.5 text-slate-600 dark:text-slate-400">{t.festival}</td>
                    <td className="px-6 py-3.5 font-bold text-slate-800 dark:text-white">{t.amount}</td>
                    <td className="px-6 py-3.5 text-slate-600 dark:text-slate-400">{t.status}</td>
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
