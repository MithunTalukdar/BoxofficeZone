"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { projectMediaLink, projectImageId } from "@/lib/project-media-link";
import { ProjectMediaPreview, ProjectMediaHelp } from "@/components/ProjectMediaPreview";
import { isBunnyUrl } from "@/lib/bunny-shared";

/* ── Icons ── */
function IconUpload() {
  return (
    <svg className="w-6 h-6 text-slate-300 dark:text-slate-600 mx-auto mb-1.5" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
    </svg>
  );
}
function IconSpinner({ className = "w-3 h-3" }: { className?: string }) {
  return (
    <svg className={`${className} animate-spin`} fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" />
      <path className="opacity-75" d="M4 12a8 8 0 018-8" />
    </svg>
  );
}
function IconPlay() {
  return (
    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg>
  );
}
function IconFilm() {
  return (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24">
      <rect x="2.5" y="5" width="19" height="14" rx="2" />
      <path strokeLinecap="round" d="M7 5v14M17 5v14M2.5 9.5h4.5M2.5 14.5h4.5M17 9.5h4.5M17 14.5h4.5" />
    </svg>
  );
}

export default function VideoUploadField({
  label,
  description,
  urlPlaceholder,
  value,
  onValueChange,
  uploading,
  uploadProgress,
  processing,
  error,
  onFileSelect,
  onRemove,
  accept,
  fileHint,
  isUploadedUrl,
  disabled = false,
}: {
  label: string;
  description: string;
  urlPlaceholder: string;
  value: string;
  onValueChange: (v: string) => void;
  uploading: boolean;
  uploadProgress: number;
  processing: boolean;
  error: string;
  onFileSelect: (file: File) => void;
  onRemove: () => void;
  accept: string;
  fileHint: string;
  isUploadedUrl: (url: string) => boolean;
  disabled?: boolean;
}) {
  const [previewOpen, setPreviewOpen] = useState(false);
  // While the URL text field is focused, keep showing the input even once it
  // has a non-empty value — otherwise the very first keystroke flips this to
  // the "Linked" preview card, hiding the input and swallowing every
  // keystroke after that.
  const [isEditingUrl, setIsEditingUrl] = useState(false);
  const busy = uploading || processing;
  const media = projectMediaLink(value);
  const uploadedImage = !!projectImageId(value) || isUploadedUrl(value) && /^\/uploads\/[\w/-]+\.(png|jpe?g|webp|gif|avif)$/i.test(value);
  const invalid = !!value.trim() && !busy && !isEditingUrl && !media && !uploadedImage;
  const hasValue = !busy && !isEditingUrl && !!(media || uploadedImage);
  // Our own uploads only play with a signed URL, fetched when previewing.
  const isBunny = hasValue && isBunnyUrl(value);
  const [signedEmbed, setSignedEmbed] = useState<{ link: string; url: string } | null>(null);
  useEffect(() => {
    if (!previewOpen || !isBunny) return;
    let cancelled = false;
    fetch(`/api/v1/creator/video-upload?link=${encodeURIComponent(value)}`)
      .then((res) => res.json())
      .then((json) => {
        if (!cancelled) setSignedEmbed({ link: value, url: isBunnyUrl(json?.data?.embedUrl) ? json.data.embedUrl : "" });
      })
      .catch(() => { if (!cancelled) setSignedEmbed({ link: value, url: "" }); });
    return () => {
      cancelled = true;
    };
  }, [previewOpen, isBunny, value]);
  const src = isBunny ? (signedEmbed?.link === value ? signedEmbed.url : null) : media?.href;
  const closePreview = () => { setPreviewOpen(false); setSignedEmbed(null); };

  return (
    <div>
      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3 pb-2 border-b border-slate-100 dark:border-slate-800">{label}</p>
      <p className="text-xs text-slate-600 dark:text-slate-300 mb-3">{description}</p>
      <ProjectMediaHelp />
      <div className="space-y-3">
        {hasValue ? (
          /* ── Uploaded media card ── */
          <div className="rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden bg-slate-950">
            {uploadedImage ? (
              <Image unoptimized width={1280} height={720} src={value} alt={label} className="w-full aspect-video object-cover" />
            ) : previewOpen ? (
              <div className="relative w-full aspect-video flex items-center justify-center">
                {src ? <ProjectMediaPreview autoPlay link={src} title={label} />
                  : src === null ? <span role="status" className="text-sm text-white">Preparing preview…</span>
                  : <p role="alert" className="p-3 text-sm text-white">Preview unavailable. Close and reopen to try again.</p>}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setPreviewOpen(true)}
                className="relative w-full aspect-video flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-slate-800 to-slate-950 group"
              >
                <div className="w-11 h-11 rounded-full bg-white/10 group-hover:bg-white/20 flex items-center justify-center text-white transition-colors">
                  {media?.kind === "external" ? <IconFilm /> : <IconPlay />}
                </div>
                <span className="text-[11px] font-bold text-white/80">{media?.kind === "external" ? "View link options" : "Click to preview"}</span>
              </button>
            )}
            <div className="flex items-center justify-between gap-2 px-3 py-2 bg-white dark:bg-slate-900">
              <span className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                {isUploadedUrl(value) ? "Uploaded" : "Linked"}
              </span>
              <div className="flex items-center gap-3">
                {previewOpen && <button type="button" onClick={closePreview} className="text-[11px] font-bold text-slate-400 hover:text-slate-600 dark:hover:text-slate-300">Close preview</button>}
                {!disabled && (
                  <button
                    type="button"
                    onClick={() => { closePreview(); if (isUploadedUrl(value)) onRemove(); else onValueChange(""); }}
                    className="text-[11px] font-bold text-red-500 hover:underline"
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>
          </div>
        ) : (
          <>
            <div className="relative">
              <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" /></svg>
              <input
                type="url"
                aria-label={label + " link"}
                aria-invalid={invalid}
                placeholder={urlPlaceholder}
                value={value}
                disabled={busy || disabled}
                onChange={(e) => onValueChange(e.target.value)}
                onFocus={() => setIsEditingUrl(true)}
                onBlur={() => { onValueChange(value.trim()); setIsEditingUrl(false); }}
                className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg pl-9 pr-4 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all disabled:opacity-60"
              />
            </div>
            {invalid && <p role="alert" className="text-xs text-red-700 dark:text-red-300">Enter a full HTTP or HTTPS link without HTML or account credentials.</p>}
            <div className="flex items-center gap-2">
              <div className="flex-1 h-px bg-slate-200 dark:bg-slate-700" />
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">or upload a file</span>
              <div className="flex-1 h-px bg-slate-200 dark:bg-slate-700" />
            </div>
            <label className={`block ${disabled ? "cursor-not-allowed opacity-60" : busy ? "cursor-wait" : "cursor-pointer"}`}>
              <div className="border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-lg p-5 text-center hover:border-primary/50 hover:bg-primary/2 transition-all">
                <IconUpload />
                <p className="text-xs font-bold text-slate-500">
                  {uploading ? `Uploading… ${uploadProgress}%` : processing ? "Processing…" : "Upload File"}
                  {!busy && <span className="ml-2 inline-block rounded-full border border-violet-400 px-2 py-0.5 text-[10px] text-violet-800 dark:text-violet-200">Recommended</span>}
                </p>
                <p className="text-[10px] text-slate-400 mt-0.5">{fileHint}</p>
              </div>
              <input
                type="file"
                accept={accept}
                disabled={busy || disabled}
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (file) onFileSelect(file);
                }}
              />
            </label>
            {uploading && (
              <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                <div className="h-full rounded-full bg-gradient-to-r from-primary to-[#1cac78] transition-all" style={{ width: `${uploadProgress}%` }} />
              </div>
            )}
            {!uploading && processing && (
              <div className="flex items-center gap-1.5">
                <IconSpinner className="w-3 h-3 text-amber-500" />
                <p className="text-[10px] font-bold text-amber-500">Optimizing the video — this can take a minute or two.</p>
              </div>
            )}
          </>
        )}
        {error && <p className="text-[11px] text-red-500">{error}</p>}
      </div>
    </div>
  );
}
