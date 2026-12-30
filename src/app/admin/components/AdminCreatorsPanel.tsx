"use client";

import { useEffect, useState } from "react";
import { SkeletonList } from "./Skeleton";
import { BLANK_AVATAR } from "@/lib/avatar";
import AdminCreatorDetail, { type CreatorDetail } from "./AdminCreatorDetail";
import AdminMembershipEditor from "./AdminMembershipEditor";
import { startImpersonation } from "@/lib/impersonation-client";

type AdminCreator = {
  id: string;
  name: string;
  email: string;
  image: string | null;
  creatorMembership: string;
  hasOrganizerAccount: boolean;
  suspended: boolean;
  createdAt: string;
  username: string | null;
  designation: string | null;
  city: string | null;
  country: string | null;
  profileImage: string | null;
  isVerified: boolean;
  projectCount: number;
  submissionCount: number;
};

// Mirrors AdminUsersPanel/AdminFestivalsPanel's SwitchToggle.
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

export default function AdminCreatorsPanel({ initialCreatorId }: { initialCreatorId?: string | null } = {}) {
  const [creators, setCreators] = useState<AdminCreator[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [query, setQuery] = useState("");
  const [suspendedOnly, setSuspendedOnly] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [accessingId, setAccessingId] = useState<string | null>(null);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<CreatorDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");

  const load = () => {
    setLoading(true);
    setLoadError("");
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (suspendedOnly) params.set("suspended", "true");
    fetch(`/api/v1/admin/creators?${params.toString()}`)
      .then((r) => r.json().catch(() => null).then((json) => ({ ok: r.ok, json })))
      .then(({ ok, json }) => {
        if (!ok || !json?.data) {
          setCreators(null);
          setLoadError(json?.error?.message ?? "Could not load creators.");
          return;
        }
        setCreators(json.data);
      })
      .catch(() => {
        setCreators(null);
        setLoadError("Could not load creators.");
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, suspendedOnly]);


  const patch = async (userId: string, body: Record<string, unknown>) => {
    setBusyId(userId);
    setActionError("");
    try {
      const res = await fetch("/api/v1/admin/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, ...body }),
      });
      const json = await res.json().catch(() => null);
      if (res.ok) {
        setCreators((prev) => prev?.map((c) => (c.id === userId ? { ...c, ...body } as AdminCreator : c)) ?? prev);
        if (detail?.id === userId) {
          // `isVerified` lives on the nested creatorProfile in CreatorDetail,
          // not at the top level like it does on the flat list row.
          const { isVerified, ...topLevel } = body;
          setDetail((prev) =>
            prev
              ? {
                  ...prev,
                  ...topLevel,
                  profile: isVerified !== undefined ? { ...prev.profile, isVerified: isVerified as boolean } : prev.profile,
                } as CreatorDetail
              : prev,
          );
        }
      } else {
        setActionError(json?.error?.message ?? "Could not update creator.");
      }
    } catch {
      setActionError("Could not update creator.");
    } finally {
      setBusyId(null);
    }
  };

  const handleMembershipChanged = (userId: string, planId: string) => {
    setCreators((prev) => prev?.map((x) => (x.id === userId ? { ...x, creatorMembership: planId } : x)) ?? prev);
    setDetail((prev) => (prev && prev.id === userId ? { ...prev, creatorMembership: planId } : prev));
  };

  const access = async (creator: AdminCreator) => {
    if (!confirm(`Log in as ${creator.name}? This is logged, and you can stop impersonating at any time from the red banner.`)) return;
    setAccessingId(creator.id);
    const result = await startImpersonation(creator.id);
    if (result.ok) {
      window.location.href = "/creator-dashboard";
    } else {
      alert(result.message);
      setAccessingId(null);
    }
  };

  const openCreator = async (id: string) => {
    setSelectedId(id);
    setDetailLoading(true);
    setDetailError("");
    setActionError("");
    setDetail(null);
    try {
      const res = await fetch(`/api/v1/admin/creators/${id}`);
      const json = await res.json().catch(() => null);
      if (res.ok && json?.data) {
        setDetail(json.data);
      } else {
        setDetailError(json?.error?.message ?? "Could not load creator details.");
      }
    } catch {
      setDetailError("Could not load creator details.");
    } finally {
      setDetailLoading(false);
    }
  };

  // Deep-link support: other admin panels (e.g. Reviews moderation) send the
  // admin here with ?creatorId=... to jump straight to that creator's detail.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- deep-linked navigation into a detail view, not a render-loop update
    if (initialCreatorId) openCreator(initialCreatorId);
  }, [initialCreatorId]);

  if (selectedId) {
    return detailLoading ? (
      <div className="space-y-6">
        <div className="glass rounded-lg p-6"><SkeletonList rows={6} /></div>
      </div>
    ) : detailError || !detail ? (
      <div className="space-y-4">
        <button type="button" onClick={() => { setSelectedId(null); setDetail(null); setDetailError(""); }} className="text-xs font-bold text-slate-500 hover:text-accent">← Back to Creators</button>
        <div className="p-4 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 flex items-center justify-between gap-3">
          <p className="text-xs text-red-600 dark:text-red-400">{detailError || "Could not load creator details."}</p>
          <button type="button" onClick={() => openCreator(selectedId)} className="px-3 py-1.5 rounded-lg text-xs font-bold border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300">Retry</button>
        </div>
      </div>
    ) : (
      <div className="space-y-4">
        {actionError && (
          <div className="p-3 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 text-xs text-red-600 dark:text-red-400">
            {actionError}
          </div>
        )}
        <AdminCreatorDetail creator={detail} onBack={() => { setSelectedId(null); setDetail(null); setActionError(""); }} onPatch={patch} onMembershipChanged={(planId) => handleMembershipChanged(detail.id, planId)} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">Creators</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">View creator profiles, suspend accounts, and inspect every project they&apos;ve submitted.</p>
      </div>

      <div className="glass rounded-lg p-4 flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by name, email, or username…"
          className="flex-1 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
        />
        <button
          type="button"
          onClick={() => setSuspendedOnly((v) => !v)}
          className={`px-3.5 py-2.5 rounded-lg text-sm font-bold border transition-all whitespace-nowrap shrink-0 ${suspendedOnly
            ? "bg-[#e22635] text-white border-[#e22635]"
            : "bg-white dark:bg-slate-900 text-slate-500 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"}`}
        >
          Suspended only
        </button>
      </div>

      {actionError && (
        <div className="p-3 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 text-xs text-red-600 dark:text-red-400">
          {actionError}
        </div>
      )}

      {loading ? (
        <div className="glass rounded-lg p-6"><SkeletonList rows={5} /></div>
      ) : loadError ? (
        <div className="p-4 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 flex items-center justify-between gap-3">
          <p className="text-xs text-red-600 dark:text-red-400">{loadError}</p>
          <button type="button" onClick={load} className="px-3 py-1.5 rounded-lg text-xs font-bold border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300">Retry</button>
        </div>
      ) : !creators || creators.length === 0 ? (
        <div className="glass rounded-lg p-8 text-center text-sm text-slate-500">No creators found.</div>
      ) : (
        <div className="glass rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 text-left">
                  <th className="px-4 py-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Creator</th>
                  <th className="px-4 py-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Membership</th>
                  <th className="px-4 py-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Location</th>
                  <th className="px-4 py-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Activity</th>
                  <th className="px-4 py-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Status</th>
                  <th className="px-4 py-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Verified</th>
                  <th className="px-4 py-3 text-[10px] font-black text-slate-400 uppercase tracking-wider">Actions</th>
                </tr>
              </thead>
              <tbody>
                {creators.map((c) => (
                  <tr key={c.id} className="border-b border-slate-50 dark:border-slate-800/60 last:border-0">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={c.profileImage || c.image || BLANK_AVATAR}
                          alt=""
                          className="w-8 h-8 rounded-full object-cover shrink-0 border border-slate-100 dark:border-slate-800"
                          onError={(e) => { (e.target as HTMLImageElement).src = BLANK_AVATAR; }}
                        />
                        <div className="min-w-0">
                          <p className="font-bold text-slate-800 dark:text-white truncate">
                            {c.name}
                            {c.isVerified && <span className="ml-1.5 text-[9px] font-black text-accent">VERIFIED</span>}
                          </p>
                          <p className="text-xs text-slate-400 truncate">{c.username ? `@${c.username}` : c.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <AdminMembershipEditor
                        userId={c.id}
                        role="creator"
                        currentPlan={c.creatorMembership}
                        disabled={busyId === c.id}
                        onChanged={(planId) => handleMembershipChanged(c.id, planId)}
                      />
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">{[c.city, c.country].filter(Boolean).join(", ") || "—"}</td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {c.projectCount} projects &middot; {c.submissionCount} submissions
                    </td>
                    <td className="px-4 py-3">
                      {c.suspended ? (
                        <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-[#e22635]/10 text-[#e22635]">Suspended</span>
                      ) : (
                        <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-[#1cac78]/10 text-[#1cac78]">Active</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <SwitchToggle
                        label="Verified"
                        on={c.isVerified}
                        disabled={busyId === c.id}
                        onClick={() => patch(c.id, { isVerified: !c.isVerified })}
                      />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openCreator(c.id)}
                          className="text-[11px] font-bold px-2.5 py-1.5 rounded-lg border border-primary/30 text-accent hover:bg-primary/10 transition-all"
                        >
                          Details
                        </button>
                        <button
                          type="button"
                          disabled={accessingId === c.id}
                          onClick={() => access(c)}
                          className="text-[11px] font-bold px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 transition-all"
                        >
                          {accessingId === c.id ? "Accessing…" : "Access"}
                        </button>
                        <button
                          disabled={busyId === c.id}
                          onClick={() => patch(c.id, { suspended: !c.suspended })}
                          className={`text-[11px] font-bold px-2.5 py-1.5 rounded-lg border transition-all disabled:opacity-50 ${c.suspended
                            ? "border-[#1cac78]/30 text-[#1cac78] hover:bg-[#1cac78]/10"
                            : "border-[#e22635]/30 text-[#e22635] hover:bg-[#e22635]/10"}`}
                        >
                          {c.suspended ? "Unsuspend" : "Suspend"}
                        </button>
                      </div>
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
