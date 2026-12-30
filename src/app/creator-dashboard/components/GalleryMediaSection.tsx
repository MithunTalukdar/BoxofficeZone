"use client";

import { useState } from "react";
import { IMAGE_SPECS, filterImageFiles, imageSpecHint, type ImageSpec } from "@/lib/image-upload";

function GalleryMediaSection({
  title,
  fileAccept,
  fileHint,
  uploadLabel,
  linkPlaceholder,
  items,
  onAddLink,
  onAddFiles,
  onRemove,
  onReorder,
  isImage,
  imageSpec = IMAGE_SPECS.gallery,
  maxItems,
  featuredIndexes,
  featuredAuto,
  featuredLimit = 4,
  onToggleFeatured,
}: {
  title: string;
  fileAccept: string;
  /** Defaults to the image spec's hint when isImage. */
  fileHint?: string;
  uploadLabel: string;
  linkPlaceholder: string;
  items: string[];
  onAddLink: (url: string) => void;
  onAddFiles: (files: File[]) => void;
  onRemove: (idx: number) => void;
  onReorder: (from: number, to: number) => void;
  isImage: boolean;
  imageSpec?: ImageSpec;
  /** Upload cap for the whole list (e.g. 20 for a festival gallery). */
  maxItems?: number;
  /** Indexes shown up front on the public page. Pass with onToggleFeatured to let the organizer pick them. */
  featuredIndexes?: number[];
  /** True while nothing is hand-picked and the first few are featured by default. */
  featuredAuto?: boolean;
  featuredLimit?: number;
  onToggleFeatured?: (idx: number) => void;
}) {
  const [linkInput, setLinkInput] = useState('');
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [sizeError, setSizeError] = useState('');

  const remaining = maxItems ? Math.max(0, maxItems - items.length) : Infinity;
  const full = remaining === 0;
  const fullMessage = `Your gallery is full (${maxItems} images max). Remove one to add another.`;

  const handleAdd = () => {
    const url = linkInput.trim();
    if (!url) return;
    if (full) { setSizeError(fullMessage); return; }
    setSizeError('');
    onAddLink(url);
    setLinkInput('');
  };

  return (
    <div>
      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 pb-2 border-b border-slate-100 dark:border-slate-800">{title}</p>
      {maxItems && (
        <p className="text-[11px] text-slate-500 dark:text-slate-400 -mt-1 mb-3">
          <span className="font-bold">{items.length}/{maxItems}</span> images uploaded
          {onToggleFeatured && <> · Up to {featuredLimit} <span className="font-bold">featured</span> images show first on your festival page — the first {featuredLimit} by default, or pick your own with <span className="font-bold">Feature</span>.</>}
        </p>
      )}

      {/* Add via link */}
      <div className="flex gap-2 mb-3">
        <div className="relative flex-1">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" /></svg>
          <input
            type="url"
            value={linkInput}
            onChange={e => setLinkInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleAdd()}
            placeholder={linkPlaceholder}
            className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg pl-9 pr-4 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
          />
        </div>
        <button type="button" onClick={handleAdd} className="px-4 py-2.5 text-xs font-bold rounded-lg bg-primary/10 text-accent hover:bg-primary/20 border border-primary/20 transition-all shrink-0">Add Link</button>
      </div>

      {/* Items list */}
      {items.length > 0 && (
        <div className="space-y-2 mb-3">
          {items.map((src, idx) => (
            <div
              key={idx}
              draggable
              onDragStart={() => setDragIdx(idx)}
              onDragOver={e => e.preventDefault()}
              onDrop={() => {
                if (dragIdx !== null && dragIdx !== idx) { onReorder(dragIdx, idx); }
                setDragIdx(null);
              }}
              onDragEnd={() => setDragIdx(null)}
              className={`flex items-center gap-3 p-2.5 rounded-lg border bg-slate-50 dark:bg-slate-800/40 transition-all ${dragIdx === idx ? 'opacity-40 border-dashed border-primary' : 'border-slate-200 dark:border-slate-700'}`}
            >
              {/* Drag handle */}
              <div className="cursor-grab active:cursor-grabbing text-slate-300 dark:text-slate-600 hover:text-accent transition-colors shrink-0 select-none">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 8h16M4 16h16" /></svg>
              </div>

              {/* Thumbnail or icon */}
              {isImage ? (
                <img src={src} alt={`item ${idx + 1}`} className="w-10 h-10 rounded-md object-cover shrink-0 border border-slate-200 dark:border-slate-700" onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }} />
              ) : (
                <div className="w-10 h-10 rounded-md bg-amber-500/10 flex items-center justify-center shrink-0">
                  <svg className="w-5 h-5 text-amber-500" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" /></svg>
                </div>
              )}

              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 truncate">{src}</p>
                <p className="text-[10px] text-slate-400">Item {idx + 1}</p>
              </div>

              {onToggleFeatured && (() => {
                const isFeatured = !!featuredIndexes?.includes(idx);
                return (
                  <button
                    type="button"
                    onClick={() => onToggleFeatured(idx)}
                    title={isFeatured ? (featuredAuto ? 'Featured by default — click Feature on other images to choose your own' : 'Featured — click to remove') : 'Feature this image on your festival page'}
                    className={`shrink-0 px-2 py-0.5 rounded-md border text-[10px] font-bold transition-all ${isFeatured ? 'bg-primary text-white border-primary' : 'border-slate-200 dark:border-slate-700 text-slate-500 hover:border-primary/50 hover:text-accent'}`}
                  >
                    {isFeatured ? 'Featured' : 'Feature'}
                  </button>
                );
              })()}
              <button type="button" onClick={() => onRemove(idx)} className="p-1.5 text-slate-300 hover:text-[#e22635] hover:bg-[#e22635]/8 rounded-lg transition-all shrink-0">
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
          ))}
          <p className="text-[10px] text-slate-400 text-center mt-1">Drag items to reorder</p>
        </div>
      )}

      {/* Upload area */}
      <label className={`block ${full ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'}`}>
        <div className="border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-lg p-4 text-center hover:border-primary/50 hover:bg-primary/2 transition-all group">
          <svg className="w-6 h-6 text-slate-300 dark:text-slate-600 mx-auto mb-1 group-hover:text-accent/40 transition-colors" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
          <p className="text-xs font-bold text-slate-500">{uploadLabel}</p>
          <p className="text-[10px] text-slate-400 mt-0.5">{fileHint ?? (isImage ? imageSpecHint(imageSpec) : "")}</p>
        </div>
        <input
          type="file"
          accept={fileAccept}
          multiple
          className="hidden"
          disabled={full}
          onChange={e => {
            const files = Array.from(e.target.files || []);
            setSizeError('');
            let accepted = files;
            let error: string | null = null;
            if (isImage) {
              const r = filterImageFiles(files, imageSpec);
              accepted = r.ok;
              error = r.error;
            }
            if (accepted.length > remaining) {
              const msg = `Only ${remaining} more image${remaining === 1 ? '' : 's'} fit (${maxItems} max) — the rest were skipped.`;
              error = error ? `${error} ${msg}` : msg;
              accepted = accepted.slice(0, remaining);
            }
            if (error) setSizeError(error);
            if (accepted.length) onAddFiles(accepted);
            e.target.value = '';
          }}
        />
      </label>
      {sizeError && <p className="text-[11px] text-red-500 text-center mt-1.5">{sizeError}</p>}
    </div>
  );
}



export default GalleryMediaSection;
