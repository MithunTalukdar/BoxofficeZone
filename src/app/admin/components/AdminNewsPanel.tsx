"use client";

import { useState } from "react";
import { usePanelRequest } from "@/hooks/usePanelRequest";
import { SkeletonList } from "./Skeleton";
import MediaField from "./MediaField";
import { IMAGE_SPECS } from "@/lib/image-upload";
import { locales } from "@/lib/i18n/locales";

const TRANSLATABLE_LOCALES = locales.filter((l) => l.code !== "en");

type Block =
  | { type: "paragraph"; text: string }
  | { type: "heading"; text: string }
  | { type: "image"; url: string; caption?: string }
  | { type: "gallery"; images: string[]; caption?: string };

type Translation = Partial<{ title: string; excerpt: string; content: Block[] }>;

type Category = {
  id: string;
  name: string;
  slug: string;
  order: number;
  translations: Record<string, { name?: string }> | null;
};

type Post = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  coverImage: string;
  categoryId: string | null;
  category: Category | null;
  tags: string[];
  authorName: string;
  authorAvatar: string | null;
  content: Block[];
  status: "draft" | "published";
  isOnHome: boolean;
  order: number;
  translations: Record<string, Translation> | null;
};

const inputCls =
  "w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all";
const labelCls = "block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5";

function emptyBlock(type: Block["type"]): Block {
  if (type === "paragraph") return { type: "paragraph", text: "" };
  if (type === "heading") return { type: "heading", text: "" };
  if (type === "image") return { type: "image", url: "", caption: "" };
  return { type: "gallery", images: [], caption: "" };
}

// Drops blank blocks and empty captions — the API rejects empty text/urls.
function cleanBlocks(blocks: Block[]): Block[] {
  const out: Block[] = [];
  for (const b of blocks) {
    const caption = b.type === "image" || b.type === "gallery" ? b.caption?.trim() : undefined;
    if (b.type === "paragraph" || b.type === "heading") {
      const text = b.text.trim();
      if (text) out.push({ type: b.type, text });
    } else if (b.type === "image") {
      const url = b.url.trim();
      if (url) out.push({ type: "image", url, ...(caption ? { caption } : {}) });
    } else {
      const images = b.images.map((i) => i.trim()).filter(Boolean);
      if (images.length) out.push({ type: "gallery", images, ...(caption ? { caption } : {}) });
    }
  }
  return out;
}

function BlockEditor({ blocks, setBlocks }: { blocks: Block[]; setBlocks: (b: Block[]) => void }) {
  const update = (i: number, next: Block) => {
    const copy = [...blocks];
    copy[i] = next;
    setBlocks(copy);
  };
  const remove = (i: number) => setBlocks(blocks.filter((_, idx) => idx !== i));
  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= blocks.length) return;
    const copy = [...blocks];
    [copy[i], copy[j]] = [copy[j], copy[i]];
    setBlocks(copy);
  };
  const add = (type: Block["type"]) => setBlocks([...blocks, emptyBlock(type)]);

  return (
    <div className="space-y-3">
      {blocks.map((block, i) => (
        <div key={i} className="flex gap-2 items-start p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/30">
          <div className="flex-1 space-y-2">
            <span className="inline-block text-[10px] font-black uppercase tracking-wide text-accent bg-primary/10 px-2 py-0.5 rounded">{block.type}</span>

            {block.type === "paragraph" && (
              <textarea className={`${inputCls} min-h-20 resize-y`} value={block.text} onChange={(e) => update(i, { ...block, text: e.target.value })} placeholder="Paragraph text..." />
            )}
            {block.type === "heading" && (
              <input className={inputCls} value={block.text} onChange={(e) => update(i, { ...block, text: e.target.value })} placeholder="Heading text" />
            )}
            {block.type === "image" && (
              <>
                <input className={inputCls} value={block.url} onChange={(e) => update(i, { ...block, url: e.target.value })} placeholder="Image URL (or paste a data: URI)" />
                <input className={inputCls} value={block.caption ?? ""} onChange={(e) => update(i, { ...block, caption: e.target.value })} placeholder="Caption (optional)" />
              </>
            )}
            {block.type === "gallery" && (
              <>
                <textarea
                  className={`${inputCls} min-h-16 resize-y`}
                  value={block.images.join("\n")}
                  onChange={(e) => update(i, { ...block, images: e.target.value.split("\n").map((s) => s.trim()).filter(Boolean) })}
                  placeholder={"One image URL per line"}
                />
                <input className={inputCls} value={block.caption ?? ""} onChange={(e) => update(i, { ...block, caption: e.target.value })} placeholder="Caption (optional)" />
              </>
            )}
          </div>
          <div className="flex flex-col gap-1 shrink-0">
            <button type="button" onClick={() => move(i, -1)} disabled={i === 0} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 15l7-7 7 7" /></svg>
            </button>
            <button type="button" onClick={() => move(i, 1)} disabled={i === blocks.length - 1} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>
            </button>
            <button type="button" onClick={() => remove(i)} className="p-1.5 rounded-lg text-red-400 hover:bg-red-50 dark:hover:bg-red-900/10">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
          </div>
        </div>
      ))}
      <div className="flex flex-wrap gap-1.5">
        {(["paragraph", "heading", "image", "gallery"] as const).map((t) => (
          <button key={t} type="button" onClick={() => add(t)} className="text-xs font-bold px-3 py-2 rounded-lg border border-primary/30 text-accent hover:bg-primary/10 transition-all capitalize">
            + {t}
          </button>
        ))}
      </div>
    </div>
  );
}

