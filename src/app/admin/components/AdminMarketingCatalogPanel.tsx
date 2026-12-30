"use client";

import { useEffect, useState } from "react";
import * as Icons from "lucide-react";
import { SkeletonList } from "./Skeleton";
import { IMAGE_SPECS, checkImageFile, filterImageFiles } from "@/lib/image-upload";
import ImageSpecHint from "@/components/ImageSpecHint";
import { CURRENCY_LABELS, getCurrencySymbol, parseCurrencyCode } from "@/lib/currency";

/* ── Types ─────────────────────────────────────────────── */
type TargetRole = "creator" | "organizer" | "both";
type Unit = "day" | "week" | "month";

type Tier = { key: string; label: string; prices: { day?: number; week?: number; month?: number } };

type CategoryRow = {
  id: string;
  key: string;
  label: string;
  description: string;
  iconName: string;
  logoUrl: string | null;
  color: string;
  order: number;
};

function CategoryBadge({ category, className }: { category: { iconName: string; logoUrl: string | null; label?: string }; className?: string }) {
  if (category.logoUrl) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={category.logoUrl} alt={category.label ?? ""} className={`${className ?? ""} object-cover`} />;
  }
  return <DynamicIcon name={category.iconName} className={className} />;
}

type ServiceRow = {
  id: string;
  category: string;
  targetRole: TargetRole;
  title: string;
  tagline: string;
  description: string;
  iconName: string | null;
  logoUrl: string | null;
  highlights: string[];
  images: string[];
  units: Unit[];
  tiers: Tier[];
  deliveryNotes: { day?: string; week?: string; month?: string };
  reachNote: string | null;
  slotsPerUnit: number;
  recommended: boolean;
  isActive: boolean;
  sortOrder: number;
};

const ROLE_OPTIONS: TargetRole[] = ["both", "creator", "organizer"];
const UNIT_OPTIONS: Unit[] = ["day", "week", "month"];
const DEFAULT_TIERS: Tier[] = [
  { key: "standard", label: "Standard", prices: {} },
  { key: "pro", label: "Pro", prices: {} },
  { key: "premium", label: "Premium", prices: {} },
  { key: "student", label: "Student / Indie", prices: {} },
];

const ICON_CHOICES = [
  "Globe", "Mail", "Share2", "Megaphone", "Instagram", "Facebook", "Twitter",
  "Youtube", "Newspaper", "Send", "Radio", "Rss", "TrendingUp", "Target",
  "Zap", "Star", "BarChart3", "Users", "MessageCircle", "MonitorPlay",
  "Bell", "Sparkles", "Link", "Handshake", "Rocket", "Eye", "ThumbsUp", "Tag",
];

function DynamicIcon({ name, className }: { name: string; className?: string }) {
  const IconComponent = (Icons as unknown as Record<string, React.ComponentType<{ className?: string }>>)[name];
  if (!IconComponent) return <Icons.HelpCircle className={className} />;
  return <IconComponent className={className} />;
}

