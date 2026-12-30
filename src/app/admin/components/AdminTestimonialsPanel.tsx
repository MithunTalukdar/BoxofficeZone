"use client";

import { useState } from "react";
import { usePanelRequest } from "@/hooks/usePanelRequest";
import { SkeletonList } from "./Skeleton";
import { IMAGE_SPECS, checkImageFile } from "@/lib/image-upload";
import ImageSpecHint from "@/components/ImageSpecHint";
import { locales } from "@/lib/i18n/locales";

type Category = "filmmaker" | "screenwriter" | "organizer";
type IconType = "trophy" | "camera" | "pen" | "clapper" | "document" | "globe";

// Non-English locales a testimonial quote can be translated into.
const TRANSLATABLE_LOCALES = locales.filter((l) => l.code !== "en");

type TestimonialTranslations = Record<string, { quote: string }>;

type TestimonialRow = {
  id: string;
  name: string;
  role: string;
  location: string;
  image: string;
  quote: string;
  targetLabel: string;
  targetValue: string;
  category: Category;
  iconType: IconType;
  rating: number | null;
  featured: boolean;
  isOnHome: boolean;
  order: number;
  translations: TestimonialTranslations | null;
};

const inputCls =
  "w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all";
const labelCls = "block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5";

const CATEGORY_OPTIONS: { value: Category; label: string }[] = [
  { value: "filmmaker", label: "Filmmaker" },
  { value: "screenwriter", label: "Screenwriter" },
  { value: "organizer", label: "Festival Organizer" },
];

const ICON_OPTIONS: { value: IconType; label: string }[] = [
  { value: "trophy", label: "Trophy" },
  { value: "camera", label: "Camera" },
  { value: "pen", label: "Pen" },
  { value: "clapper", label: "Clapperboard" },
  { value: "document", label: "Document" },
  { value: "globe", label: "Globe" },
];


