"use client";

import { useEffect, useState } from "react";
import { SkeletonList } from "./Skeleton";

type ReviewCriterion = { id: string; key: string; label: string; sortOrder: number; active: boolean };

// Mirrors AdminUsersPanel/AdminCreatorsPanel/AdminFestivalsPanel's SwitchToggle.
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

export default function AdminReviewCriteriaPanel() {
  const [criteria, setCriteria] = useState<ReviewCriterion[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [newLabel, setNewLabel] = useState("");
  const [creating, setCreating] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState("");

  const load = () => {
    setLoading(true);
    setLoadError("");
    fetch("/api/v1/admin/review-criteria")
      .then((r) => r.json().catch(() => null).then((json) => ({ ok: r.ok, json })))
      .then(({ ok, json }) => {
        if (!ok || !json?.data) {
          setCriteria(null);
          setLoadError(json?.error?.message ?? "Could not load rating categories.");
          return;
        }
        setCriteria(json.data);
      })
      .catch(() => {
        setCriteria(null);
        setLoadError("Could not load rating categories.");
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const t = setTimeout(load, 0);
    return () => clearTimeout(t);
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLabel.trim()) return;
    setCreating(true);
    setActionError("");
    try {
      const res = await fetch("/api/v1/admin/review-criteria", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ label: newLabel.trim() }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) throw new Error(json?.error?.message ?? "Failed to add category.");
      setCriteria((prev) => [...(prev ?? []), json.data]);
      setNewLabel("");
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Failed to add category.");
    } finally {
      setCreating(false);
    }
  };

  const patch = async (id: string, body: Record<string, unknown>) => {
    setBusyId(id);
    setActionError("");
    try {
      const res = await fetch(`/api/v1/admin/review-criteria/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) throw new Error(json?.error?.message ?? "Failed to update category.");
      setCriteria((prev) => prev?.map((c) => (c.id === id ? json.data : c)) ?? null);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Failed to update category.");
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (c: ReviewCriterion) => {
    if (!confirm(`Delete the "${c.label}" rating category? Every future review form and display will stop showing it — existing reviews' recorded scores for it are unaffected but will no longer be shown.`)) return;
    setBusyId(c.id);
    setActionError("");
    try {
      const res = await fetch(`/api/v1/admin/review-criteria/${c.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error();
      setCriteria((prev) => prev?.filter((x) => x.id !== c.id) ?? null);
    } catch {
      setActionError("Failed to delete this category. Please try again.");
    } finally {
      setBusyId(null);
    }
  };

  const move = async (c: ReviewCriterion, direction: "up" | "down") => {
    if (!criteria) return;
    const sorted = [...criteria].sort((a, b) => a.sortOrder - b.sortOrder);
    const idx = sorted.findIndex((x) => x.id === c.id);
    const swapIdx = direction === "up" ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= sorted.length) return;
    const other = sorted[swapIdx];
    setBusyId(c.id);
    setActionError("");
    try {
      const responses = await Promise.all([
        fetch(`/api/v1/admin/review-criteria/${c.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sortOrder: other.sortOrder }),
        }),
        fetch(`/api/v1/admin/review-criteria/${other.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sortOrder: c.sortOrder }),
        }),
      ]);
      if (responses.some((r) => !r.ok)) throw new Error();
      setCriteria((prev) =>
        prev?.map((x) => (x.id === c.id ? { ...x, sortOrder: other.sortOrder } : x.id === other.id ? { ...x, sortOrder: c.sortOrder } : x)) ?? null,
      );
    } catch {
      setActionError("Could not reorder rating categories.");
    } finally {
      setBusyId(null);
    }
  };

  const startEdit = (c: ReviewCriterion) => {
    setEditingId(c.id);
    setEditDraft(c.label);
  };

  const saveEdit = async (c: ReviewCriterion) => {
    if (!editDraft.trim() || editDraft.trim() === c.label) {
      setEditingId(null);
      return;
    }
    await patch(c.id, { label: editDraft.trim() });
    setEditingId(null);
  };

  const sorted = criteria ? [...criteria].sort((a, b) => a.sortOrder - b.sortOrder) : null;

  return (
    <div className="space-y-6">
      <div>
        <a
          href="/admin?section=reviews-moderation"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 dark:text-slate-400 hover:text-accent transition-colors mb-2"
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
          </svg>
          Back to Reviews & Ratings Moderation
        </a>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">Rating Categories</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          These categories appear (alongside the fixed Overall Rating star) on every &quot;rate the festival&quot; form and review display. Add, rename, reorder, deactivate, or delete any of them.
        </p>
      </div>

      <form onSubmit={handleCreate} className="glass rounded-lg p-4 flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          value={newLabel}
          onChange={(e) => setNewLabel(e.target.value)}
          placeholder="New category name, e.g. &quot;Venue Comfort&quot;"
          maxLength={60}
          className="flex-1 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
        />
        <button
          type="submit"
          disabled={creating || !newLabel.trim()}
          className="shrink-0 px-4 py-2.5 rounded-lg text-sm font-bold bg-primary text-white hover:bg-primary/90 disabled:opacity-50 transition-colors"
        >
          {creating ? "Adding…" : "Add Category"}
        </button>
      </form>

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
      ) : !sorted || sorted.length === 0 ? (
        <div className="glass rounded-lg p-8 text-center text-sm text-slate-500">No rating categories yet — add one above.</div>
      ) : (
        <div className="glass rounded-lg overflow-hidden divide-y divide-slate-100 dark:divide-slate-800">
          {sorted.map((c, idx) => {
            const busy = busyId === c.id;
            return (
              <div key={c.id} className={`flex items-center gap-3 px-4 py-3.5 ${c.active ? "" : "opacity-50"}`}>
                <div className="flex flex-col gap-0.5 shrink-0">
                  <button
                    disabled={busy || idx === 0}
                    onClick={() => move(c, "up")}
                    className="p-0.5 rounded text-slate-400 hover:text-accent disabled:opacity-30 disabled:hover:text-slate-400"
                    title="Move up"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 15l7-7 7 7" /></svg>
                  </button>
                  <button
                    disabled={busy || idx === sorted.length - 1}
                    onClick={() => move(c, "down")}
                    className="p-0.5 rounded text-slate-400 hover:text-accent disabled:opacity-30 disabled:hover:text-slate-400"
                    title="Move down"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>
                  </button>
                </div>

                <div className="flex-1 min-w-0">
                  {editingId === c.id ? (
                    <input
                      autoFocus
                      type="text"
                      value={editDraft}
                      maxLength={60}
                      onChange={(e) => setEditDraft(e.target.value)}
                      onBlur={() => saveEdit(c)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") saveEdit(c);
                        if (e.key === "Escape") setEditingId(null);
                      }}
                      className="w-full max-w-xs bg-slate-50 dark:bg-slate-800/60 border border-primary rounded-lg px-2.5 py-1.5 text-sm text-slate-800 dark:text-white focus:outline-none"
                    />
                  ) : (
                    <button onClick={() => startEdit(c)} className="text-left font-bold text-sm text-slate-800 dark:text-white hover:text-accent transition-colors">
                      {c.label}
                    </button>
                  )}
                  <p className="text-[11px] text-slate-400 font-mono mt-0.5">key: {c.key}</p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <SwitchToggle
                    label={c.active ? "Shown on forms" : "Hidden from forms"}
                    on={c.active}
                    disabled={busy}
                    onClick={() => patch(c.id, { active: !c.active })}
                  />
                  <button
                    disabled={busy}
                    onClick={() => remove(c)}
                    className="text-[11px] font-bold px-2.5 py-1 rounded-md border border-[#e22635]/30 text-[#e22635] hover:bg-[#e22635]/5 disabled:opacity-50 transition-colors"
                  >
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
