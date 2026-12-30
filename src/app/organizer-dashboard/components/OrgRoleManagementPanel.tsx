"use client";

import { usePanelRequest } from "@/hooks/usePanelRequest";
import { PanelLoadingState } from "@/components/dashboard/WorkspaceAccessLoader";

import { useState } from "react";
import {
  DEFAULT_ROLE_PRESETS,
  NONE_PERMISSIONS,
  PERMISSION_AREAS,
  PERMISSION_LEVELS,
  normalizePermissions,
  type PermissionArea,
  type PermissionLevel,
  type RolePermissions,
} from "@/lib/organizer-roles";

type Role = { id: string; name: string; isDefault: boolean; permissions: RolePermissions; _count?: { teamMembers: number } };
type TeamMember = { id: string; name: string; email: string; status: "invited" | "active" | "suspended"; roleId: string; role: { id: string; name: string }; hasLogin?: boolean };

type Tab = "dashboard" | "team" | "roles";

const STATUS_LABEL: Record<TeamMember["status"], string> = { invited: "Pending", active: "Active", suspended: "Suspended" };
const STATUS_CLASS: Record<TeamMember["status"], string> = {
  invited: "bg-amber-500/10 text-amber-600",
  active: "bg-[#1cac78]/10 text-[#1cac78]",
  suspended: "bg-red-500/10 text-red-500",
};

function StatTile({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-5">
      <p className="text-2xl font-black text-slate-900 dark:text-white">{value}</p>
      <p className="text-xs text-slate-500 mt-1">{label}</p>
    </div>
  );
}

function PermissionRadioGroup({
  name,
  value,
  onChange,
  compact,
  disabled = false,
}: {
  name: string;
  value: PermissionLevel;
  onChange: (v: PermissionLevel) => void;
  compact?: boolean;
  disabled?: boolean;
}) {
  return (
    <div
      role="radiogroup"
      className={`inline-flex rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden shrink-0 ${compact ? "" : "w-36"} ${disabled ? "opacity-60" : ""}`}
    >
      {PERMISSION_LEVELS.map((l, i) => {
        const active = value === l.id;
        return (
          <label
            key={l.id}
            title={l.description}
            className={`${disabled ? "cursor-not-allowed" : "cursor-pointer"} flex items-center justify-center text-center font-bold transition-colors ${compact ? "px-2 py-1 text-[10px] w-8" : "flex-1 px-2 py-1.5 text-[11px]"} ${
              active ? "bg-primary text-white" : "bg-slate-50 dark:bg-slate-800 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-700"
            } ${i > 0 ? "border-l border-slate-200 dark:border-slate-700" : ""}`}
          >
            <input
              type="radio"
              name={name}
              value={l.id}
              checked={active}
              disabled={disabled}
              onChange={() => !disabled && onChange(l.id)}
              className="sr-only"
            />
            {compact ? l.label[0] : l.label}
          </label>
        );
      })}
    </div>
  );
}

