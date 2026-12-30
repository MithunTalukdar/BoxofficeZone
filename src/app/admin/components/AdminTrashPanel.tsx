"use client";

import { useEffect, useState } from "react";
import { RotateCcw, Trash2, AlertCircle, RefreshCw } from "lucide-react";
import { SkeletonList } from "./Skeleton";

type TrashItem = {
  id: string;
  entityType: "project" | "festival";
  entityId: string;
  title: string;
  ownerUserId: string;
  reason: string;
  deletedAt: string;
  expiresAt: string;
};

export default function AdminTrashPanel({ isSuperAdmin }: { isSuperAdmin: boolean }) {
  const [items, setItems] = useState<TrashItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [notice, setNotice] = useState("");
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let active = true;
    const t = setTimeout(() => {
      setLoading(true);
      setLoadError("");
      fetch("/api/v1/admin/trash")
        .then((r) => r.json().then((json) => ({ ok: r.ok, json })))
        .then(({ ok, json }) => {
          if (!active) return;
          if (!ok) {
            setLoadError(json?.error?.message || "Could not load trash bin.");
            return;
          }
          setItems(Array.isArray(json?.data) ? json.data : []);
        })
        .catch(() => {
          if (active) setLoadError("Could not load trash bin.");
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 0);
    return () => {
      active = false;
      clearTimeout(t);
    };
  }, [reloadTick]);

  const act = async (id: string, action: "restore" | "permanent_delete") => {
    if (action === "permanent_delete" && !confirm("Permanently delete this record from the database? This cannot be undone.")) return;
    setNotice("");
    const res = await fetch("/api/v1/admin/trash", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, action }),
    });
    const json = await res.json().catch(() => null);
    if (!res.ok) {
      setNotice(json?.error?.message || "Action failed.");
      return;
    }
    setItems((prev) => prev.filter((item) => item.id !== id));
    setNotice(action === "restore" ? "Item restored successfully." : "Item permanently deleted.");
  };

  if (loading) return <SkeletonList rows={3} />;
  if (loadError) {
    return (
      <div role="alert" className="rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 p-4 flex items-center justify-between gap-3">
        <span className="inline-flex items-center gap-2 text-xs text-red-600"><AlertCircle className="w-4 h-4" /> {loadError}</span>
        <button type="button" onClick={() => setReloadTick((n) => n + 1)} className="inline-flex items-center gap-1 rounded-lg border border-red-300 px-3 py-1.5 text-xs font-bold">
          <RefreshCw className="w-3.5 h-3.5" /> Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">30-Day Trash Bin</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Soft-deleted projects and festivals remain recoverable for 30 days before permanent database purge.
        </p>
      </div>
      {notice && (
        <p className="rounded-xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-2 text-xs font-bold text-emerald-700 dark:text-emerald-300">
          {notice}
        </p>
      )}
      <section className="glass rounded-2xl p-6">
        {items.length === 0 ? (
          <p className="text-sm text-slate-500 text-center py-8">Trash bin is empty.</p>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {items.map((item) => (
              <div key={item.id} className="py-4 flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-slate-200 dark:bg-slate-800 px-2 py-0.5 text-[10px] font-bold uppercase">{item.entityType}</span>
                    <span className="font-bold text-sm text-slate-900 dark:text-white">{item.title}</span>
                  </div>
                  <p className="text-xs text-slate-500">
                    Deleted {item.deletedAt.slice(0, 10)} · Auto-purge {item.expiresAt.slice(0, 10)}
                    {item.reason ? ` · ${item.reason}` : ""}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button type="button" onClick={() => void act(item.id, "restore")} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white">
                    <RotateCcw className="w-3.5 h-3.5" /> Restore
                  </button>
                  {isSuperAdmin && (
                    <button type="button" onClick={() => void act(item.id, "permanent_delete")} className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-bold text-white">
                      <Trash2 className="w-3.5 h-3.5" /> Delete Forever
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
