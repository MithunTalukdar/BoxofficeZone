"use client";

import { useEffect, useRef, useState } from "react";
import { uploadToBunny, type BunnyUploadTicket } from "@/lib/uploadVideo";
import BuyStreamingPlanModal from "./BuyStreamingPlanModal";
import ConfirmModal from "./attendees/ConfirmModal";
import { SkeletonList } from "./Skeleton";
import { STREAMING_PLANS, formatStorage, type StreamingPlanRecord } from "./orgStreamingPlanShared";
import { postWithProgress } from "@/lib/uploadWithProgress";
import FestivalFlagToggle from "./FestivalFlagToggle";

const MAX_VIDEO_MB = 10 * 1024; // 10 GB per upload

type EventDateRow = { id: string; date: string | null; timingFrom: string | null; timingTo: string | null };

type PlaylistItemRow = {
  id: string;
  title: string;
  fileSizeMB: string;
  bunnyVideoId: string | null;
  uploadStatus: string;
  sortOrder: number;
  createdAt?: string;
  // Only present while still processing (see reconcileProcessingItems).
  encodeStage?: string;
  encodeProgress?: number;
};

// Past this a video is almost certainly not just waiting its turn.
const STALLED_AFTER_MS = 45 * 60 * 1000;

function processingLabel(v: PlaylistItemRow): string {
  const age = v.createdAt ? Date.now() - new Date(v.createdAt).getTime() : 0;
  if (age > STALLED_AFTER_MS) return "Taking much longer than usual — you can remove it and upload again";
  if (v.encodeStage === "encoding") return `Encoding… ${v.encodeProgress ?? 0}%`;
  if (v.encodeStage === "queued") return "Waiting in the video encoder's queue — this can take several minutes";
  return "Optimizing the video";
}

type ScheduleRow = {
  id: string;
  eventDateId: string;
  eventDate: EventDateRow;
  scheduledAt: string;
  status: "Scheduled" | "Sent" | string;
  sentAt: string | null;
};

type PlaylistRow = {
  id: string;
  title: string;
  items: PlaylistItemRow[];
  schedules: ScheduleRow[];
};

function formatEventDate(ed: EventDateRow) {
  if (!ed.date) return "No date set";
  const d = new Date(ed.date);
  const dateLabel = d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  return ed.timingFrom ? `${dateLabel} · ${ed.timingFrom}${ed.timingTo ? ` – ${ed.timingTo}` : ""}` : dateLabel;
}

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });
}

const STATUS_STYLES: Record<string, string> = {
  Scheduled: "bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/20",
  Sent: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/20",
};