export default function OrgRoleManagementPanel({ canManageRoles = true }: { canManageRoles?: boolean }) {
  const [tab, setTab] = useState<Tab>("dashboard");
  const [roles, setRoles] = useState<Role[]>([]);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);

  const { loading, failed: loadFailed, reload: loadAll } = usePanelRequest("mount", async signal => {
    const [rolesRes, membersRes] = await Promise.all([fetch("/api/v1/organizer/roles", { signal }), fetch("/api/v1/organizer/team-members", { signal })]);
    const rolesJson = await rolesRes.json().catch(() => ({ data: [] }));
    const membersJson = await membersRes.json().catch(() => ({ data: [] }));
    if (!rolesRes.ok || !membersRes.ok) throw new Error("Dashboard data unavailable");
    if (signal.aborted) return;
    setRoles((rolesJson.data ?? []).map((r: Role) => ({ ...r, permissions: normalizePermissions(r.permissions) })));
    setTeamMembers(membersJson.data ?? []);
  });



  const totalUsers = teamMembers.length;
  const activeUsers = teamMembers.filter((m) => m.status === "active").length;
  const pendingInvitations = teamMembers.filter((m) => m.status === "invited").length;
  const customRoles = roles.filter((r) => !r.isDefault).length;
  const permissionSummary = PERMISSION_AREAS
    .map((a) => ({ area: a, count: roles.filter((r) => r.permissions[a.id] === "manage").length }))
    .filter((s) => s.count > 0)
    .map((s) => `${s.count} role${s.count !== 1 ? "s" : ""} manage ${s.area.label}`)
    .join(" · ") || "No roles with Manage-level access yet.";

  if (loadFailed) return <div role="alert" className="glass rounded-xl p-5">Unable to load this section. <button className="font-bold underline" onClick={loadAll}>Try again</button></div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">Team & Roles</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Manage the people who help run your festival and what they can access.</p>
      </div>

      <div className="flex items-center gap-1 border-b border-slate-100 dark:border-slate-800">
        {([
          ["dashboard", "Dashboard"],
          ["team", "Team Members"],
          ["roles", "Roles & Permissions"],
        ] as [Tab, string][]).map(([id, label]) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`px-4 py-2.5 text-xs font-bold border-b-2 transition-all ${tab === id ? "border-primary text-accent" : "border-transparent text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"}`}
          >
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <PanelLoadingState label="Loading Team & Roles…" subtitle="Syncing workspace members and role permissions" rows={3} />
      ) : tab === "dashboard" ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <StatTile label="Total Users" value={totalUsers} />
            <StatTile label="Active Users" value={activeUsers} />
            <StatTile label="Pending Invitations" value={pendingInvitations} />
            <StatTile label="Custom Roles" value={customRoles} />
          </div>
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-5">
            <p className="font-bold text-slate-800 dark:text-white">Permission Summary</p>
            <p className="text-xs text-slate-500 mt-1">{permissionSummary}</p>
          </div>
        </div>
      ) : tab === "team" ? (
        <TeamMembersTab teamMembers={teamMembers} roles={roles} onChange={loadAll} />
      ) : (
        <RolesTab roles={roles} onChange={loadAll} canManageRoles={canManageRoles} />
      )}
    </div>
  );
}

/* ── Team Members tab ──────────────────────────────────────────── */

