"use client";

import { useState, useEffect } from "react";
import { Award, CheckCircle2, FileText, Image as ImageIcon, Send, Sparkles, Trophy, X } from "lucide-react";
import { SkeletonList } from "./Skeleton";
import { IMAGE_SPECS, checkImageFile } from "@/lib/image-upload";
import ImageSpecHint from "@/components/ImageSpecHint";
import FestivalFlagToggle from "./FestivalFlagToggle";

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = reject;
    r.readAsDataURL(file);
  });
}

interface PublishedResult {
  id: string;
  season: string;
  title: string;
  publishDate: string;
  selectionsCount: number;
  awardsCount: number;
  coverImage: string;
  status: "Draft" | "Published";
}

function formatResult(r: {
  id: string;
  edition: string;
  title: string;
  image: string | null;
  selections: number;
  awards: number;
  status: string;
  publishedAt: string | null;
  createdAt: string;
}): PublishedResult {
  return {
    id: r.id,
    season: r.edition,
    title: r.title,
    publishDate: new Date(r.publishedAt || r.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
    selectionsCount: r.selections,
    awardsCount: r.awards,
    coverImage: r.image || "",
    status: r.status === "Published" ? "Published" : "Draft",
  };
}

const DEFAULT_COVER_PRESETS = [
  "https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1485846234645-a62644f84728?auto=format&fit=crop&w=800&q=80",
] as const;

export default function OrgPublishResultsPanel({ canManage = true }: { canManage?: boolean }) {
  const [season, setSeason] = useState("2026 Edition");
  const [title, setTitle] = useState("Official Award Winners Announcement");
  const [coverUrl, setCoverUrl] = useState<string>(DEFAULT_COVER_PRESETS[0]);
  const [resultsBody, setResultsBody] = useState(
    "We are thrilled to announce the winners and nominees for our annual season. Congratulations to all creators and teams!",
  );
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);

  const [publishedHistory, setPublishedHistory] = useState<PublishedResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<"All" | "Published" | "Draft">("All");

  const [failure, setFailure] = useState("");
  const [successNote, setSuccessNote] = useState("");
  const [changing, setChanging] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/v1/organizer/results", { cache: "no-store", signal: controller.signal })
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok || !Array.isArray(json?.data)) throw Error("Results unavailable");
        if (!controller.signal.aborted) setPublishedHistory(json.data.map(formatResult));
      })
      .catch(() => { if (!controller.signal.aborted) setLoadFailed(true); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [attempt]);

  const [isPublishing, setIsPublishing] = useState(false);

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    const sizeError = file && checkImageFile(file, IMAGE_SPECS.social);
    if (sizeError) {
      setFailure(sizeError);
      return;
    }
    if (file) {
      setFailure("");
      setCoverFile(file);
      setCoverPreview(await readFileAsDataUrl(file));
    }
  };

  const handlePublish = async () => {
    if (isPublishing || !canManage) return;
    setFailure("");
    setSuccessNote("");
    setIsPublishing(true);
    try {
      const res = await fetch("/api/v1/organizer/results", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ edition: season, title, description: resultsBody, image: coverPreview || coverUrl }),
      });
      const json = await res.json();
      if (res.ok && json?.data?.id) {
        setPublishedHistory((prev) => [formatResult(json.data), ...prev]);
        setTitle("");
        setCoverFile(null);
        setCoverPreview(null);
        setSuccessNote("Results announcement published successfully!");
        setTimeout(() => setSuccessNote(""), 3000);
      } else {
        setFailure(json?.error?.message || "Could not publish this result.");
      }
    } catch {
      setFailure("Could not confirm publication. Refresh to check the current status.");
    } finally {
      setIsPublishing(false);
    }
  };

  const toggleUnpublish = async (id: string) => {
    if (!canManage || changing) return;
    setChanging(id);
    setFailure("");
    try {
      const response = await fetch("/api/v1/organizer/results/" + id, { method: "PATCH" });
      const json = await response.json();
      if (!response.ok || json?.data?.id !== id) {
        setFailure(json?.error?.message || "Could not change the result. Please try again.");
        return;
      }
      const updated = formatResult(json.data);
      setPublishedHistory((rows) => rows.map((row) => (row.id === id ? updated : row)));
    } catch {
      setFailure("Could not confirm the change. Refresh to check the current status.");
    } finally {
      setChanging(null);
    }
  };

  const publishedCount = publishedHistory.filter((r) => r.status === "Published").length;
  const draftCount = publishedHistory.length - publishedCount;
  const totalAwards = publishedHistory.reduce((sum, r) => sum + (r.awardsCount || 0), 0);
  const filteredHistory = statusFilter === "All" ? publishedHistory : publishedHistory.filter((r) => r.status === statusFilter);
  const inp = "w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all";

  return (
    <div className="space-y-6">
      <div className="glass rounded-2xl p-4 sm:p-6 space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200/70 dark:border-white/10 pb-5">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="font-serif text-2xl font-bold text-slate-900 dark:text-white">Publish Results</h2>
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/35 bg-emerald-500/12 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                <Sparkles className="h-3 w-3" /> Command Studio
              </span>
            </div>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Launch season winner announcements, preview social-ready poster cards, and manage published editions.
            </p>
          </div>
        </div>

        {/* Live Stats Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: "Announcements", value: publishedHistory.length, icon: FileText, color: "text-violet-600 dark:text-violet-300" },
            { label: "Published", value: publishedCount, icon: CheckCircle2, color: "text-emerald-600 dark:text-emerald-300" },
            { label: "Drafts", value: draftCount, icon: Award, color: "text-amber-600 dark:text-amber-300" },
            { label: "Total Awards", value: totalAwards, icon: Trophy, color: "text-fuchsia-600 dark:text-fuchsia-300" },
          ].map(({ label, value, icon: Icon, color }) => (
            <div key={label} className="rounded-xl border border-slate-200/80 dark:border-white/10 bg-slate-50/60 dark:bg-slate-900/40 p-3 sm:p-3.5 flex items-center justify-between gap-2 min-w-0">
              <div className="min-w-0">
                <p className="truncate text-[9.5px] sm:text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">{label}</p>
                <p className="mt-1 text-xl font-black text-slate-900 dark:text-white">{value}</p>
              </div>
              <Icon className={`hidden sm:block h-5 w-5 shrink-0 ${color}`} />
            </div>
          ))}
        </div>

        <FestivalFlagToggle flag="publicResults" label="Public Results" description="Allow results to be publicly visible after publishing" />

        {successNote && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-2.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 className="h-4 w-4 shrink-0" /> {successNote}
          </div>
        )}
        {failure && (
          <p role="alert" className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-xs font-semibold text-rose-700 dark:text-rose-300">
            {failure}
          </p>
        )}

        {canManage && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Creation form */}
            <div className="lg:col-span-5 rounded-2xl border border-slate-200/80 dark:border-white/10 bg-slate-50/60 dark:bg-slate-900/35 p-4 sm:p-5 space-y-4">
              <div>
                <label htmlFor="pr-season" className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1.5">Festival Season / Edition</label>
                <input id="pr-season" type="text" value={season} onChange={(e) => setSeason(e.target.value)} placeholder="e.g. 2026 Annual Edition" className={inp} />
              </div>

              <div>
                <label htmlFor="pr-title" className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1.5">Announcement Title</label>
                <input id="pr-title" type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Official Winners & Nominees List" className={inp} />
              </div>

              <div>
                <label htmlFor="pr-body" className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1.5">Description / Summary</label>
                <textarea id="pr-body" value={resultsBody} onChange={(e) => setResultsBody(e.target.value)} rows={4} placeholder="Write a congratulatory message..." className={inp} />
              </div>

              <div className="space-y-2.5">
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300">Cover Poster Presets</label>
                <div className="grid grid-cols-3 gap-2">
                  {DEFAULT_COVER_PRESETS.map((src, i) => (
                    <button
                      key={src}
                      type="button"
                      onClick={() => {
                        setCoverPreview(null);
                        setCoverFile(null);
                        setCoverUrl(src);
                      }}
                      className={`aspect-[16/10] overflow-hidden rounded-lg border-2 transition-all ${
                        !coverPreview && coverUrl === src ? "border-primary ring-1 ring-primary/40" : "border-slate-200 dark:border-slate-700"
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={src} alt={`Cover preset ${i + 1}`} className="h-full w-full object-cover" />
                    </button>
                  ))}
                </div>
                <div className="relative rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-4 text-center hover:border-primary/60 transition-colors">
                  <input type="file" accept="image/*" onChange={(e) => void handleCoverUpload(e)} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" />
                  <ImageIcon className="mx-auto mb-1.5 h-5 w-5 text-slate-400" />
                  <p className="text-[11px] font-bold text-slate-700 dark:text-slate-200">Upload custom poster image</p>
                  <ImageSpecHint spec={IMAGE_SPECS.social} className="mt-0.5 text-[10px] text-slate-400" />
                </div>
                {coverPreview && (
                  <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-3 py-2">
                    <span className="truncate text-xs text-slate-700 dark:text-slate-300">{coverFile?.name}</span>
                    <button type="button" onClick={() => { setCoverFile(null); setCoverPreview(null); }} className="inline-flex items-center gap-1 text-xs font-bold text-rose-500 hover:underline">
                      <X className="h-3.5 w-3.5" /> Remove
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Live Announcement Card Preview */}
            <div className="lg:col-span-7 flex flex-col justify-between rounded-2xl border border-slate-200/80 dark:border-white/10 bg-gradient-to-br from-slate-100/90 via-white/80 to-violet-50/70 dark:from-[#0b0d18] dark:via-[#0f1122] dark:to-[#19102d] p-5 sm:p-6">
              <div className="pb-3 border-b border-slate-200/70 dark:border-white/10 mb-5 flex items-center justify-between">
                <span className="text-[10px] font-black uppercase tracking-[0.2em] text-accent">Live Announcement Card</span>
                <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">Preview</span>
              </div>

              <div className="flex-1 flex items-center justify-center py-2">
                <div className="w-full max-w-md overflow-hidden rounded-2xl border border-white/15 bg-white dark:bg-slate-950 shadow-2xl">
                  <div className="relative aspect-[16/9] w-full bg-slate-900">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={coverPreview || coverUrl} className="h-full w-full object-cover opacity-85" alt="Results cover preview" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/20" />
                    <span className="absolute top-3 left-3 rounded-full bg-gradient-to-r from-[#5B45D6] to-[#9B42D8] px-3 py-1 text-[9.5px] font-black uppercase tracking-widest text-white shadow">
                      {season || "EDITION"}
                    </span>
                    <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full bg-black/55 px-2.5 py-1 text-[9.5px] font-bold text-amber-300 backdrop-blur-xs">
                      <Trophy className="h-3 w-3" /> Official Winners
                    </span>
                  </div>
                  <div className="p-5 space-y-2.5">
                    <h3 className="font-serif text-lg font-bold text-slate-900 dark:text-white leading-snug">
                      {title || "Untitled Announcement"}
                    </h3>
                    <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300 line-clamp-3">
                      {resultsBody || "No message body details entered."}
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200/70 dark:border-white/10 mt-5">
                <button
                  type="button"
                  onClick={() => void handlePublish()}
                  disabled={isPublishing || !title.trim()}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#5B45D6] to-[#9B42D8] px-6 py-2.5 text-xs font-extrabold text-white shadow-lg disabled:opacity-50"
                >
                  <Send className="h-4 w-4" />
                  {isPublishing ? "Publishing…" : "Publish Results Announcement"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* History section */}
      <div className="glass rounded-2xl p-4 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-serif text-xl font-bold text-slate-900 dark:text-white">Published Editions</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400">Manage visibility across past seasons and result lists.</p>
          </div>
          <div className="inline-flex rounded-xl border border-slate-200 dark:border-white/10 bg-slate-100/80 dark:bg-slate-900/60 p-1 text-xs font-bold">
            {(["All", "Published", "Draft"] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setStatusFilter(f)}
                className={`rounded-lg px-3 py-1 transition-colors ${statusFilter === f ? "bg-primary text-white" : "text-slate-600 dark:text-slate-300"}`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        {loading && <SkeletonList rows={3} />}
        {loadFailed && (
          <p role="alert" className="text-sm text-slate-700 dark:text-slate-200">
            Results could not be loaded.{" "}
            <button type="button" className="font-bold underline" onClick={() => { setLoading(true); setLoadFailed(false); setAttempt((v) => v + 1); }}>
              Try again
            </button>
          </p>
        )}
        {!loading && !loadFailed && filteredHistory.length === 0 && (
          <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center text-xs text-slate-500 dark:text-slate-400">
            No {statusFilter === "All" ? "" : `${statusFilter.toLowerCase()} `}results announcements yet.
          </div>
        )}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredHistory.map((res) => (
            <div key={res.id} className="rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/40 dark:bg-slate-900/35 p-4 flex gap-4 hover:border-primary/45 transition-colors">
              <div className="w-20 h-20 rounded-xl bg-slate-900 overflow-hidden shrink-0">
                {res.coverImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={res.coverImage} className="w-full h-full object-cover" alt="Cover poster" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-slate-500"><Trophy className="h-6 w-6" /></div>
                )}
              </div>
              <div className="flex-1 min-w-0 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-black text-accent uppercase tracking-wider truncate">{res.season}</span>
                    <span className="text-[10px] font-semibold text-slate-400 shrink-0">{res.publishDate}</span>
                  </div>
                  <h4 className="font-bold text-sm text-slate-900 dark:text-white truncate mt-0.5">{res.title}</h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">Selections: {res.selectionsCount} · Awards: {res.awardsCount}</p>
                </div>
                <div className="flex items-center justify-between border-t border-slate-200/70 dark:border-slate-800 pt-2 mt-2">
                  <span className={`text-[10px] font-extrabold px-2.5 py-0.5 rounded-full ${res.status === "Published" ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" : "bg-slate-400/15 text-slate-500 dark:text-slate-300"}`}>
                    {res.status}
                  </span>
                  {canManage && (
                    <button type="button" disabled={!!changing} onClick={() => void toggleUnpublish(res.id)} className="text-xs font-bold text-rose-600 dark:text-rose-400 hover:underline">
                      {changing === res.id ? "Saving…" : res.status === "Published" ? "Unpublish" : "Publish"}
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
