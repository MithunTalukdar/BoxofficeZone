"use client";

import { useState } from "react";
import { IMAGE_SPECS, checkImageFile } from "@/lib/image-upload";
import ImageSpecHint from "@/components/ImageSpecHint";

// Shared by AdminSponsorshipsPanel and AdminDashboardBannersPanel — both
// manage rows with an optional start/end scheduling window and (for some
// slot types) a custom image override, so the editor UI is identical.

export function scheduleStatus(row: { startAt: string | null; endAt: string | null }) {
  if (!row.startAt && !row.endAt) return { text: "Permanent", className: "text-[#1cac78]" };
  const now = new Date();
  const from = row.startAt ? new Date(row.startAt) : null;
  const until = row.endAt ? new Date(row.endAt) : null;
  if (from && now < from) return { text: `Scheduled from ${from.toLocaleDateString()}`, className: "text-amber-500" };
  if (until && now > until) return { text: `Expired ${until.toLocaleDateString()}`, className: "text-slate-400" };
  if (until) return { text: `Until ${until.toLocaleDateString()}`, className: "text-[#1cac78]" };
  return { text: "Permanent", className: "text-[#1cac78]" };
}

const DURATION_PRESETS = [
  { label: "3 days", days: 3 },
  { label: "7 days", days: 7 },
  { label: "14 days", days: 14 },
];

export function ScheduleEditor({
  row,
  busy,
  onSet,
  onClearSchedule,
}: {
  row: { startAt: string | null; endAt: string | null };
  busy: boolean;
  onSet: (startAt: string, endAt: string) => void;
  onClearSchedule: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const applyPreset = (days: number) => {
    const from = startDate ? new Date(startDate) : new Date();
    const until = new Date(from.getTime() + days * 24 * 60 * 60 * 1000);
    onSet(from.toISOString(), until.toISOString());
    setOpen(false);
  };

  const applyCustom = () => {
    if (!endDate) return;
    const from = startDate ? new Date(startDate) : new Date();
    onSet(from.toISOString(), new Date(endDate).toISOString());
    setOpen(false);
  };

  const status = scheduleStatus(row);
  const isPermanent = status.text === "Permanent";

  return (
    <div className="flex flex-col items-end gap-1.5 shrink-0 relative">
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={busy}
          onClick={() => setOpen((v) => !v)}
          className="text-[11px] font-bold px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-primary/40 hover:text-accent transition-all disabled:opacity-50"
        >
          Schedule
        </button>
        {!isPermanent && (
          <button
            type="button"
            disabled={busy}
            onClick={onClearSchedule}
            className="text-[11px] font-bold px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-primary/40 hover:text-accent transition-all disabled:opacity-50"
          >
            Make Permanent
          </button>
        )}
      </div>
      {open && (
        <div className="absolute top-full right-0 mt-1 p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg flex flex-col gap-2 w-64 z-20">
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wide mb-1">Start date</p>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 dark:text-white"
            />
          </div>
          <div className="flex gap-1.5">
            {DURATION_PRESETS.map((preset) => (
              <button
                key={preset.days}
                type="button"
                disabled={busy}
                onClick={() => applyPreset(preset.days)}
                className="flex-1 text-[10px] font-bold px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-primary/40 hover:text-accent transition-all disabled:opacity-50"
              >
                {preset.label}
              </button>
            ))}
          </div>
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wide mb-1">Or custom end date</p>
            <div className="flex gap-1.5">
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="flex-1 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 dark:text-white"
              />
              <button
                type="button"
                disabled={busy || !endDate}
                onClick={applyCustom}
                className="text-[11px] font-bold px-3 py-1.5 rounded-lg bg-primary text-white hover:bg-primary/90 transition-all disabled:opacity-40"
              >
                Apply
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Lets the admin override an entry's own default image with a custom link or
// upload (converted to webp server-side, same pipeline as the Brand Carousel).
export function ImageEditor({
  row,
  busy,
  onSet,
  onClear,
}: {
  row: { imageOverride: string | null };
  busy: boolean;
  onSet: (imageOverride: string) => void;
  onClear: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState("");
  const [converting, setConverting] = useState(false);
  const [error, setError] = useState("");

  const handleFile = (file: File | null) => {
    setError("");
    if (!file) return;
    const sizeError = checkImageFile(file, IMAGE_SPECS.logo);
    if (sizeError) {
      setError(sizeError);
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      setConverting(true);
      try {
        const res = await fetch("/api/v1/admin/brand-logos/convert-image", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ dataUrl: reader.result as string }),
        });
        const json = await res.json().catch(() => null);
        if (!res.ok) throw new Error(json?.error?.message ?? "Couldn't process that image.");
        onSet(json.data.dataUrl);
        setOpen(false);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Couldn't process that image.");
      } finally {
        setConverting(false);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="flex flex-col items-end gap-1.5 shrink-0 relative">
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={busy}
          onClick={() => setOpen((v) => !v)}
          className="text-[11px] font-bold px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-primary/40 hover:text-accent transition-all disabled:opacity-50"
        >
          Image
        </button>
        {row.imageOverride && (
          <button
            type="button"
            disabled={busy}
            onClick={onClear}
            className="text-[11px] font-bold px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-primary/40 hover:text-accent transition-all disabled:opacity-50"
          >
            Use Default
          </button>
        )}
      </div>
      {open && (
        <div className="absolute top-full right-0 mt-1 p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg flex flex-col gap-2 w-64 z-20">
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wide mb-1">Image URL</p>
            <div className="flex gap-1.5">
              <input
                type="text"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://..."
                className="flex-1 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 dark:text-white"
              />
              <button
                type="button"
                disabled={busy || !url.trim()}
                onClick={() => { onSet(url.trim()); setUrl(""); setOpen(false); }}
                className="text-[11px] font-bold px-3 py-1.5 rounded-lg bg-primary text-white hover:bg-primary/90 transition-all disabled:opacity-40"
              >
                Set
              </button>
            </div>
          </div>
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wide mb-1">Or upload</p>
            <input
              type="file"
              accept="image/png,image/jpeg,image/svg+xml"
              disabled={converting}
              onChange={(e) => handleFile(e.target.files?.[0] ?? null)}
              className="w-full text-[10px] text-slate-500 file:mr-2 file:px-2.5 file:py-1 file:rounded-lg file:border-0 file:bg-primary/10 file:text-accent file:text-[10px] file:font-bold"
            />
            <ImageSpecHint spec={IMAGE_SPECS.logo} className="text-[10px] text-slate-400 mt-1" />
            {converting && <p className="text-[10px] text-slate-400 mt-1">Converting…</p>}
            {error && <p className="text-[10px] text-red-500 mt-1">{error}</p>}
          </div>
        </div>
      )}
    </div>
  );
}
