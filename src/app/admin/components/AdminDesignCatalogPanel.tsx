"use client";

import { useEffect, useState } from "react";
import * as Icons from "lucide-react";
import { SkeletonList } from "./Skeleton";
import { IMAGE_SPECS, checkImageFile } from "@/lib/image-upload";
import ImageSpecHint from "@/components/ImageSpecHint";
import { getCurrencySymbol } from "@/lib/currency";

/* ── Types ─────────────────────────────────────────────── */
type Audience = "creator" | "organizer" | "both";

type CategoryRow = {
  id: string;
  key: string;
  label: string;
  description: string;
  iconName: string;
  color: string;
  audience: Audience;
  order: number;
};

type ServiceRow = {
  id: string;
  slug: string;
  categoryId: string;
  title: string;
  tagline: string;
  description: string;
  deliverables: string[];
  turnaround: string;
  priceFrom: number;
  color: string;
  imageUrl: string | null;
  recommended: boolean;
  audience: Audience;
  order: number;
  active: boolean;
};

const AUDIENCE_OPTIONS: Audience[] = ["both", "creator", "organizer"];

const ICON_CHOICES = [
  "BadgeCheck", "Image", "Video", "Palette", "PenTool", "Camera", "Film",
  "Layout", "Layers", "Sparkles", "Megaphone", "Brush", "Shirt", "FileText",
  "Globe", "Monitor", "Award", "Gift", "Printer", "Wand2", "Star", "Ticket",
];

function DynamicIcon({ name, className }: { name: string; className?: string }) {
  const IconComponent = (Icons as unknown as Record<string, React.ComponentType<{ className?: string }>>)[name];
  if (!IconComponent) return <Icons.HelpCircle className={className} />;
  return <IconComponent className={className} />;
}

const inputCls =
  "w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all";
const labelCls = "block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5";

const COLOR_PALETTE = [
  "#0177cf", "#014a80", "#1cac78", "#0d9488", "#6083c4",
  "#a855f7", "#ec4899", "#e22635", "#f59e0b", "#eab308",
  "#334155", "#64748b",
];

