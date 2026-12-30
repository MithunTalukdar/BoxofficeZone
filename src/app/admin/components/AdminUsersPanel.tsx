"use client";

import { useEffect, useState } from "react";
import { SkeletonList } from "./Skeleton";
import AdminMembershipEditor from "./AdminMembershipEditor";

type AdminUser = {
  id: string;
  name: string;
  email: string;
  role: string;
  creatorMembership: string;
  organizerMembership: string;
  hasOrganizerAccount: boolean;
  isAdmin: boolean;
  suspended: boolean;
  createdAt: string;
  isVerified: boolean | null;
  submissionCount: number;
  festivalCount: number;
};

// Independent boolean (badge) toggle — mirrors AdminFestivalsPanel's SwitchToggle.
function SwitchToggle({ label, on, onClick, disabled }: { label: string; on: boolean; onClick: () => void; disabled?: boolean }) {
  return (
    <button type="button" disabled={disabled} onClick={onClick} className="flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed">
      <span className={`relative inline-flex h-5 w-9 shrink-0 rounded-full transition-colors duration-200 ${on ? "bg-primary" : "bg-slate-200 dark:bg-slate-700"}`}>
        <span className={`absolute top-0.5 left-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform duration-200 ${on ? "translate-x-4" : "translate-x-0"}`} />
      </span>
      <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 whitespace-nowrap">{label}</span>
    </button>
  );
}

export default function AdminUsersPanel() {
  const [users, setUsers] = useState<AdminUser[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<"" | "creator" | "organizer">("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    setLoadError("");
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (roleFilter) params.set("role", roleFilter);
    fetch(`/api/v1/admin/users?${params.toString()}`)
      .then((r) => r.json().then((json) => ({ ok: r.ok, json })))
      .then(({ ok, json }) => {
        if (!ok || !Array.isArray(json?.data)) {
          setUsers(null);
          setLoadError(json?.error?.message ?? "Could not load users.");
          return;
        }
        setUsers(json.data);
      })
      .catch(() => { setUsers(null); setLoadError("Could not load users."); })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, roleFilter]);

  const patch = async (userId: string, body: Record<string, unknown>) => {
    setBusyId(userId);
    setActionError("");
    try {
      const res = await fetch("/api/v1/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, ...body }),
      });
      if (res.ok) {
        setUsers(prev => prev?.map(u => u.id === userId ? { ...u, ...body } as AdminUser : u) ?? prev);
      } else {
        const json = await res.json().catch(() => null);
        setActionError(json?.error?.message ?? "Could not update user.");
      }
    } catch {
      setActionError("Could not update user.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">Users</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Manage creators and organizers, memberships, and suspensions.</p>
      </div>

      <div className="glass rounded-lg p-4 flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder="Search by name or email…"
          className="flex-1 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
        />
        <select
          value={roleFilter}
          onChange={e => setRoleFilter(e.target.value as typeof roleFilter)}
          className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
        >
          <option value="">All Roles</option>
          <option value="creator">Creator</option>
          <option value="organizer">Organizer</option>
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
      ) : !users || users.length === 0 ? (
        <div className="glass rounded-lg p-8 text-center text-sm text-slate-500">No users found.</div>
      ) : (
        <div className="glass rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 text-left">
                  <th className="px-4 py-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">User</th>
                  <th className="px-4 py-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Role</th>
                  <th className="px-4 py-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Creator Tier</th>
                  <th className="px-4 py-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Organizer Tier</th>
                  <th className="px-4 py-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Activity</th>
                  <th className="px-4 py-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Status</th>
                  <th className="px-4 py-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Verified</th>
                  <th className="px-4 py-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map(u => (
                  <tr key={u.id} className="border-b border-slate-50 dark:border-slate-800/60 last:border-0">
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-800 dark:text-white">{u.name}{u.isAdmin && <span className="ml-1.5 text-[9px] font-black text-accent">ADMIN</span>}</p>
                      <p className="text-xs text-slate-400">{u.email}</p>
                    </td>
                    <td className="px-4 py-3 capitalize text-slate-600 dark:text-slate-300">{u.role}{u.hasOrganizerAccount && u.role === "creator" ? " + organizer" : ""}</td>
                    <td className="px-4 py-3">
                      <AdminMembershipEditor
                        userId={u.id}
                        role="creator"
                        currentPlan={u.creatorMembership}
                        disabled={busyId === u.id}
                        onChanged={(planId) => setUsers(prev => prev?.map(x => x.id === u.id ? { ...x, creatorMembership: planId } : x) ?? prev)}
                      />
                    </td>
                    <td className="px-4 py-3">
                      <AdminMembershipEditor
                        userId={u.id}
                        role="organizer"
                        currentPlan={u.organizerMembership}
                        disabled={busyId === u.id}
                        onChanged={(planId) => setUsers(prev => prev?.map(x => x.id === u.id ? { ...x, organizerMembership: planId } : x) ?? prev)}
                      />
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {u.submissionCount} submissions{u.festivalCount ? ` · ${u.festivalCount} festivals` : ""}
                    </td>
                    <td className="px-4 py-3">
                      {u.suspended ? (
                        <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-[#e22635]/10 text-[#e22635]">Suspended</span>
                      ) : (
                        <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-[#1cac78]/10 text-[#1cac78]">Active</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {u.isVerified !== null ? (
                        <SwitchToggle
                          label="Verified"
                          on={u.isVerified}
                          disabled={busyId === u.id}
                          onClick={() => patch(u.id, { isVerified: !u.isVerified })}
                        />
                      ) : (
                        <span className="text-slate-300 dark:text-slate-700">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        disabled={busyId === u.id}
                        onClick={() => patch(u.id, { suspended: !u.suspended })}
                        className={`text-[11px] font-bold px-2.5 py-1.5 rounded-lg border transition-all disabled:opacity-50 ${u.suspended
                          ? "border-[#1cac78]/30 text-[#1cac78] hover:bg-[#1cac78]/10"
                          : "border-[#e22635]/30 text-[#e22635] hover:bg-[#e22635]/10"}`}
                      >
                        {u.suspended ? "Unsuspend" : "Suspend"}
                      </button>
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