export default function OrgOnlineScreeningPanel({ teamAccess }: { teamAccess?: "manage" | "view" | "none" }) {
  const canManage = !teamAccess || teamAccess === "manage";
  const [streamingPlan, setStreamingPlan] = useState<StreamingPlanRecord | null>(null);
  const [planLoaded, setPlanLoaded] = useState(false);
  const [buyPlanOpen, setBuyPlanOpen] = useState(false);

  const [festival, setFestival] = useState<{ id: string; slug: string; name: string; eventMode: string } | null>(null);
  const [eventDates, setEventDates] = useState<EventDateRow[]>([]);
  const [playlists, setPlaylists] = useState<PlaylistRow[]>([]);
  const [videoConfigured, setVideoConfigured] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [usedMB, setUsedMB] = useState(0);

  // New playlist form
  const [newPlaylistTitle, setNewPlaylistTitle] = useState("");
  const [newPlaylistDateIds, setNewPlaylistDateIds] = useState<string[]>([]);
  const [creatingPlaylist, setCreatingPlaylist] = useState(false);
  const [createError, setCreateError] = useState("");

  // Per-playlist upload form state, keyed by playlist id
  const [uploadTitle, setUploadTitle] = useState<Record<string, string>>({});
  const [uploadFile, setUploadFile] = useState<Record<string, File | null>>({});
  const [uploadError, setUploadError] = useState<Record<string, string>>({});
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Drag-and-drop reordering, tracked per playlist
  const [dragItem, setDragItem] = useState<{ playlistId: string; itemId: string } | null>(null);
  const [dragOverItemId, setDragOverItemId] = useState<string | null>(null);
  const reorderTimer = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  // Custom confirmation dialog for deleting a playlist or a single video
  const [confirmTarget, setConfirmTarget] = useState<{ type: "playlist"; id: string } | { type: "item"; playlistId: string; itemId: string } | null>(null);

  useEffect(() => {
    fetch("/api/v1/organizer/streaming-plan")
      .then((r) => r.json())
      .then((json) => setStreamingPlan(json?.data ?? null))
      .catch(() => setStreamingPlan(null))
      .finally(() => setPlanLoaded(true));
  }, []);

  // `silent` skips the loading-skeleton flash — used by the background poll
  // that checks whether "processing" videos have finished optimizing on
  // Bunny, since re-showing a skeleton every few seconds would be jarring.
  const loadData = (silent = false) => {
    if (!silent) { setLoading(true); setLoadError(""); }
    return fetch("/api/v1/organizer/online-screening")
      .then(async (r) => {
        const json = await r.json().catch(() => null);
        if (!r.ok) throw new Error(json?.error?.message ?? "Couldn't load online screening playlists.");
        setFestival(json?.data?.festival ?? null);
        setEventDates(json?.data?.eventDates ?? []);
        setPlaylists(json?.data?.playlists ?? []);
        setVideoConfigured(!!json?.data?.videoConfigured);
        setUsedMB(Number(json?.data?.screeningStorageUsedMB ?? 0));
      })
      .catch((err) => {
        if (!silent) {
          setFestival(null);
          setEventDates([]);
          setPlaylists([]);
          setLoadError(err instanceof Error && err.message ? err.message : "Couldn't load online screening playlists. Please try again.");
        }
      })
      .finally(() => { if (!silent) setLoading(false); });
  };

  useEffect(() => {
    if (!streamingPlan) return;
    const t = setTimeout(() => loadData(), 0);
    return () => clearTimeout(t);
  }, [streamingPlan]);

  // While any video is still encoding on Bunny, poll in the background
  // so its "Optimizing…" badge clears on its own once it's ready — the GET
  // endpoint re-checks Bunny's live status for every "processing" item.
  const hasProcessingItem = playlists.some((p) => p.items.some((v) => v.uploadStatus === "processing"));
  useEffect(() => {
    if (!hasProcessingItem) return;
    const t = setInterval(() => loadData(true), 5000);
    return () => clearInterval(t);
  }, [hasProcessingItem]);

  if (!planLoaded) return null;

  if (!streamingPlan) {
    return (
      <div className="space-y-6">
        <div className="glass rounded-lg p-10 text-center">
          <div className="w-14 h-14 rounded-full bg-primary/10 text-accent flex items-center justify-center mx-auto mb-4">
            <svg className="w-7 h-7" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h2 className="font-serif text-xl font-bold text-slate-900 dark:text-white mb-2">Manage Online Screening</h2>
          <p className="text-sm text-slate-400 max-w-md mx-auto mb-6">
            Uploading and scheduling screening playlists on the BoxOfficeZone built-in player requires an active streaming plan. Purchase a plan to unlock uploads.
          </p>
          {teamAccess ? <p className="text-sm text-slate-600 dark:text-slate-300">Ask the organizer to set up a streaming plan.</p> : <button onClick={() => setBuyPlanOpen(true)} className="btn-red text-sm px-6 py-2.5 font-black">
            Buy a Streaming Plan
          </button>}
        </div>

        <BuyStreamingPlanModal
          open={buyPlanOpen}
          onClose={() => setBuyPlanOpen(false)}
          onPurchased={(record) => { setStreamingPlan(record); setBuyPlanOpen(false); }}
          activePlanId={null}
        />
      </div>
    );
  }

  // streamingPlan.planId can be "custom" for an admin-granted plan, which has no entry
  // in STREAMING_PLANS — fall back to the DB record's own storageGB in that case.
  const plan = STREAMING_PLANS[streamingPlan.planId as keyof typeof STREAMING_PLANS] ?? {
    name: "Custom",
    storageGB: streamingPlan.storageGB,
  };
  const usedGB = usedMB / 1024;
  const usagePct = Math.min(100, Math.round((usedGB / plan.storageGB) * 100));
  const remainingMB = Math.max(0, plan.storageGB * 1024 - usedMB);

  if (!loading && loadError) {
    return (
      <div className="space-y-6">
        <div role="alert" className="glass rounded-lg p-10 text-center space-y-3 border border-red-200 dark:border-red-900/40">
          <h2 className="font-serif text-xl font-bold text-slate-900 dark:text-white">Manage Online Screening</h2>
          <p className="text-sm text-red-700 dark:text-red-300 max-w-md mx-auto">{loadError}</p>
          <button type="button" onClick={() => loadData()} className="btn-ghost text-xs px-4 py-2">Retry</button>
        </div>
      </div>
    );
  }

  if (!loading && !festival) {
    return (
      <div className="space-y-6">
        <div className="glass rounded-lg p-10 text-center">
          <h2 className="font-serif text-xl font-bold text-slate-900 dark:text-white mb-2">Manage Online Screening</h2>
          <p className="text-sm text-slate-400 max-w-md mx-auto">
            This feature is only available for festivals with their Event Mode set to <span className="font-bold">Online</span>. Update your festival in Manage Festival to unlock screening uploads.
          </p>
        </div>
      </div>
    );
  }

  const toggleNewPlaylistDate = (id: string) => {
    setNewPlaylistDateIds((prev) => (prev.includes(id) ? prev.filter((d) => d !== id) : [...prev, id]));
  };

  const handleCreatePlaylist = async () => {
    if (!newPlaylistTitle.trim() || newPlaylistDateIds.length === 0) return;
    setCreatingPlaylist(true);
    setCreateError("");
    try {
      const res = await fetch("/api/v1/organizer/online-screening/playlists", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: newPlaylistTitle.trim(), eventDateIds: newPlaylistDateIds }),
      });
      const json = await res.json().catch(() => null);
      if (res.ok) {
        setNewPlaylistTitle("");
        setNewPlaylistDateIds([]);
        loadData();
      } else {
        setCreateError(json?.error?.message ?? "Something went wrong. Please try again.");
      }
    } catch {
      setCreateError("Something went wrong. Please try again.");
    } finally {
      setCreatingPlaylist(false);
    }
  };

  const deletePlaylist = async (id: string) => {
    const prevPlaylists = playlists;
    setActionError("");
    setPlaylists((prev) => prev.filter((p) => p.id !== id));
    try {
      const res = await fetch(`/api/v1/organizer/online-screening/playlists/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        setPlaylists(prevPlaylists);
        setActionError(json?.error?.message ?? "Couldn't delete that playlist. Please try again.");
      }
    } catch {
      setPlaylists(prevPlaylists);
      setActionError("Couldn't reach the server to delete that playlist. Please try again.");
    }
  };

  const confirmDelete = () => {
    if (!confirmTarget) return;
    if (confirmTarget.type === "playlist") deletePlaylist(confirmTarget.id);
    else removeItem(confirmTarget.playlistId, confirmTarget.itemId);
    setConfirmTarget(null);
  };

  const handleFileSelect = (playlistId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    setUploadError((prev) => ({ ...prev, [playlistId]: "" }));
    if (!f) return;
    if (!f.type.startsWith("video/")) {
      setUploadError((prev) => ({ ...prev, [playlistId]: "Only video files are allowed." }));
      return;
    }
    const sizeMB = f.size / (1024 * 1024);
    if (sizeMB > MAX_VIDEO_MB) {
      setUploadError((prev) => ({ ...prev, [playlistId]: `Video exceeds the ${formatStorage(MAX_VIDEO_MB / 1024)} upload limit.` }));
      return;
    }
    if (sizeMB > remainingMB) {
      setUploadError((prev) => ({ ...prev, [playlistId]: `Not enough storage left on your ${plan.name} plan (${formatStorage(Math.round((remainingMB / 1024) * 10) / 10)} remaining).` }));
      return;
    }
    setUploadFile((prev) => ({ ...prev, [playlistId]: f }));
  };

  const handleUpload = async (playlistId: string) => {
    const title = (uploadTitle[playlistId] ?? "").trim();
    const file = uploadFile[playlistId];
    if (!title || !file || !videoConfigured) return;
    setUploadingId(playlistId);
    setUploadProgress(0);
    setUploadError((prev) => ({ ...prev, [playlistId]: "" }));
    try {
      const { ok, json } = await postWithProgress(
        `/api/v1/organizer/online-screening/playlists/${playlistId}/videos`,
        { title, sizeBytes: file.size },
        () => {},
      );
      const parsed = json as { data?: { item: { id: string }; ticket: BunnyUploadTicket }; error?: { message?: string } } | null;
      if (!ok || !parsed?.data) {
        setUploadError((prev) => ({ ...prev, [playlistId]: parsed?.error?.message ?? "Something went wrong. Please try again." }));
        return;
      }
      const { item, ticket } = parsed.data;
      try {
        await uploadToBunny(file, ticket, setUploadProgress);
      } catch (err) {
        await fetch(`/api/v1/organizer/online-screening/playlists/${playlistId}/videos?itemId=${item.id}`, { method: "DELETE" }).catch(() => {});
        throw err;
      }
      setUploadTitle((prev) => ({ ...prev, [playlistId]: "" }));
      setUploadFile((prev) => ({ ...prev, [playlistId]: null }));
      loadData();
    } catch {
      setUploadError((prev) => ({ ...prev, [playlistId]: "Something went wrong. Please try again." }));
    } finally {
      setUploadingId(null);
      setUploadProgress(0);
    }
  };

  const removeItem = async (playlistId: string, itemId: string) => {
    const prevPlaylists = playlists;
    setActionError("");
    setPlaylists((prev) => prev.map((p) => (p.id === playlistId ? { ...p, items: p.items.filter((v) => v.id !== itemId) } : p)));
    try {
      const res = await fetch(`/api/v1/organizer/online-screening/playlists/${playlistId}/videos?itemId=${itemId}`, { method: "DELETE" });
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        setPlaylists(prevPlaylists);
        setActionError(json?.error?.message ?? "Couldn't remove that video. Please try again.");
      }
    } catch {
      setPlaylists(prevPlaylists);
      setActionError("Couldn't reach the server to remove that video. Please try again.");
    }
  };

  const persistOrder = (playlistId: string, itemIds: string[]) => {
    // Debounced so a fast drag doesn't fire a request per intermediate
    // hover — only the final drop order for this playlist gets sent.
    clearTimeout(reorderTimer.current[playlistId]);
    reorderTimer.current[playlistId] = setTimeout(async () => {
      try {
        const res = await fetch(`/api/v1/organizer/online-screening/playlists/${playlistId}/videos`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ itemIds }),
        });
        if (!res.ok) {
          const json = await res.json().catch(() => null);
          setActionError(json?.error?.message ?? "Couldn't save the new video order.");
          loadData(true);
        }
      } catch {
        setActionError("Couldn't reach the server to save the new video order.");
        loadData(true);
      }
    }, 400);
  };

  const handleDragStart = (playlistId: string, itemId: string) => {
    setDragItem({ playlistId, itemId });
  };

  const handleDragOverItem = (playlistId: string, overItemId: string) => {
    if (!dragItem || dragItem.playlistId !== playlistId || dragItem.itemId === overItemId) return;
    setDragOverItemId(overItemId);
    setPlaylists((prev) =>
      prev.map((p) => {
        if (p.id !== playlistId) return p;
        const fromIdx = p.items.findIndex((v) => v.id === dragItem.itemId);
        const toIdx = p.items.findIndex((v) => v.id === overItemId);
        if (fromIdx === -1 || toIdx === -1) return p;
        const reordered = [...p.items];
        const [moved] = reordered.splice(fromIdx, 1);
        reordered.splice(toIdx, 0, moved);
        return { ...p, items: reordered };
      }),
    );
  };

  const handleDragEnd = (playlistId: string) => {
    setDragItem(null);
    setDragOverItemId(null);
    const playlist = playlists.find((p) => p.id === playlistId);
    if (playlist) persistOrder(playlistId, playlist.items.map((v) => v.id));
  };

  const playlistLink = (playlistId: string) =>
    festival ? `${window.location.origin}/festivals/${festival.slug}/watch/playlist/${playlistId}` : "";

  const copyLink = async (playlistId: string) => {
    const link = playlistLink(playlistId);
    if (!link) return;
    setActionError("");
    try {
      await navigator.clipboard.writeText(link);
      setCopiedId(playlistId);
      setTimeout(() => setCopiedId((prev) => (prev === playlistId ? null : prev)), 1800);
    } catch {
      setActionError("Couldn't copy the link. Please copy it manually from your browser.");
    }
  };

  const allSchedules = playlists.flatMap((p) => p.schedules);
  const counts = {
    scheduled: allSchedules.filter((s) => s.status === "Scheduled").length,
    sent: allSchedules.filter((s) => s.status === "Sent").length,
  };

  return (
    <div className="space-y-6">
      <div className="glass rounded-lg p-6">
        <div className="flex items-start justify-between gap-4 flex-wrap mb-1">
          <div>
            <h2 className="font-serif text-xl font-bold text-slate-900 dark:text-white mb-1">Manage Online Screening</h2>
            <p className="text-sm text-slate-400">
              Create a screening playlist, assign it to one or more online event windows, upload multiple videos into it, and drag to arrange their play order — attendees get one link that autoplays through every video in sequence without the URL ever changing.
            </p>
          </div>
          <span className="shrink-0 text-[10px] font-black px-2.5 py-1 rounded-full bg-[#1cac78]/10 text-[#1cac78]">
            {plan.name} Plan Active
          </span>
        </div>

        {actionError && (
          <div role="alert" className="mt-4 flex items-center justify-between gap-2 text-xs text-red-700 dark:text-red-300 bg-red-50/70 dark:bg-red-950/30 border border-red-200 dark:border-red-900/40 rounded-lg px-3.5 py-2.5">
            <span>{actionError}</span>
            <button type="button" onClick={() => setActionError("")} className="font-bold hover:underline shrink-0">Dismiss</button>
          </div>
        )}

        {!videoConfigured && (
          <div className="mt-4 flex items-start gap-2.5 text-xs text-amber-600 dark:text-amber-400 bg-amber-500/5 border border-amber-500/20 rounded-lg px-3.5 py-3">
            <svg className="w-4 h-4 shrink-0 mt-0.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m0 3.75h.008v.008H12v-.008zM21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            <span>Video hosting isn&apos;t connected yet — uploads are disabled until the platform&apos;s Bunny Stream keys are configured.</span>
          </div>
        )}

        {/* Upload storage quota */}
        <div className="mt-5 mb-6 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between mb-2 flex-wrap gap-1">
            <p className="text-xs font-bold text-slate-700 dark:text-slate-300">Upload Storage</p>
            <p className="text-xs text-slate-400">{formatStorage(Math.round(usedGB * 10) / 10)} of {formatStorage(plan.storageGB)} used</p>
          </div>
          <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all ${usagePct >= 90 ? "bg-red-500" : usagePct >= 70 ? "bg-amber-500" : "bg-primary"}`}
              style={{ width: `${usagePct}%` }}
            />
          </div>
          <p className="text-[10px] text-slate-400 mt-1.5">
            {usagePct}% of your {plan.name} plan&apos;s storage in use · {formatStorage(MAX_VIDEO_MB / 1024)} max per upload.
          </p>
        </div>

        <div className="mb-6">
          <FestivalFlagToggle flag="requireScreenerLink" label="Require Screener Link" description="Make screener link mandatory for all submissions" />
        </div>

        {/* New playlist form */}
        {canManage && <div className="mb-6 p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
          <p className="text-xs font-bold text-slate-700 dark:text-slate-300">Create a Screening Playlist</p>

          {eventDates.length === 0 ? (
            <p className="text-xs text-amber-600 dark:text-amber-400 bg-amber-500/5 border border-amber-500/20 rounded-lg px-3.5 py-3">
              Add online event window dates in Manage Festival before creating a screening playlist.
            </p>
          ) : (
            <>
              <input
                type="text"
                value={newPlaylistTitle}
                onChange={(e) => setNewPlaylistTitle(e.target.value)}
                placeholder="Playlist name (e.g. Opening Night Shorts Block)"
                className="w-full px-3.5 py-2.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
              />

              <div>
                <p className="text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1.5">Assign to online event window(s) — select one or more</p>
                <div className="flex flex-wrap gap-2">
                  {eventDates.map((ed) => {
                    const active = newPlaylistDateIds.includes(ed.id);
                    return (
                      <button
                        key={ed.id}
                        type="button"
                        onClick={() => toggleNewPlaylistDate(ed.id)}
                        className={`px-3 py-1.5 rounded-lg border text-[11px] font-bold transition-all ${
                          active ? "border-primary bg-primary/10 text-accent" : "border-slate-200 dark:border-slate-700 text-slate-500"
                        }`}
                      >
                        {formatEventDate(ed)}
                      </button>
                    );
                  })}
                </div>
              </div>

              {createError && <p className="text-[11px] text-red-500">{createError}</p>}

              <button
                onClick={handleCreatePlaylist}
                disabled={!newPlaylistTitle.trim() || newPlaylistDateIds.length === 0 || creatingPlaylist}
                className="w-full sm:w-auto btn-red text-xs px-5 py-2.5 font-black disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {creatingPlaylist ? "Creating…" : "Create Playlist"}
              </button>
            </>
          )}
        </div>}

        <div className="grid grid-cols-2 gap-4 mb-6">
          {[
            { label: "Scheduled", value: counts.scheduled },
            { label: "Sent", value: counts.sent },
          ].map((s) => (
            <div key={s.label} className="border border-slate-200 dark:border-slate-800 rounded-xl p-4 text-center">
              <span className="text-2xl font-black text-accent">{s.value}</span>
              <p className="text-xs font-bold text-slate-700 dark:text-slate-350 mt-1">{s.label}</p>
            </div>
          ))}
        </div>

        {loading ? (
          <SkeletonList rows={3} />
        ) : (
          <div className="space-y-4">
            {playlists.map((p) => (
              <div key={p.id} className="p-4 rounded-xl border border-slate-100 dark:border-slate-800/60">
                <div className="flex flex-col sm:flex-row sm:items-start gap-3 mb-3">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-slate-800 dark:text-slate-200">{p.title}</p>
                    <p className="text-[11px] text-slate-400 mt-1 flex items-center gap-1.5 flex-wrap">
                      <span className="truncate">{playlistLink(p.id) || "Playlist watch link"}</span>
                      <button onClick={() => copyLink(p.id)} className="text-accent hover:underline font-bold shrink-0">
                        {copiedId === p.id ? "Copied!" : "Copy Link"}
                      </button>
                    </p>
                  </div>
                  {canManage && <button onClick={() => setConfirmTarget({ type: "playlist", id: p.id })} className="btn-ghost text-[11px] px-3 py-1.5 border shrink-0">
                    Delete Playlist
                  </button>}
                </div>

                {/* Assigned event windows */}
                <div className="space-y-1.5 mb-3">
                  {p.schedules.map((s) => (
                    <div key={s.id} className="flex items-center justify-between gap-3 text-[11px] pl-1">
                      <span className="text-slate-500 dark:text-slate-400">
                        {formatEventDate(s.eventDate)} — {s.status === "Sent" ? `link sent ${s.sentAt ? formatDateTime(s.sentAt) : ""}` : `link auto-sends ${formatDateTime(s.scheduledAt)}`}
                      </span>
                      <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold border shrink-0 ${STATUS_STYLES[s.status] ?? STATUS_STYLES.Scheduled}`}>{s.status}</span>
                    </div>
                  ))}
                </div>

                {/* Ordered videos — drag to rearrange play sequence */}
                <div className="space-y-1.5 mb-3">
                  {p.items.map((v, idx) => (
                    <div
                      key={v.id}
                      draggable={canManage}
                      onDragStart={() => handleDragStart(p.id, v.id)}
                      onDragOver={(e) => { e.preventDefault(); if (canManage) handleDragOverItem(p.id, v.id); }}
                      onDrop={(e) => e.preventDefault()}
                      onDragEnd={() => handleDragEnd(p.id)}
                      className={`flex items-center gap-2.5 p-2.5 rounded-lg border bg-slate-50/50 dark:bg-slate-900/30 transition-colors cursor-grab active:cursor-grabbing ${
                        dragOverItemId === v.id ? "border-primary/60 bg-primary/5" : "border-slate-100 dark:border-slate-800/60"
                      } ${dragItem?.itemId === v.id ? "opacity-50" : ""}`}
                    >
                      <svg className="w-3.5 h-3.5 text-slate-300 dark:text-slate-600 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M8 6h.01M8 12h.01M8 18h.01M16 6h.01M16 12h.01M16 18h.01" />
                      </svg>
                      <span className="text-[10px] font-black text-slate-400 w-5 text-center shrink-0">{idx + 1}</span>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold text-slate-700 dark:text-slate-300 truncate">{v.title}</p>
                        {v.uploadStatus === "processing" ? (
                          <p className="text-[10px] font-bold text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
                            <svg className="w-3 h-3 animate-spin shrink-0" fill="none" viewBox="0 0 24 24">
                              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                            </svg>
                            {processingLabel(v)}
                          </p>
                        ) : v.uploadStatus === "failed" ? (
                          <p className="text-[10px] font-bold text-[#e22635]">Couldn&apos;t process this video — remove it and try again</p>
                        ) : (
                          <p className="text-[10px] text-slate-400">{Number(v.fileSizeMB).toFixed(1)} MB</p>
                        )}
                      </div>
                      {canManage && <button
                        type="button"
                        onClick={() => setConfirmTarget({ type: "item", playlistId: p.id, itemId: v.id })}
                        className="w-6 h-6 rounded-md border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-[#e22635] hover:border-[#e22635]/40 flex items-center justify-center shrink-0"
                        title="Remove from playlist"
                      >
                        <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                      </button>}
                    </div>
                  ))}
                  {p.items.length === 0 && (
                    <p className="text-[11px] text-slate-400 py-2">No videos in this playlist yet — upload the first one below.</p>
                  )}
                </div>

                {/* Upload into this playlist */}
                {canManage && <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                  <input
                    type="text"
                    value={uploadTitle[p.id] ?? ""}
                    onChange={(e) => setUploadTitle((prev) => ({ ...prev, [p.id]: e.target.value }))}
                    placeholder="Video name"
                    className="w-full px-3.5 py-2.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                  <label className={`flex flex-col items-center justify-center gap-1.5 border-2 border-dashed rounded-lg py-4 transition-colors ${videoConfigured ? "border-slate-200 dark:border-slate-700 cursor-pointer hover:border-slate-300 dark:hover:border-slate-600" : "border-slate-100 dark:border-slate-800 opacity-60 cursor-not-allowed"}`}>
                    <svg className="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    <span className="text-[11px] text-slate-400">{uploadFile[p.id] ? `${uploadFile[p.id]!.name} · ${(uploadFile[p.id]!.size / (1024 * 1024)).toFixed(1)} MB` : "Click to add a video to this playlist"}</span>
                    <input type="file" accept="video/*" className="hidden" disabled={!videoConfigured} onChange={(e) => handleFileSelect(p.id, e)} />
                  </label>

                  {uploadError[p.id] && <p className="text-[11px] text-red-500">{uploadError[p.id]}</p>}

                  {uploadingId === p.id && (
                    <div className="space-y-1">
                      <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-primary to-[#1cac78] transition-all"
                          style={{ width: `${uploadProgress}%` }}
                        />
                      </div>
                      <p className="text-[10px] font-bold text-slate-400">
                        {uploadProgress < 100 ? `Uploading… ${uploadProgress}%` : "Processing…"}
                      </p>
                    </div>
                  )}

                  <button
                    onClick={() => handleUpload(p.id)}
                    disabled={!(uploadTitle[p.id] ?? "").trim() || !uploadFile[p.id] || uploadingId === p.id || !videoConfigured}
                    className="w-full sm:w-auto btn-red text-xs px-5 py-2.5 font-black disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {uploadingId === p.id ? "Uploading video…" : "Add to Playlist"}
                  </button>
                </div>}
              </div>
            ))}

            {playlists.length === 0 && (
              <div className="text-center py-12 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
                <p className="text-xs text-slate-400">No screening playlists yet.</p>
              </div>
            )}
          </div>
        )}
      </div>

      <ConfirmModal
        open={!!confirmTarget}
        title={confirmTarget?.type === "playlist" ? "Delete this playlist?" : "Remove this video?"}
        message={
          confirmTarget?.type === "playlist"
            ? `This deletes "${playlists.find((p) => p.id === confirmTarget.id)?.title ?? "this playlist"}", every video in it, and its attendee link. This can't be undone.`
            : confirmTarget?.type === "item"
              ? `This removes "${playlists.find((p) => p.id === confirmTarget.playlistId)?.items.find((v) => v.id === confirmTarget.itemId)?.title ?? "this video"}" from the playlist. This can't be undone.`
              : ""
        }
        confirmLabel={confirmTarget?.type === "playlist" ? "Delete Playlist" : "Remove Video"}
        destructive
        onConfirm={confirmDelete}
        onCancel={() => setConfirmTarget(null)}
      />
    </div>
  );
}
