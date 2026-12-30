"use client";

import { useEffect, useState } from "react";
import { SkeletonList } from "./Skeleton";
import AdminFestivalDetail, { type FestivalDetail } from "./AdminFestivalDetail";
import AdminMembershipEditor from "./AdminMembershipEditor";
import { startImpersonation } from "@/lib/impersonation-client";

type AdminFestival = {
  id: string;
  slug: string;
  name: string;
  visibility: string;
  approvalStatus: string;
  rejectionReason: string | null;
  suspended: boolean;
  isVerified: boolean;
  isSponsored: boolean;
  isAccredited: boolean;
  membership: string;
  membershipExpiresAt: string | null;
  commissionRate: string | null;
  createdAt: string;
  organizer: { id: string; name: string; email: string; organizerMembership: string };
  _count: { submissions: number; ticketOrders: number };
};

type ApprovalStatus = "pending" | "approved" | "rejected";
const APPROVAL_FILTERS: { id: "" | ApprovalStatus; label: string }[] = [
  { id: "", label: "All" },
  { id: "pending", label: "Pending" },
  { id: "approved", label: "Approved" },
  { id: "rejected", label: "Rejected" },
];

function StatusBadge({ status }: { status: string }) {
  const styles =
    status === "approved"
      ? "bg-[#1cac78]/15 text-[#1cac78]"
      : status === "rejected"
        ? "bg-[#e22635]/15 text-[#e22635]"
        : "bg-amber-400/15 text-amber-600 dark:text-amber-400";
  return <span className={`text-[10px] font-black uppercase tracking-wide px-2.5 py-1 rounded-full shrink-0 ${styles}`}>{status}</span>;
}

