"use client";

import { useEffect, useState } from "react";
import { SkeletonList } from "./Skeleton";
import { type Status, StatusTabs, QueueCard } from "./reviewQueueShared";

type BookingRow = {
  id: string;
  role: "creator" | "organizer";
  tierLabel: string;
  unit: string;
  startDate: string;
  endDate: string;
  price: string | number;
  currency: string;
  requiresUpgrade: boolean;
  upgradeFromTier: string | null;
  upgradeToTier: string | null;
  upgradeAddOn: string | number | null;
  status: Status;
  reviewNote: string | null;
  createdAt: string;
  service: { title: string; category: string };
  user: { name: string; email: string; image: string | null };
  festival: { name: string; logo: string | null } | null;
  project: { title: string; coverImage: string | null } | null;
  assets: { id: string; filename: string }[];
};

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

// Promo creative the buyer uploaded at checkout — each file can be previewed
// inline or downloaded straight to disk (the asset route sends
// Content-Disposition: attachment for ?download=1).
function CreativeFiles({ bookingId, assets }: { bookingId: string; assets: { id: string; filename: string }[] }) {
  if (assets.length === 0) return null;
  const src = (assetId: string, dl?: boolean) => `/api/v1/admin/marketing-bookings/${bookingId}/assets/${assetId}${dl ? "?download=1" : ""}`;
  return (
    <div className="rounded-lg border border-slate-200 dark:border-slate-700 divide-y divide-slate-100 dark:divide-slate-800">
      <p className="px-3 py-1.5 text-[10px] font-black uppercase tracking-wide text-slate-400">Uploaded Creative ({assets.length})</p>
      {assets.map((a) => (
        <div key={a.id} className="flex items-center gap-3 px-3 py-2">
          <svg className="w-3.5 h-3.5 text-slate-400 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
          <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 truncate flex-1 min-w-0">{a.filename}</span>
          <a href={src(a.id)} target="_blank" rel="noopener noreferrer" className="shrink-0 text-[11px] font-bold px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:border-primary/40 hover:text-accent transition-all">View</a>
          <a href={src(a.id, true)} download={a.filename} className="shrink-0 text-[11px] font-bold px-2.5 py-1 rounded-lg border border-primary/30 text-accent hover:bg-primary/10 transition-all flex items-center gap-1">
            <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
            Download
          </a>
        </div>
      ))}
    </div>
  );
}

function RoleQueue({ role }: { role: "creator" | "organizer" }) {
  const [items, setItems] = useState<BookingRow[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [statusFilter, setStatusFilter] = useState<"" | Status>("pending");
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    setLoadError("");
    const params = new URLSearchParams({ role });
    if (statusFilter) params.set("status", statusFilter);
    fetch(`/api/v1/admin/marketing-bookings?${params.toString()}`)
      .then((r) => r.json().catch(() => null).then((json) => ({ ok: r.ok, json })))
      .then(({ ok, json }) => {
        if (!ok || !json?.data) {
          setItems(null);
          setLoadError(json?.error?.message ?? `Could not load ${role} marketing bookings.`);
          return;
        }
        setItems(json.data);
      })
      .catch(() => {
        setItems(null);
        setLoadError(`Could not load ${role} marketing bookings.`);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const t = setTimeout(load, 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter, role]);

  const review = async (id: string, status: "approved" | "rejected", reviewNote?: string) => {
    setBusyId(id);
    setActionError("");
    try {
      const res = await fetch(`/api/v1/admin/marketing-bookings/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, reviewNote: reviewNote || undefined }),
      });
      const json = await res.json().catch(() => null);
      if (res.ok) {
        setItems((prev) => prev?.map((i) => (i.id === id ? { ...i, status, reviewNote: reviewNote || null } : i)) ?? prev);
      } else {
        setActionError(json?.error?.message ?? "Could not update marketing booking.");
      }
    } catch {
      setActionError("Could not update marketing booking.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      <StatusTabs value={statusFilter} onChange={setStatusFilter} />
      {actionError && (
        <div className="p-3 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 text-xs text-red-600 dark:text-red-400">
          {actionError}
        </div>
      )}
      {loading ? (
        <div className="glass rounded-lg p-6"><SkeletonList rows={4} /></div>
      ) : loadError ? (
        <div className="p-4 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 flex items-center justify-between gap-3">
          <p className="text-xs text-red-600 dark:text-red-400">{loadError}</p>
          <button type="button" onClick={load} className="px-3 py-1.5 rounded-lg text-xs font-bold border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300">Retry</button>
        </div>
      ) : !items || items.length === 0 ? (
        <div className="glass rounded-lg p-8 text-center text-sm text-slate-500">No {role} marketing bookings here.</div>
      ) : (
        <div className="space-y-3">
          {items.map((i) => (
            <QueueCard
              key={i.id}
              avatar={i.user.image}
              title={i.user.name}
              subtitle={i.user.email}
              meta={`${i.service.title} (${i.service.category}) — ${i.tierLabel} · /${i.unit} · ${fmtDate(i.startDate)} – ${fmtDate(i.endDate)} · $${Number(i.price).toFixed(2)}${
                i.requiresUpgrade ? ` + $${Number(i.upgradeAddOn ?? 0).toFixed(2)} upgrade (${i.upgradeFromTier}→${i.upgradeToTier})` : ""
              }${i.festival ? ` · ${i.festival.name}` : i.project ? ` · ${i.project.title}` : ""}`}
              status={i.status}
              submittedAt={i.createdAt}
              reviewNote={i.reviewNote}
              proofs={[]}
              extra={<CreativeFiles bookingId={i.id} assets={i.assets ?? []} />}
              busy={busyId === i.id}
              onApprove={() => review(i.id, "approved")}
              onReject={(note) => review(i.id, "rejected", note)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default function AdminMarketingRequestsPanel() {
  const [tab, setTab] = useState<"organizer" | "creator">("organizer");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">Marketing Requests</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Booking requests for paid marketing services, categorized by who requested them.</p>
      </div>

      <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden">
        {([
          { id: "organizer" as const, label: "Organizer" },
          { id: "creator" as const, label: "Creator" },
        ]).map((t, i) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-5 py-2.5 text-sm font-bold transition-all whitespace-nowrap ${i > 0 ? "border-l border-slate-200 dark:border-slate-700" : ""} ${tab === t.id
              ? "bg-primary text-white"
              : "bg-white dark:bg-slate-900 text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800"}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <RoleQueue role={tab} />
    </div>
  );
}
