"use client";

import { useState } from "react";
import { usePanelRequest } from "@/hooks/usePanelRequest";
import { SkeletonList } from "./Skeleton";
import MediaField from "./MediaField";
import { IMAGE_SPECS } from "@/lib/image-upload";

type AccreditationTypeRow = {
  id: string;
  slug: string;
  name: string;
  subtitle: string | null;
  logo: string | null;
  accentColorFrom: string;
  accentColorTo: string;
  sortOrder: number;
};

const inputCls =
  "w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all";
const labelCls = "block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5";


function AccreditationTypeModal({
  initial,
  onClose,
  onSaved,
}: {
  initial: AccreditationTypeRow | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [subtitle, setSubtitle] = useState(initial?.subtitle ?? "");
  const [logo, setLogo] = useState(initial?.logo ?? "");
  const [logoError, setLogoError] = useState("");
  const [accentColorFrom, setAccentColorFrom] = useState(initial?.accentColorFrom ?? "#0177cf");
  const [accentColorTo, setAccentColorTo] = useState(initial?.accentColorTo ?? "#014a80");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const valid = name.trim();

  const handleSave = async () => {
    if (!valid) return;
    setSaving(true);
    setError("");
    try {
      const body = {
        name: name.trim(),
        subtitle: subtitle.trim() || undefined,
        logo: logo.trim() || null,
        accentColorFrom,
        accentColorTo,
      };
      const res = await fetch(
        initial ? `/api/v1/admin/accreditation-types/${initial.id}` : "/api/v1/admin/accreditation-types",
        {
          method: initial ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        },
      );
      if (res.ok) {
        onSaved();
        onClose();
      } else {
        const json = await res.json().catch(() => null);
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
      <div className="relative w-full max-w-lg max-h-[90vh] flex flex-col bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-slate-100 dark:border-slate-800 shrink-0">
          <h2 className="text-base font-black text-slate-900 dark:text-white">{initial ? "Edit Accreditation Type" : "New Accreditation Type"}</h2>
          <button onClick={onClose} className="p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800">
            <svg className="w-4.5 h-4.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          <div>
            <label className={labelCls}>Name</label>
            <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Academy Award" />
            {initial && <p className="text-[10px] text-slate-400 mt-1">Slug: {initial.slug} — stays fixed once created, even if you rename this.</p>}
          </div>

          <div>
            <label className={labelCls}>Subtitle</label>
            <input className={inputCls} value={subtitle} onChange={(e) => setSubtitle(e.target.value)} placeholder="e.g. Qualifying Festival" />
          </div>

          <MediaField
            label="Logo (optional — falls back to a generic icon)"
            value={logo}
            onChange={setLogo}
            accept="image/*"
            imageSpec={IMAGE_SPECS.logo}
            urlPlaceholder="https://... (PNG, SVG, or JPG)"
            error={logoError}
            onError={setLogoError}
          />

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Accent color — from</label>
              <div className="flex items-center gap-2">
                <input type="color" value={accentColorFrom} onChange={(e) => setAccentColorFrom(e.target.value)} className="w-10 h-10 rounded-lg border border-slate-200 dark:border-slate-700 shrink-0" />
                <input className={inputCls} value={accentColorFrom} onChange={(e) => setAccentColorFrom(e.target.value)} />
              </div>
            </div>
            <div>
              <label className={labelCls}>Accent color — to</label>
              <div className="flex items-center gap-2">
                <input type="color" value={accentColorTo} onChange={(e) => setAccentColorTo(e.target.value)} className="w-10 h-10 rounded-lg border border-slate-200 dark:border-slate-700 shrink-0" />
                <input className={inputCls} value={accentColorTo} onChange={(e) => setAccentColorTo(e.target.value)} />
              </div>
            </div>
          </div>

          {error && <p className="text-xs text-red-500">{error}</p>}
        </div>

        <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 shrink-0">
          <button
            onClick={handleSave}
            disabled={saving || !valid}
            className="w-full py-3 rounded-xl text-sm font-black text-white bg-primary hover:bg-primary/90 transition-all disabled:opacity-60"
          >
            {saving ? "Saving..." : "Save Accreditation Type"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function AdminAccreditationTypesPanel() {
  const [items, setItems] = useState<AccreditationTypeRow[] | null>(null);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [modal, setModal] = useState<{ open: boolean; row: AccreditationTypeRow | null }>({ open: false, row: null });

  const { loading, failed, reload: load } = usePanelRequest("mount", async signal => {
    const res = await fetch("/api/v1/admin/accreditation-types", { signal });
    const json = await res.json().catch(() => null);
    if (signal.aborted) return;
    if (!res.ok || !json?.data) {
      setLoadError(json?.error?.message ?? "Could not load accreditation types.");
      throw new Error("Accreditation types load failed");
    }
    setLoadError("");
    setItems(json.data);
  }, () => setItems(null));


  const remove = async (id: string) => {
    if (!confirm("Delete this accreditation type? Festivals that already selected it will simply stop showing a name/logo for it — this cannot be undone.")) return;
    const prev = items;
    setActionError("");
    setItems((cur) => cur?.filter((i) => i.id !== id) ?? null);
    try {
      const res = await fetch(`/api/v1/admin/accreditation-types/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        setItems(prev);
        setActionError(json?.error?.message ?? "Could not delete accreditation type.");
      }
    } catch {
      setItems(prev);
      setActionError("Could not delete accreditation type.");
    }
  };

  const move = async (index: number, direction: -1 | 1) => {
    const list = items ?? [];
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= list.length) return;
    const a = list[index];
    const b = list[targetIndex];
    const reordered = [...list];
    [reordered[index], reordered[targetIndex]] = [reordered[targetIndex], reordered[index]];
    setActionError("");
    setItems(reordered);
    try {
      const responses = await Promise.all([
        fetch(`/api/v1/admin/accreditation-types/${a.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sortOrder: b.sortOrder }) }),
        fetch(`/api/v1/admin/accreditation-types/${b.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sortOrder: a.sortOrder }) }),
      ]);
      if (responses.some((r) => !r.ok)) {
        setItems(list);
        setActionError("Could not reorder accreditation types.");
      }
    } catch {
      setItems(list);
      setActionError("Could not reorder accreditation types.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-xl font-black text-slate-900 dark:text-white">Accreditation Types</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Manage the accreditation badges organizers can select in Manage Festival — name, logo, colors, and order.</p>
        </div>
        <button onClick={() => setModal({ open: true, row: null })} className="px-4 py-2 rounded-lg text-xs font-bold text-white bg-primary hover:bg-primary/90 transition-all">
          + New Accreditation Type
        </button>
      </div>

      {actionError && (
        <div className="p-3 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 text-xs text-red-600 dark:text-red-400">
          {actionError}
        </div>
      )}

      {loading ? (
        <SkeletonList rows={5} />
      ) : failed || !items ? (
        <div className="p-4 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 flex items-center justify-between gap-3">
          <p className="text-xs text-red-600 dark:text-red-400">{loadError || "Could not load accreditation types."}</p>
          <button type="button" onClick={load} className="px-3 py-1.5 rounded-lg text-xs font-bold border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300">Retry</button>
        </div>
      ) : (
        <div className="glass rounded-2xl border border-slate-200/60 dark:border-slate-800/80 divide-y divide-slate-100 dark:divide-slate-800/60">
          {(items ?? []).map((a, index) => (
            <div key={a.id} className="flex items-center gap-4 p-4 flex-wrap">
              <div
                className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0 overflow-hidden text-white shadow-sm"
                style={{ background: `linear-gradient(135deg, ${a.accentColorFrom}, ${a.accentColorTo})` }}
              >
                {a.logo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={a.logo} alt={a.name} className="w-full h-full object-cover" />
                ) : (
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 2l2 7h7l-5.5 4 2 7L12 17l-5.5 3 2-7L3 9h7l2-7z" /></svg>
                )}
              </div>
              <div className="min-w-[160px] flex-1">
                <p className="text-sm font-bold text-slate-900 dark:text-white truncate">{a.name}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{a.subtitle || a.slug}</p>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button onClick={() => move(index, -1)} disabled={index === 0} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30" aria-label="Move up">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 15l7-7 7 7" /></svg>
                </button>
                <button onClick={() => move(index, 1)} disabled={index === (items?.length ?? 0) - 1} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30" aria-label="Move down">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>
                </button>
              </div>
              <button onClick={() => setModal({ open: true, row: a })} className="shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-primary/40 hover:text-accent transition-all">
                Edit
              </button>
              <button onClick={() => remove(a.id)} className="shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold text-red-500 border border-red-200 dark:border-red-900/40 hover:bg-red-50 dark:hover:bg-red-900/10 transition-all">
                Delete
              </button>
            </div>
          ))}
          {!items?.length && <p className="p-6 text-sm text-slate-400 text-center">No accreditation types yet.</p>}
        </div>
      )}

      {modal.open && (
        <AccreditationTypeModal initial={modal.row} onClose={() => setModal({ open: false, row: null })} onSaved={load} />
      )}
    </div>
  );
}