function TagEditor({ tags, setTags }: { tags: string[]; setTags: (t: string[]) => void }) {
  const [input, setInput] = useState("");
  const add = () => {
    const v = input.trim();
    if (!v || tags.includes(v) || tags.length >= 12) return;
    setTags([...tags, v]);
    setInput("");
  };
  return (
    <div>
      <div className="flex gap-2">
        <input
          className={inputCls}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(); } }}
          placeholder="Type a tag and press Add"
        />
        <button type="button" onClick={add} className="text-xs font-bold px-3 py-2 rounded-lg border border-primary/30 text-accent hover:bg-primary/10 transition-all shrink-0">
          Add
        </button>
      </div>
      {tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mt-2">
          {tags.map((t) => (
            <span key={t} className="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-full text-[11px] font-semibold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/30">
              {t}
              <button type="button" onClick={() => setTags(tags.filter((x) => x !== t))} className="hover:text-[#e22635]">
                <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

function LocaleSwitcher({ activeLocale, setActiveLocale, filledLocales }: { activeLocale: string; setActiveLocale: (l: string) => void; filledLocales: Set<string> }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      <button
        type="button"
        onClick={() => setActiveLocale("en")}
        className={`px-2.5 py-1 rounded-md text-[11px] font-bold border transition-all ${activeLocale === "en" ? "border-primary bg-primary/10 text-accent" : "border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-600"}`}
      >
        English (base)
      </button>
      {TRANSLATABLE_LOCALES.map((l) => (
        <button
          key={l.code}
          type="button"
          onClick={() => setActiveLocale(l.code)}
          className={`px-2.5 py-1 rounded-md text-[11px] font-bold border transition-all ${activeLocale === l.code ? "border-primary bg-primary/10 text-accent" : "border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-600"}`}
        >
          {l.label}
          {filledLocales.has(l.code) && <span className="ml-1.5 inline-block w-1.5 h-1.5 rounded-full bg-emerald-500 align-middle" />}
        </button>
      ))}
    </div>
  );
}

function emptyPost(): Post {
  return {
    id: "",
    slug: "",
    title: "",
    excerpt: "",
    coverImage: "",
    categoryId: null,
    category: null,
    tags: [],
    authorName: "BoxOfficeZone Team",
    authorAvatar: null,
    content: [{ type: "paragraph", text: "" }],
    status: "draft",
    isOnHome: false,
    order: 0,
    translations: null,
  };
}

function PostEditor({ initial, categories, onClose, onSaved }: { initial: Post | null; categories: Category[]; onClose: () => void; onSaved: () => void }) {
  const [post, setPost] = useState<Post>(initial ?? emptyPost());
  const [activeLocale, setActiveLocale] = useState("en");
  const [imageError, setImageError] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const isEnglish = activeLocale === "en";
  const translation: Translation = (!isEnglish && post.translations?.[activeLocale]) || {};

  const setBase = <K extends keyof Post>(field: K, value: Post[K]) => setPost({ ...post, [field]: value });
  const setTranslationField = (field: keyof Translation, value: string | Block[]) => {
    const next = { ...(post.translations ?? {}) };
    next[activeLocale] = { ...(next[activeLocale] ?? {}), [field]: value };
    setPost({ ...post, translations: next });
  };

  const titleVal = isEnglish ? post.title : (translation.title ?? "");
  const excerptVal = isEnglish ? post.excerpt : (translation.excerpt ?? "");
  const contentVal = isEnglish ? post.content : (translation.content?.length ? translation.content : []);

  const setTitle = (v: string) => (isEnglish ? setBase("title", v) : setTranslationField("title", v));
  const setExcerpt = (v: string) => (isEnglish ? setBase("excerpt", v) : setTranslationField("excerpt", v));
  const setContent = (v: Block[]) => (isEnglish ? setBase("content", v) : setTranslationField("content", v));

  const filledLocales = new Set(
    Object.entries(post.translations ?? {})
      .filter(([, v]) => v.title?.trim() || v.excerpt?.trim() || (v.content && v.content.length > 0))
      .map(([locale]) => locale),
  );

  const copyFromEnglish = () => {
    if (isEnglish) return;
    const next = { ...(post.translations ?? {}) };
    next[activeLocale] = { title: post.title, excerpt: post.excerpt, content: post.content };
    setPost({ ...post, translations: next });
  };

  const valid = post.title.trim() && post.excerpt.trim() && post.coverImage.trim() && post.authorName.trim() && cleanBlocks(post.content).length > 0;

  const handleSave = async () => {
    if (!valid) return;
    setSaving(true);
    setError("");
    try {
      const translations = post.translations
        ? Object.fromEntries(
            Object.entries(post.translations).map(([locale, tr]) => [
              locale,
              { ...tr, ...(tr.content ? { content: cleanBlocks(tr.content) } : {}) },
            ]),
          )
        : post.translations;
      const body = {
        title: post.title,
        excerpt: post.excerpt,
        coverImage: post.coverImage,
        categoryId: post.categoryId,
        tags: post.tags,
        authorName: post.authorName,
        authorAvatar: post.authorAvatar,
        content: cleanBlocks(post.content),
        status: post.status,
        isOnHome: post.isOnHome,
        order: post.order,
        translations,
      };
      const res = await fetch(post.id ? `/api/v1/admin/blog-posts/${post.id}` : "/api/v1/admin/blog-posts", {
        method: post.id ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (res.ok) {
        onSaved();
        onClose();
      } else {
        const json = await res.json().catch(() => null);
        const issue = json?.error?.details?.[0];
        const where = issue?.path?.length ? ` (${issue.path.join(" → ")}: ${issue.message})` : "";
        setError(`${json?.error?.message ?? "Something went wrong."}${where}`);
      }
    } catch {
      setError("Something went wrong.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-xl font-black text-slate-900 dark:text-white">{post.id ? "Edit Post" : "New Post"}</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Write the English version first, then fill in translations as needed.</p>
        </div>
        <button onClick={onClose} className="px-4 py-2 rounded-lg text-xs font-bold text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800">
          ← Back to list
        </button>
      </div>

      <div className="glass rounded-2xl border border-slate-200/60 dark:border-slate-800/80 p-5 sm:p-6 space-y-6">
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className={`${labelCls} mb-0`}>Language</label>
            {!isEnglish && (
              <button type="button" onClick={copyFromEnglish} className="text-[11px] font-bold text-accent hover:underline">
                Copy English content as a starting point
              </button>
            )}
          </div>
          <LocaleSwitcher activeLocale={activeLocale} setActiveLocale={setActiveLocale} filledLocales={filledLocales} />
          {!isEnglish && <p className="text-[11px] text-slate-400 mt-2">Leave blank to fall back to the English version.</p>}
        </div>

        <div>
          <label className={labelCls}>Title</label>
          <input className={inputCls} value={titleVal} onChange={(e) => setTitle(e.target.value)} placeholder="Post title" />
        </div>
        <div>
          <label className={labelCls}>Excerpt (shown on cards)</label>
          <textarea className={`${inputCls} min-h-20 resize-y`} value={excerptVal} onChange={(e) => setExcerpt(e.target.value)} />
        </div>

        <div>
          <label className={labelCls}>Body content</label>
          <BlockEditor blocks={contentVal} setBlocks={setContent} />
        </div>

        {isEnglish && (
          <>
            <MediaField label="Cover image" value={post.coverImage} onChange={(v) => setBase("coverImage", v)} accept="image/*" imageSpec={IMAGE_SPECS.landscape} urlPlaceholder="https://..." error={imageError} onError={setImageError} />

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>Category</label>
                <select className={inputCls} value={post.categoryId ?? ""} onChange={(e) => setBase("categoryId", e.target.value || null)}>
                  <option value="">No category</option>
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <label className={labelCls}>Status</label>
                <select className={inputCls} value={post.status} onChange={(e) => setBase("status", e.target.value as Post["status"])}>
                  <option value="draft">Draft</option>
                  <option value="published">Published</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>Author name</label>
                <input className={inputCls} value={post.authorName} onChange={(e) => setBase("authorName", e.target.value)} />
              </div>
              <div>
                <label className={labelCls}>Author avatar URL (optional)</label>
                <input className={inputCls} value={post.authorAvatar ?? ""} onChange={(e) => setBase("authorAvatar", e.target.value)} placeholder="https://..." />
              </div>
            </div>

            <div>
              <label className={labelCls}>Tags</label>
              <TagEditor tags={post.tags} setTags={(t) => setBase("tags", t)} />
            </div>

            <div className="flex items-center gap-6 flex-wrap">
              <label className="flex items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-300">
                <input type="checkbox" checked={post.isOnHome} onChange={(e) => setBase("isOnHome", e.target.checked)} className="rounded" />
                Show on homepage
              </label>
              <div className="flex items-center gap-2">
                <label className="text-xs font-bold text-slate-600 dark:text-slate-300">Homepage order</label>
                <input type="number" className={`${inputCls} w-20`} value={post.order} onChange={(e) => setBase("order", Number(e.target.value) || 0)} />
              </div>
            </div>
          </>
        )}

        {error && <p className="text-xs text-red-500">{error}</p>}

        <button onClick={handleSave} disabled={saving || !valid} className="w-full py-3 rounded-xl text-sm font-black text-white bg-primary hover:bg-primary/90 transition-all disabled:opacity-60">
          {saving ? "Saving..." : "Save Post"}
        </button>
      </div>
    </div>
  );
}

function CategoriesTab() {
  const [categories, setCategories] = useState<Category[] | null>(null);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [name, setName] = useState("");
  const [creating, setCreating] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");

  const { loading, failed, reload: load } = usePanelRequest("mount", async signal => {
    const res = await fetch("/api/v1/admin/blog-categories", { signal });
    const json = await res.json().catch(() => null);
    if (signal.aborted) return;
    if (!res.ok || !json?.data) {
      setLoadError(json?.error?.message ?? "Could not load blog categories.");
      throw new Error("Blog categories load failed");
    }
    setLoadError("");
    setCategories(json.data);
  }, () => setCategories(null));

  const create = async () => {
    if (!name.trim()) return;
    setCreating(true);
    setActionError("");
    try {
      const res = await fetch("/api/v1/admin/blog-categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim() }),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        setActionError(json?.error?.message ?? "Could not create category.");
        return;
      }
      setName("");
      load();
    } catch {
      setActionError("Could not create category.");
    } finally {
      setCreating(false);
    }
  };

  const saveEdit = async (id: string) => {
    setActionError("");
    try {
      const res = await fetch(`/api/v1/admin/blog-categories/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: editName.trim() }),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        setActionError(json?.error?.message ?? "Could not rename category.");
        return;
      }
      setEditingId(null);
      load();
    } catch {
      setActionError("Could not rename category.");
    }
  };

  const remove = async (id: string) => {
    if (!confirm("Delete this category? Posts in it will become uncategorized.")) return;
    const prev = categories;
    setActionError("");
    setCategories((cur) => cur?.filter((c) => c.id !== id) ?? null);
    try {
      const res = await fetch(`/api/v1/admin/blog-categories/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        setCategories(prev);
        setActionError(json?.error?.message ?? "Could not delete category.");
      }
    } catch {
      setCategories(prev);
      setActionError("Could not delete category.");
    }
  };

  const move = async (index: number, direction: -1 | 1) => {
    const list = categories ?? [];
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= list.length) return;
    const a = list[index];
    const bItem = list[targetIndex];
    const reordered = [...list];
    [reordered[index], reordered[targetIndex]] = [reordered[targetIndex], reordered[index]];
    setActionError("");
    setCategories(reordered);
    try {
      const responses = await Promise.all([
        fetch(`/api/v1/admin/blog-categories/${a.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ order: bItem.order }) }),
        fetch(`/api/v1/admin/blog-categories/${bItem.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ order: a.order }) }),
      ]);
      if (responses.some((r) => !r.ok)) {
        setCategories(list);
        setActionError("Could not reorder categories.");
      }
    } catch {
      setCategories(list);
      setActionError("Could not reorder categories.");
    }
  };

  if (loading) return <SkeletonList rows={4} />;
  if (failed || !categories) {
    return (
      <div className="p-4 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 flex items-center justify-between gap-3">
        <p className="text-xs text-red-600 dark:text-red-400">{loadError || "Could not load blog categories."}</p>
        <button type="button" onClick={load} className="px-3 py-1.5 rounded-lg text-xs font-bold border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300">Retry</button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {actionError && (
        <div className="p-3 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 text-xs text-red-600 dark:text-red-400">
          {actionError}
        </div>
      )}
      <div className="flex gap-2">
        <input
          className={inputCls}
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); create(); } }}
          placeholder="New category name, e.g. Industry News"
        />
        <button onClick={create} disabled={creating || !name.trim()} className="px-4 py-2 rounded-lg text-xs font-bold text-white bg-primary hover:bg-primary/90 transition-all disabled:opacity-60 shrink-0">
          + Add
        </button>
      </div>

      <div className="glass rounded-2xl border border-slate-200/60 dark:border-slate-800/80 divide-y divide-slate-100 dark:divide-slate-800/60">
        {categories.map((c, index) => (
          <div key={c.id} className="flex items-center gap-3 p-4 flex-wrap">
            {editingId === c.id ? (
              <input className={`${inputCls} flex-1 min-w-[160px]`} value={editName} onChange={(e) => setEditName(e.target.value)} autoFocus />
            ) : (
              <div className="flex-1 min-w-[160px]">
                <p className="text-sm font-bold text-slate-900 dark:text-white">{c.name}</p>
                <p className="text-xs text-slate-400">/news?category={c.slug}</p>
              </div>
            )}
            <div className="flex items-center gap-1 shrink-0">
              <button onClick={() => move(index, -1)} disabled={index === 0} className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 15l7-7 7 7" /></svg>
              </button>
              <button onClick={() => move(index, 1)} disabled={index === categories.length - 1} className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-30">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>
              </button>
            </div>
            {editingId === c.id ? (
              <button onClick={() => saveEdit(c.id)} className="shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-primary">Save</button>
            ) : (
              <button onClick={() => { setEditingId(c.id); setEditName(c.name); }} className="shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-primary/40 hover:text-accent transition-all">
                Rename
              </button>
            )}
            <button onClick={() => remove(c.id)} className="shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold text-red-500 border border-red-200 dark:border-red-900/40 hover:bg-red-50 dark:hover:bg-red-900/10 transition-all">
              Delete
            </button>
          </div>
        ))}
        {!categories.length && <p className="p-6 text-sm text-slate-400 text-center">No categories yet.</p>}
      </div>
    </div>
  );
}

function PostsTab() {
  const [posts, setPosts] = useState<Post[] | null>(null);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [categories, setCategories] = useState<Category[]>([]);
  const [editing, setEditing] = useState<{ open: boolean; post: Post | null }>({ open: false, post: null });

  const { loading, failed, reload: load } = usePanelRequest("mount", async signal => {
    const [postsRes, catsRes] = await Promise.all([
      fetch("/api/v1/admin/blog-posts", { signal }),
      fetch("/api/v1/admin/blog-categories", { signal }),
    ]);
    const [postsJson, catsJson] = await Promise.all([
      postsRes.json().catch(() => null),
      catsRes.json().catch(() => null),
    ]);
    if (signal.aborted) return;
    if (!postsRes.ok || !postsJson?.data || !catsRes.ok || !catsJson?.data) {
      setLoadError(postsJson?.error?.message ?? catsJson?.error?.message ?? "Could not load news posts.");
      throw new Error("Blog posts load failed");
    }
    setLoadError("");
    setPosts(postsJson.data);
    setCategories(catsJson.data);
  }, () => setPosts(null));

  const remove = async (id: string) => {
    if (!confirm("Delete this post? This cannot be undone.")) return;
    const prev = posts;
    setActionError("");
    setPosts((cur) => cur?.filter((p) => p.id !== id) ?? null);
    try {
      const res = await fetch(`/api/v1/admin/blog-posts/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        setPosts(prev);
        setActionError(json?.error?.message ?? "Could not delete post.");
      }
    } catch {
      setPosts(prev);
      setActionError("Could not delete post.");
    }
  };

  if (editing.open) {
    return <PostEditor initial={editing.post} categories={categories} onClose={() => setEditing({ open: false, post: null })} onSaved={load} />;
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button onClick={() => setEditing({ open: true, post: null })} className="px-4 py-2 rounded-lg text-xs font-bold text-white bg-primary hover:bg-primary/90 transition-all">
          + New Post
        </button>
      </div>

      {actionError && (
        <div className="p-3 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 text-xs text-red-600 dark:text-red-400">
          {actionError}
        </div>
      )}

      {loading ? (
        <SkeletonList rows={5} />
      ) : failed || !posts ? (
        <div className="p-4 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 flex items-center justify-between gap-3">
          <p className="text-xs text-red-600 dark:text-red-400">{loadError || "Could not load news posts."}</p>
          <button type="button" onClick={load} className="px-3 py-1.5 rounded-lg text-xs font-bold border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300">Retry</button>
        </div>
      ) : (
        <div className="glass rounded-2xl border border-slate-200/60 dark:border-slate-800/80 divide-y divide-slate-100 dark:divide-slate-800/60">
          {posts.map((p) => (
            <div key={p.id} className="flex items-center gap-4 p-4 flex-wrap">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p.coverImage} alt={p.title} className="w-14 h-14 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0" />
              <div className="flex-1 min-w-[180px]">
                <p className="text-sm font-bold text-slate-900 dark:text-white truncate">{p.title}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{p.category?.name ?? "Uncategorized"} · {p.authorName}</p>
              </div>
              <span className={`text-[10px] font-bold uppercase tracking-wide px-2 py-1 rounded-full shrink-0 ${p.status === "published" ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" : "bg-slate-100 dark:bg-slate-800 text-slate-500"}`}>
                {p.status}
              </span>
              {p.isOnHome && (
                <span className="text-[10px] font-bold uppercase tracking-wide px-2 py-1 rounded-full bg-primary/10 text-accent shrink-0">
                  On Homepage
                </span>
              )}
              <button onClick={() => setEditing({ open: true, post: p })} className="shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-primary/40 hover:text-accent transition-all">
                Edit
              </button>
              <button onClick={() => remove(p.id)} className="shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold text-red-500 border border-red-200 dark:border-red-900/40 hover:bg-red-50 dark:hover:bg-red-900/10 transition-all">
                Delete
              </button>
            </div>
          ))}
          {!posts.length && <p className="p-6 text-sm text-slate-400 text-center">No posts yet.</p>}
        </div>
      )}
    </div>
  );
}

export default function AdminNewsPanel() {
  const [tab, setTab] = useState<"posts" | "categories">("posts");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-black text-slate-900 dark:text-white">News</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">Manage the BoxOfficeZone blog — posts, categories, homepage picks, and translations.</p>
      </div>

      <div className="flex gap-1.5">
        <button onClick={() => setTab("posts")} className={`px-4 py-2 rounded-lg text-xs font-bold border transition-all ${tab === "posts" ? "border-primary bg-primary/10 text-accent" : "border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400"}`}>
          Posts
        </button>
        <button onClick={() => setTab("categories")} className={`px-4 py-2 rounded-lg text-xs font-bold border transition-all ${tab === "categories" ? "border-primary bg-primary/10 text-accent" : "border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400"}`}>
          Categories
        </button>
      </div>

      {tab === "posts" ? <PostsTab /> : <CategoriesTab />}
    </div>
  );
}
