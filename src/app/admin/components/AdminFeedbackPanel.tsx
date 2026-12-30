"use client";

import { useState } from "react";
import { usePanelRequest } from "@/hooks/usePanelRequest";
import { SkeletonList } from "./Skeleton";

type Status = "new" | "reviewed" | "archived";

type FeedbackRow = {
  id: string;
  subject: string;
  message: string;
  page: string | null;
  imageUrl: string | null;
  imageFileName: string | null;
  status: Status;
  createdAt: string;
  submitter: { name: string; email: string; role: string } | null;
};

const SUBJECT_LABELS: Record<string, string> = {
  design: "Design",
  technical: "Technical Issue",
  bug: "Bug Report",
  improvement: "Improvement Idea",
  other: "Other",
};

const SUBJECT_STYLES: Record<string, string> = {
  design: "bg-purple-500/10 text-purple-600 dark:text-purple-400",
  technical: "bg-primary/10 text-accent",
  bug: "bg-red-500/10 text-red-500",
  improvement: "bg-[#1cac78]/10 text-[#1cac78]",
  other: "bg-slate-500/10 text-slate-500",
};

const STATUS_STYLES: Record<Status, string> = {
  new: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  reviewed: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  archived: "bg-slate-200 dark:bg-slate-700 text-slate-500",
};

const FILTERS = ["All", "New", "Reviewed", "Archived"] as const;

export default function AdminFeedbackPanel() {
  const [items, setItems] = useState<FeedbackRow[] | null>(null);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("All");
  const [lightbox, setLightbox] = useState<string | null>(null);

  const { loading, failed, reload } = usePanelRequest("mount", async signal => {
    const res = await fetch("/api/v1/admin/feedback", { signal });
    const json = await res.json().catch(() => null);
    if (signal.aborted) return;
    if (!res.ok || !json?.data) {
      setLoadError(json?.error?.message ?? "Could not load feedback.");
      throw new Error("Feedback load failed");
    }
    setLoadError("");
    setItems(json.data);
  }, () => setItems(null));


  const setStatus = async (id: string, status: Status) => {
    const prevItems = items;
    setActionError("");
    setItems(prev => prev?.map(i => (i.id === id ? { ...i, status } : i)) ?? null);
    try {
      const res = await fetch(`/api/v1/admin/feedback/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        setItems(prevItems);
        setActionError(json?.error?.message ?? "Could not update feedback status.");
      }
    } catch {
      setItems(prevItems);
      setActionError("Could not update feedback status.");
    }
  };

  const remove = async (id: string) => {
    if (!confirm("Delete this feedback? This cannot be undone.")) return;
    const prevItems = items;
    setActionError("");
    setItems(prev => prev?.filter(i => i.id !== id) ?? null);
    try {
      const res = await fetch(`/api/v1/admin/feedback/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        setItems(prevItems);
        setActionError(json?.error?.message ?? "Could not delete feedback.");
      }
    } catch {
      setItems(prevItems);
      setActionError("Could not delete feedback.");
    }
  };

  const filtered = (items ?? []).filter(i => filter === "All" || i.status === filter.toLowerCase());
  const newCount = (items ?? []).filter(i => i.status === "new").length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2">
          Feedback
          {newCount > 0 && (
            <span className="bg-red-500 text-white text-xs font-black rounded-full px-2 py-0.5 leading-none">{newCount} new</span>
          )}
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Submitted from the site-wide feedback prompt — design notes, bugs, and improvement ideas from any user.</p>
      </div>

      <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
        {FILTERS.map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`text-xs font-bold px-4 py-2 rounded-lg border whitespace-nowrap transition-all shrink-0 ${filter === f ? "bg-primary text-white border-primary shadow" : "border-slate-200 dark:border-slate-700 text-slate-500 hover:border-primary/40"}`}
          >
            {f}
          </button>
        ))}
      </div>

      {actionError && (
        <div className="p-3 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 text-xs text-red-600 dark:text-red-400">
          {actionError}
        </div>
      )}

      {loading ? (
        <div className="glass rounded-lg p-6"><SkeletonList rows={4} /></div>
      ) : failed || !items ? (
        <div className="p-4 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 flex items-center justify-between gap-3">
          <p className="text-xs text-red-600 dark:text-red-400">{loadError || "Could not load feedback."}</p>
          <button type="button" onClick={reload} className="px-3 py-1.5 rounded-lg text-xs font-bold border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300">Retry</button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="glass rounded-lg p-8 text-center text-sm text-slate-500">No feedback here.</div>
      ) : (
        <div className="space-y-2">
          {filtered.map(f => (
            <div key={f.id} className="glass rounded-lg p-4">
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className={`text-[10px] font-black uppercase tracking-wide px-2 py-1 rounded-full ${SUBJECT_STYLES[f.subject] ?? SUBJECT_STYLES.other}`}>
                    {SUBJECT_LABELS[f.subject] ?? f.subject}
                  </span>
                  <span className={`text-[10px] font-black uppercase tracking-wide px-2 py-1 rounded-full ${STATUS_STYLES[f.status]}`}>
                    {f.status}
                  </span>
                </div>
                <span className="text-[11px] text-slate-400">{new Date(f.createdAt).toLocaleString()}</span>
              </div>

              <p className="text-sm text-slate-800 dark:text-white mt-3 whitespace-pre-wrap break-words">{f.message}</p>

              {f.imageUrl && (
                <button type="button" onClick={() => setLightbox(f.imageUrl)} className="mt-3 block">
                  <img src={f.imageUrl} alt={f.imageFileName ?? "Attached screenshot"} className="max-h-32 rounded-lg border border-slate-200 dark:border-slate-700" />
                </button>
              )}

              <div className="flex items-center gap-3 flex-wrap mt-3 text-[11px] text-slate-400">
                <span>{f.submitter ? `${f.submitter.name} · ${f.submitter.email} · ${f.submitter.role}` : "Anonymous visitor"}</span>
                {f.page && <span className="truncate">on {f.page}</span>}
              </div>

              <div className="flex justify-end gap-3 mt-3">
                {f.status !== "reviewed" && (
                  <button onClick={() => setStatus(f.id, "reviewed")} className="text-[11px] font-bold text-accent hover:underline">
                    Mark Reviewed
                  </button>
                )}
                {f.status !== "archived" && (
                  <button onClick={() => setStatus(f.id, "archived")} className="text-[11px] font-bold text-slate-400 hover:text-slate-600 hover:underline">
                    Archive
                  </button>
                )}
                <button onClick={() => remove(f.id)} className="text-[11px] font-bold text-red-500 hover:underline">
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {lightbox && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4" role="dialog" aria-modal="true" onClick={() => setLightbox(null)}>
          <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm" />
          <img src={lightbox} alt="Feedback screenshot" className="relative max-h-[85vh] max-w-full rounded-lg shadow-2xl" />
        </div>
      )}
    </div>
  );
}
