"use client";

import { Fragment, useEffect, useState } from "react";
import { SkeletonList } from "./Skeleton";

type WalletUser = { id: string; name: string; email: string; image: string | null; walletDebt: number };
type HistoryRow = { id: string; delta: number; reason: string; balanceAfter: number | null; source: "Admin" | "Prize"; adminName: string; createdAt: string };

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });
}

// The stored field is a signed ledger: positive = the user owes the
// platform (debt), negative = the platform owes the user (credit). Show it
// in plain language rather than a raw signed number.
function formatBalance(n: number): { label: string; className: string } {
  if (n > 0) return { label: `Owes $${n.toFixed(2)}`, className: "text-red-500" };
  if (n < 0) return { label: `Credit $${Math.abs(n).toFixed(2)}`, className: "text-[#1cac78]" };
  return { label: "$0.00", className: "text-slate-700 dark:text-slate-200" };
}

function HistoryRows({ userId, role }: { userId: string; role: "creator" | "organizer" }) {
  const [rows, setRows] = useState<HistoryRow[] | null>(null);
  const [historyError, setHistoryError] = useState("");

  const loadHistory = () => {
    setRows(null);
    setHistoryError("");
    fetch(`/api/v1/admin/wallet/${userId}/history?role=${role}`)
      .then((r) => r.json().catch(() => null).then((json) => ({ ok: r.ok, json })))
      .then(({ ok, json }) => {
        if (!ok || !Array.isArray(json?.data)) {
          setRows([]);
          setHistoryError(json?.error?.message ?? "Could not load wallet history.");
          return;
        }
        setRows(json.data);
      })
      .catch(() => {
        setRows([]);
        setHistoryError("Could not load wallet history.");
      });
  };

  useEffect(() => {
    const t = setTimeout(loadHistory, 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, role]);

  if (!rows) return <p className="text-xs text-slate-400">Loading history…</p>;
  if (historyError) {
    return (
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-red-600 dark:text-red-400">{historyError}</p>
        <button type="button" onClick={loadHistory} className="px-2.5 py-1 rounded-lg text-[11px] font-bold border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300">Retry</button>
      </div>
    );
  }
  if (rows.length === 0) return <p className="text-xs text-slate-400">No adjustments recorded yet.</p>;

  return (
    <div className="space-y-2">
      {rows.map((h) => (
        <div key={h.id} className="flex items-center justify-between text-xs border-b border-slate-100 dark:border-slate-800/60 pb-2 last:border-0">
          <div>
            <p className={`font-bold ${h.delta < 0 ? "text-[#1cac78]" : "text-red-500"}`}>
              {h.delta < 0 ? `+$${Math.abs(h.delta).toFixed(2)} balance added` : `-$${h.delta.toFixed(2)} balance removed`}
            </p>
            <p className="text-slate-500">{h.reason}</p>
            <p className="text-slate-400">
              {h.source === "Prize" ? h.adminName : `By ${h.adminName}`} · {fmtDate(h.createdAt)}
            </p>
          </div>
          {h.balanceAfter !== null && (
            <p className={`font-bold shrink-0 ${formatBalance(h.balanceAfter).className}`}>{formatBalance(h.balanceAfter).label}</p>
          )}
        </div>
      ))}
    </div>
  );
}

function AdjustModal({ user, role, onClose, onDone }: { user: WalletUser; role: "creator" | "organizer"; onClose: () => void; onDone: () => void }) {
  // "Add Balance" credits the user (e.g. goodwill, compensation) — it can
  // push them from debt into a credit. "Remove Balance" debits them — it can
  // push a credit down into debt. Neither is clamped at zero.
  const [direction, setDirection] = useState<"add" | "remove">("add");
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const n = parseFloat(amount) || 0;
  const delta = direction === "add" ? -n : n;
  const preview = user.walletDebt + delta;

  const submit = async () => {
    if (!n || n <= 0) { setError("Enter a valid amount."); return; }
    if (!reason.trim()) { setError("A reason is required."); return; }
    setBusy(true);
    setError("");
    const res = await fetch("/api/v1/admin/wallet/adjust", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: user.id, role, delta, reason: reason.trim() }),
    });
    setBusy(false);
    if (!res.ok) {
      const json = await res.json().catch(() => null);
      setError(json?.error?.message ?? "Couldn't adjust the balance.");
      return;
    }
    onDone();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-2xl shadow-2xl w-full max-w-md p-6 space-y-4">
        <h2 className="text-base font-black text-slate-900 dark:text-white">Adjust Wallet Balance</h2>
        <p className="text-xs text-slate-500">
          {user.name} · {user.email} · Current: <span className={formatBalance(user.walletDebt).className}>{formatBalance(user.walletDebt).label}</span>
        </p>

        <div className="flex items-center gap-2">
          <button onClick={() => setDirection("add")} className={`flex-1 py-2 rounded-lg text-xs font-bold ${direction === "add" ? "bg-[#1cac78] text-white" : "bg-slate-100 dark:bg-slate-800 text-slate-500"}`}>
            Add Balance (+)
          </button>
          <button onClick={() => setDirection("remove")} className={`flex-1 py-2 rounded-lg text-xs font-bold ${direction === "remove" ? "bg-red-500 text-white" : "bg-slate-100 dark:bg-slate-800 text-slate-500"}`}>
            Remove Balance (-)
          </button>
        </div>

        <input
          type="number"
          min="0"
          step="0.01"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="Amount"
          className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm"
        />
        {n > 0 && (
          <p className="text-xs text-slate-500">
            New balance will be: <span className={`font-bold ${formatBalance(preview).className}`}>{formatBalance(preview).label}</span>
          </p>
        )}
        <textarea
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          rows={3}
          placeholder="Reason for this adjustment…"
          className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm"
        />
        {error && <p className="text-xs text-red-500">{error}</p>}

        <div className="flex items-center justify-end gap-3 pt-2">
          <button onClick={onClose} className="px-5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-sm font-bold text-slate-600 dark:text-slate-400">Cancel</button>
          <button onClick={submit} disabled={busy} className="px-6 py-2.5 rounded-lg text-sm font-bold btn-red text-white disabled:opacity-60">
            {busy ? "Saving…" : "Save Adjustment"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function AdminWalletPanel() {
  const [role, setRole] = useState<"creator" | "organizer">("creator");
  const [query, setQuery] = useState("");
  const [outstandingOnly, setOutstandingOnly] = useState(false);
  const [users, setUsers] = useState<WalletUser[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [adjustUser, setAdjustUser] = useState<WalletUser | null>(null);

  const load = () => {
    setLoading(true);
    setLoadError("");
    const params = new URLSearchParams({ role });
    if (query.trim()) params.set("q", query.trim());
    if (outstandingOnly) params.set("outstandingOnly", "1");
    fetch(`/api/v1/admin/wallet?${params.toString()}`)
      .then((r) => r.json().then((json) => ({ ok: r.ok, json })))
      .then(({ ok, json }) => {
        if (!ok || !json?.data) {
          setUsers(null);
          setLoadError(json?.error?.message ?? "Could not load wallet balances.");
          return;
        }
        setUsers(json.data.users ?? []);
      })
      .catch(() => { setUsers(null); setLoadError("Could not load wallet balances."); })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [role, query, outstandingOnly]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">Wallet Management</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Adjust and track Pay-Later wallet balances for creators and organizers.</p>
      </div>

      <div className="flex items-center gap-2">
        <button onClick={() => setRole("creator")} className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${role === "creator" ? "bg-primary text-white" : "bg-slate-100 dark:bg-slate-800 text-slate-500"}`}>
          Creators
        </button>
        <button onClick={() => setRole("organizer")} className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${role === "organizer" ? "bg-primary text-white" : "bg-slate-100 dark:bg-slate-800 text-slate-500"}`}>
          Organizers
        </button>
      </div>

      <div className="glass rounded-lg p-4 flex flex-col sm:flex-row gap-3 sm:items-center">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by name or email…"
          className="flex-1 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
        />
        <label className="flex items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-300 shrink-0 px-1">
          <input type="checkbox" checked={outstandingOnly} onChange={(e) => setOutstandingOnly(e.target.checked)} />
          Outstanding balances only
        </label>
      </div>

      {loading ? (
        <div className="glass rounded-lg p-6"><SkeletonList rows={5} /></div>
      ) : loadError ? (
        <div className="p-4 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 flex items-center justify-between gap-3">
          <p className="text-xs text-red-600 dark:text-red-400">{loadError}</p>
          <button type="button" onClick={load} className="px-3 py-1.5 rounded-lg text-xs font-bold border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300">Retry</button>
        </div>
      ) : !users || users.length === 0 ? (
        <div className="glass rounded-lg p-8 text-center text-sm text-slate-500">
          {outstandingOnly ? `No ${role}s with an outstanding wallet balance.` : `No ${role}s found.`}
        </div>
      ) : (
        <div className="glass rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 text-left">
                  <th className="px-4 py-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">User</th>
                  <th className="px-4 py-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Current Balance</th>
                  <th className="px-4 py-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => {
                  const isExpanded = expandedId === u.id;
                  return (
                    <Fragment key={u.id}>
                      <tr className="border-b border-slate-50 dark:border-slate-800/60 last:border-0">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2.5">
                            {u.image ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={u.image} alt="" className="w-8 h-8 rounded-full object-cover shrink-0" />
                            ) : (
                              <div className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-[10px] font-black text-slate-400 shrink-0">
                                {u.name?.[0]?.toUpperCase() ?? "?"}
                              </div>
                            )}
                            <div className="min-w-0">
                              <p className="font-bold text-slate-800 dark:text-white truncate">{u.name}</p>
                              <p className="text-xs text-slate-400 truncate">{u.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className={`px-4 py-3 font-bold ${formatBalance(u.walletDebt).className}`}>{formatBalance(u.walletDebt).label}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <button onClick={() => setAdjustUser(u)} className="text-xs font-bold text-accent hover:underline">Adjust</button>
                            <button onClick={() => setExpandedId(isExpanded ? null : u.id)} className="text-xs font-bold text-slate-500 hover:underline">
                              {isExpanded ? "Hide History" : "History"}
                            </button>
                          </div>
                        </td>
                      </tr>
                      {isExpanded && (
                        <tr className="border-b border-slate-50 dark:border-slate-800/60 last:border-0 bg-slate-50/60 dark:bg-slate-900/40">
                          <td colSpan={3} className="px-4 py-4">
                            <HistoryRows userId={u.id} role={role} />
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

      {adjustUser && (
        <AdjustModal
          user={adjustUser}
          role={role}
          onClose={() => setAdjustUser(null)}
          onDone={() => { setAdjustUser(null); load(); }}
        />
      )}
    </div>
  );
}
