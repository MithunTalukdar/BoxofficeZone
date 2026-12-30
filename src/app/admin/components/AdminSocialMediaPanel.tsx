"use client";

import { useEffect, useState } from "react";
import { Icon } from "@iconify/react";
import { SkeletonList } from "./Skeleton";

type SocialLinkRow = {
  id: string;
  platform: string;
  icon: string;
  url: string;
  color: string | null;
  order: number;
  active: boolean;
};

const inputCls =
  "w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all";
const labelCls = "block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5";

// Curated from Iconify's "simple-icons" set — the same brand-icon library
// used by WebhooksPanel — so a platform needs only its Iconify key, no
// bundled SVG. Picking a preset fills platform/icon/color in one click;
// admins can still hand-edit any of the three afterwards, or type a
// different "simple-icons:*" key directly for a platform not listed here.
const ICON_PRESETS: { platform: string; icon: string; color: string }[] = [
  { platform: "Instagram", icon: "simple-icons:instagram", color: "#E4405F" },
  { platform: "Facebook", icon: "simple-icons:facebook", color: "#1877F2" },
  { platform: "X (Twitter)", icon: "simple-icons:x", color: "#000000" },
  { platform: "LinkedIn", icon: "simple-icons:linkedin", color: "#0A66C2" },
  { platform: "YouTube", icon: "simple-icons:youtube", color: "#FF0000" },
  { platform: "TikTok", icon: "simple-icons:tiktok", color: "#000000" },
  { platform: "Pinterest", icon: "simple-icons:pinterest", color: "#BD081C" },
  { platform: "Snapchat", icon: "simple-icons:snapchat", color: "#FFFC00" },
  { platform: "Threads", icon: "simple-icons:threads", color: "#000000" },
  { platform: "Reddit", icon: "simple-icons:reddit", color: "#FF4500" },
  { platform: "Discord", icon: "simple-icons:discord", color: "#5865F2" },
  { platform: "WhatsApp", icon: "simple-icons:whatsapp", color: "#25D366" },
  { platform: "Telegram", icon: "simple-icons:telegram", color: "#26A5E4" },
  { platform: "Quora", icon: "simple-icons:quora", color: "#B92B27" },
  { platform: "Blogger", icon: "simple-icons:blogger", color: "#FF5722" },
  { platform: "Medium", icon: "simple-icons:medium", color: "#000000" },
  { platform: "Vimeo", icon: "simple-icons:vimeo", color: "#1AB7EA" },
  { platform: "Twitch", icon: "simple-icons:twitch", color: "#9146FF" },
  { platform: "Spotify", icon: "simple-icons:spotify", color: "#1DB954" },
  { platform: "GitHub", icon: "simple-icons:github", color: "#181717" },
  { platform: "Behance", icon: "simple-icons:behance", color: "#1769FF" },
  { platform: "Dribbble", icon: "simple-icons:dribbble", color: "#EA4C89" },
  { platform: "Letterboxd", icon: "simple-icons:letterboxd", color: "#00D735" },
  { platform: "IMDb", icon: "simple-icons:imdb", color: "#F5C518" },
];