function TestimonialModal({
  initial,
  onClose,
  onSaved,
}: {
  initial: TestimonialRow | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [role, setRole] = useState(initial?.role ?? "");
  const [location, setLocation] = useState(initial?.location ?? "");
  const [image, setImage] = useState(initial?.image ?? "");
  const [imageSource, setImageSource] = useState<"link" | "upload">(initial?.image?.startsWith("data:") ? "upload" : "link");
  const [imageError, setImageError] = useState("");
  const [quote, setQuote] = useState(initial?.quote ?? "");
  const [targetLabel, setTargetLabel] = useState(initial?.targetLabel ?? "");
  const [targetValue, setTargetValue] = useState(initial?.targetValue ?? "");
  const [category, setCategory] = useState<Category>(initial?.category ?? "filmmaker");
  const [iconType, setIconType] = useState<IconType>(initial?.iconType ?? "trophy");
  const [rating, setRating] = useState<string>(initial?.rating != null ? String(initial.rating) : "5");
  const [featured, setFeatured] = useState(initial?.featured ?? false);
  const [isOnHome, setIsOnHome] = useState(initial?.isOnHome ?? false);
  const [translations, setTranslations] = useState<Record<string, string>>(() => {
    const out: Record<string, string> = {};
    for (const l of TRANSLATABLE_LOCALES) out[l.code] = initial?.translations?.[l.code]?.quote ?? "";
    return out;
  });
  const [activeLocale, setActiveLocale] = useState(TRANSLATABLE_LOCALES[0].code);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const valid = name.trim() && role.trim() && location.trim() && image.trim() && quote.trim() && targetLabel.trim() && targetValue.trim();

  const handleImageFile = (file: File | null) => {
    setImageError("");
    if (!file) return;
    const sizeError = checkImageFile(file, IMAGE_SPECS.avatar);
    if (sizeError) {
      setImageError(sizeError);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setImage(reader.result as string);
    reader.readAsDataURL(file);
  };

  const handleSave = async () => {
    if (!valid) return;
    setSaving(true);
    setError("");
    try {
      const body = {
        name: name.trim(),
        role: role.trim(),
        location: location.trim(),
        image: image.trim(),
        quote: quote.trim(),
        targetLabel: targetLabel.trim(),
        targetValue: targetValue.trim(),
        category,
        iconType,
        rating: rating.trim() ? Number(rating) : null,
        featured,
        isOnHome,
        translations: Object.fromEntries(
          Object.entries(translations)
            .filter(([, v]) => v.trim())
            .map(([locale, v]) => [locale, { quote: v.trim() }])
        ),
      };
      const res = await fetch(
        initial ? `/api/v1/admin/testimonials/${initial.id}` : "/api/v1/admin/testimonials",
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
          <h2 className="text-base font-black text-slate-900 dark:text-white">{initial ? "Edit Testimonial" : "New Testimonial"}</h2>
          <button onClick={onClose} className="p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800">
            <svg className="w-4.5 h-4.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Name</label>
              <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Marcus Reid" />
            </div>
            <div>
              <label className={labelCls}>Role</label>
              <input className={inputCls} value={role} onChange={(e) => setRole(e.target.value)} placeholder="e.g. Director, Sundance Laureate 2024" />
            </div>
          </div>

          <div>
            <label className={labelCls}>Location</label>
            <input className={inputCls} value={location} onChange={(e) => setLocation(e.target.value)} placeholder="e.g. United States" />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className={`${labelCls} mb-0`}>Photo</label>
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
              <input className={inputCls} value={image.startsWith("data:") ? "" : image} onChange={(e) => setImage(e.target.value)} placeholder="https://..." />
            ) : (
              <div className="flex items-center gap-3">
                {image && (
                  <img src={image} alt="Preview" className="w-12 h-12 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0" />
                )}
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleImageFile(e.target.files?.[0] ?? null)}
                  className="flex-1 text-xs text-slate-500 file:mr-3 file:px-3 file:py-1.5 file:rounded-lg file:border-0 file:bg-primary/10 file:text-accent file:text-xs file:font-bold hover:file:bg-primary/20"
                />
              </div>
            )}
            {imageSource === "upload" && <ImageSpecHint spec={IMAGE_SPECS.avatar} className="text-[11px] text-slate-400 mt-1" />}
            {imageError && <p className="text-[11px] text-red-500 mt-1">{imageError}</p>}
          </div>

          <div>
            <label className={labelCls}>Quote (English)</label>
            <textarea className={`${inputCls} min-h-24 resize-y`} value={quote} onChange={(e) => setQuote(e.target.value)} placeholder="Their testimonial quote..." />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className={`${labelCls} mb-0`}>Translations</label>
              <span className="text-[11px] font-semibold text-slate-400">
                {Object.values(translations).filter((v) => v.trim()).length} of {TRANSLATABLE_LOCALES.length} languages filled in
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5 mb-2">
              {TRANSLATABLE_LOCALES.map((l) => {
                const filled = translations[l.code]?.trim().length > 0;
                const isActive = activeLocale === l.code;
                return (
                  <button
                    key={l.code}
                    type="button"
                    onClick={() => setActiveLocale(l.code)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-bold border transition-all ${isActive
                      ? "border-primary bg-primary/10 text-accent"
                      : "border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-600"
                      }`}
                  >
                    {l.label}
                    {filled && <span className="ml-1.5 inline-block w-1.5 h-1.5 rounded-full bg-emerald-500 align-middle" />}
                  </button>
                );
              })}
            </div>
            <textarea
              className={`${inputCls} min-h-24 resize-y`}
              value={translations[activeLocale] ?? ""}
              onChange={(e) => setTranslations((prev) => ({ ...prev, [activeLocale]: e.target.value }))}
              placeholder={`Translated quote in ${TRANSLATABLE_LOCALES.find((l) => l.code === activeLocale)?.label ?? activeLocale}... (leave blank to fall back to English)`}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Highlight Label</label>
              <input className={inputCls} value={targetLabel} onChange={(e) => setTargetLabel(e.target.value)} placeholder="e.g. Film" />
            </div>
            <div>
              <label className={labelCls}>Highlight Value</label>
              <input className={inputCls} value={targetValue} onChange={(e) => setTargetValue(e.target.value)} placeholder="e.g. Sundance Grand Jury Prize" />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className={labelCls}>Category</label>
              <select className={inputCls} value={category} onChange={(e) => setCategory(e.target.value as Category)}>
                {CATEGORY_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Icon</label>
              <select className={inputCls} value={iconType} onChange={(e) => setIconType(e.target.value as IconType)}>
                {ICON_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Rating (1-5)</label>
              <input type="number" min={1} max={5} className={inputCls} value={rating} onChange={(e) => setRating(e.target.value)} />
            </div>
          </div>

          <div className="flex items-center gap-6">
            <label className="flex items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-300">
              <input type="checkbox" checked={isOnHome} onChange={(e) => setIsOnHome(e.target.checked)} className="rounded" />
              Show on homepage
            </label>
            <label className="flex items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-300">
              <input type="checkbox" checked={featured} onChange={(e) => setFeatured(e.target.checked)} className="rounded" />
              Featured (large card)
            </label>
          </div>

          {error && <p className="text-xs text-red-500">{error}</p>}
        </div>

        <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 shrink-0">
          <button
            onClick={handleSave}
            disabled={saving || !valid}
            className="w-full py-3 rounded-xl text-sm font-black text-white bg-primary hover:bg-primary/90 transition-all disabled:opacity-60"
          >
            {saving ? "Saving..." : "Save Testimonial"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function AdminTestimonialsPanel() {
  const [items, setItems] = useState<TestimonialRow[] | null>(null);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [modal, setModal] = useState<{ open: boolean; row: TestimonialRow | null }>({ open: false, row: null });

  const { loading, failed, reload: load } = usePanelRequest("mount", async signal => {
    const res = await fetch("/api/v1/admin/testimonials", { signal });
    const json = await res.json().catch(() => null);
    if (signal.aborted) return;
    if (!res.ok || !json?.data) {
      setLoadError(json?.error?.message ?? "Could not load testimonials.");
      throw new Error("Testimonials load failed");
    }
    setLoadError("");
    setItems(json.data);
  }, () => setItems(null));


  const remove = async (id: string) => {
    if (!confirm("Delete this testimonial? This cannot be undone.")) return;
    const prev = items;
    setActionError("");
    setItems((cur) => cur?.filter((i) => i.id !== id) ?? null);
    try {
      const res = await fetch(`/api/v1/admin/testimonials/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        setItems(prev);
        setActionError(json?.error?.message ?? "Could not delete testimonial.");
      }
    } catch {
      setItems(prev);
      setActionError("Could not delete testimonial.");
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
        fetch(`/api/v1/admin/testimonials/${a.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ order: b.order }),
        }),
        fetch(`/api/v1/admin/testimonials/${b.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ order: a.order }),
        }),
      ]);
      if (responses.some((r) => !r.ok)) {
        setItems(list);
        setActionError("Could not reorder testimonials.");
      }
    } catch {
      setItems(list);
      setActionError("Could not reorder testimonials.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-xl font-black text-slate-900 dark:text-white">Testimonials</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Manage the success stories shown on the homepage and the &quot;/testimonials&quot; page — order, featured card, and homepage visibility.</p>
        </div>
        <button onClick={() => setModal({ open: true, row: null })} className="px-4 py-2 rounded-lg text-xs font-bold text-white bg-primary hover:bg-primary/90 transition-all">
          + New Testimonial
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
          <p className="text-xs text-red-600 dark:text-red-400">{loadError || "Could not load testimonials."}</p>
          <button type="button" onClick={load} className="px-3 py-1.5 rounded-lg text-xs font-bold border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300">Retry</button>
        </div>
      ) : (
        <div className="glass rounded-2xl border border-slate-200/60 dark:border-slate-800/80 divide-y divide-slate-100 dark:divide-slate-800/60">
          {(items ?? []).map((t, index) => (
            <div key={t.id} className="flex items-center gap-4 p-4 flex-wrap">
              <img src={t.image} alt={t.name} className="w-10 h-10 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0" />
              <div className="min-w-[160px]">
                <p className="text-sm font-bold text-slate-900 dark:text-white truncate">{t.name}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{t.role}, {t.location}</p>
              </div>
              <div className="flex-1 min-w-[180px]">
                <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 italic">&quot;{t.quote}&quot;</p>
              </div>
              <span className="text-[10px] font-bold uppercase tracking-wide px-2 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 shrink-0">
                {t.category}
              </span>
              {t.isOnHome && (
                <span className="text-[10px] font-bold uppercase tracking-wide px-2 py-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 shrink-0">
                  On Homepage
                </span>
              )}
              {t.featured && (
                <span className="text-[10px] font-bold uppercase tracking-wide px-2 py-1 rounded-full bg-red-500/10 text-red-500 shrink-0">
                  Featured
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
              <button onClick={() => setModal({ open: true, row: t })} className="shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-primary/40 hover:text-accent transition-all">
                Edit
              </button>
              <button onClick={() => remove(t.id)} className="shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold text-red-500 border border-red-200 dark:border-red-900/40 hover:bg-red-50 dark:hover:bg-red-900/10 transition-all">
                Delete
              </button>
            </div>
          ))}
          {!items?.length && <p className="p-6 text-sm text-slate-400 text-center">No testimonials yet.</p>}
        </div>
      )}

      {modal.open && (
        <TestimonialModal initial={modal.row} onClose={() => setModal({ open: false, row: null })} onSaved={load} />
      )}
    </div>
  );
}
