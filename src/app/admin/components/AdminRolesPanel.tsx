"use client";

import { Fragment, useEffect, useState } from "react";
import { SkeletonList } from "./Skeleton";
import { ADMIN_CHANNELS } from "./channels";

type Permission = { channel: string; canView: boolean; canEdit: boolean; canDelete: boolean };
type Role = { id: string; name: string; description: string | null; adminCount: number; canImpersonate: boolean; permissions: Permission[] };
type Admin = {
  id: string;
  name: string;
  email: string;
  isSuperAdmin: boolean;
  suspended: boolean;
  createdAt: string;
  role: { id: string; name: string } | null;
};

type PermGrid = Record<string, { canView: boolean; canEdit: boolean; canDelete: boolean }>;

function emptyGrid(): PermGrid {
  return Object.fromEntries(ADMIN_CHANNELS.map((c) => [c.id, { canView: false, canEdit: false, canDelete: false }]));
}

function gridFromPermissions(permissions: Permission[]): PermGrid {
  const grid = emptyGrid();
  for (const p of permissions) grid[p.channel] = { canView: p.canView, canEdit: p.canEdit, canDelete: p.canDelete };
  return grid;
}

const CHANNEL_GROUPS = Array.from(new Set(ADMIN_CHANNELS.map((c) => c.group)));

