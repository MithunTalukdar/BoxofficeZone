"use client";

import { useState } from "react";

type Role = "creator" | "organizer";
type PlanId = "pro" | "premium";
type Duration = "monthly" | "annual" | "custom";

type UserOption = {
  id: string;
  name: string;
  email: string;
  role: string;
  creatorMembership: string;
  organizerMembership: string;
  hasOrganizerAccount: boolean;
};

const inputCls =
  "w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all";
const labelCls = "block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5";
const PLAN_LABEL: Record<PlanId, string> = { pro: "Pro", premium: "Premium" };

export default function AdminGiftMembershipPanel() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<UserOption[]>([]);
  const [searching, setSearching] = useState(false);
  const [selected, setSelected] = useState<UserOption | null>(null);

  const [role, setRole] = useState<Role>("creator");
  const [planId, setPlanId] = useState<PlanId>("pro");
  const [duration, setDuration] = useState<Duration>("monthly");
  const [customDate, setCustomDate] = useState("");
  const [message, setMessage] = useState("");

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState<{ planId: PlanId; expiresAt: string | null } | null>(null);

  const search = async () => {
    if (!query.trim()) return;
    setSearching(true);
    try {
      const res = await fetch(`/api/v1/admin/users?q=${encodeURIComponent(query.trim())}`);
      const json = await res.json().catch(() => null);
      setResults((json?.data ?? []).slice(0, 8));
    } catch {
      setResults([]);
    } finally {
      setSearching(false);
    }
  };

  const selectUser = (u: UserOption) => {
    setSelected(u);
    setResults([]);
    setQuery(`${u.name} (${u.email})`);
    setRole(u.role === "organizer" ? "organizer" : "creator");
    setSuccess(null);
    setError("");
  };

  const currentPlan = selected ? (role === "creator" ? selected.creatorMembership : selected.organizerMembership) : null;

  const handleGift = async () => {
    if (!selected) {
      setError("Search for and select a user first.");
      return;
    }
    if (duration === "custom" && (!customDate || new Date(customDate).getTime() <= Date.now())) {
      setError("Pick a valid future expiry date.");
      return;
    }
    setSaving(true);
    setError("");
    setSuccess(null);
    try {
      const res = await fetch(`/api/v1/admin/users/${selected.id}/membership`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role,
          planId,
          duration,
          expiresAt: duration === "custom" ? new Date(customDate).toISOString() : undefined,
          gift: true,
          message: message.trim() || undefined,
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setError(json?.error?.message ?? "Couldn't gift this membership.");
        return;
      }
      setSuccess({ planId: json.data.planId, expiresAt: json.data.expiresAt });
      setSelected((s) => (s ? { ...s, [role === "creator" ? "creatorMembership" : "organizerMembership"]: planId } : s));
    } catch {
      setError("Couldn't gift this membership.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-2xl">
      <h1 className="text-xl font-black text-slate-900 dark:text-white mb-1">Gift Membership</h1>
      <p className="text-sm text-slate-500 mb-6">Give any single creator or festival organizer a free plan right now, with a gift email.</p>

      <div className="space-y-5 p-5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/40">
        <div>
          <label className={labelCls}>Find User</label>
          <div className="relative">
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setSelected(null);
              }}
              onKeyDown={(e) => e.key === "Enter" && search()}
              placeholder="Search by name or email…"
              className={inputCls}
            />
            {results.length > 0 && (
              <div className="absolute z-20 top-full left-0 right-0 mt-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg shadow-lg max-h-64 overflow-y-auto">
                {results.map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => selectUser(u)}
                    className="w-full text-left px-3.5 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800 border-b border-slate-100 dark:border-slate-800 last:border-0"
                  >
                    <p className="text-sm font-bold text-slate-800 dark:text-white">{u.name}</p>
                    <p className="text-xs text-slate-400">
                      {u.email} · <span className="capitalize">{u.role}</span>
                    </p>
                  </button>
                ))}
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={search}
            disabled={searching || !query.trim()}
            className="mt-2 text-xs font-bold text-accent hover:underline disabled:opacity-50"
          >
            {searching ? "Searching…" : "Search"}
          </button>
        </div>

        {selected && (
          <>
            <div>
              <label className={labelCls}>Gift For Role</label>
              <div className="flex items-center gap-5">
                <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input type="radio" checked={role === "creator"} onChange={() => setRole("creator")} />
                  Creator {selected.role === "creator" && <span className="text-[10px] text-slate-400">(their account)</span>}
                </label>
                <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input type="radio" checked={role === "organizer"} onChange={() => setRole("organizer")} />
                  Organizer (Festival) {selected.hasOrganizerAccount && <span className="text-[10px] text-slate-400">(their account)</span>}
                </label>
              </div>
              {currentPlan && (
                <p className="text-[11px] text-slate-400 mt-1.5">
                  Currently on <span className="font-bold capitalize">{currentPlan}</span> as {role}.
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>Plan To Gift</label>
                <select value={planId} onChange={(e) => setPlanId(e.target.value as PlanId)} className={inputCls}>
                  <option value="pro">Pro</option>
                  <option value="premium">Premium</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>Duration</label>
                <select value={duration} onChange={(e) => setDuration(e.target.value as Duration)} className={inputCls}>
                  <option value="monthly">1 Month</option>
                  <option value="annual">1 Year</option>
                  <option value="custom">Custom Date</option>
                </select>
              </div>
            </div>

            {duration === "custom" && (
              <div className="max-w-[220px]">
                <label className={labelCls}>Expires On</label>
                <input
                  type="date"
                  value={customDate}
                  onChange={(e) => setCustomDate(e.target.value)}
                  min={new Date().toISOString().slice(0, 10)}
                  className={inputCls}
                />
              </div>
            )}

            <div>
              <label className={labelCls}>Gift Message (optional)</label>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                rows={4}
                placeholder="Leave blank to use the default gift message."
                className={`${inputCls} resize-y`}
              />
            </div>

            {error && <p className="text-xs text-red-500 font-semibold">{error}</p>}
            {success && (
              <p className="text-xs text-[#1cac78] font-semibold">
                Gifted {PLAN_LABEL[success.planId]}
                {success.expiresAt ? ` until ${new Date(success.expiresAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}` : ""} — email sent.
              </p>
            )}

            <button
              type="button"
              onClick={handleGift}
              disabled={saving}
              className="px-4 py-2 rounded-lg bg-primary text-white text-sm font-bold hover:bg-primary/90 disabled:opacity-50 transition-all"
            >
              {saving ? "Gifting…" : "Gift Membership"}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
