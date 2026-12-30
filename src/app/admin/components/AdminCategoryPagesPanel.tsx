"use client";

import { useState } from "react";
import { usePanelRequest } from "@/hooks/usePanelRequest";
import { SkeletonList } from "./Skeleton";
import MediaField from "./MediaField";
import { IMAGE_SPECS } from "@/lib/image-upload";
import { locales } from "@/lib/i18n/locales";

const TRANSLATABLE_LOCALES = locales.filter((l) => l.code !== "en");

type Item = { title: string; desc: string };

type Translation = Partial<{
  heroLabel: string;
  heroTitleLine1: string;
  heroTitleLine2: string;
  heroSubtitle: string;
  aboutHeading: string;
  aboutBody: string;
  benefits: Item[];
  howItWorksHeading: string;
  steps: Item[];
  ctaHeading: string;
  ctaSubtitle: string;
  ctaButtonText: string;
  ctaSecondaryText: string;
}>;

type Row = {
  id: string;
  slug: string;
  heroLabel: string;
  heroTitleLine1: string;
  heroTitleLine2: string;
  heroSubtitle: string;
  heroImage: string | null;
  heroVideo: string | null;
  aboutHeading: string;
  aboutBody: string;
  benefits: Item[];
  howItWorksHeading: string;
  steps: Item[];
  ctaHeading: string;
  ctaSubtitle: string;
  ctaButtonText: string;
  ctaButtonLink: string;
  ctaSecondaryText: string;
  ctaSecondaryLink: string;
  eventTypeFilter: string | null;
  onlineOnly: boolean;
  showInFooter: boolean;
  translations: Record<string, Translation> | null;
};

const CATEGORIES: { slug: string; label: string }[] = [
  { slug: "film-festivals", label: "Film Festivals" },
  { slug: "script-contests", label: "Script Contests" },
  { slug: "photography-contests", label: "Photography Contests" },
  { slug: "music-contests", label: "Music Contests" },
  { slug: "drama-festivals", label: "Drama Festivals" },
  { slug: "dance-festival", label: "Dance Festival" },
  { slug: "online-festival", label: "Online Festival" },
  { slug: "art-craft-exhibition", label: "Art & Craft Exhibition" },
  { slug: "workshops", label: "Workshops" },
];

const inputCls =
  "w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all";
const labelCls = "block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5";

function ItemListEditor({
  items,
  setItems,
  itemNoun,
}: {
  items: Item[];
  setItems: (items: Item[]) => void;
  itemNoun: string;
}) {
  const update = (i: number, field: keyof Item, value: string) => {
    const next = [...items];
    next[i] = { ...next[i], [field]: value };
    setItems(next);
  };
  const remove = (i: number) => setItems(items.filter((_, idx) => idx !== i));
  const add = () => setItems([...items, { title: "", desc: "" }]);
  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= items.length) return;
    const next = [...items];
    [next[i], next[j]] = [next[j], next[i]];
    setItems(next);
  };

  return (
    <div className="space-y-3">
      {items.map((item, i) => (
        <div key={i} className="flex gap-2 items-start p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/30">
          <div className="flex-1 space-y-2">
            <input className={inputCls} value={item.title} onChange={(e) => update(i, "title", e.target.value)} placeholder="Title" />
            <textarea className={`${inputCls} min-h-16 resize-y`} value={item.desc} onChange={(e) => update(i, "desc", e.target.value)} placeholder="Description" />
          </div>
          <div className="flex flex-col gap-1 shrink-0">
            <button type="button" onClick={() => move(i, -1)} disabled={i === 0} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 15l7-7 7 7" /></svg>
            </button>
            <button type="button" onClick={() => move(i, 1)} disabled={i === items.length - 1} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>
            </button>
            <button type="button" onClick={() => remove(i)} className="p-1.5 rounded-lg text-red-400 hover:bg-red-50 dark:hover:bg-red-900/10">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
          </div>
        </div>
      ))}
      <button type="button" onClick={add} className="text-xs font-bold px-3 py-2 rounded-lg border border-primary/30 text-accent hover:bg-primary/10 transition-all">
        + Add {itemNoun}
      </button>
    </div>
  );
}