function TeamMembersTab({ teamMembers, roles, onChange }: { teamMembers: TeamMember[]; roles: Role[]; onChange: () => void }) {
  const [showNew, setShowNew] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", email: "", roleId: "" });
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const resetForm = () => setForm({ name: "", email: "", roleId: roles[0]?.id ?? "" });

  const openNew = () => {
    resetForm();
    setEditingId(null);
    setShowNew(true);
    setSaveError(null);
  };

  const openEdit = (m: TeamMember) => {
    setForm({ name: m.name, email: m.email, roleId: m.roleId });
    setEditingId(m.id);
    setShowNew(true);
    setSaveError(null);
  };

  const handleSave = async () => {
    if (!form.name || !form.email || !form.roleId) return;
    setSaving(true);
    setSaveError(null);
    try {
      const res = await fetch(editingId ? `/api/v1/organizer/team-members/${editingId}` : "/api/v1/organizer/team-members", {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        setSaveError(json.error?.message ?? "Failed to save team member.");
        return;
      }
      await onChange();
      setShowNew(false);
      setEditingId(null);
    } finally {
      setSaving(false);
    }
  };

  const setStatus = async (id: string, status: TeamMember["status"]) => {
    setBusyId(id);
    await fetch(`/api/v1/organizer/team-members/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    }).catch(() => null);
    await onChange();
    setBusyId(null);
  };

  const resendInvite = async (id: string) => {
    setBusyId(id);
    await fetch(`/api/v1/organizer/team-members/${id}/resend-invite`, { method: "POST" }).catch(() => null);
    setBusyId(null);
  };

  const [loginInviteMessage, setLoginInviteMessage] = useState<{ id: string; text: string } | null>(null);

  const sendLoginInvite = async (id: string) => {
    setBusyId(id);
    setLoginInviteMessage(null);
    try {
      const res = await fetch(`/api/v1/organizer/team-members/${id}/invite-login`, { method: "POST" });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setLoginInviteMessage({ id, text: json.error?.message ?? "Failed to send login invite." });
        return;
      }
      setLoginInviteMessage({ id, text: json.data?.resent ? "Login details resent." : json.data?.linkedExisting ? "Team access added to their existing account." : "Login invite sent." });
      await onChange();
    } finally {
      setBusyId(null);
    }
  };

  const removeMember = async (id: string) => {
    setBusyId(id);
    await fetch(`/api/v1/organizer/team-members/${id}`, { method: "DELETE" }).catch(() => null);
    await onChange();
    setBusyId(null);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-500">{teamMembers.length} team member{teamMembers.length !== 1 ? "s" : ""}</p>
        <button
          onClick={openNew}
          disabled={roles.length === 0}
          className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-white text-xs font-bold hover:bg-primary/90 transition-all disabled:opacity-50"
        >
          + Add Team Member
        </button>
      </div>

      {roles.length === 0 && <p className="text-xs text-amber-600">Create a role first before adding team members.</p>}

      {teamMembers.map((m) => (
        <div key={m.id} className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-5 space-y-3">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <p className="font-bold text-slate-800 dark:text-white">{m.name}</p>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${STATUS_CLASS[m.status]}`}>{STATUS_LABEL[m.status]}</span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">{m.email}</p>
              <p className="text-xs font-bold text-accent mt-1">{m.role.name}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0 justify-end">
              <button onClick={() => openEdit(m)} className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-[10px] font-bold text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all">Edit</button>
              {m.status === "suspended" ? (
                <button disabled={busyId === m.id} onClick={() => setStatus(m.id, "active")} className="px-2.5 py-1 rounded-lg border border-[#1cac78]/30 text-[10px] font-bold text-[#1cac78] hover:bg-[#1cac78]/8 transition-all disabled:opacity-50">Reactivate</button>
              ) : (
                <button disabled={busyId === m.id} onClick={() => setStatus(m.id, "suspended")} className="px-2.5 py-1 rounded-lg border border-amber-500/30 text-[10px] font-bold text-amber-600 hover:bg-amber-500/8 transition-all disabled:opacity-50">Suspend</button>
              )}
              {m.status === "invited" && (
                <button disabled={busyId === m.id} onClick={() => resendInvite(m.id)} className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-[10px] font-bold text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all disabled:opacity-50">Resend Invite</button>
              )}
              <button disabled={busyId === m.id} onClick={() => sendLoginInvite(m.id)} className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-[10px] font-bold text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all disabled:opacity-50">
                {m.hasLogin ? "Resend Login Details" : "Send Login Invite"}
              </button>
              <button disabled={busyId === m.id} onClick={() => removeMember(m.id)} className="px-2.5 py-1 rounded-lg border border-red-500/30 text-[10px] font-bold text-red-500 hover:bg-red-500/8 transition-all disabled:opacity-50">Remove</button>
            </div>
          </div>
          {loginInviteMessage?.id === m.id && (
            <p className="text-[10px] font-bold text-accent text-right">{loginInviteMessage.text}</p>
          )}
        </div>
      ))}

      {showNew && (
        <div className="bg-white dark:bg-slate-900 border border-primary/30 rounded-2xl p-6 space-y-4">
          <h2 className="font-bold text-slate-800 dark:text-white">{editingId ? "Edit Team Member" : "Add Team Member"}</h2>
          <div>
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wide">Name</label>
            <input type="text" value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} placeholder="Jane Doe" className="mt-1 w-full px-3 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" />
          </div>
          <div>
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wide">Email</label>
            <input type="email" value={form.email} onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} placeholder="jane@example.com" className="mt-1 w-full px-3 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" />
          </div>
          <div>
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wide">Role</label>
            <select value={form.roleId} onChange={(e) => setForm((p) => ({ ...p, roleId: e.target.value }))} className="mt-1 w-full px-3 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30">
              {roles.map((r) => (
                <option key={r.id} value={r.id}>{r.name}</option>
              ))}
            </select>
          </div>
          {saveError && <p className="text-xs font-bold text-red-500">{saveError}</p>}
          <div className="flex gap-2 justify-end">
            <button onClick={() => { setShowNew(false); setEditingId(null); setSaveError(null); }} className="px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all">Cancel</button>
            <button onClick={handleSave} disabled={saving} className="px-4 py-2.5 rounded-lg bg-primary text-white text-xs font-bold hover:bg-primary/90 transition-all disabled:opacity-60">
              {saving ? "Saving…" : editingId ? "Save Changes" : "Add Team Member"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ── Roles & Permissions tab ──────────────────────────────────────────── */

function RolesTab({ roles, onChange, canManageRoles = true }: { roles: Role[]; onChange: () => void; canManageRoles?: boolean }) {
  const [view, setView] = useState<"list" | "matrix">("list");
  const [showNew, setShowNew] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [permissions, setPermissions] = useState<RolePermissions>({ ...NONE_PERMISSIONS });
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const openNew = () => {
    setName("");
    setPermissions({ ...NONE_PERMISSIONS });
    setEditingId(null);
    setShowNew(true);
    setSaveError(null);
  };

  const openEdit = (r: Role) => {
    setName(r.name);
    setPermissions({ ...r.permissions });
    setEditingId(r.id);
    setShowNew(true);
    setSaveError(null);
  };

  const applyPreset = (presetName: string) => {
    const preset = DEFAULT_ROLE_PRESETS.find((p) => p.name === presetName);
    if (!preset) return;
    setName(preset.name);
    setPermissions({ ...preset.permissions });
  };

  const handleSave = async () => {
    if (!canManageRoles || !name) return;
    setSaving(true);
    setSaveError(null);
    try {
      const res = await fetch(editingId ? `/api/v1/organizer/roles/${editingId}` : "/api/v1/organizer/roles", {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingId ? { name, permissions } : { name, permissions, isDefault: DEFAULT_ROLE_PRESETS.some((p) => p.name === name) }),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        setSaveError(json.error?.message ?? "Failed to save role.");
        return;
      }
      await onChange();
      setShowNew(false);
      setEditingId(null);
    } finally {
      setSaving(false);
    }
  };

  const removeRole = async (id: string) => {
    if (!canManageRoles) return;
    setBusyId(id);
    const res = await fetch(`/api/v1/organizer/roles/${id}`, { method: "DELETE" });
    if (res.ok) await onChange();
    setBusyId(null);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <p className="text-sm text-slate-500">{roles.length} role{roles.length !== 1 ? "s" : ""}</p>
          <div className="flex items-center bg-slate-100 dark:bg-slate-800 rounded-lg p-0.5 gap-0.5">
            {(["list", "matrix"] as const).map((v) => (
              <button
                key={v}
                onClick={() => setView(v)}
                className={`px-2.5 py-1 rounded-md text-[10px] font-black capitalize transition-all ${
                  view === v ? "bg-white dark:bg-slate-700 text-slate-800 dark:text-white shadow-sm" : "text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                }`}
              >
                {v === "list" ? "Roles" : "Permission Matrix"}
              </button>
            ))}
          </div>
        </div>
        {canManageRoles ? (
          <button onClick={openNew} className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-white text-xs font-bold hover:bg-primary/90 transition-all">
            + Create Role
          </button>
        ) : (
          <span className="text-[11px] font-semibold px-3 py-1.5 rounded-lg border border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-300">
            Role editing: owner only
          </span>
        )}
      </div>

      {view === "matrix" && <RoleMatrix roles={roles} onChange={onChange} canManageRoles={canManageRoles} />}

      {view === "list" && roles.map((r) => (
        <div key={r.id} className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-5 space-y-3">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="font-bold text-slate-800 dark:text-white">{r.name}</p>
              <p className="text-xs text-slate-400 mt-0.5">{r._count?.teamMembers ?? 0} team member{(r._count?.teamMembers ?? 0) !== 1 ? "s" : ""}</p>
            </div>
            {canManageRoles && (
            <div className="flex items-center gap-2 shrink-0">
              <button onClick={() => openEdit(r)} className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-[10px] font-bold text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all">Edit</button>
              <button disabled={busyId === r.id} onClick={() => removeRole(r.id)} className="px-2.5 py-1 rounded-lg border border-red-500/30 text-[10px] font-bold text-red-500 hover:bg-red-500/8 transition-all disabled:opacity-50">Delete</button>
            </div>
            )}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {PERMISSION_AREAS.filter((a) => r.permissions[a.id] !== "none").map((a) => (
              <span key={a.id} className="px-2 py-0.5 bg-primary/8 text-accent text-[10px] font-bold rounded-full">
                {a.label}: {PERMISSION_LEVELS.find((l) => l.id === r.permissions[a.id])?.label}
              </span>
            ))}
          </div>
        </div>
      ))}

      {showNew && (
        <div className="bg-white dark:bg-slate-900 border border-primary/30 rounded-2xl p-6 space-y-4">
          <h2 className="font-bold text-slate-800 dark:text-white">{editingId ? "Edit Role" : "Create Role"}</h2>

          {!editingId && (
            <div>
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wide">Start From a Preset (optional)</label>
              <select onChange={(e) => e.target.value && applyPreset(e.target.value)} defaultValue="" className="mt-1 w-full px-3 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30">
                <option value="">Custom Role</option>
                {DEFAULT_ROLE_PRESETS.map((p) => (
                  <option key={p.name} value={p.name}>{p.name}</option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wide">Role Name</label>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Volunteer Manager" className="mt-1 w-full px-3 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" />
          </div>

          <div>
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wide mb-2 block">Permissions — per dashboard page</label>
            <div className="space-y-1.5">
              {PERMISSION_AREAS.map((a) => (
                <div key={a.id} className="flex items-center justify-between gap-3 py-1">
                  <div className="min-w-0">
                    <span className="text-xs font-bold text-slate-600 dark:text-slate-300 block">{a.label}</span>
                    <span className="text-[10px] text-slate-400">{a.pages.join(" · ")}</span>
                  </div>
                  <PermissionRadioGroup
                    name={`role-form-${a.id}`}
                    value={permissions[a.id as PermissionArea]}
                    onChange={(v) => setPermissions((p) => ({ ...p, [a.id]: v }))}
                  />
                </div>
              ))}
            </div>
          </div>

          {saveError && <p className="text-xs font-bold text-red-500">{saveError}</p>}
          <div className="flex gap-2 justify-end">
            <button onClick={() => { setShowNew(false); setEditingId(null); setSaveError(null); }} className="px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all">Cancel</button>
            <button onClick={handleSave} disabled={saving} className="px-4 py-2.5 rounded-lg bg-primary text-white text-xs font-bold hover:bg-primary/90 transition-all disabled:opacity-60">
              {saving ? "Saving…" : editingId ? "Save Changes" : "Create Role"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ── Permission Matrix — every role × every page area, edited inline ──── */

function RoleMatrix({ roles, onChange, canManageRoles = true }: { roles: Role[]; onChange: () => void; canManageRoles?: boolean }) {
  const [draft, setDraft] = useState<Record<string, RolePermissions>>(() => Object.fromEntries(roles.map(r => [r.id, { ...r.permissions }])));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [sourceRoles, setSourceRoles] = useState(roles);
  if (sourceRoles !== roles) {
    setSourceRoles(roles);
    setDraft(Object.fromEntries(roles.map(r => [r.id, { ...r.permissions }])));
  }

  const setCell = (roleId: string, area: PermissionArea, level: PermissionLevel) => {
    if (!canManageRoles) return;
    setDraft((prev) => ({ ...prev, [roleId]: { ...prev[roleId], [area]: level } }));
  };

  const dirtyRoleIds = roles
    .filter((r) => draft[r.id] && JSON.stringify(draft[r.id]) !== JSON.stringify(r.permissions))
    .map((r) => r.id);

  const discard = () => setDraft(Object.fromEntries(roles.map((r) => [r.id, { ...r.permissions }])));

  const saveAll = async () => {
    if (!canManageRoles) return;
    setSaving(true);
    setError(null);
    try {
      const results = await Promise.all(
        dirtyRoleIds.map((id) =>
          fetch(`/api/v1/organizer/roles/${id}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ permissions: draft[id] }),
          }),
        ),
      );
      if (results.some((r) => !r.ok)) {
        setError("Some roles failed to save. Please try again.");
      }
      await onChange();
    } catch {
      setError("Failed to save the matrix. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  if (roles.length === 0) {
    return <p className="text-xs text-slate-400 py-6 text-center">Create a role to see it in the permission matrix.</p>;
  }

  return (
    <div className="space-y-3">
      {dirtyRoleIds.length > 0 && (
        <div className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30">
          <p className="text-xs font-bold text-amber-700 dark:text-amber-400">
            {dirtyRoleIds.length} role{dirtyRoleIds.length !== 1 ? "s" : ""} changed — not saved yet
          </p>
          <div className="flex items-center gap-2">
            <button onClick={discard} disabled={saving} className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-600 hover:bg-white dark:hover:bg-slate-800 transition-all disabled:opacity-50">
              Discard
            </button>
            <button onClick={saveAll} disabled={saving} className="px-3 py-1.5 rounded-lg bg-primary text-white text-[11px] font-bold hover:bg-primary/90 transition-all disabled:opacity-60">
              {saving ? "Saving…" : "Save Matrix"}
            </button>
          </div>
        </div>
      )}
      {error && <p className="text-xs font-bold text-red-500">{error}</p>}

      <div className="overflow-x-auto rounded-2xl border border-slate-100 dark:border-slate-800">
        <table className="w-full border-collapse min-w-[760px]">
          <thead>
            <tr className="bg-slate-50 dark:bg-slate-900">
              <th className="sticky left-0 z-10 bg-slate-50 dark:bg-slate-900 text-left px-4 py-3 text-[10px] font-black text-slate-500 uppercase tracking-wide">
                Role
              </th>
              {PERMISSION_AREAS.map((a) => (
                <th key={a.id} title={a.pages.join(", ")} className="px-2 py-3 text-center text-[10px] font-black text-slate-500 uppercase tracking-wide whitespace-nowrap">
                  {a.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {roles.map((r) => (
              <tr key={r.id} className="border-t border-slate-100 dark:border-slate-800">
                <td className="sticky left-0 z-10 bg-white dark:bg-slate-950 px-4 py-2.5">
                  <p className="font-bold text-slate-800 dark:text-white text-xs whitespace-nowrap">{r.name}</p>
                  <p className="text-[10px] text-slate-400">{r._count?.teamMembers ?? 0} member{(r._count?.teamMembers ?? 0) !== 1 ? "s" : ""}</p>
                </td>
                {PERMISSION_AREAS.map((a) => (
                  <td key={a.id} className="px-2 py-2.5 text-center">
                    <PermissionRadioGroup
                      compact
                      disabled={!canManageRoles}
                      name={`matrix-${r.id}-${a.id}`}
                      value={draft[r.id]?.[a.id] ?? "none"}
                      onChange={(v) => setCell(r.id, a.id, v)}
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-[10px] text-slate-400">N = None · V = View · M = Manage. Click a cell to change it, then Save Matrix.</p>
    </div>
  );
}
