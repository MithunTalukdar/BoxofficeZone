"use client";

import { useEffect, useState } from "react";
import { SkeletonList } from "./Skeleton";

type Role = "creator" | "organizer" | "both";

type CouponRow = {
  id: string;
  code: string;
  discountPercent: number;
  role: Role;
  userId: string | null;
  user: { name: string; email: string } | null;
  maxRedemptions: number | null;
  currentRedemptions: number;
  expiresAt: string | null;
  status: "active" | "disabled";
  createdAt: string;
};

type UserOption = { id: string; name: string; email: string };

const inputCls =
  "w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all";
const labelCls = "block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5";

function fmtDate(iso: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function CouponModal({
  initial,
  onClose,
  onSaved,
}: {
  initial: CouponRow | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [code, setCode] = useState(initial?.code ?? "");
  const [discountPercent, setDiscountPercent] = useState(initial?.discountPercent ?? 10);
  const [role, setRole] = useState<Role>(initial?.role ?? "both");
  const [maxRedemptions, setMaxRedemptions] = useState<string>(initial?.maxRedemptions != null ? String(initial.maxRedemptions) : "");
  const [expiresAt, setExpiresAt] = useState(initial?.expiresAt ? initial.expiresAt.slice(0, 10) : "");
  const [status, setStatus] = useState<"active" | "disabled">(initial?.status ?? "active");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Specific-user restriction — a search box against the existing admin
  // users list, since there's no dedicated typeahead endpoint for this.
  const [userQuery, setUserQuery] = useState("");
  const [userResults, setUserResults] = useState<UserOption[]>([]);
  const [searchingUsers, setSearchingUsers] = useState(false);
  const [selectedUser, setSelectedUser] = useState<UserOption | null>(initial?.user && initial.userId ? { id: initial.userId, name: initial.user.name, email: initial.user.email } : null);

  const searchUsers = async () => {
    if (!userQuery.trim()) return;
    setSearchingUsers(true);
    try {
      const roleFilter = role === "both" ? "" : `&role=${role}`;
      const res = await fetch(`/api/v1/admin/users?q=${encodeURIComponent(userQuery.trim())}${roleFilter}`);
      const json = await res.json().catch(() => null);
      setUserResults((json?.data ?? []).slice(0, 8));
    } catch {
      setUserResults([]);
    } finally {
      setSearchingUsers(false);
    }
  };

  const handleSave = async () => {
    if (!code.trim() || discountPercent < 0 || discountPercent > 100) return;
    setSaving(true);
    setError("");
    try {
      const body: Record<string, unknown> = {
        discountPercent: Number(discountPercent),
        role,
        userId: selectedUser?.id ?? null,
        maxRedemptions: maxRedemptions.trim() ? Number(maxRedemptions) : null,
        expiresAt: expiresAt || null,
      };
      if (!initial) body.code = code.trim();
      if (initial) body.status = status;

      const res = await fetch(
        initial ? `/api/v1/admin/membership-coupons/${initial.id}` : "/api/v1/admin/membership-coupons",
        {
          method: initial ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        },
      );
      if (res.ok) {
        onSaved();
        onClose();
      } else {
        const json = await res.json().catch(() => null);
        setError(json?.error?.message ?? "Something went wrong.");
      }
    } catch {
      setError("Something went wrong.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-slate-950/70 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-md max-h-[90vh] flex flex-col bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-slate-100 dark:border-slate-800 shrink-0">
          <h2 className="text-base font-black text-slate-900 dark:text-white">{initial ? "Edit Coupon" : "New Coupon"}</h2>
          <button onClick={onClose} className="p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800">
            <svg className="w-4.5 h-4.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          <div>
            <label className={labelCls}>Code {initial && <span className="text-slate-400 font-normal">— cannot be changed</span>}</label>
            <input
              className={`${inputCls} font-mono uppercase tracking-widest`}
              value={code}
              disabled={!!initial}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="e.g. SAVE25"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Discount %</label>
              <input
                type="number"
                min={0}
                max={100}
                className={inputCls}
                value={discountPercent}
                onChange={(e) => setDiscountPercent(Number(e.target.value))}
              />
            </div>
            <div>
              <label className={labelCls}>Applies To</label>
              <select className={inputCls} value={role} onChange={(e) => setRole(e.target.value as Role)}>
                <option value="both">Any account</option>
                <option value="creator">Creator only</option>
                <option value="organizer">Organizer only</option>
              </select>
            </div>
          </div>

          <div>
            <label className={labelCls}>Restrict to one user (optional)</label>
            {selectedUser ? (
              <div className="flex items-center justify-between px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-800 dark:text-white truncate">{selectedUser.name}</p>
                  <p className="text-xs text-slate-500 truncate">{selectedUser.email}</p>
                </div>
                <button type="button" onClick={() => setSelectedUser(null)} className="shrink-0 text-xs font-bold text-red-500 hover:underline ml-3">
                  Remove
                </button>
              </div>
            ) : (
              <>
                <div className="flex gap-2">
                  <input
                    className={inputCls}
                    value={userQuery}
                    onChange={(e) => setUserQuery(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && searchUsers()}
                    placeholder="Search by name or email"
                  />
                  <button
                    type="button"
                    onClick={searchUsers}
                    disabled={searchingUsers}
                    className="shrink-0 px-4 py-2 rounded-lg text-xs font-bold text-white bg-primary hover:bg-primary/90 disabled:opacity-60"
                  >
                    {searchingUsers ? "…" : "Search"}
                  </button>
                </div>
                {userResults.length > 0 && (
                  <div className="mt-2 rounded-lg border border-slate-200 dark:border-slate-700 divide-y divide-slate-100 dark:divide-slate-800 max-h-40 overflow-y-auto">
                    {userResults.map((u) => (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() => { setSelectedUser(u); setUserResults([]); setUserQuery(""); }}
                        className="w-full text-left px-3 py-2 hover:bg-slate-50 dark:hover:bg-slate-800/60"
                      >
                        <p className="text-xs font-bold text-slate-800 dark:text-white">{u.name}</p>
                        <p className="text-[11px] text-slate-500">{u.email}</p>
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Max Redemptions (optional)</label>
              <input
                type="number"
                min={1}
                className={inputCls}
                value={maxRedemptions}
                onChange={(e) => setMaxRedemptions(e.target.value)}
                placeholder="Unlimited"
              />
            </div>
            <div>
              <label className={labelCls}>Expires (optional)</label>
              <input type="date" className={inputCls} value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} />
            </div>
          </div>

          {initial && (
            <label className="flex items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-300">
              <input type="checkbox" checked={status === "active"} onChange={(e) => setStatus(e.target.checked ? "active" : "disabled")} className="rounded" />
              Active
            </label>
          )}

          {error && <p className="text-xs text-red-500">{error}</p>}
        </div>

        <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 shrink-0">
          <button
            onClick={handleSave}
            disabled={saving || !code.trim()}
            className="w-full py-3 rounded-xl text-sm font-black text-white bg-primary hover:bg-primary/90 transition-all disabled:opacity-60"
          >
            {saving ? "Saving..." : "Save Coupon"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function AdminMembershipCouponsPanel() {
  const [coupons, setCoupons] = useState<CouponRow[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [modal, setModal] = useState<{ open: boolean; row: CouponRow | null }>({ open: false, row: null });

  const load = () => {
    setLoading(true);
    setLoadError("");
    fetch("/api/v1/admin/membership-coupons")
      .then((r) => r.json().catch(() => null).then((json) => ({ ok: r.ok, json })))
      .then(({ ok, json }) => {
        if (!ok || !json?.data) {
          setCoupons(null);
          setLoadError(json?.error?.message ?? "Could not load membership coupons.");
          return;
        }
        setCoupons(json.data);
      })
      .catch(() => {
        setCoupons(null);
        setLoadError("Could not load membership coupons.");
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const t = setTimeout(load, 0);
    return () => clearTimeout(t);
  }, []);

  const deleteCoupon = async (id: string) => {
    if (!confirm("Delete this coupon? This cannot be undone.")) return;
    setActionError("");
    try {
      const res = await fetch(`/api/v1/admin/membership-coupons/${id}`, { method: "DELETE" });
      if (res.ok) {
        load();
      } else {
        const json = await res.json().catch(() => null);
        setActionError(json?.error?.message ?? "Could not delete coupon.");
      }
    } catch {
      setActionError("Could not delete coupon.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-xl font-black text-slate-900 dark:text-white">Membership Coupons</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Manage upgrade discount codes — scoped to creators, organizers, or a specific account, with tracked redemptions.</p>
        </div>
        <button onClick={() => setModal({ open: true, row: null })} className="px-4 py-2 rounded-lg text-xs font-bold text-white bg-primary hover:bg-primary/90 transition-all">
          + New Coupon
        </button>
      </div>

      {actionError && (
        <div className="p-3 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 text-xs text-red-600 dark:text-red-400">
          {actionError}
        </div>
      )}

      {loading ? (
        <SkeletonList rows={5} />
      ) : loadError || !coupons ? (
        <div className="p-4 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 flex items-center justify-between gap-3">
          <p className="text-xs text-red-600 dark:text-red-400">{loadError || "Could not load membership coupons."}</p>
          <button type="button" onClick={load} className="px-3 py-1.5 rounded-lg text-xs font-bold border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300">Retry</button>
        </div>
      ) : (
        <div className="glass rounded-2xl border border-slate-200/60 dark:border-slate-800/80 divide-y divide-slate-100 dark:divide-slate-800/60">
          {(coupons ?? []).map((c) => (
            <div key={c.id} className="flex items-center gap-4 p-4 flex-wrap">
              <div className="min-w-0 shrink-0">
                <p className="text-sm font-mono font-black text-slate-900 dark:text-white">{c.code}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">{c.discountPercent}% off</p>
              </div>
              <span className="text-[10px] font-bold uppercase tracking-wide px-2 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 shrink-0">
                {c.role === "both" ? "Any account" : c.role}
              </span>
              <div className="flex-1 min-w-[140px]">
                {c.user ? (
                  <>
                    <p className="text-xs font-bold text-slate-700 dark:text-slate-300 truncate">{c.user.name}</p>
                    <p className="text-[11px] text-slate-400 truncate">{c.user.email}</p>
                  </>
                ) : (
                  <p className="text-xs text-slate-400">Any user</p>
                )}
              </div>
              <div className="text-xs text-slate-500 shrink-0">
                {c.currentRedemptions}{c.maxRedemptions != null ? ` / ${c.maxRedemptions}` : ""} used
              </div>
              <div className="text-xs text-slate-500 shrink-0">Expires {fmtDate(c.expiresAt)}</div>
              <span className={`text-[10px] font-bold uppercase tracking-wide px-2 py-1 rounded-full shrink-0 ${c.status === "active" ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" : "bg-slate-200 dark:bg-slate-700 text-slate-500"}`}>
                {c.status}
              </span>
              <button onClick={() => setModal({ open: true, row: c })} className="shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-primary/40 hover:text-accent transition-all">
                Edit
              </button>
              <button onClick={() => deleteCoupon(c.id)} className="shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold text-red-500 border border-red-200 dark:border-red-900/40 hover:bg-red-50 dark:hover:bg-red-900/10 transition-all">
                Delete
              </button>
            </div>
          ))}
          {!coupons?.length && <p className="p-6 text-sm text-slate-400 text-center">No coupons yet.</p>}
        </div>
      )}

      {modal.open && (
        <CouponModal initial={modal.row} onClose={() => setModal({ open: false, row: null })} onSaved={load} />
      )}
    </div>
  );
}