function PermissionGrid({ grid, onChange, disabled }: { grid: PermGrid; onChange: (next: PermGrid) => void; disabled?: boolean }) {
  const toggle = (channel: string, key: "canView" | "canEdit" | "canDelete") => {
    const current = grid[channel];
    const nextVal = !current[key];
    const next = { ...current, [key]: nextVal };
    // Edit/delete imply view — no point granting an action on a channel the
    // role can't even see.
    if ((key === "canEdit" || key === "canDelete") && nextVal) next.canView = true;
    if (key === "canView" && !nextVal) {
      next.canEdit = false;
      next.canDelete = false;
    }
    onChange({ ...grid, [channel]: next });
  };

  return (
    <div className="rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden">
      <div className="overflow-x-auto max-h-[420px] overflow-y-auto">
        <table className="w-full text-sm">
          <thead className="sticky top-0 bg-slate-50 dark:bg-slate-800/90 backdrop-blur z-10">
            <tr className="text-left">
              <th className="px-3 py-2 text-[10px] font-black text-slate-400 uppercase tracking-wider">Channel</th>
              <th className="px-3 py-2 text-[10px] font-black text-slate-400 uppercase tracking-wider text-center">View</th>
              <th className="px-3 py-2 text-[10px] font-black text-slate-400 uppercase tracking-wider text-center">Edit</th>
              <th className="px-3 py-2 text-[10px] font-black text-slate-400 uppercase tracking-wider text-center">Delete</th>
            </tr>
          </thead>
          <tbody>
            {CHANNEL_GROUPS.map((group) => (
              <Fragment key={group || "ungrouped"}>
                {group && (
                  <tr key={`g-${group}`} className="bg-slate-50/60 dark:bg-slate-800/40">
                    <td colSpan={4} className="px-3 py-1 text-[9px] font-black text-slate-400 uppercase tracking-widest">{group}</td>
                  </tr>
                )}
                {ADMIN_CHANNELS.filter((c) => c.group === group).map((c) => {
                  const p = grid[c.id];
                  return (
                    <tr key={c.id} className="border-t border-slate-100 dark:border-slate-800/60">
                      <td className="px-3 py-1.5 text-slate-700 dark:text-slate-300 font-semibold">{c.label}</td>
                      {(["canView", "canEdit", "canDelete"] as const).map((key) => (
                        <td key={key} className="px-3 py-1.5 text-center">
                          <input
                            type="checkbox"
                            disabled={disabled}
                            checked={p[key]}
                            onChange={() => toggle(c.id, key)}
                            className="w-4 h-4 accent-primary cursor-pointer disabled:cursor-not-allowed"
                          />
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function RoleEditor({ role, onClose, onSaved }: { role: Role | null; onClose: () => void; onSaved: (role: Role) => void }) {
  const [name, setName] = useState(role?.name ?? "");
  const [description, setDescription] = useState(role?.description ?? "");
  const [grid, setGrid] = useState<PermGrid>(role ? gridFromPermissions(role.permissions) : emptyGrid());
  const [canImpersonate, setCanImpersonate] = useState(role?.canImpersonate ?? false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    if (!name.trim()) {
      setError("Name is required.");
      return;
    }
    setSaving(true);
    setError(null);
    const permissions = ADMIN_CHANNELS.map((c) => ({ channel: c.id, ...grid[c.id] }));
    try {
      const res = await fetch(role ? `/api/v1/admin/roles/${role.id}` : "/api/v1/admin/roles", {
        method: role ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), description: description.trim() || null, permissions, canImpersonate }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setError(json?.error?.message ?? "Something went wrong.");
        return;
      }
      onSaved(json.data);
    } catch {
      setError("Could not save role.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm" onClick={onClose}>
      <div
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-5 sm:p-6 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-black text-slate-900 dark:text-white">{role ? "Edit Role" : "Create Role"}</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-500">Role Name</label>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Support Moderator"
              className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-800 dark:text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-500">Description (optional)</label>
            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What this role is for"
              className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-800 dark:text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20"
            />
          </div>
        </div>

        <PermissionGrid grid={grid} onChange={setGrid} disabled={saving} />

        <label className="flex items-start gap-2.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3.5 py-3 cursor-pointer">
          <input
            type="checkbox"
            checked={canImpersonate}
            disabled={saving}
            onChange={(e) => setCanImpersonate(e.target.checked)}
            className="w-4 h-4 mt-0.5 accent-primary cursor-pointer disabled:cursor-not-allowed"
          />
          <span>
            <span className="block text-sm font-bold text-slate-700 dark:text-slate-200">Allow impersonation</span>
            <span className="block text-xs text-slate-400 mt-0.5">Lets admins with this role click &quot;Access&quot; on a creator or festival organizer to log in as them, for support and troubleshooting. Always available to superadmins.</span>
          </span>
        </label>

        {error && <p className="text-xs font-semibold text-[#e22635]">{error}</p>}

        <div className="flex justify-end gap-2 pt-1">
          <button onClick={onClose} className="px-4 py-2 rounded-lg text-sm font-bold text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all">
            Cancel
          </button>
          <button
            onClick={submit}
            disabled={saving}
            className="px-4 py-2 rounded-lg text-sm font-bold bg-primary text-white hover:bg-primary/90 disabled:opacity-50 transition-all"
          >
            {saving ? "Saving…" : role ? "Save Changes" : "Create Role"}
          </button>
        </div>
      </div>
    </div>
  );
}

function RolesTab() {
  const [roles, setRoles] = useState<Role[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [editing, setEditing] = useState<Role | null | undefined>(undefined);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    setLoadError("");
    fetch("/api/v1/admin/roles")
      .then((r) => r.json().catch(() => null).then((json) => ({ ok: r.ok, json })))
      .then(({ ok, json }) => {
        if (!ok || !json?.data) {
          setRoles(null);
          setLoadError(json?.error?.message ?? "Could not load roles.");
          return;
        }
        setRoles(json.data);
      })
      .catch(() => {
        setRoles(null);
        setLoadError("Could not load roles.");
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, []);

  const remove = async (role: Role) => {
    if (role.adminCount > 0) {
      setNotice(`"${role.name}" is still assigned to ${role.adminCount} admin${role.adminCount === 1 ? "" : "s"}. Reassign or revoke them first.`);
      return;
    }
    if (!confirm(`Delete role "${role.name}"? This can't be undone.`)) return;
    setBusyId(role.id);
    setActionError("");
    try {
      const res = await fetch(`/api/v1/admin/roles/${role.id}`, { method: "DELETE" });
      const json = await res.json().catch(() => null);
      if (res.ok) setRoles((prev) => prev?.filter((r) => r.id !== role.id) ?? prev);
      else setActionError(json?.error?.message ?? "Could not delete role.");
    } catch {
      setActionError("Could not delete role.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-500 dark:text-slate-400">Roles bundle per-channel view/edit/delete permissions, assignable to any admin.</p>
        <button
          onClick={() => setEditing(null)}
          className="px-3.5 py-2 rounded-lg text-xs font-bold bg-primary text-white hover:bg-primary/90 transition-all shrink-0"
        >
          + Create Role
        </button>
      </div>

      {notice && (
        <div className="rounded-lg bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 px-3.5 py-2.5 text-xs font-semibold text-amber-700 dark:text-amber-400 flex items-start justify-between gap-2">
          <span>{notice}</span>
          <button onClick={() => setNotice(null)} className="shrink-0 text-amber-500 hover:text-amber-700">✕</button>
        </div>
      )}

      {actionError && (
        <div className="p-3 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 text-xs text-red-600 dark:text-red-400">
          {actionError}
        </div>
      )}

      {loading ? (
        <div className="glass rounded-lg p-6"><SkeletonList rows={3} /></div>
      ) : loadError ? (
        <div className="p-4 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 flex items-center justify-between gap-3">
          <p className="text-xs text-red-600 dark:text-red-400">{loadError}</p>
          <button type="button" onClick={load} className="px-3 py-1.5 rounded-lg text-xs font-bold border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300">Retry</button>
        </div>
      ) : !roles || roles.length === 0 ? (
        <div className="glass rounded-lg p-8 text-center text-sm text-slate-500">No roles yet. Create one to get started.</div>
      ) : (
        <div className="grid sm:grid-cols-2 gap-3">
          {roles.map((role) => {
            const granted = role.permissions.filter((p) => p.canView).length;
            return (
              <div key={role.id} className="glass rounded-lg p-4 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-bold text-slate-800 dark:text-white">{role.name}</p>
                    {role.description && <p className="text-xs text-slate-400 mt-0.5">{role.description}</p>}
                  </div>
                  <span className="shrink-0 text-[10px] font-black px-2 py-0.5 rounded-full bg-primary/10 text-accent">
                    {role.adminCount} admin{role.adminCount === 1 ? "" : "s"}
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  {granted} channel{granted === 1 ? "" : "s"} granted
                  {role.canImpersonate && <span className="ml-1.5 text-accent font-semibold">&middot; Can impersonate</span>}
                </p>
                <div className="flex gap-2 pt-1">
                  <button
                    onClick={() => setEditing(role)}
                    disabled={busyId === role.id}
                    className="text-[11px] font-bold px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 transition-all"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => remove(role)}
                    disabled={busyId === role.id}
                    className="text-[11px] font-bold px-2.5 py-1.5 rounded-lg border border-[#e22635]/30 text-[#e22635] hover:bg-[#e22635]/10 disabled:opacity-50 transition-all"
                  >
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {editing !== undefined && (
        <RoleEditor
          role={editing}
          onClose={() => setEditing(undefined)}
          onSaved={(saved) => {
            setRoles((prev) => {
              if (!prev) return [saved];
              const exists = prev.some((r) => r.id === saved.id);
              return exists ? prev.map((r) => (r.id === saved.id ? saved : r)) : [...prev, saved];
            });
            setEditing(undefined);
          }}
        />
      )}
    </div>
  );
}

function AdminsTab({ selfId, roles }: { selfId: string; roles: Role[] }) {
  const [admins, setAdmins] = useState<Admin[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteName, setInviteName] = useState("");
  const [inviteRoleId, setInviteRoleId] = useState("");
  const [inviting, setInviting] = useState(false);

  const load = () => {
    setLoading(true);
    setLoadError("");
    fetch("/api/v1/admin/admins")
      .then((r) => r.json().catch(() => null).then((json) => ({ ok: r.ok, json })))
      .then(({ ok, json }) => {
        if (!ok || !json?.data) {
          setAdmins(null);
          setLoadError(json?.error?.message ?? "Could not load admins.");
          return;
        }
        setAdmins(json.data);
      })
      .catch(() => {
        setAdmins(null);
        setLoadError("Could not load admins.");
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, []);

  const invite = async () => {
    if (!inviteEmail.trim()) {
      setError("Enter an email address.");
      return;
    }
    setInviting(true);
    setError(null);
    try {
      const res = await fetch("/api/v1/admin/admins", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: inviteEmail.trim(), name: inviteName.trim() || undefined, roleId: inviteRoleId || null }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setError(json?.error?.message ?? "Something went wrong.");
        return;
      }
      setAdmins((prev) => (prev ? [...prev, json.data] : [json.data]));
      setInviteEmail("");
      setInviteName("");
      setInviteRoleId("");
    } catch {
      setError("Could not grant admin access.");
    } finally {
      setInviting(false);
    }
  };

  const patch = async (id: string, body: Record<string, unknown>) => {
    setBusyId(id);
    setError(null);
    try {
      const res = await fetch(`/api/v1/admin/admins/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setError(json?.error?.message ?? "Something went wrong.");
        return;
      }
      setAdmins((prev) => prev?.map((a) => (a.id === id ? json.data : a)) ?? prev);
    } catch {
      setError("Could not update admin access.");
    } finally {
      setBusyId(null);
    }
  };

  const revoke = async (admin: Admin) => {
    if (!confirm(`Revoke admin access for ${admin.name} (${admin.email})?`)) return;
    setBusyId(admin.id);
    setError(null);
    try {
      const res = await fetch(`/api/v1/admin/admins/${admin.id}`, { method: "DELETE" });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setError(json?.error?.message ?? "Something went wrong.");
        return;
      }
      setAdmins((prev) => prev?.filter((a) => a.id !== admin.id) ?? prev);
    } catch {
      setError("Could not revoke admin access.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="glass rounded-lg p-4 space-y-3">
        <p className="text-sm font-bold text-slate-700 dark:text-slate-200">Grant Admin Access</p>
        <div className="grid sm:grid-cols-[1.2fr_1fr_1fr_auto] gap-2">
          <input
            type="email"
            value={inviteEmail}
            onChange={(e) => setInviteEmail(e.target.value)}
            placeholder="email@example.com"
            className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-800 dark:text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20"
          />
          <input
            value={inviteName}
            onChange={(e) => setInviteName(e.target.value)}
            placeholder="Name (optional)"
            className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-800 dark:text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20"
          />
          <select
            value={inviteRoleId}
            onChange={(e) => setInviteRoleId(e.target.value)}
            className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-800 dark:text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20"
          >
            <option value="">Full access (no role)</option>
            {roles.map((r) => (
              <option key={r.id} value={r.id}>{r.name}</option>
            ))}
          </select>
          <button
            onClick={invite}
            disabled={inviting}
            className="px-4 py-2 rounded-lg text-sm font-bold bg-primary text-white hover:bg-primary/90 disabled:opacity-50 transition-all whitespace-nowrap"
          >
            {inviting ? "Sending…" : "Grant Access"}
          </button>
        </div>
        <p className="text-xs text-slate-400">
          If the email has no BoxOfficeZone account yet, one is created and they&apos;re emailed a login link. Existing accounts get admin access added immediately.
        </p>
      </div>

      {error && <p className="text-xs font-semibold text-[#e22635]">{error}</p>}

      {loading ? (
        <div className="glass rounded-lg p-6"><SkeletonList rows={4} /></div>
      ) : loadError ? (
        <div className="p-4 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 flex items-center justify-between gap-3">
          <p className="text-xs text-red-600 dark:text-red-400">{loadError}</p>
          <button type="button" onClick={load} className="px-3 py-1.5 rounded-lg text-xs font-bold border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300">Retry</button>
        </div>
      ) : !admins || admins.length === 0 ? (
        <div className="glass rounded-lg p-8 text-center text-sm text-slate-500">No admins yet.</div>
      ) : (
        <div className="glass rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 text-left">
                  <th className="px-4 py-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Admin</th>
                  <th className="px-4 py-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Access</th>
                  <th className="px-4 py-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody>
                {admins.map((a) => {
                  const isSelf = a.id === selfId;
                  return (
                    <tr key={a.id} className="border-b border-slate-50 dark:border-slate-800/60 last:border-0">
                      <td className="px-4 py-3">
                        <p className="font-bold text-slate-800 dark:text-white">
                          {a.name}
                          {isSelf && <span className="ml-1.5 text-[9px] font-black text-slate-400">(you)</span>}
                        </p>
                        <p className="text-xs text-slate-400">{a.email}</p>
                      </td>
                      <td className="px-4 py-3">
                        {a.isSuperAdmin ? (
                          <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-[#e22635]/10 text-[#e22635]">Superadmin</span>
                        ) : (
                          <select
                            value={a.role?.id ?? ""}
                            disabled={busyId === a.id}
                            onChange={(e) => patch(a.id, { roleId: e.target.value || null })}
                            className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 focus:outline-none focus:border-primary disabled:opacity-50"
                          >
                            <option value="">Full access (no role)</option>
                            {roles.map((r) => (
                              <option key={r.id} value={r.id}>{r.name}</option>
                            ))}
                          </select>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-2">
                          <button
                            disabled={busyId === a.id || isSelf}
                            onClick={() => patch(a.id, { isSuperAdmin: !a.isSuperAdmin })}
                            className="text-[11px] font-bold px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                          >
                            {a.isSuperAdmin ? "Demote from Superadmin" : "Make Superadmin"}
                          </button>
                          <button
                            disabled={busyId === a.id || isSelf}
                            onClick={() => revoke(a)}
                            className="text-[11px] font-bold px-2.5 py-1.5 rounded-lg border border-[#e22635]/30 text-[#e22635] hover:bg-[#e22635]/10 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
                          >
                            Revoke
                          </button>
                        </div>
                      </td>
                    </tr>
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

export default function AdminRolesPanel({ selfId }: { selfId: string }) {
  const [tab, setTab] = useState<"roles" | "admins">("admins");
  const [roles, setRoles] = useState<Role[]>([]);

  useEffect(() => {
    fetch("/api/v1/admin/roles")
      .then((r) => r.json().catch(() => null).then((json) => ({ ok: r.ok, json })))
      .then(({ ok, json }) => { if (ok && json?.data) setRoles(json.data); })
      .catch(() => {});
  }, [tab]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">Admin Access</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Create roles with per-channel view/edit/delete permissions, and assign them to admins by email.</p>
      </div>

      <div className="flex gap-1 border-b border-slate-100 dark:border-slate-800">
        {(["admins", "roles"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2.5 text-sm font-bold border-b-2 transition-all -mb-px ${
              tab === t ? "border-primary text-accent" : "border-transparent text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
            }`}
          >
            {t === "admins" ? "Admins" : "Roles"}
          </button>
        ))}
      </div>

      {tab === "roles" ? <RolesTab /> : <AdminsTab selfId={selfId} roles={roles} />}
    </div>
  );
}
