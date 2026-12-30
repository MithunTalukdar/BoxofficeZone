"use client";

import { useState } from "react";
import { usePanelRequest } from "@/hooks/usePanelRequest";
import { SkeletonList } from "./Skeleton";

type OptionRow = {
  id: string;
  name: string;
  sortOrder: number;
};

// A Project Type owns its own Categories and Genres (like an Event Type).
type TypeRow = OptionRow & {
  categories: OptionRow[];
  genres: OptionRow[];
};

const labelCls = "block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5";
const inputCls =
  "w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all";

function OptionList({
  title,
  addPlaceholder,
  base,
  projectTypeId,
  options,
  onChange,
  onError,
}: {
  title: string;
  addPlaceholder: string;
  base: string;
  /** The project type these options belong to. Omit for the Project Types list itself. */
  projectTypeId?: string;
  options: OptionRow[];
  onChange: (options: OptionRow[]) => void;
  onError: (msg: string) => void;
}) {
  const [newName, setNewName] = useState("");
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");

  const addOption = async () => {
    const name = newName.trim();
    if (!name || adding) return;
    setAdding(true);
    onError("");
    try {
      const res = await fetch(base, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...(projectTypeId ? { projectTypeId } : {}), name }),
      });
      const json = await res.json().catch(() => null);
      if (res.ok && json?.data) {
        onChange([...options, json.data]);
        setNewName("");
      } else {
        onError(json?.error?.message ?? "Could not add option.");
      }
    } catch {
      onError("Could not add option.");
    } finally {
      setAdding(false);
    }
  };

  const saveEdit = async (id: string) => {
    const name = editingName.trim();
    setEditingId(null);
    if (!name) return;
    const prev = options;
    onError("");
    onChange(options.map((o) => (o.id === id ? { ...o, name } : o)));
    try {
      const res = await fetch(`${base}/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        onChange(prev);
        onError(json?.error?.message ?? "Could not rename option.");
      }
    } catch {
      onChange(prev);
      onError("Could not rename option.");
    }
  };

  const removeOption = async (id: string) => {
    if (!confirm("Delete this option? This cannot be undone.")) return;
    const prev = options;
    onError("");
    onChange(options.filter((o) => o.id !== id));
    try {
      const res = await fetch(`${base}/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        onChange(prev);
        onError(json?.error?.message ?? "Could not delete option.");
      }
    } catch {
      onChange(prev);
      onError("Could not delete option.");
    }
  };

  const moveOption = async (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= options.length) return;
    const a = options[index];
    const b = options[targetIndex];
    const reordered = [...options];
    [reordered[index], reordered[targetIndex]] = [reordered[targetIndex], reordered[index]];
    onError("");
    onChange(reordered);
    try {
      const responses = await Promise.all([
        fetch(`${base}/${a.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sortOrder: b.sortOrder }) }),
        fetch(`${base}/${b.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sortOrder: a.sortOrder }) }),
      ]);
      if (responses.some((r) => !r.ok)) {
        onChange(options);
        onError("Could not reorder options.");
      }
    } catch {
      onChange(options);
      onError("Could not reorder options.");
    }
  };

  return (
    <div className="space-y-2">
      <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300">{title}</h3>
      <div className="divide-y divide-slate-100 dark:divide-slate-800/60 border border-slate-100 dark:border-slate-800/60 rounded-xl overflow-hidden">
        {options.map((o, index) => (
          <div key={o.id} className="flex items-center gap-2 p-2.5">
            <div className="flex flex-col shrink-0">
              <button onClick={() => moveOption(index, -1)} disabled={index === 0} className="p-0.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 disabled:opacity-20">
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 15l7-7 7 7" /></svg>
              </button>
              <button onClick={() => moveOption(index, 1)} disabled={index === options.length - 1} className="p-0.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 disabled:opacity-20">
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>
              </button>
            </div>
            {editingId === o.id ? (
              <input
                className={`${inputCls} py-1.5`}
                value={editingName}
                autoFocus
                onChange={(e) => setEditingName(e.target.value)}
                onBlur={() => saveEdit(o.id)}
                onKeyDown={(e) => { if (e.key === "Enter") saveEdit(o.id); if (e.key === "Escape") setEditingId(null); }}
              />
            ) : (
              <button
                className="flex-1 min-w-0 text-left text-sm font-semibold text-slate-800 dark:text-slate-200 truncate hover:text-accent"
                onClick={() => { setEditingId(o.id); setEditingName(o.name); }}
              >
                {o.name}
              </button>
            )}
            <button onClick={() => removeOption(o.id)} className="shrink-0 p-1.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-900/10 transition-all">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
          </div>
        ))}
        {!options.length && <p className="p-4 text-xs text-slate-400 text-center">None yet.</p>}
      </div>
      <div className="flex items-center gap-2">
        <input
          className={`${inputCls} py-1.5`}
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder={addPlaceholder}
          onKeyDown={(e) => { if (e.key === "Enter") addOption(); }}
        />
        <button
          onClick={addOption}
          disabled={adding || !newName.trim()}
          className="shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-primary hover:bg-primary/90 transition-all disabled:opacity-60"
        >
          Add
        </button>
      </div>
    </div>
  );
}