const COLOR_PALETTE = [
  "#0177cf", "#014a80", "#1cac78", "#0d9488", "#6083c4",
  "#a855f7", "#ec4899", "#e22635", "#f59e0b", "#eab308",
  "#10b981", "#334155", "#64748b",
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

function IconPicker({ value, onChange }: { value: string; onChange: (name: string) => void }) {
  return (
    <div className="grid grid-cols-8 gap-1.5 p-2 rounded-lg border border-slate-200 dark:border-slate-700 max-h-32 overflow-y-auto">
      {ICON_CHOICES.map((name) => (
        <button
          key={name}
          type="button"
          onClick={() => onChange(name)}
          title={name}
          className={`aspect-square rounded-lg flex items-center justify-center transition-all ${
            value === name ? "bg-primary text-white" : "bg-slate-100 dark:bg-slate-800 text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700"
          }`}
        >
          <DynamicIcon name={name} className="w-4 h-4" />
        </button>
      ))}
    </div>
  );
}

const inputCls =
  "w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all";
const labelCls = "block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5";

function fileToDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

/* ── Category form modal ──────────────────────────────── */
function CategoryModal({ initial, onClose, onSaved }: { initial: CategoryRow | null; onClose: () => void; onSaved: () => void }) {
  const [key, setKey] = useState(initial?.key ?? "");
  const [label, setLabel] = useState(initial?.label ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [badgeMode, setBadgeMode] = useState<"icon" | "logo">(initial?.logoUrl ? "logo" : "icon");
  const [iconName, setIconName] = useState(initial?.iconName ?? ICON_CHOICES[0]);
  const [logoUrl, setLogoUrl] = useState<string | null>(initial?.logoUrl ?? null);
  const [color, setColor] = useState(initial?.color ?? "#0177cf");
  const [order, setOrder] = useState(initial?.order ?? 0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleLogoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !file.type.startsWith("image/")) return;
    const sizeError = checkImageFile(file, IMAGE_SPECS.logo);
    setError(sizeError ?? "");
    if (sizeError) return;
    setLogoUrl(await fileToDataUrl(file));
  };

  const handleSave = async () => {
    if (!key.trim() || !label.trim()) return;
    setSaving(true);
    setError("");
    try {
      const badge = { iconName, logoUrl: badgeMode === "logo" ? logoUrl : null };
      const body = initial
        ? { label: label.trim(), description: description.trim(), ...badge, color, order: Number(order) }
        : { key: key.trim(), label: label.trim(), description: description.trim(), ...badge, color, order: Number(order) };
      const res = await fetch(
        initial ? `/api/v1/admin/marketing-catalog/categories/${initial.id}` : "/api/v1/admin/marketing-catalog/categories",
        { method: initial ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) },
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
            <input className={inputCls} value={key} disabled={!!initial} onChange={(e) => setKey(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"))} placeholder="e.g. influencer" />
          </div>
          <div>
            <label className={labelCls}>Label</label>
            <input className={inputCls} value={label} onChange={(e) => setLabel(e.target.value)} placeholder="e.g. Influencer Marketing" />
          </div>
          <div>
            <label className={labelCls}>Description</label>
            <input className={inputCls} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="e.g. Partnered creator promotions" />
          </div>

          <div>
            <label className={labelCls}>Badge</label>
            <div className="flex gap-2 mb-3">
              <button type="button" onClick={() => setBadgeMode("icon")} className={`flex-1 px-3 py-2 rounded-lg text-xs font-bold border transition-all ${badgeMode === "icon" ? "bg-primary text-white border-primary" : "border-slate-200 dark:border-slate-700 text-slate-500"}`}>Icon</button>
              <button type="button" onClick={() => setBadgeMode("logo")} className={`flex-1 px-3 py-2 rounded-lg text-xs font-bold border transition-all ${badgeMode === "logo" ? "bg-primary text-white border-primary" : "border-slate-200 dark:border-slate-700 text-slate-500"}`}>Logo</button>
            </div>
            {badgeMode === "icon" ? (
              <IconPicker value={iconName} onChange={setIconName} />
            ) : logoUrl ? (
              <div className="relative w-20 h-20 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={logoUrl} alt="Logo" className="w-full h-full object-contain" />
                <button onClick={() => setLogoUrl(null)} className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-slate-950/70 text-white flex items-center justify-center">
                  <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
              </div>
            ) : (
              <label className="flex flex-col items-center justify-center gap-1.5 border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-lg py-4 cursor-pointer hover:border-slate-300 dark:hover:border-slate-600 transition-colors">
                <svg className="w-5 h-5 text-slate-400" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                <span className="text-xs text-slate-400">Click to upload a logo</span>
                <ImageSpecHint spec={IMAGE_SPECS.logo} className="text-[10px] text-slate-400 text-center px-2" />
                <input type="file" accept="image/*" className="hidden" onChange={handleLogoSelect} />
              </label>
            )}
          </div>

          <div>
            <label className={labelCls}>Accent Color</label>
            <ColorPalette value={color} onChange={setColor} />
          </div>

          <div>
            <label className={labelCls}>Order</label>
            <input type="number" className={inputCls} value={order} onChange={(e) => setOrder(Number(e.target.value))} />
          </div>

          {error && <p className="text-xs text-red-500">{error}</p>}
        </div>

        <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 shrink-0">
          <button onClick={handleSave} disabled={saving || !key.trim() || !label.trim()} className="w-full py-3 rounded-xl text-sm font-black text-white bg-primary hover:bg-primary/90 transition-all disabled:opacity-60">
            {saving ? "Saving..." : "Save Category"}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ── Service form modal ───────────────────────────────── */
type BadgeMode = "category" | "logo" | "icon";

function ServiceModal({ initial, categories, currency, onClose, onSaved }: { initial: ServiceRow | null; categories: CategoryRow[]; currency: string; onClose: () => void; onSaved: () => void }) {
  const [category, setCategory] = useState<string>(initial?.category ?? categories[0]?.key ?? "");
  const [targetRole, setTargetRole] = useState<TargetRole>(initial?.targetRole ?? "both");
  const [title, setTitle] = useState(initial?.title ?? "");
  const [tagline, setTagline] = useState(initial?.tagline ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [badgeMode, setBadgeMode] = useState<BadgeMode>(initial?.logoUrl ? "logo" : initial?.iconName ? "icon" : "category");
  const [logoUrl, setLogoUrl] = useState<string | null>(initial?.logoUrl ?? null);
  const [iconName, setIconName] = useState<string>(initial?.iconName ?? ICON_CHOICES[0]);
  const [highlights, setHighlights] = useState<string[]>(initial?.highlights?.length ? initial.highlights : [""]);
  const [images, setImages] = useState<string[]>(initial?.images ?? []);
  const [units, setUnits] = useState<Unit[]>(initial?.units?.length ? initial.units : ["day", "week", "month"]);
  const [tiers, setTiers] = useState<Tier[]>(initial?.tiers?.length ? initial.tiers : DEFAULT_TIERS);
  const [deliveryNotes, setDeliveryNotes] = useState(initial?.deliveryNotes ?? {});
  const [reachNote, setReachNote] = useState(initial?.reachNote ?? "");
  const [slotsPerUnit, setSlotsPerUnit] = useState(initial?.slotsPerUnit ?? 1);
  const [recommended, setRecommended] = useState(initial?.recommended ?? false);
  const [isActive, setIsActive] = useState(initial?.isActive ?? true);
  const [sortOrder, setSortOrder] = useState(initial?.sortOrder ?? 0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const toggleUnit = (u: Unit) => setUnits((p) => (p.includes(u) ? p.filter((x) => x !== u) : [...p, u]));

  const updateHighlight = (i: number, v: string) => setHighlights((p) => p.map((h, idx) => (idx === i ? v : h)));
  const addHighlight = () => setHighlights((p) => [...p, ""]);
  const removeHighlight = (i: number) => setHighlights((p) => p.filter((_, idx) => idx !== i));

  const addTier = () => setTiers((p) => [...p, { key: `tier-${Date.now()}`, label: "", prices: {} }]);
  const removeTier = (key: string) => setTiers((p) => p.filter((t) => t.key !== key));
  const updateTierLabel = (key: string, label: string) => setTiers((p) => p.map((t) => (t.key === key ? { ...t, label } : t)));
  const updateTierPrice = (key: string, unit: Unit, value: string) =>
    setTiers((p) => p.map((t) => (t.key === key ? { ...t, prices: { ...t.prices, [unit]: value === "" ? undefined : Number(value) } } : t)));

  const handleImagesSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(e.target.files ?? []).slice(0, Math.max(0, 10 - images.length));
    e.target.value = "";
    const { ok: files, error: sizeError } = filterImageFiles(picked, IMAGE_SPECS.landscape);
    setError(sizeError ?? "");
    for (const f of files) {
      if (!f.type.startsWith("image/")) continue;
      const dataUrl = await fileToDataUrl(f);
      setImages((p) => [...p, dataUrl]);
    }
  };

  const handleLogoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !file.type.startsWith("image/")) return;
    const sizeError = checkImageFile(file, IMAGE_SPECS.logo);
    setError(sizeError ?? "");
    if (sizeError) return;
    setLogoUrl(await fileToDataUrl(file));
  };

  const canSave =
    !!category && title.trim() && tagline.trim() && description.trim() && units.length > 0 &&
    tiers.some((t) => t.label.trim() && units.some((u) => t.prices[u] != null));

  const handleSave = async () => {
    if (!canSave) return;
    setSaving(true);
    setError("");
    try {
      const cleanHighlights = highlights.map((h) => h.trim()).filter(Boolean);
      const cleanTiers = tiers
        .filter((t) => t.key.trim() && t.label.trim())
        .map((t) => ({ key: t.key.trim(), label: t.label.trim(), prices: t.prices }));
      const body = {
        category, targetRole, title: title.trim(), tagline: tagline.trim(), description: description.trim(),
        logoUrl: badgeMode === "logo" ? logoUrl : null,
        iconName: badgeMode === "icon" ? iconName : null,
        highlights: cleanHighlights, images, units, tiers: cleanTiers, deliveryNotes, reachNote: reachNote.trim() || null,
        slotsPerUnit: Number(slotsPerUnit) || 1, recommended, isActive, sortOrder: Number(sortOrder) || 0,
      };
      const res = await fetch(
        initial ? `/api/v1/admin/marketing-catalog/services/${initial.id}` : "/api/v1/admin/marketing-catalog/services",
        { method: initial ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) },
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

  const badgeTabCls = (active: boolean) =>
    `flex-1 px-3 py-2 rounded-lg text-xs font-bold border transition-all ${active ? "bg-primary text-white border-primary" : "border-slate-200 dark:border-slate-700 text-slate-500"}`;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-slate-950/70 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-2xl max-h-[90vh] flex flex-col bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-slate-100 dark:border-slate-800 shrink-0">
          <h2 className="text-base font-black text-slate-900 dark:text-white">{initial ? "Edit Service" : "New Service"}</h2>
          <button onClick={onClose} className="p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800">
            <svg className="w-4.5 h-4.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Category</label>
              <select className={inputCls} value={category} onChange={(e) => setCategory(e.target.value)}>
                {categories.map((c) => <option key={c.id} value={c.key}>{c.label}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Audience</label>
              <select className={inputCls} value={targetRole} onChange={(e) => setTargetRole(e.target.value as TargetRole)}>
                {ROLE_OPTIONS.map((r) => <option key={r} value={r}>{r[0].toUpperCase() + r.slice(1)}</option>)}
              </select>
            </div>
          </div>

          <div>
            <label className={labelCls}>Title</label>
            <input className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Homepage Spotlight Banner" />
          </div>
          <div>
            <label className={labelCls}>Tagline</label>
            <input className={inputCls} value={tagline} onChange={(e) => setTagline(e.target.value)} placeholder="e.g. Top-of-fold placement on BoxOfficeZone" />
          </div>
          <div>
            <label className={labelCls}>Description</label>
            <textarea rows={3} className={`${inputCls} resize-none`} value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>

          <div>
            <label className={labelCls}>Badge <span className="text-slate-400 font-normal">(shown before the service name)</span></label>
            <div className="flex gap-2 mb-3">
              <button type="button" onClick={() => setBadgeMode("category")} className={badgeTabCls(badgeMode === "category")}>From category</button>
              <button type="button" onClick={() => setBadgeMode("logo")} className={badgeTabCls(badgeMode === "logo")}>Logo</button>
              <button type="button" onClick={() => setBadgeMode("icon")} className={badgeTabCls(badgeMode === "icon")}>Icon</button>
            </div>
            {badgeMode === "category" && (
              <p className="text-[11px] text-slate-400">Uses the parent category&apos;s icon or logo.</p>
            )}
            {badgeMode === "logo" && (
              logoUrl ? (
                <div className="relative w-20 h-20 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={logoUrl} alt="Logo" className="w-full h-full object-cover" />
                  <button onClick={() => setLogoUrl(null)} className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-slate-950/70 text-white flex items-center justify-center">
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                  </button>
                </div>
              ) : (
                <label className="flex flex-col items-center justify-center gap-1.5 border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-lg py-4 cursor-pointer hover:border-slate-300 dark:hover:border-slate-600 transition-colors">
                  <svg className="w-5 h-5 text-slate-400" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                  <span className="text-xs text-slate-400">Click to upload a logo</span>
                  <ImageSpecHint spec={IMAGE_SPECS.logo} className="text-[10px] text-slate-400 text-center px-2" />
                  <input type="file" accept="image/*" className="hidden" onChange={handleLogoSelect} />
                </label>
              )
            )}
            {badgeMode === "icon" && <IconPicker value={iconName} onChange={setIconName} />}
          </div>

          <div>
            <label className={labelCls}>Reach Note <span className="text-slate-400 font-normal">(optional)</span></label>
            <input className={inputCls} value={reachNote} onChange={(e) => setReachNote(e.target.value)} placeholder="e.g. ~80,000 impressions / month" />
          </div>

          <div>
            <label className={labelCls}>Features / Highlights</label>
            <div className="space-y-2">
              {highlights.map((h, i) => (
                <div key={i} className="flex gap-2">
                  <input className={inputCls} value={h} onChange={(e) => updateHighlight(i, e.target.value)} placeholder="e.g. Top-of-fold — above the fold always" />
                  <button type="button" onClick={() => removeHighlight(i)} className="shrink-0 px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-red-500 hover:border-red-300 transition-all">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                  </button>
                </div>
              ))}
              <button type="button" onClick={addHighlight} className="text-xs font-bold text-accent hover:underline">+ Add feature</button>
            </div>
          </div>

          <div>
            <label className={labelCls}>Pictures <span className="text-slate-400 font-normal">(up to 10)</span></label>
            <div className="flex flex-wrap gap-2 mb-2">
              {images.map((img, i) => (
                <div key={i} className="relative w-20 h-16 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={img} alt="" className="w-full h-full object-contain" />
                  <button onClick={() => setImages((p) => p.filter((_, idx) => idx !== i))} className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-slate-950/70 text-white flex items-center justify-center">
                    <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                  </button>
                </div>
              ))}
            </div>
            {images.length < 10 && (
              <label className="flex flex-col items-center justify-center gap-1.5 border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-lg py-4 cursor-pointer hover:border-slate-300 dark:hover:border-slate-600 transition-colors">
                <svg className="w-5 h-5 text-slate-400" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                <span className="text-xs text-slate-400">Click to upload picture(s)</span>
                <ImageSpecHint spec={IMAGE_SPECS.landscape} className="text-[10px] text-slate-400" />
                <input type="file" accept="image/*" multiple className="hidden" onChange={handleImagesSelect} />
              </label>
            )}
          </div>

          <div>
            <label className={labelCls}>Bookable Units</label>
            <div className="flex gap-2">
              {UNIT_OPTIONS.map((u) => (
                <button key={u} type="button" onClick={() => toggleUnit(u)}
                  className={`px-4 py-2 rounded-lg text-xs font-bold border transition-all ${units.includes(u) ? "bg-primary text-white border-primary" : "border-slate-200 dark:border-slate-700 text-slate-500"}`}>
                  {u[0].toUpperCase() + u.slice(1)}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className={labelCls}>Delivery Note per Unit <span className="text-slate-400 font-normal">(optional, shown to buyer)</span></label>
            <div className="grid grid-cols-1 gap-2">
              {units.map((u) => (
                <input key={u} className={inputCls} value={deliveryNotes[u] ?? ""} onChange={(e) => setDeliveryNotes((p) => ({ ...p, [u]: e.target.value }))} placeholder={`e.g. ${u === "day" ? "24h top-of-fold display" : u === "week" ? "7-day banner run" : "30-day banner run"}`} />
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className={labelCls + " mb-0"}>Pricing Tiers</label>
              <button type="button" onClick={addTier} className="text-xs font-bold text-accent hover:underline">+ Add tier</button>
            </div>
            <p className="text-[11px] text-slate-400 mb-2">Set an explicit price per unit for each tier. Leave a price blank if that tier can&apos;t book that unit. The default set is Standard/Pro/Premium/Student — add or remove tiers freely.</p>
            <div className="space-y-2">
              {tiers.map((t) => (
                <div key={t.key} className="p-3 rounded-lg border border-slate-200 dark:border-slate-700 space-y-2">
                  <div className="flex gap-2 items-center">
                    <input className={inputCls} value={t.label} onChange={(e) => updateTierLabel(t.key, e.target.value)} placeholder="Tier label, e.g. Pro" />
                    <button type="button" onClick={() => removeTier(t.key)} className="shrink-0 px-3 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-red-500 hover:border-red-300 transition-all">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                    </button>
                  </div>
                  <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${units.length || 1}, 1fr)` }}>
                    {units.map((u) => (
                      <div key={u}>
                        <label className="block text-[10px] text-slate-400 mb-1">{u[0].toUpperCase() + u.slice(1)} ({getCurrencySymbol(currency)})</label>
                        <input type="number" min={0} className={inputCls} value={t.prices[u] ?? ""} onChange={(e) => updateTierPrice(t.key, u, e.target.value)} placeholder="0" />
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Slots per Date/Unit</label>
              <input type="number" min={1} className={inputCls} value={slotsPerUnit} onChange={(e) => setSlotsPerUnit(Number(e.target.value))} />
              <p className="text-[11px] text-slate-400 mt-1">How many concurrent bookings a date can hold before it shows as unavailable.</p>
            </div>
            <div>
              <label className={labelCls}>Order</label>
              <input type="number" className={inputCls} value={sortOrder} onChange={(e) => setSortOrder(Number(e.target.value))} />
            </div>
          </div>

          <div className="flex items-center gap-6">
            <label className="flex items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-300">
              <input type="checkbox" checked={recommended} onChange={(e) => setRecommended(e.target.checked)} className="rounded" />
              Most Popular
            </label>
            <label className="flex items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-300">
              <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} className="rounded" />
              Active
            </label>
          </div>

          {error && <p className="text-xs text-red-500">{error}</p>}
        </div>

        <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 shrink-0">
          <button onClick={handleSave} disabled={saving || !canSave} className="w-full py-3 rounded-xl text-sm font-black text-white bg-primary hover:bg-primary/90 transition-all disabled:opacity-60">
            {saving ? "Saving..." : "Save Service"}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ── Badge preview ─────────────────────────────────────── */
function ServiceBadge({ svc, category, className }: { svc: ServiceRow; category?: CategoryRow; className?: string }) {
  const src = svc.logoUrl || (!svc.iconName ? category?.logoUrl : null);
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={svc.title} className={`${className ?? ""} object-cover`} />;
  }
  return <DynamicIcon name={svc.iconName || category?.iconName || "Megaphone"} className={className} />;
}

/* ── Main Panel ────────────────────────────────────────── */
export default function AdminMarketingCatalogPanel() {
  const [tab, setTab] = useState<"services" | "categories">("services");
  const [categoryTab, setCategoryTab] = useState<string>("");
  const [categories, setCategories] = useState<CategoryRow[] | null>(null);
  const [services, setServices] = useState<ServiceRow[] | null>(null);
  const [currency, setCurrency] = useState("USD");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [categoryModal, setCategoryModal] = useState<{ open: boolean; row: CategoryRow | null }>({ open: false, row: null });
  const [serviceModal, setServiceModal] = useState<{ open: boolean; row: ServiceRow | null }>({ open: false, row: null });

  const load = () => {
    setLoading(true);
    setLoadError("");
    fetch("/api/v1/admin/marketing-catalog")
      .then((r) => r.json().then((json) => ({ ok: r.ok, json })))
      .then(({ ok, json }) => {
        if (!ok || !json?.data) {
          setLoadError(json?.error?.message ?? "Could not load marketing catalog.");
          setCategories(null);
          setServices(null);
          return;
        }
        const cats: CategoryRow[] = json.data.categories ?? [];
        setCategories(cats);
        setServices(json.data.services ?? []);
        setCurrency(json.data.currency ?? "USD");
        setCategoryTab((prev) => (prev && cats.some((c) => c.key === prev) ? prev : cats[0]?.key ?? ""));
      })
      .catch(() => {
        setLoadError("Could not load marketing catalog.");
        setCategories(null);
        setServices(null);
      })
      .finally(() => setLoading(false));
  };

  const updateCurrency = async (label: string) => {
    const prev = currency;
    const next = parseCurrencyCode(label);
    setCurrency(next);
    setActionError("");
    try {
      const res = await fetch("/api/v1/admin/marketing-catalog", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currency: next }),
      });
      if (!res.ok) {
        setCurrency(prev);
        const json = await res.json().catch(() => null);
        setActionError(json?.error?.message ?? "Could not update reference currency.");
      }
    } catch {
      setCurrency(prev);
      setActionError("Could not update reference currency.");
    }
  };

  useEffect(() => {
    const t = setTimeout(load, 0);
    return () => clearTimeout(t);
  }, []);

  const deleteCategory = async (id: string) => {
    const res = await fetch(`/api/v1/admin/marketing-catalog/categories/${id}`, { method: "DELETE" });
    if (res.ok) {
      load();
    } else {
      const json = await res.json().catch(() => null);
      alert(json?.error?.message ?? "Could not delete category.");
    }
  };

  const deleteService = async (id: string) => {
    if (!confirm("Delete this service? This cannot be undone.")) return;
    setActionError("");
    const res = await fetch(`/api/v1/admin/marketing-catalog/services/${id}`, { method: "DELETE" });
    if (res.ok) {
      load();
    } else {
      const json = await res.json().catch(() => null);
      setActionError(json?.error?.message ?? "Could not delete service.");
    }
  };

  const categoryByKey = new Map((categories ?? []).map((c) => [c.key, c]));
  const visible = (services ?? []).filter((s) => s.category === categoryTab);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-xl font-black text-slate-900 dark:text-white">Marketing Catalog</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Manage the marketing categories and services shown in the Creator and Organizer Marketing panels.</p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={CURRENCY_LABELS.find((l) => l.startsWith(currency)) ?? CURRENCY_LABELS[0]}
            onChange={(e) => updateCurrency(e.target.value)}
            title="Reference currency these prices are entered in — buyers see/pay in their own region's currency, auto-converted from this"
            className="px-3 py-2 rounded-lg text-xs font-bold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200"
          >
            {CURRENCY_LABELS.map((l) => <option key={l} value={l}>{l}</option>)}
          </select>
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
              <div className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 overflow-hidden" style={{ background: `${c.color}1a`, color: c.color }}>
                <CategoryBadge category={c} className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-black text-slate-900 dark:text-white">{c.label} <span className="ml-1 text-[10px] font-mono text-slate-400">{c.key}</span></p>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{c.description || "—"}</p>
              </div>
              <span className="text-[10px] font-bold uppercase tracking-wide px-2 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 shrink-0">
                {(services ?? []).filter((s) => s.category === c.key).length} service{(services ?? []).filter((s) => s.category === c.key).length !== 1 ? "s" : ""}
              </span>
              <button onClick={() => setCategoryModal({ open: true, row: c })} className="shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-primary/40 hover:text-accent transition-all">
                Edit
              </button>
              <button onClick={() => deleteCategory(c.id)} className="shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold text-red-500 border border-red-200 dark:border-red-900/40 hover:bg-red-50 dark:hover:bg-red-900/10 transition-all">
                Delete
              </button>
            </div>
          ))}
          {!categories?.length && <p className="p-6 text-sm text-slate-400 text-center">No categories yet. Create one to start adding services.</p>}
        </div>
      ) : (
        <>
          {(categories ?? []).length > 0 && (
            <div className="flex flex-wrap gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 p-1">
              {(categories ?? []).map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCategoryTab(c.key)}
                  className={`px-3.5 py-2 rounded-md text-xs font-bold transition-all whitespace-nowrap flex items-center gap-1.5 ${categoryTab === c.key
                    ? "bg-primary text-white"
                    : "text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800"}`}
                >
                  <CategoryBadge category={c} className="w-3.5 h-3.5 rounded-sm" />
                  {c.label} <span className="opacity-70">({(services ?? []).filter((s) => s.category === c.key).length})</span>
                </button>
              ))}
            </div>
          )}

          <div className="glass rounded-2xl border border-slate-200/60 dark:border-slate-800/80 divide-y divide-slate-100 dark:divide-slate-800/60">
            {visible.map((s) => (
              <div key={s.id} className="flex items-center gap-4 p-4">
                <div className="w-14 h-14 rounded-lg overflow-hidden shrink-0 bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                  {s.images[0] ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={s.images[0]} alt={s.title} className="w-full h-full object-contain" />
                  ) : (
                    <ServiceBadge svc={s} category={categoryByKey.get(s.category)} className="w-5 h-5 text-slate-400" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                    {s.title}
                    {s.recommended && <span className="text-[9px] font-black uppercase tracking-wide px-1.5 py-0.5 rounded-full bg-primary/10 text-accent">Most Popular</span>}
                    {!s.isActive && <span className="text-[9px] font-black uppercase tracking-wide px-1.5 py-0.5 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-500">Inactive</span>}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{s.tagline} — {s.units.join("/")} · {s.tiers.length} tier{s.tiers.length !== 1 ? "s" : ""} · {s.slotsPerUnit} slot{s.slotsPerUnit !== 1 ? "s" : ""}/date</p>
                </div>
                <span className="text-[10px] font-bold uppercase tracking-wide px-2 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 shrink-0">{s.targetRole}</span>
                <button onClick={() => setServiceModal({ open: true, row: s })} className="shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-primary/40 hover:text-accent transition-all">
                  Edit
                </button>
                <button onClick={() => deleteService(s.id)} className="shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold text-red-500 border border-red-200 dark:border-red-900/40 hover:bg-red-50 dark:hover:bg-red-900/10 transition-all">
                  Delete
                </button>
              </div>
            ))}
            {!visible.length && (
              <p className="p-6 text-sm text-slate-400 text-center">
                {categories?.length ? "No services in this category yet." : "Create a category first, then add services."}
              </p>
            )}
          </div>
        </>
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