function SocialLinkModal({
  initial,
  onClose,
  onSaved,
}: {
  initial: SocialLinkRow | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [platform, setPlatform] = useState(initial?.platform ?? "");
  const [icon, setIcon] = useState(initial?.icon ?? ICON_PRESETS[0].icon);
  const [url, setUrl] = useState(initial?.url ?? "");
  const [color, setColor] = useState(initial?.color ?? "");
  const [active, setActive] = useState(initial?.active ?? true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const valid = platform.trim() && icon.trim() && url.trim();

  const applyPreset = (preset: (typeof ICON_PRESETS)[number]) => {
    setIcon(preset.icon);
    setPlatform(preset.platform);
    setColor(preset.color);
  };

  const handleSave = async () => {
    if (!valid) return;
    setSaving(true);
    setError("");
    try {
      const body = { platform: platform.trim(), icon: icon.trim(), url: url.trim(), color: color.trim() || null, active };
      const res = await fetch(
        initial ? `/api/v1/admin/social-media/${initial.id}` : "/api/v1/admin/social-media",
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
          <h2 className="text-base font-black text-slate-900 dark:text-white">{initial ? "Edit Social Link" : "New Social Link"}</h2>
          <button onClick={onClose} className="p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800">
            <svg className="w-4.5 h-4.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          <div>
            <label className={labelCls}>Platform</label>
            <div className="grid grid-cols-6 gap-1.5 p-2 rounded-lg border border-slate-200 dark:border-slate-700 max-h-36 overflow-y-auto">
              {ICON_PRESETS.map((preset) => (
                <button
                  key={preset.platform}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  title={preset.platform}
                  className={`aspect-square rounded-lg flex items-center justify-center transition-all ${
                    icon === preset.icon ? "bg-primary text-white" : "bg-slate-100 dark:bg-slate-800 text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700"
                  }`}
                >
                  <Icon icon={preset.icon} width={18} height={18} />
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-[auto_1fr] gap-3 items-end">
            <div className="w-11 h-11 rounded-lg flex items-center justify-center shrink-0 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
              <Icon icon={icon || "simple-icons:link"} width={20} height={20} style={color ? { color } : undefined} className="text-slate-500 dark:text-slate-300" />
            </div>
            <div>
              <label className={labelCls}>Icon key (Iconify, e.g. simple-icons:instagram)</label>
              <input className={inputCls} value={icon} onChange={(e) => setIcon(e.target.value)} placeholder="simple-icons:instagram" />
            </div>
          </div>

          <div>
            <label className={labelCls}>Label</label>
            <input className={inputCls} value={platform} onChange={(e) => setPlatform(e.target.value)} placeholder="e.g. Instagram" />
          </div>

          <div>
            <label className={labelCls}>Profile URL</label>
            <input className={inputCls} value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://www.instagram.com/yourpage" />
          </div>

          <div>
            <label className={labelCls}>Icon color (optional — blank uses the footer&apos;s default style)</label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={/^#[0-9a-fA-F]{6}$/.test(color) ? color : "#0177cf"}
                onChange={(e) => setColor(e.target.value)}
                className="w-11 h-11 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer shrink-0 bg-transparent"
              />
              <input className={inputCls} value={color} onChange={(e) => setColor(e.target.value)} placeholder="#E4405F" />
              {color && (
                <button type="button" onClick={() => setColor("")} className="shrink-0 px-3 py-2.5 rounded-lg text-xs font-bold text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 border border-slate-200 dark:border-slate-700">
                  Clear
                </button>
              )}
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-300">
            <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} className="rounded" />
            Show in footer
          </label>

          {error && <p className="text-xs text-red-500">{error}</p>}
        </div>

        <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 shrink-0">
          <button
            onClick={handleSave}
            disabled={saving || !valid}
            className="w-full py-3 rounded-xl text-sm font-black text-white bg-primary hover:bg-primary/90 transition-all disabled:opacity-60"
          >
            {saving ? "Saving..." : "Save Social Link"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function AdminSocialMediaPanel() {
  const [items, setItems] = useState<SocialLinkRow[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [modal, setModal] = useState<{ open: boolean; row: SocialLinkRow | null }>({ open: false, row: null });

  const load = () => {
    setLoading(true);
    setLoadError("");
    fetch("/api/v1/admin/social-media")
      .then((r) => r.json().catch(() => null).then((json) => ({ ok: r.ok, json })))
      .then(({ ok, json }) => {
        if (!ok || !json?.data) {
          setItems(null);
          setLoadError(json?.error?.message ?? "Could not load social links.");
          return;
        }
        setItems(json.data);
      })
      .catch(() => {
        setItems(null);
        setLoadError("Could not load social links.");
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const t = setTimeout(load, 0);
    return () => clearTimeout(t);
  }, []);

  const remove = async (id: string) => {
    if (!confirm("Delete this social link? This cannot be undone.")) return;
    const prev = items;
    setActionError("");
    setItems((cur) => cur?.filter((i) => i.id !== id) ?? null);
    try {
      const res = await fetch(`/api/v1/admin/social-media/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        setItems(prev);
        setActionError(json?.error?.message ?? "Could not delete social link.");
      }
    } catch {
      setItems(prev);
      setActionError("Could not delete social link.");
    }
  };

  const toggleActive = async (row: SocialLinkRow) => {
    const prev = items;
    setActionError("");
    setItems((cur) => cur?.map((i) => (i.id === row.id ? { ...i, active: !row.active } : i)) ?? null);
    try {
      const res = await fetch(`/api/v1/admin/social-media/${row.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active: !row.active }),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        setItems(prev);
        setActionError(json?.error?.message ?? "Could not update social link.");
      }
    } catch {
      setItems(prev);
      setActionError("Could not update social link.");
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
        fetch(`/api/v1/admin/social-media/${a.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ order: b.order }),
        }),
        fetch(`/api/v1/admin/social-media/${b.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ order: a.order }),
        }),
      ]);
      if (responses.some((r) => !r.ok)) {
        setItems(list);
        setActionError("Could not reorder social links.");
      }
    } catch {
      setItems(list);
      setActionError("Could not reorder social links.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-xl font-black text-slate-900 dark:text-white">Social Media</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Manage the platform icons &amp; links shown in the site footer — order, icon, color, and visibility.</p>
        </div>
        <button onClick={() => setModal({ open: true, row: null })} className="px-4 py-2 rounded-lg text-xs font-bold text-white bg-primary hover:bg-primary/90 transition-all">
          + New Link
        </button>
      </div>

      {actionError && (
        <div className="p-3 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 text-xs text-red-600 dark:text-red-400">
          {actionError}
        </div>
      )}

      {loading ? (
        <SkeletonList rows={5} />
      ) : loadError || !items ? (
        <div className="p-4 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 flex items-center justify-between gap-3">
          <p className="text-xs text-red-600 dark:text-red-400">{loadError || "Could not load social links."}</p>
          <button type="button" onClick={load} className="px-3 py-1.5 rounded-lg text-xs font-bold border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300">Retry</button>
        </div>
      ) : (
        <div className="glass rounded-2xl border border-slate-200/60 dark:border-slate-800/80 divide-y divide-slate-100 dark:divide-slate-800/60">
          {(items ?? []).map((p, index) => (
            <div key={p.id} className="flex items-center gap-4 p-4 flex-wrap">
              <div className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                <Icon icon={p.icon} width={18} height={18} style={p.color ? { color: p.color } : undefined} className="text-slate-500 dark:text-slate-300" />
              </div>
              <div className="min-w-[160px] flex-1">
                <p className="text-sm font-bold text-slate-900 dark:text-white truncate">{p.platform}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{p.url}</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={p.active}
                onClick={() => toggleActive(p)}
                className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors shrink-0 ${p.active ? "bg-primary" : "bg-slate-300 dark:bg-slate-700"}`}
                title={p.active ? "Visible in footer" : "Hidden"}
              >
                <span className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${p.active ? "translate-x-4.5" : "translate-x-1"}`} />
              </button>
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
          {!items?.length && <p className="p-6 text-sm text-slate-400 text-center">No social links yet.</p>}
        </div>
      )}

      {modal.open && (
        <SocialLinkModal initial={modal.row} onClose={() => setModal({ open: false, row: null })} onSaved={load} />
      )}
    </div>
  );
}
