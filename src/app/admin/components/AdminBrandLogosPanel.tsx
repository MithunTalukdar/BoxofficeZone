"use client";

import { useEffect, useState } from "react";
import { usePanelRequest } from "@/hooks/usePanelRequest";
import { SkeletonList } from "./Skeleton";
import { IMAGE_SPECS, checkImageFile } from "@/lib/image-upload";
import ImageSpecHint from "@/components/ImageSpecHint";

type BrandLogoRow = {
  id: string;
  name: string;
  image: string;
  link: string | null;
  isOnHome: boolean;
  order: number;
};

const inputCls =
  "w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all";
const labelCls = "block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5";


function BrandLogoModal({
  initial,
  onClose,
  onSaved,
}: {
  initial: BrandLogoRow | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [image, setImage] = useState(initial?.image ?? "");
  const [imageSource, setImageSource] = useState<"link" | "upload">(initial?.image?.startsWith("data:") ? "upload" : "link");
  const [imageError, setImageError] = useState("");
  const [converting, setConverting] = useState(false);
  const [link, setLink] = useState(initial?.link ?? "");
  const [isOnHome, setIsOnHome] = useState(initial?.isOnHome ?? true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const valid = name.trim() && image.trim() && !converting;

  const handleImageFile = (file: File | null) => {
    setImageError("");
    if (!file) return;
    const sizeError = checkImageFile(file, IMAGE_SPECS.wideLogo);
    if (sizeError) {
      setImageError(sizeError);
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      const rawDataUrl = reader.result as string;
      // PNG/JPG get converted to webp server-side; SVG passes straight through.
      setConverting(true);
      setImageError("");
      try {
        const res = await fetch("/api/v1/admin/brand-logos/convert-image", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ dataUrl: rawDataUrl }),
        });
        const json = await res.json().catch(() => null);
        if (!res.ok) throw new Error(json?.error?.message ?? "Couldn't process that image.");
        setImage(json.data.dataUrl);
      } catch (err) {
        setImageError(err instanceof Error ? err.message : "Couldn't process that image.");
      } finally {
        setConverting(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async () => {
    if (!valid) return;
    setSaving(true);
    setError("");
    try {
      const body = {
        name: name.trim(),
        image: image.trim(),
        link: link.trim() || null,
        isOnHome,
      };
      const res = await fetch(
        initial ? `/api/v1/admin/brand-logos/${initial.id}` : "/api/v1/admin/brand-logos",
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
          <h2 className="text-base font-black text-slate-900 dark:text-white">{initial ? "Edit Brand Logo" : "New Brand Logo"}</h2>
          <button onClick={onClose} className="p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800">
            <svg className="w-4.5 h-4.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          <div>
            <label className={labelCls}>Name</label>
            <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Sundance" />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className={`${labelCls} mb-0`}>Logo</label>
              <div className="flex gap-1 p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg">
                <button
                  type="button"
                  onClick={() => setImageSource("link")}
                  className={`px-3 py-1 text-[11px] font-bold rounded-md transition-all ${imageSource === "link" ? "bg-white dark:bg-slate-700 text-slate-800 dark:text-white shadow-sm" : "text-slate-500"}`}
                >
                  Link
                </button>
                <button
                  type="button"
                  onClick={() => setImageSource("upload")}
                  className={`px-3 py-1 text-[11px] font-bold rounded-md transition-all ${imageSource === "upload" ? "bg-white dark:bg-slate-700 text-slate-800 dark:text-white shadow-sm" : "text-slate-500"}`}
                >
                  Upload
                </button>
              </div>
            </div>

            {imageSource === "link" ? (
              <input className={inputCls} value={image.startsWith("data:") ? "" : image} onChange={(e) => setImage(e.target.value)} placeholder="https://... (PNG, SVG, or JPG)" />
            ) : (
              <div className="flex items-center gap-3">
                {image && !converting && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={image} alt="Preview" className="w-12 h-12 rounded-lg object-contain bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shrink-0" />
                )}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/svg+xml"
                  onChange={(e) => handleImageFile(e.target.files?.[0] ?? null)}
                  disabled={converting}
                  className="flex-1 text-xs text-slate-500 file:mr-3 file:px-3 file:py-1.5 file:rounded-lg file:border-0 file:bg-primary/10 file:text-accent file:text-xs file:font-bold hover:file:bg-primary/20 disabled:opacity-60"
                />
              </div>
            )}
            {converting && <p className="text-[11px] text-slate-400 mt-1">Converting to webp…</p>}
            {imageSource === "upload" && <ImageSpecHint spec={IMAGE_SPECS.wideLogo} className="text-[11px] text-slate-400 mt-1" />}
            {imageError && <p className="text-[11px] text-red-500 mt-1">{imageError}</p>}
            {imageSource === "upload" && !converting && (
              <p className="text-[11px] text-slate-400 mt-1">PNG/JPG are auto-converted to webp. SVG uploads are kept as-is.</p>
            )}
          </div>

          <div>
            <label className={labelCls}>Website Link (optional)</label>
            <input className={inputCls} value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://festival-website.com" />
          </div>

          <label className="flex items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-300">
            <input type="checkbox" checked={isOnHome} onChange={(e) => setIsOnHome(e.target.checked)} className="rounded" />
            Show on homepage
          </label>

          {error && <p className="text-xs text-red-500">{error}</p>}
        </div>

        <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 shrink-0">
          <button
            onClick={handleSave}
            disabled={saving || !valid}
            className="w-full py-3 rounded-xl text-sm font-black text-white bg-primary hover:bg-primary/90 transition-all disabled:opacity-60"
          >
            {saving ? "Saving..." : "Save Brand Logo"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function AdminBrandLogosPanel() {
  const [items, setItems] = useState<BrandLogoRow[] | null>(null);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [modal, setModal] = useState<{ open: boolean; row: BrandLogoRow | null }>({ open: false, row: null });
  const [sectionVisible, setSectionVisible] = useState<boolean | null>(null);
  const [visibilitySaving, setVisibilitySaving] = useState(false);

  const { loading, failed, reload: load } = usePanelRequest("mount", async signal => {
    const res = await fetch("/api/v1/admin/brand-logos", { signal });
    const json = await res.json().catch(() => null);
    if (signal.aborted) return;
    if (!res.ok || !json?.data) {
      setLoadError(json?.error?.message ?? "Could not load brand logos.");
      throw new Error("Brand logos load failed");
    }
    setLoadError("");
    setItems(json.data);
  }, () => setItems(null));

  const loadVisibility = () => {
    fetch("/api/v1/admin/brand-logos/visibility")
      .then((r) => r.json().catch(() => null).then((json) => ({ ok: r.ok, json })))
      .then(({ ok, json }) => {
        if (ok && json?.data) setSectionVisible(json.data.showBrandMarqueeSection ?? true);
        else setSectionVisible(true);
      })
      .catch(() => setSectionVisible(true));
  };

  useEffect(() => { loadVisibility(); }, []);

  const toggleSectionVisible = async () => {
    if (sectionVisible === null || visibilitySaving) return;
    const next = !sectionVisible;
    setVisibilitySaving(true);
    setActionError("");
    setSectionVisible(next);
    try {
      const res = await fetch("/api/v1/admin/brand-logos/visibility", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ showBrandMarqueeSection: next }),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        setSectionVisible(!next);
        setActionError(json?.error?.message ?? "Could not update marquee visibility.");
      }
    } catch {
      setSectionVisible(!next);
      setActionError("Could not update marquee visibility.");
    } finally {
      setVisibilitySaving(false);
    }
  };

  const remove = async (id: string) => {
    if (!confirm("Delete this brand logo? This cannot be undone.")) return;
    const prev = items;
    setActionError("");
    setItems((cur) => cur?.filter((i) => i.id !== id) ?? null);
    try {
      const res = await fetch(`/api/v1/admin/brand-logos/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        setItems(prev);
        setActionError(json?.error?.message ?? "Could not delete brand logo.");
      }
    } catch {
      setItems(prev);
      setActionError("Could not delete brand logo.");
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
        fetch(`/api/v1/admin/brand-logos/${a.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ order: b.order }),
        }),
        fetch(`/api/v1/admin/brand-logos/${b.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ order: a.order }),
        }),
      ]);
      if (responses.some((r) => !r.ok)) {
        setItems(list);
        setActionError("Could not reorder brand logos.");
      }
    } catch {
      setItems(list);
      setActionError("Could not reorder brand logos.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-xl font-black text-slate-900 dark:text-white">Brand Carousel</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Manage the scrolling brand/festival logo marquee on the homepage — order, image/link, and visibility.</p>
        </div>
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-300 cursor-pointer select-none">
            <span>Section on homepage</span>
            <button
              type="button"
              role="switch"
              aria-checked={sectionVisible ?? false}
              onClick={toggleSectionVisible}
              disabled={sectionVisible === null || visibilitySaving}
              className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors disabled:opacity-50 ${sectionVisible ? "bg-primary" : "bg-slate-300 dark:bg-slate-700"}`}
            >
              <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${sectionVisible ? "translate-x-4.5" : "translate-x-1"}`} />
            </button>
          </label>
          <button onClick={() => setModal({ open: true, row: null })} className="px-4 py-2 rounded-lg text-xs font-bold text-white bg-primary hover:bg-primary/90 transition-all">
            + New Logo
          </button>
        </div>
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
          <p className="text-xs text-red-600 dark:text-red-400">{loadError || "Could not load brand logos."}</p>
          <button type="button" onClick={load} className="px-3 py-1.5 rounded-lg text-xs font-bold border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300">Retry</button>
        </div>
      ) : (
        <div className="glass rounded-2xl border border-slate-200/60 dark:border-slate-800/80 divide-y divide-slate-100 dark:divide-slate-800/60">
          {(items ?? []).map((p, index) => (
            <div key={p.id} className="flex items-center gap-4 p-4 flex-wrap">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.image} alt={p.name} className="w-10 h-10 rounded-lg object-contain bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shrink-0" />
              <div className="min-w-[160px] flex-1">
                <p className="text-sm font-bold text-slate-900 dark:text-white truncate">{p.name}</p>
                {p.link && <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{p.link}</p>}
              </div>
              {p.isOnHome && (
                <span className="text-[10px] font-bold uppercase tracking-wide px-2 py-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 shrink-0">
                  On Homepage
                </span>
              )}
              <div className="flex items-center gap-1 shrink-0">
                <button onClick={() => move(index, -1)} disabled={index === 0} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30" aria-label="Move up">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 15l7-7 7 7" /></svg>
                </button>
                <button onClick={() => move(index, 1)} disabled={index === (items?.length ?? 0) - 1} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30" aria-label="Move down">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>
                </button>
              </div>
              <button onClick={() => setModal({ open: true, row: p })} className="shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-primary/40 hover:text-accent transition-all">
                Edit
              </button>
              <button onClick={() => remove(p.id)} className="shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold text-red-500 border border-red-200 dark:border-red-900/40 hover:bg-red-50 dark:hover:bg-red-900/10 transition-all">
                Delete
              </button>
            </div>
          ))}
          {!items?.length && <p className="p-6 text-sm text-slate-400 text-center">No brand logos yet.</p>}
        </div>
      )}

      {modal.open && (
        <BrandLogoModal initial={modal.row} onClose={() => setModal({ open: false, row: null })} onSaved={load} />
      )}
    </div>
  );
}