function ColorPalette({ value, onChange }: { value: string; onChange: (color: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {COLOR_PALETTE.map((c) => (
        <button
          key={c}
          type="button"
          title={c}
          onClick={() => onChange(c)}
          className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 ring-1 ring-inset ring-black/10 dark:ring-white/10 transition-transform hover:scale-110"
          style={{ background: c }}
        >
          {value.toLowerCase() === c.toLowerCase() && (
            <svg className="w-3.5 h-3.5 text-white drop-shadow" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24">
              <polyline points="20 6 9 17 4 12" />
            </svg>
          )}
        </button>
      ))}
    </div>
  );
}

function fileToDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

/* ── Category form modal ──────────────────────────────── */
function CategoryModal({
  initial,
  onClose,
  onSaved,
}: {
  initial: CategoryRow | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [key, setKey] = useState(initial?.key ?? "");
  const [label, setLabel] = useState(initial?.label ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [iconName, setIconName] = useState(initial?.iconName ?? ICON_CHOICES[0]);
  const [color, setColor] = useState(initial?.color ?? "#0177cf");
  const [audience, setAudience] = useState<Audience>(initial?.audience ?? "both");
  const [order, setOrder] = useState(initial?.order ?? 0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleSave = async () => {
    if (!key.trim() || !label.trim() || !description.trim()) return;
    setSaving(true);
    setError("");
    try {
      const body = { key: key.trim(), label: label.trim(), description: description.trim(), iconName, color, audience, order: Number(order) };
      const res = await fetch(
        initial ? `/api/v1/admin/design-catalog/categories/${initial.id}` : "/api/v1/admin/design-catalog/categories",
        {
          method: initial ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(initial ? { label: body.label, description: body.description, iconName, color, audience, order: body.order } : body),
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
      <div className="relative w-full max-w-md max-h-[90vh] flex flex-col bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-slate-100 dark:border-slate-800 shrink-0">
          <h2 className="text-base font-black text-slate-900 dark:text-white">{initial ? "Edit Category" : "New Category"}</h2>
          <button onClick={onClose} className="p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800">
            <svg className="w-4.5 h-4.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          <div>
            <label className={labelCls}>Key (stable slug) {initial && <span className="text-slate-400 font-normal">— cannot be changed</span>}</label>
            <input className={inputCls} value={key} disabled={!!initial} onChange={(e) => setKey(e.target.value)} placeholder="e.g. identity" />
          </div>
          <div>
            <label className={labelCls}>Label</label>
            <input className={inputCls} value={label} onChange={(e) => setLabel(e.target.value)} placeholder="e.g. Brand Identity" />
          </div>
          <div>
            <label className={labelCls}>Description</label>
            <input className={inputCls} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="e.g. Logo & complete brand system" />
          </div>

          <div>
            <label className={labelCls}>Icon</label>
            <div className="grid grid-cols-8 gap-1.5 p-2 rounded-lg border border-slate-200 dark:border-slate-700 max-h-32 overflow-y-auto">
              {ICON_CHOICES.map((name) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => setIconName(name)}
                  title={name}
                  className={`aspect-square rounded-lg flex items-center justify-center transition-all ${
                    iconName === name ? "bg-primary text-white" : "bg-slate-100 dark:bg-slate-800 text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700"
                  }`}
                >
                  <DynamicIcon name={name} className="w-4 h-4" />
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className={labelCls}>Accent Color</label>
            <ColorPalette value={color} onChange={setColor} />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Audience</label>
              <select className={inputCls} value={audience} onChange={(e) => setAudience(e.target.value as Audience)}>
                {AUDIENCE_OPTIONS.map((a) => <option key={a} value={a}>{a[0].toUpperCase() + a.slice(1)}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Order</label>
              <input type="number" className={inputCls} value={order} onChange={(e) => setOrder(Number(e.target.value))} />
            </div>
          </div>

          {error && <p className="text-xs text-red-500">{error}</p>}
        </div>

        <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 shrink-0">
          <button
            onClick={handleSave}
            disabled={saving || !key.trim() || !label.trim() || !description.trim()}
            className="w-full py-3 rounded-xl text-sm font-black text-white bg-primary hover:bg-primary/90 transition-all disabled:opacity-60"
          >
            {saving ? "Saving..." : "Save Category"}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ── Service form modal ───────────────────────────────── */
function ServiceModal({
  initial,
  categories,
  onClose,
  onSaved,
  currency,
}: {
  initial: ServiceRow | null;
  categories: CategoryRow[];
  onClose: () => void;
  onSaved: () => void;
  currency: string;
}) {
  const [slug, setSlug] = useState(initial?.slug ?? "");
  const [categoryId, setCategoryId] = useState(initial?.categoryId ?? categories[0]?.id ?? "");
  const [title, setTitle] = useState(initial?.title ?? "");
  const [tagline, setTagline] = useState(initial?.tagline ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [deliverables, setDeliverables] = useState<string[]>(initial?.deliverables?.length ? initial.deliverables : [""]);
  const [turnaround, setTurnaround] = useState(initial?.turnaround ?? "");
  const [priceFrom, setPriceFrom] = useState(initial?.priceFrom ?? 0);
  const [color, setColor] = useState(initial?.color ?? "#0177cf");
  const [recommended, setRecommended] = useState(initial?.recommended ?? false);
  const [audience, setAudience] = useState<Audience>(initial?.audience ?? "both");
  const [order, setOrder] = useState(initial?.order ?? 0);
  const [active, setActive] = useState(initial?.active ?? true);
  const [image, setImage] = useState<{ url: string; dataUrl?: string } | null>(
    initial?.imageUrl ? { url: initial.imageUrl } : null,
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleImageSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !file.type.startsWith("image/")) return;
    const sizeError = checkImageFile(file, IMAGE_SPECS.card);
    setError(sizeError ?? "");
    if (sizeError) return;
    const dataUrl = await fileToDataUrl(file);
    setImage({ url: dataUrl, dataUrl });
  };

  const updateDeliverable = (i: number, value: string) => {
    setDeliverables((prev) => prev.map((d, idx) => (idx === i ? value : d)));
  };
  const addDeliverable = () => setDeliverables((prev) => [...prev, ""]);
  const removeDeliverable = (i: number) => setDeliverables((prev) => prev.filter((_, idx) => idx !== i));

  const handleSave = async () => {
    if (!slug.trim() || !categoryId || !title.trim() || !tagline.trim() || !description.trim() || !turnaround.trim()) return;
    setSaving(true);
    setError("");
    try {
      const cleanDeliverables = deliverables.map((d) => d.trim()).filter(Boolean);
      const body: Record<string, unknown> = {
        categoryId,
        title: title.trim(),
        tagline: tagline.trim(),
        description: description.trim(),
        deliverables: cleanDeliverables,
        turnaround: turnaround.trim(),
        priceFrom: Number(priceFrom),
        color,
        recommended,
        audience,
        order: Number(order),
        active,
        imageUrl: image?.dataUrl ?? (image ? image.url : null),
      };
      if (!initial) body.slug = slug.trim();

      const res = await fetch(
        initial ? `/api/v1/admin/design-catalog/services/${initial.id}` : "/api/v1/admin/design-catalog/services",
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
          <h2 className="text-base font-black text-slate-900 dark:text-white">{initial ? "Edit Service" : "New Service"}</h2>
          <button onClick={onClose} className="p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800">
            <svg className="w-4.5 h-4.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Slug {initial && <span className="text-slate-400 font-normal">— cannot be changed</span>}</label>
              <input className={inputCls} value={slug} disabled={!!initial} onChange={(e) => setSlug(e.target.value)} placeholder="e.g. brand-kit" />
            </div>
            <div>
              <label className={labelCls}>Category</label>
              <select className={inputCls} value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
              </select>
            </div>
          </div>

          <div>
            <label className={labelCls}>Title</label>
            <input className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Brand Kit" />
          </div>
          <div>
            <label className={labelCls}>Tagline</label>
            <input className={inputCls} value={tagline} onChange={(e) => setTagline(e.target.value)} placeholder="e.g. Complete visual identity for your creative work" />
          </div>
          <div>
            <label className={labelCls}>Description</label>
            <textarea rows={3} className={`${inputCls} resize-none`} value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>

          <div>
            <label className={labelCls}>What&apos;s Included</label>
            <div className="space-y-2">
              {deliverables.map((d, i) => (
                <div key={i} className="flex gap-2">
                  <input className={inputCls} value={d} onChange={(e) => updateDeliverable(i, e.target.value)} placeholder="e.g. Primary + secondary logo" />
                  <button type="button" onClick={() => removeDeliverable(i)} className="shrink-0 px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-red-500 hover:border-red-300 transition-all">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                  </button>
                </div>
              ))}
              <button type="button" onClick={addDeliverable} className="text-xs font-bold text-accent hover:underline">+ Add item</button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Turnaround</label>
              <input className={inputCls} value={turnaround} onChange={(e) => setTurnaround(e.target.value)} placeholder="e.g. 7–10 business days" />
            </div>
            <div>
              <label className={labelCls}>Price From ({getCurrencySymbol(currency)})</label>
              <input type="number" className={inputCls} value={priceFrom} onChange={(e) => setPriceFrom(Number(e.target.value))} />
            </div>
          </div>

          <div>
            <label className={labelCls}>Accent Color</label>
            <ColorPalette value={color} onChange={setColor} />
          </div>

          <div>
            <label className={labelCls}>Card Image</label>
            {image ? (
              <div className="relative w-32 h-24 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={image.url} alt="Preview" className="w-full h-full object-cover" />
                <button onClick={() => setImage(null)} className="absolute top-1 right-1 w-5 h-5 rounded-full bg-slate-950/70 text-white flex items-center justify-center">
                  <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
              </div>
            ) : (
              <label className="flex flex-col items-center justify-center gap-1.5 border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-lg py-5 cursor-pointer hover:border-slate-300 dark:hover:border-slate-600 transition-colors">
                <svg className="w-5 h-5 text-slate-400" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                <span className="text-xs text-slate-400">Click to upload an image</span>
                <ImageSpecHint spec={IMAGE_SPECS.card} className="text-[10px] text-slate-400" />
                <input type="file" accept="image/*" className="hidden" onChange={handleImageSelect} />
              </label>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Audience</label>
              <select className={inputCls} value={audience} onChange={(e) => setAudience(e.target.value as Audience)}>
                {AUDIENCE_OPTIONS.map((a) => <option key={a} value={a}>{a[0].toUpperCase() + a.slice(1)}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Order</label>
              <input type="number" className={inputCls} value={order} onChange={(e) => setOrder(Number(e.target.value))} />
            </div>
          </div>

          <div className="flex items-center gap-6">
            <label className="flex items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-300">
              <input type="checkbox" checked={recommended} onChange={(e) => setRecommended(e.target.checked)} className="rounded" />
              Most Requested
            </label>
            <label className="flex items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-300">
              <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} className="rounded" />
              Active
            </label>
          </div>

          {error && <p className="text-xs text-red-500">{error}</p>}
        </div>

        <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 shrink-0">
          <button
            onClick={handleSave}
            disabled={saving || !slug.trim() || !title.trim() || !tagline.trim() || !description.trim() || !turnaround.trim() || !categoryId}
            className="w-full py-3 rounded-xl text-sm font-black text-white bg-primary hover:bg-primary/90 transition-all disabled:opacity-60"
          >
            {saving ? "Saving..." : "Save Service"}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ── Main Panel ────────────────────────────────────────── */
export default function AdminDesignCatalogPanel() {
  const [tab, setTab] = useState<"categories" | "services">("services");
  const [categories, setCategories] = useState<CategoryRow[] | null>(null);
  const [services, setServices] = useState<ServiceRow[] | null>(null);
  // Same platform-wide currency the Marketing Catalog uses (see
  // marketingCatalogCurrency) — Design Services is another platform-billed
  // catalog with no per-festival currency of its own, so it shares that one
  // setting rather than duplicating a currency picker here. Change it from
  // the Marketing Catalog panel.
  const [currency, setCurrency] = useState("USD");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [categoryModal, setCategoryModal] = useState<{ open: boolean; row: CategoryRow | null }>({ open: false, row: null });
  const [serviceModal, setServiceModal] = useState<{ open: boolean; row: ServiceRow | null }>({ open: false, row: null });

  const load = () => {
    setLoading(true);
    setLoadError("");
    fetch("/api/v1/admin/design-catalog")
      .then((r) => r.json().catch(() => null).then((json) => ({ ok: r.ok, json })))
      .then(({ ok, json }) => {
        if (!ok || !json?.data) {
          setCategories(null);
          setServices(null);
          setLoadError(json?.error?.message ?? "Could not load design catalog.");
          return;
        }
        setCategories(json.data.categories ?? []);
        setServices(json.data.services ?? []);
        setCurrency(json.data.currency ?? "USD");
      })
      .catch(() => {
        setCategories(null);
        setServices(null);
        setLoadError("Could not load design catalog.");
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const t = setTimeout(load, 0);
    return () => clearTimeout(t);
  }, []);

  const deleteCategory = async (id: string) => {
    setActionError("");
    try {
      const res = await fetch(`/api/v1/admin/design-catalog/categories/${id}`, { method: "DELETE" });
      if (res.ok) {
        load();
      } else {
        const json = await res.json().catch(() => null);
        setActionError(json?.error?.message ?? "Could not delete category.");
      }
    } catch {
      setActionError("Could not delete category.");
    }
  };

  const deleteService = async (id: string) => {
    if (!confirm("Delete this service? This cannot be undone.")) return;
    setActionError("");
    try {
      const res = await fetch(`/api/v1/admin/design-catalog/services/${id}`, { method: "DELETE" });
      if (res.ok) {
        load();
      } else {
        const json = await res.json().catch(() => null);
        setActionError(json?.error?.message ?? "Could not delete service.");
      }
    } catch {
      setActionError("Could not delete service.");
    }
  };

  const categoryById = new Map((categories ?? []).map((c) => [c.id, c]));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-xl font-black text-slate-900 dark:text-white">Design Catalog</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Manage the service categories and cards shown in the Design Services panels.</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden">
            <button onClick={() => setTab("services")} className={`px-4 py-2 text-xs font-bold transition-all ${tab === "services" ? "bg-primary text-white" : "text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800"}`}>
              Services
            </button>
            <button onClick={() => setTab("categories")} className={`px-4 py-2 text-xs font-bold transition-all ${tab === "categories" ? "bg-primary text-white" : "text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800"}`}>
              Categories
            </button>
          </div>
          {tab === "services" ? (
            <button
              onClick={() => setServiceModal({ open: true, row: null })}
              disabled={!categories?.length}
              className="px-4 py-2 rounded-lg text-xs font-bold text-white bg-primary hover:bg-primary/90 transition-all disabled:opacity-50"
            >
              + New Service
            </button>
          ) : (
            <button onClick={() => setCategoryModal({ open: true, row: null })} className="px-4 py-2 rounded-lg text-xs font-bold text-white bg-primary hover:bg-primary/90 transition-all">
              + New Category
            </button>
          )}
        </div>
      </div>

      {actionError && (
        <div className="p-3 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 text-xs text-red-600 dark:text-red-400">
          {actionError}
        </div>
      )}

      {loading ? (
        <SkeletonList rows={5} />
      ) : loadError ? (
        <div className="p-4 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 flex items-center justify-between gap-3">
          <p className="text-xs text-red-600 dark:text-red-400">{loadError}</p>
          <button type="button" onClick={load} className="px-3 py-1.5 rounded-lg text-xs font-bold border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300">Retry</button>
        </div>
      ) : tab === "categories" ? (
        <div className="glass rounded-2xl border border-slate-200/60 dark:border-slate-800/80 divide-y divide-slate-100 dark:divide-slate-800/60">
          {(categories ?? []).map((c) => (
            <div key={c.id} className="flex items-center gap-4 p-4">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0" style={{ background: `${c.color}1a`, color: c.color }}>
                <DynamicIcon name={c.iconName} className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-black text-slate-900 dark:text-white">{c.label} <span className="ml-1 text-[10px] font-mono text-slate-400">{c.key}</span></p>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{c.description}</p>
              </div>
              <span className="text-[10px] font-bold uppercase tracking-wide px-2 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 shrink-0">{c.audience}</span>
              <button onClick={() => setCategoryModal({ open: true, row: c })} className="shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-primary/40 hover:text-accent transition-all">
                Edit
              </button>
              <button onClick={() => deleteCategory(c.id)} className="shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold text-red-500 border border-red-200 dark:border-red-900/40 hover:bg-red-50 dark:hover:bg-red-900/10 transition-all">
                Delete
              </button>
            </div>
          ))}
          {!categories?.length && <p className="p-6 text-sm text-slate-400 text-center">No categories yet.</p>}
        </div>
      ) : (
        <div className="glass rounded-2xl border border-slate-200/60 dark:border-slate-800/80 divide-y divide-slate-100 dark:divide-slate-800/60">
          {(services ?? []).map((s) => (
            <div key={s.id} className="flex items-center gap-4 p-4">
              <div className="w-14 h-14 rounded-lg overflow-hidden shrink-0 bg-slate-100 dark:bg-slate-800 flex items-center justify-center" style={{ borderLeft: `3px solid ${s.color}` }}>
                {s.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={s.imageUrl} alt={s.title} className="w-full h-full object-cover" />
                ) : (
                  <svg className="w-5 h-5 text-slate-300" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                  {s.title}
                  {s.recommended && <span className="text-[9px] font-black uppercase tracking-wide px-1.5 py-0.5 rounded-full" style={{ background: `${s.color}1a`, color: s.color }}>Most Requested</span>}
                  {!s.active && <span className="text-[9px] font-black uppercase tracking-wide px-1.5 py-0.5 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-500">Inactive</span>}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{s.tagline} — {categoryById.get(s.categoryId)?.label ?? "Uncategorized"}</p>
              </div>
              <p className="text-sm font-black text-slate-900 dark:text-white shrink-0">{getCurrencySymbol(currency)}{s.priceFrom}</p>
              <span className="text-[10px] font-bold uppercase tracking-wide px-2 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 shrink-0">{s.audience}</span>
              <button onClick={() => setServiceModal({ open: true, row: s })} className="shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-primary/40 hover:text-accent transition-all">
                Edit
              </button>
              <button onClick={() => deleteService(s.id)} className="shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold text-red-500 border border-red-200 dark:border-red-900/40 hover:bg-red-50 dark:hover:bg-red-900/10 transition-all">
                Delete
              </button>
            </div>
          ))}
          {!services?.length && <p className="p-6 text-sm text-slate-400 text-center">No services yet.</p>}
        </div>
      )}

      {categoryModal.open && (
        <CategoryModal initial={categoryModal.row} onClose={() => setCategoryModal({ open: false, row: null })} onSaved={load} />
      )}
      {serviceModal.open && (
        <ServiceModal initial={serviceModal.row} categories={categories ?? []} currency={currency} onClose={() => setServiceModal({ open: false, row: null })} onSaved={load} />
      )}
    </div>
  );
}