// A real tri-state segmented control for approvalStatus — the active segment
// is filled solid with its status color so the current state reads at a
// glance, instead of three identically-styled outline buttons.
function ApprovalControl({ value, disabled, onSelect }: { value: string; disabled?: boolean; onSelect: (s: ApprovalStatus) => void }) {
  const options: { id: ApprovalStatus; label: string; activeClass: string }[] = [
    { id: "pending", label: "Pending", activeClass: "bg-amber-500 text-white" },
    { id: "approved", label: "Approved", activeClass: "bg-[#1cac78] text-white" },
    { id: "rejected", label: "Rejected", activeClass: "bg-[#e22635] text-white" },
  ];
  return (
    <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden">
      {options.map((o, i) => (
        <button
          key={o.id}
          type="button"
          disabled={disabled}
          onClick={() => onSelect(o.id)}
          className={`px-3 py-1.5 text-xs font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap ${i > 0 ? "border-l border-slate-200 dark:border-slate-700" : ""} ${value === o.id ? o.activeClass : "bg-white dark:bg-slate-900 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800"}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

// Independent booleans (badges) get a switch, not a button that looks like
// it belongs to the same mutually-exclusive family as ApprovalControl above.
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

function FieldLabel({ children }: { children: React.ReactNode }) {
  return <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wide mb-1.5">{children}</p>;
}

export default function AdminFestivalsPanel() {
  const [festivals, setFestivals] = useState<AdminFestival[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"" | ApprovalStatus>("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [accessingId, setAccessingId] = useState<string | null>(null);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [reasonDraft, setReasonDraft] = useState("");

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<FestivalDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");

  const load = () => {
    setLoading(true);
    setLoadError("");
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    if (statusFilter) params.set("approvalStatus", statusFilter);
    fetch(`/api/v1/admin/festivals?${params.toString()}`)
      .then((r) => r.json().catch(() => null).then((json) => ({ ok: r.ok, json })))
      .then(({ ok, json }) => {
        if (!ok || !json?.data) {
          setFestivals(null);
          setLoadError(json?.error?.message ?? "Could not load festivals.");
          return;
        }
        setFestivals(json.data);
      })
      .catch(() => {
        setFestivals(null);
        setLoadError("Could not load festivals.");
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, statusFilter]);

  const patch = async (festivalId: string, body: Record<string, unknown>) => {
    setBusyId(festivalId);
    setActionError("");
    try {
      const res = await fetch("/api/v1/admin/festivals", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ festivalId, ...body }),
      });
      const json = await res.json().catch(() => null);
      if (res.ok) {
        setFestivals(prev => prev?.map(f => f.id === festivalId ? { ...f, ...body } as AdminFestival : f) ?? prev);
        if (detail?.id === festivalId && json?.data) {
          setDetail(prev => prev ? { ...prev, ...json.data } : prev);
        }
      } else {
        setActionError(json?.error?.message ?? "Could not update festival.");
      }
    } catch {
      setActionError("Could not update festival.");
    } finally {
      setBusyId(null);
    }
  };

  const access = async (f: AdminFestival) => {
    if (!confirm(`Log in as ${f.organizer.name} (organizer of ${f.name})? This is logged, and you can stop impersonating at any time from the red banner.`)) return;
    setAccessingId(f.id);
    const result = await startImpersonation(f.organizer.id);
    if (result.ok) {
      window.location.href = "/organizer-dashboard";
    } else {
      alert(result.message);
      setAccessingId(null);
    }
  };

  const startReject = (f: AdminFestival) => {
    setRejectingId(f.id);
    setReasonDraft(f.rejectionReason ?? "");
  };

  const cancelReject = () => {
    setRejectingId(null);
    setReasonDraft("");
  };

  const confirmReject = async (festivalId: string) => {
    await patch(festivalId, { approvalStatus: "rejected", rejectionReason: reasonDraft.trim() || undefined });
    setRejectingId(null);
    setReasonDraft("");
  };

  const openFestival = async (id: string) => {
    setSelectedId(id);
    setDetailLoading(true);
    setDetailError("");
    setActionError("");
    setDetail(null);
    try {
      const res = await fetch(`/api/v1/admin/festivals/${id}`);
      const json = await res.json().catch(() => null);
      if (res.ok && json?.data) {
        setDetail(json.data);
      } else {
        setDetailError(json?.error?.message ?? "Could not load festival details.");
      }
    } catch {
      setDetailError("Could not load festival details.");
    } finally {
      setDetailLoading(false);
    }
  };

  if (selectedId) {
    return detailLoading ? (
      <div className="space-y-6">
        <div className="glass rounded-lg p-6"><SkeletonList rows={6} /></div>
      </div>
    ) : detailError || !detail ? (
      <div className="space-y-4">
        <button type="button" onClick={() => { setSelectedId(null); setDetail(null); setDetailError(""); }} className="text-xs font-bold text-slate-500 hover:text-accent">← Back to Festivals</button>
        <div className="p-4 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 flex items-center justify-between gap-3">
          <p className="text-xs text-red-600 dark:text-red-400">{detailError || "Could not load festival details."}</p>
          <button type="button" onClick={() => openFestival(selectedId)} className="px-3 py-1.5 rounded-lg text-xs font-bold border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300">Retry</button>
        </div>
      </div>
    ) : (
      <div className="space-y-4">
        {actionError && (
          <div className="p-3 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 text-xs text-red-600 dark:text-red-400">
            {actionError}
          </div>
        )}
        <AdminFestivalDetail festival={detail} onBack={() => { setSelectedId(null); setDetail(null); setActionError(""); }} onPatch={patch} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">Festivals</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Approve, suspend, and manage badges &amp; commission for every festival.</p>
      </div>

      <div className="glass rounded-lg p-4 flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder="Search by festival name…"
          className="flex-1 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
        />
        <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden shrink-0">
          {APPROVAL_FILTERS.map((f, i) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setStatusFilter(f.id)}
              className={`px-3.5 py-2.5 text-sm font-bold transition-all whitespace-nowrap ${i > 0 ? "border-l border-slate-200 dark:border-slate-700" : ""} ${statusFilter === f.id
                ? "bg-primary text-white"
                : "bg-white dark:bg-slate-900 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800"}`}
            >
              {f.label}
            </button>
          ))}
        </div>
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
      ) : !festivals || festivals.length === 0 ? (
        <div className="glass rounded-lg p-8 text-center text-sm text-slate-500">No festivals found.</div>
      ) : (
        <div className="space-y-3">
          {festivals.map(f => (
            <div key={f.id} className="glass rounded-xl p-5">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="min-w-0 space-y-1.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-black text-base text-slate-800 dark:text-white">{f.name}</p>
                    <StatusBadge status={f.approvalStatus} />
                    {f.suspended && <span className="text-[10px] font-black uppercase tracking-wide px-2.5 py-1 rounded-full bg-[#e22635]/15 text-[#e22635] shrink-0">Suspended</span>}
                    <span className="text-[10px] font-bold uppercase tracking-wide px-2.5 py-1 rounded-full border border-slate-200 dark:border-slate-700 text-slate-400 shrink-0">{f.visibility}</span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {f.organizer.name} <span className="text-slate-300 dark:text-slate-600">&middot;</span> {f.organizer.email}
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {f._count.submissions} submissions &middot; {f._count.ticketOrders} ticket orders
                  </p>
                  {f.approvalStatus === "rejected" && f.rejectionReason && (
                    <p className="text-[11px] text-[#e22635] bg-[#e22635]/5 border border-[#e22635]/15 rounded-md px-2.5 py-1.5 mt-1.5 max-w-md">
                      <span className="font-bold">Rejection reason:</span> {f.rejectionReason}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => openFestival(f.id)}
                    className="text-[11px] font-bold px-2.5 py-1.5 rounded-lg border border-primary/30 text-accent hover:bg-primary/10 transition-all"
                  >
                    Details
                  </button>
                  <a href={`/festivals/${f.slug}`} target="_blank" rel="noopener noreferrer" className="text-[11px] font-bold px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:border-primary/40 hover:text-accent transition-all">
                    View
                  </a>
                  <button
                    type="button"
                    disabled={accessingId === f.id}
                    onClick={() => access(f)}
                    className="text-[11px] font-bold px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 transition-all"
                  >
                    {accessingId === f.id ? "Accessing…" : "Access"}
                  </button>
                  <button
                    disabled={busyId === f.id}
                    onClick={() => patch(f.id, { suspended: !f.suspended })}
                    className={`text-[11px] font-bold px-2.5 py-1.5 rounded-lg border transition-all disabled:opacity-50 disabled:cursor-not-allowed ${f.suspended
                      ? "border-[#1cac78]/30 text-[#1cac78] hover:bg-[#1cac78]/10"
                      : "border-[#e22635]/30 text-[#e22635] hover:bg-[#e22635]/10"}`}
                  >
                    {f.suspended ? "Unsuspend" : "Suspend"}
                  </button>
                </div>
              </div>

              <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-4">
                <div>
                  <FieldLabel>Approval</FieldLabel>
                  <ApprovalControl
                    value={f.approvalStatus}
                    disabled={busyId === f.id}
                    onSelect={s => (s === "rejected" ? startReject(f) : patch(f.id, { approvalStatus: s }))}
                  />
                </div>

                <div>
                  <FieldLabel>Badges</FieldLabel>
                  <div className="flex flex-wrap gap-x-4 gap-y-2">
                    <SwitchToggle label="Verified" on={f.isVerified} disabled={busyId === f.id} onClick={() => patch(f.id, { isVerified: !f.isVerified })} />
                    <SwitchToggle label="Sponsored" on={f.isSponsored} disabled={busyId === f.id} onClick={() => patch(f.id, { isSponsored: !f.isSponsored })} />
                    <SwitchToggle label="Accredited" on={f.isAccredited} disabled={busyId === f.id} onClick={() => patch(f.id, { isAccredited: !f.isAccredited })} />
                  </div>
                </div>

                <div>
                  <FieldLabel>Organizer&apos;s Membership</FieldLabel>
                  <AdminMembershipEditor
                    userId={f.organizer.id}
                    role="organizer"
                    currentPlan={f.organizer.organizerMembership}
                    disabled={busyId === f.id}
                    onChanged={(planId) => setFestivals(prev => prev?.map(x => x.organizer.id === f.organizer.id
                      ? { ...x, membership: planId, organizer: { ...x.organizer, organizerMembership: planId } }
                      : x) ?? prev)}
                  />
                  {f.membership !== "free" && f.membershipExpiresAt && (
                    <p className="mt-1 text-[10px] text-slate-400">Until {new Date(f.membershipExpiresAt).toLocaleDateString()}</p>
                  )}
                  <p className="mt-1 text-[10px] text-slate-400">This festival&apos;s badge follows the organizer&apos;s account plan.</p>
                </div>

                <div>
                  <FieldLabel>Commission</FieldLabel>
                  <div className="relative w-28">
                    <input
                      type="number"
                      min={0}
                      max={100}
                      step={0.5}
                      defaultValue={f.commissionRate ?? ""}
                      placeholder="Default"
                      disabled={busyId === f.id}
                      onBlur={e => {
                        const v = e.target.value.trim();
                        patch(f.id, { commissionRate: v === "" ? null : Number(v) });
                      }}
                      className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg pl-3 pr-6 py-1.5 text-xs font-bold focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 disabled:opacity-50"
                    />
                    <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-slate-400 pointer-events-none">%</span>
                  </div>
                </div>
              </div>

              {rejectingId === f.id && (
                <div className="mt-4 p-3.5 rounded-lg border border-[#e22635]/25 bg-[#e22635]/5 space-y-2">
                  <p className="text-[11px] font-bold text-[#e22635]">Add a reason before rejecting — this is shown to the organizer.</p>
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                    <input
                      type="text"
                      autoFocus
                      value={reasonDraft}
                      onChange={e => setReasonDraft(e.target.value)}
                      placeholder="e.g. Missing required accreditation documents"
                      className="flex-1 w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md px-2.5 py-1.5 text-xs focus:outline-none focus:border-[#e22635] focus:ring-1 focus:ring-[#e22635]/20"
                    />
                    <div className="flex items-center gap-2 shrink-0">
                      <button type="button" onClick={cancelReject} className="text-[11px] font-bold px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-white dark:hover:bg-slate-900 transition-all">
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={busyId === f.id}
                        onClick={() => confirmReject(f.id)}
                        className="text-[11px] font-bold px-3 py-1.5 rounded-lg bg-[#e22635] text-white hover:bg-[#e22635]/90 transition-all disabled:opacity-50"
                      >
                        Confirm Reject
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