export default function AdminCategoryPagesPanel() {
  const [rows, setRows] = useState<Record<string, Row> | null>(null);
  const [loadError, setLoadError] = useState("");
  const [activeSlug, setActiveSlug] = useState(CATEGORIES[0].slug);
  const [activeLocale, setActiveLocale] = useState<"en" | string>("en");
  const [draft, setDraft] = useState<Row | null>(null);
  const [imageError, setImageError] = useState("");
  const [videoError, setVideoError] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  const { loading, failed, reload } = usePanelRequest("mount", async signal => {
    const res = await fetch("/api/v1/admin/category-pages", { signal });
    const json = await res.json().catch(() => null);
    if (signal.aborted) return;
    if (!res.ok || !json?.data) {
      setLoadError(json?.error?.message ?? "Could not load category pages.");
      throw new Error("Category pages load failed");
    }
    setLoadError("");
    const map: Record<string, Row> = {};
    for (const r of json.data as Row[]) map[r.slug] = r;
    setRows(map);
  }, () => setRows(null));


  const source = rows?.[activeSlug] ?? null;
  const [editing, setEditing] = useState(source);
  if (editing !== source) {
    setEditing(source);
    setDraft(source);
    setActiveLocale("en");
    setSaved(false);
    setError("");
    setImageError("");
    setVideoError("");
  }

  if (loading) return <SkeletonList rows={6} />;
  if (failed || !rows) {
    return (
      <div className="p-4 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 flex items-center justify-between gap-3">
        <p className="text-xs text-red-600 dark:text-red-400">{loadError || "Could not load category pages."}</p>
        <button type="button" onClick={reload} className="px-3 py-1.5 rounded-lg text-xs font-bold border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300">Retry</button>
      </div>
    );
  }
  if (!draft) return <p className="p-6 text-sm text-slate-400 text-center">No content found for this category yet.</p>;

  const translation: Translation = (activeLocale !== "en" && draft.translations?.[activeLocale]) || {};
  const isEnglish = activeLocale === "en";

  const setBase = <K extends keyof Row>(field: K, value: Row[K]) => setDraft({ ...draft, [field]: value });
  const setTranslationField = (field: keyof Translation, value: string | Item[]) => {
    const nextTranslations = { ...(draft.translations ?? {}) };
    nextTranslations[activeLocale] = { ...(nextTranslations[activeLocale] ?? {}), [field]: value };
    setDraft({ ...draft, translations: nextTranslations });
  };

  const val = (field: keyof Translation & keyof Row): string =>
    isEnglish ? (draft[field] as string) : ((translation[field] as string | undefined) ?? "");
  const setVal = (field: keyof Translation & keyof Row, value: string) =>
    isEnglish ? setBase(field, value as Row[typeof field]) : setTranslationField(field, value);

  const itemsVal = (field: "benefits" | "steps"): Item[] =>
    isEnglish ? draft[field] : (translation[field]?.length ? translation[field]! : draft[field]);
  const setItemsVal = (field: "benefits" | "steps", items: Item[]) =>
    isEnglish ? setBase(field, items) : setTranslationField(field, items);

  const handleSave = async () => {
    setSaving(true);
    setError("");
    setSaved(false);
    try {
      const res = await fetch(`/api/v1/admin/category-pages/${draft.slug}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          heroLabel: draft.heroLabel,
          heroTitleLine1: draft.heroTitleLine1,
          heroTitleLine2: draft.heroTitleLine2,
          heroSubtitle: draft.heroSubtitle,
          heroImage: draft.heroImage,
          heroVideo: draft.heroVideo,
          aboutHeading: draft.aboutHeading,
          aboutBody: draft.aboutBody,
          benefits: draft.benefits,
          howItWorksHeading: draft.howItWorksHeading,
          steps: draft.steps,
          ctaHeading: draft.ctaHeading,
          ctaSubtitle: draft.ctaSubtitle,
          ctaButtonText: draft.ctaButtonText,
          ctaButtonLink: draft.ctaButtonLink,
          ctaSecondaryText: draft.ctaSecondaryText,
          ctaSecondaryLink: draft.ctaSecondaryLink,
          eventTypeFilter: draft.eventTypeFilter,
          onlineOnly: draft.onlineOnly,
          showInFooter: draft.showInFooter,
          translations: draft.translations ?? {},
        }),
      });
      if (res.ok) {
        setRows((prev) => (prev ? { ...prev, [draft.slug]: draft } : prev));
        setSaved(true);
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
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-black text-slate-900 dark:text-white">Category Pages</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">Edit the dedicated landing page content for each footer category — text, hero media, and translations into every supported language.</p>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {CATEGORIES.map((c) => (
          <button
            key={c.slug}
            onClick={() => setActiveSlug(c.slug)}
            className={`px-4 py-2 rounded-lg text-xs font-bold border transition-all ${activeSlug === c.slug ? "border-primary bg-primary/10 text-accent" : "border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-600"}`}
          >
            {c.label}
          </button>
        ))}
      </div>

      <div className="glass rounded-2xl border border-slate-200/60 dark:border-slate-800/80 p-5 sm:p-6 space-y-6">
        <label className="flex cursor-pointer items-center gap-3 text-sm font-semibold">
          <input type="checkbox" checked={draft.showInFooter} onChange={(e) => setBase("showInFooter", e.target.checked)} />
          Show this category in the site footer
        </label>
        {/* Locale switcher */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className={`${labelCls} mb-0`}>Language</label>
            <span className="text-[11px] font-semibold text-slate-400">
              {Object.values(draft.translations ?? {}).filter((t) => Object.keys(t).length > 0).length} of {TRANSLATABLE_LOCALES.length} languages translated
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setActiveLocale("en")}
              className={`px-2.5 py-1 rounded-md text-[11px] font-bold border transition-all ${activeLocale === "en" ? "border-primary bg-primary/10 text-accent" : "border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-600"}`}
            >
              English (base)
            </button>
            {TRANSLATABLE_LOCALES.map((l) => {
              const filled = Object.keys(draft.translations?.[l.code] ?? {}).length > 0;
              return (
                <button
                  key={l.code}
                  type="button"
                  onClick={() => setActiveLocale(l.code)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-bold border transition-all ${activeLocale === l.code ? "border-primary bg-primary/10 text-accent" : "border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-600"}`}
                >
                  {l.label}
                  {filled && <span className="ml-1.5 inline-block w-1.5 h-1.5 rounded-full bg-emerald-500 align-middle" />}
                </button>
              );
            })}
          </div>
          {!isEnglish && <p className="text-[11px] text-slate-400 mt-2">Leave any field blank to fall back to the English version.</p>}
        </div>

        {/* Hero */}
        <div className="space-y-3">
          <p className="text-xs font-black text-slate-700 dark:text-slate-300 uppercase tracking-wide">Hero</p>
          <div>
            <label className={labelCls}>Label (small tag above the title)</label>
            <input className={inputCls} value={val("heroLabel")} onChange={(e) => setVal("heroLabel", e.target.value)} placeholder="e.g. Film Festivals" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Title — line 1</label>
              <input className={inputCls} value={val("heroTitleLine1")} onChange={(e) => setVal("heroTitleLine1", e.target.value)} />
            </div>
            <div>
              <label className={labelCls}>Title — line 2 (accent color)</label>
              <input className={inputCls} value={val("heroTitleLine2")} onChange={(e) => setVal("heroTitleLine2", e.target.value)} />
            </div>
          </div>
          <div>
            <label className={labelCls}>Subtitle</label>
            <textarea className={`${inputCls} min-h-20 resize-y`} value={val("heroSubtitle")} onChange={(e) => setVal("heroSubtitle", e.target.value)} />
          </div>
          {isEnglish && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <MediaField label="Hero image" value={draft.heroImage ?? ""} onChange={(v) => setBase("heroImage", v)} accept="image/*" imageSpec={IMAGE_SPECS.landscape} urlPlaceholder="https://..." error={imageError} onError={setImageError} />
              <MediaField label="Hero video (placeholder card)" value={draft.heroVideo ?? ""} onChange={(v) => setBase("heroVideo", v)} accept="video/*" maxSizeMB={20} urlPlaceholder="https://youtube.com/watch?v=... or a direct video URL" error={videoError} onError={setVideoError} />
            </div>
          )}
        </div>

        {/* About */}
        <div className="space-y-3">
          <p className="text-xs font-black text-slate-700 dark:text-slate-300 uppercase tracking-wide">What is this, and how does it work?</p>
          <div>
            <label className={labelCls}>Heading</label>
            <input className={inputCls} value={val("aboutHeading")} onChange={(e) => setVal("aboutHeading", e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>Explainer text</label>
            <textarea className={`${inputCls} min-h-32 resize-y`} value={val("aboutBody")} onChange={(e) => setVal("aboutBody", e.target.value)} />
          </div>
        </div>

        {/* Benefits */}
        <div className="space-y-3">
          <p className="text-xs font-black text-slate-700 dark:text-slate-300 uppercase tracking-wide">How BoxOfficeZone helps</p>
          <ItemListEditor items={itemsVal("benefits")} setItems={(items) => setItemsVal("benefits", items)} itemNoun="benefit" />
        </div>

        {/* How it works */}
        <div className="space-y-3">
          <p className="text-xs font-black text-slate-700 dark:text-slate-300 uppercase tracking-wide">How it works — steps</p>
          <div>
            <label className={labelCls}>Section heading</label>
            <input className={inputCls} value={val("howItWorksHeading")} onChange={(e) => setVal("howItWorksHeading", e.target.value)} />
          </div>
          <ItemListEditor items={itemsVal("steps")} setItems={(items) => setItemsVal("steps", items)} itemNoun="step" />
        </div>

        {/* CTA */}
        <div className="space-y-3">
          <p className="text-xs font-black text-slate-700 dark:text-slate-300 uppercase tracking-wide">Call to action</p>
          <div>
            <label className={labelCls}>Heading</label>
            <input className={inputCls} value={val("ctaHeading")} onChange={(e) => setVal("ctaHeading", e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>Subtitle</label>
            <textarea className={`${inputCls} min-h-16 resize-y`} value={val("ctaSubtitle")} onChange={(e) => setVal("ctaSubtitle", e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Primary button text</label>
              <input className={inputCls} value={val("ctaButtonText")} onChange={(e) => setVal("ctaButtonText", e.target.value)} />
            </div>
            {isEnglish && (
              <div>
                <label className={labelCls}>Primary button link</label>
                <input className={inputCls} value={draft.ctaButtonLink} onChange={(e) => setBase("ctaButtonLink", e.target.value)} />
              </div>
            )}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Secondary link text</label>
              <input className={inputCls} value={val("ctaSecondaryText")} onChange={(e) => setVal("ctaSecondaryText", e.target.value)} />
            </div>
            {isEnglish && (
              <div>
                <label className={labelCls}>Secondary link URL</label>
                <input className={inputCls} value={draft.ctaSecondaryLink} onChange={(e) => setBase("ctaSecondaryLink", e.target.value)} />
              </div>
            )}
          </div>
        </div>

        {/* Example festivals filter */}
        {isEnglish && (
          <div className="space-y-3">
            <p className="text-xs font-black text-slate-700 dark:text-slate-300 uppercase tracking-wide">&quot;See it in action&quot; live examples</p>
            <label className="flex items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-300">
              <input type="checkbox" checked={draft.onlineOnly} onChange={(e) => setBase("onlineOnly", e.target.checked)} className="rounded" />
              Show online festivals (instead of filtering by event type)
            </label>
            {!draft.onlineOnly && (
              <div>
                <label className={labelCls}>Event type to match (must match a Festival&apos;s event type exactly)</label>
                <input className={inputCls} value={draft.eventTypeFilter ?? ""} onChange={(e) => setBase("eventTypeFilter", e.target.value)} placeholder="e.g. Film Festival" />
              </div>
            )}
          </div>
        )}

        {error && <p className="text-xs text-red-500">{error}</p>}
        {saved && <p className="text-xs text-emerald-500 font-semibold">Saved.</p>}

        <button
          onClick={handleSave}
          disabled={saving}
          className="w-full py-3 rounded-xl text-sm font-black text-white bg-primary hover:bg-primary/90 transition-all disabled:opacity-60"
        >
          {saving ? "Saving..." : "Save Changes"}
        </button>
      </div>
    </div>
  );
}
