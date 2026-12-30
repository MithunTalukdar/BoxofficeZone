"use client";

import { useState } from "react";
import { IMAGE_SPECS, checkImageFile, type ImageSpec } from "@/lib/image-upload";
import ImageSpecHint from "@/components/ImageSpecHint";

// Shared Link/Upload toggle used across admin content panels — uploads read
// as base64 data URLs (this app's existing convention for storing uploaded
// media inline rather than in a separate blob store). Images are capped and
// hinted by `imageSpec` (the shared image-upload limit); videos by `maxSizeMB`.
export default function MediaField({
  label,
  value,
  onChange,
  accept,
  maxSizeMB,
  imageSpec = IMAGE_SPECS.generic,
  urlPlaceholder,
  error,
  onError,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  accept: "image/*" | "video/*";
  /** Video uploads only. */
  maxSizeMB?: number;
  /** Image uploads only — defaults to the generic spec. */
  imageSpec?: ImageSpec;
  urlPlaceholder: string;
  error: string;
  onError: (msg: string) => void;
}) {
  const isDataUrl = value.startsWith("data:");
  const [source, setSource] = useState<"link" | "upload">(isDataUrl ? "upload" : "link");

  const handleFile = (file: File | null) => {
    onError("");
    if (!file) return;
    if (accept === "image/*") {
      const sizeError = checkImageFile(file, imageSpec);
      if (sizeError) {
        onError(sizeError);
        return;
      }
    } else if (maxSizeMB && file.size > maxSizeMB * 1024 * 1024) {
      onError(`File must be under ${maxSizeMB}MB.`);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => onChange(reader.result as string);
    reader.readAsDataURL(file);
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">{label}</p>
        <div className="flex gap-1 p-0.5 bg-slate-100 dark:bg-slate-800 rounded-lg">
          <button type="button" onClick={() => setSource("link")} className={`px-3 py-1 text-[11px] font-bold rounded-md transition-all ${source === "link" ? "bg-white dark:bg-slate-700 text-slate-800 dark:text-white shadow-sm" : "text-slate-500"}`}>
            Link
          </button>
          <button type="button" onClick={() => setSource("upload")} className={`px-3 py-1 text-[11px] font-bold rounded-md transition-all ${source === "upload" ? "bg-white dark:bg-slate-700 text-slate-800 dark:text-white shadow-sm" : "text-slate-500"}`}>
            Upload
          </button>
        </div>
      </div>

      {source === "link" ? (
        <input
          type="text"
          value={value.startsWith("data:") ? "" : value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={urlPlaceholder}
          className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-white"
        />
      ) : (
        <div className="flex items-center gap-3">
          {value.startsWith("data:") && (
            accept === "image/*" ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={value} alt="Preview" className="w-12 h-12 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0" />
            ) : (
              <video src={value} className="w-16 h-12 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0" muted />
            )
          )}
          <input
            type="file"
            accept={accept}
            onChange={(e) => handleFile(e.target.files?.[0] ?? null)}
            className="flex-1 text-xs text-slate-500 file:mr-3 file:px-3 file:py-1.5 file:rounded-lg file:border-0 file:bg-primary/10 file:text-accent file:text-xs file:font-bold hover:file:bg-primary/20"
          />
        </div>
      )}
      {source === "upload" && (
        accept === "image/*"
          ? <ImageSpecHint spec={imageSpec} className="text-[11px] text-slate-400 mt-1" />
          : maxSizeMB ? <p className="text-[11px] text-slate-400 mt-1">Max {maxSizeMB}MB</p> : null
      )}
      {error && <p className="text-[11px] text-[#e22635] mt-1">{error}</p>}
    </div>
  );
}