function ProjectTypeModal({
  initial,
  onClose,
  onSaved,
}: {
  initial: OptionRow | null;
  onClose: () => void;
  onSaved: (row: OptionRow) => void;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const valid = name.trim().length > 0;

  const handleSave = async () => {
    if (!valid || saving) return;
    setSaving(true);
    setError("");
    try {
      const res = await fetch(
        initial ? `/api/v1/admin/project-types/${initial.id}` : "/api/v1/admin/project-types",
        {
          method: initial ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: name.trim() }),
        },
      );
      const json = await res.json().catch(() => null);
      if (res.ok && json?.data) {
        // POST returns the new row; PATCH only returns { ok: true }.
        onSaved(initial ? { ...initial, name: name.trim() } : json.data);
        onClose();
      } else {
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
          <h2 className="text-base font-black text-slate-900 dark:text-white">{initial ? "Edit Project Type" : "New Project Type"}</h2>
          <button onClick={onClose} className="p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800">
            <svg className="w-4.5 h-4.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          <div>
            <label className={labelCls}>Name</label>
            <input
              className={inputCls}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Documentary"
              onKeyDown={(e) => { if (e.key === "Enter") handleSave(); }}
              autoFocus
            />
          </div>
          {error && <p className="text-xs text-red-500">{error}</p>}
        </div>

        <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 shrink-0">
          <button
            onClick={handleSave}
            disabled={saving || !valid}
            className="w-full py-3 rounded-xl text-sm font-black text-white bg-primary hover:bg-primary/90 transition-all disabled:opacity-60"
          >
            {saving ? "Saving..." : "Save Project Type"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function AdminProjectTaxonomyPanel() {
  const [types, setTypes] = useState<TypeRow[] | null>(null);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [typeModal, setTypeModal] = useState<{ open: boolean; row: OptionRow | null }>({ open: false, row: null });

  const { loading, failed, reload } = usePanelRequest("mount", async signal => {
    const res = await fetch("/api/v1/admin/project-taxonomy", { signal });
    const json = await res.json().catch(() => null);
    if (signal.aborted) return;
    if (!res.ok || !json?.data) {
      setLoadError(json?.error?.message ?? "Could not load project taxonomy.");
      throw new Error("Project taxonomy load failed");
    }
    setLoadError("");
    const data: TypeRow[] = json.data;
    setTypes(data);
    setSelectedId((prev) => (prev && data.some((t) => t.id === prev) ? prev : data[0]?.id ?? null));
  }, () => setTypes(null));


  const selected = types?.find((t) => t.id === selectedId) ?? null;

  const updateSelected = (patch: Partial<TypeRow>) => {
    setTypes((prev) => prev?.map((t) => (t.id === selectedId ? { ...t, ...patch } : t)) ?? null);
  };

  const removeType = async (id: string) => {
    if (!confirm("Delete this project type and all its categories/genres? This cannot be undone.")) return;
    const prev = types;
    const prevSelected = selectedId;
    setActionError("");
    setTypes((cur) => cur?.filter((t) => t.id !== id) ?? null);
    if (selectedId === id) setSelectedId(null);
    try {
      const res = await fetch(`/api/v1/admin/project-types/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        setTypes(prev);
        setSelectedId(prevSelected);
        setActionError(json?.error?.message ?? "Could not delete project type.");
      }
    } catch {
      setTypes(prev);
      setSelectedId(prevSelected);
      setActionError("Could not delete project type.");
    }
  };

  const moveType = async (index: number, direction: -1 | 1) => {
    const list = types ?? [];
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= list.length) return;
    const a = list[index];
    const b = list[targetIndex];
    const reordered = [...list];
    [reordered[index], reordered[targetIndex]] = [reordered[targetIndex], reordered[index]];
    setActionError("");
    setTypes(reordered);
    try {
      const responses = await Promise.all([
        fetch(`/api/v1/admin/project-types/${a.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sortOrder: b.sortOrder }) }),
        fetch(`/api/v1/admin/project-types/${b.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sortOrder: a.sortOrder }) }),
      ]);
      if (responses.some((r) => !r.ok)) {
        setTypes(list);
        setActionError("Could not reorder project types.");
      }
    } catch {
      setTypes(list);
      setActionError("Could not reorder project types.");
    }
  };

  const onTypeSaved = (row: OptionRow) => {
    setTypes((prev) => {
      const list = prev ?? [];
      return list.some((t) => t.id === row.id)
        ? list.map((t) => (t.id === row.id ? { ...t, ...row } : t))
        : [...list, { ...row, categories: [], genres: [] }];
    });
    setSelectedId(row.id);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-xl font-black text-slate-900 dark:text-white">Project Types & Categories</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Manage the Project Types (Film, Documentary, ...) and the Categories/Genres that belong to each type, shown to creators and organizers.
          </p>
        </div>
        <button onClick={() => setTypeModal({ open: true, row: null })} className="px-4 py-2 rounded-lg text-xs font-bold text-white bg-primary hover:bg-primary/90 transition-all">
          + New Project Type
        </button>
      </div>

      {actionError && (
        <div className="p-3 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 text-xs text-red-600 dark:text-red-400">
          {actionError}
        </div>
      )}

      {loading ? (
        <SkeletonList rows={5} />
      ) : failed || !types ? (
        <div className="p-4 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 flex items-center justify-between gap-3">
          <p className="text-xs text-red-600 dark:text-red-400">{loadError || "Could not load project taxonomy."}</p>
          <button type="button" onClick={reload} className="px-3 py-1.5 rounded-lg text-xs font-bold border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300">Retry</button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-4">
          <div className="glass rounded-2xl border border-slate-200/60 dark:border-slate-800/80 divide-y divide-slate-100 dark:divide-slate-800/60">
            {(types ?? []).map((t, index) => (
              <div
                key={t.id}
                onClick={() => setSelectedId(t.id)}
                className={`flex items-center gap-2 p-3 cursor-pointer transition-all ${selectedId === t.id ? "bg-primary/5 dark:bg-primary/10" : "hover:bg-slate-50 dark:hover:bg-slate-800/40"}`}
              >
                <div className="flex flex-col shrink-0">
                  <button onClick={(e) => { e.stopPropagation(); moveType(index, -1); }} disabled={index === 0} className="p-0.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 disabled:opacity-20">
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 15l7-7 7 7" /></svg>
                  </button>
                  <button onClick={(e) => { e.stopPropagation(); moveType(index, 1); }} disabled={index === (types?.length ?? 0) - 1} className="p-0.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 disabled:opacity-20">
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>
                  </button>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-slate-900 dark:text-white truncate">{t.name}</p>
                  <p className="text-[11px] text-slate-400 truncate">{t.categories.length} categories · {t.genres.length} genres</p>
                </div>
              </div>
            ))}
            {!types?.length && <p className="p-6 text-sm text-slate-400 text-center">No project types yet.</p>}
          </div>

          <div className="glass rounded-2xl border border-slate-200/60 dark:border-slate-800/80 p-5">
            <div className="space-y-5">
              {selected ? (
                <div className="flex items-start justify-between gap-4 flex-wrap">
                  <h2 className="text-base font-black text-slate-900 dark:text-white">{selected.name}</h2>
                  <div className="flex items-center gap-2 shrink-0">
                    <button onClick={() => setTypeModal({ open: true, row: selected })} className="px-3 py-1.5 rounded-lg text-xs font-bold text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-primary/40 hover:text-accent transition-all">
                      Rename
                    </button>
                    <button onClick={() => removeType(selected.id)} className="px-3 py-1.5 rounded-lg text-xs font-bold text-red-500 border border-red-200 dark:border-red-900/40 hover:bg-red-50 dark:hover:bg-red-900/10 transition-all">
                      Delete
                    </button>
                  </div>
                </div>
              ) : (
                <p className="text-sm text-slate-400">Select a project type to rename or delete it, or add a new one.</p>
              )}

              {selected ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <OptionList
                    title="Categories"
                    addPlaceholder="Add a category..."
                    base="/api/v1/admin/project-categories"
                    projectTypeId={selected.id}
                    options={selected.categories}
                    onChange={(categories) => updateSelected({ categories })}
                    onError={setActionError}
                  />
                  <OptionList
                    title="Genres"
                    addPlaceholder="Add a genre..."
                    base="/api/v1/admin/project-genres"
                    projectTypeId={selected.id}
                    options={selected.genres}
                    onChange={(genres) => updateSelected({ genres })}
                    onError={setActionError}
                  />
                </div>
              ) : null}
            </div>
          </div>
        </div>
      )}

      {typeModal.open && (
        <ProjectTypeModal initial={typeModal.row} onClose={() => setTypeModal({ open: false, row: null })} onSaved={onTypeSaved} />
      )}
    </div>
  );
}
