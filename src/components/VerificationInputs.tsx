"use client";

import { useState } from "react";
import { VERIFICATION_MAX_FILES, VERIFICATION_MAX_FILE_BYTES, VERIFICATION_MAX_LINKS } from "@/lib/verification-limits";

export const VERIFICATION_CONFIDENTIALITY_NOTE =
  "Please note that we maintain the highest standards of data security and guarantee full confidentiality for all user information.";

export type VerificationAttachment = { filename: string; dataUrl: string };

const DEFAULT_INPUT =
  "w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all";

export const isHttpLink = (v: string) => /^https?:\/\/\S+\.\S+/i.test(v.trim());

// Up to 5 links, one row each, with "Add link" to append a row. Blank rows
// are ignored on submit (the API drops them too).
export function LinkListInput({
  links,
  onChange,
  placeholder = "https://",
  inputClassName = DEFAULT_INPUT,
  max = VERIFICATION_MAX_LINKS,
}: {
  links: string[];
  onChange: (links: string[]) => void;
  placeholder?: string;
  inputClassName?: string;
  max?: number;
}) {
  const rows = links.length > 0 ? links : [""];
  const set = (idx: number, value: string) => onChange(rows.map((l, i) => (i === idx ? value : l)));
  const remove = (idx: number) => onChange(rows.length === 1 ? [""] : rows.filter((_, i) => i !== idx));
  return (
    <div className="space-y-2">
      {rows.map((link, idx) => {
        const invalid = link.trim() !== "" && !isHttpLink(link);
        return (
          <div key={idx}>
            <div className="flex items-center gap-2">
              <input
                type="url"
                value={link}
                onChange={(e) => set(idx, e.target.value)}
                placeholder={placeholder}
                className={`${inputClassName} ${invalid ? "!border-[#e22635]" : ""}`}
              />
              {(rows.length > 1 || link) && (
                <button
                  type="button"
                  onClick={() => remove(idx)}
                  title="Remove link"
                  className="p-1.5 text-slate-400 hover:text-[#e22635] hover:bg-[#e22635]/8 rounded transition-all shrink-0"
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
              )}
            </div>
            {invalid && <p className="text-[10px] text-[#e22635] mt-1">Enter a full link starting with https://</p>}
          </div>
        );
      })}
      {rows.length < max && (
        <button
          type="button"
          onClick={() => onChange([...rows, ""])}
          className="inline-flex items-center gap-1.5 text-[11px] font-bold text-accent hover:underline"
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg>
          Add link ({rows.length}/{max})
        </button>
      )}
    </div>
  );
}

// Up to 5 attachments of 1 MB each, read as data URLs (the app's storage
// convention — see src/lib/storage.ts).
export function AttachmentListInput({
  files,
  onChange,
  max = VERIFICATION_MAX_FILES,
  maxBytes = VERIFICATION_MAX_FILE_BYTES,
  accept = ".pdf,.doc,.docx,.jpg,.jpeg,.png,.webp",
}: {
  files: VerificationAttachment[];
  onChange: (updater: (prev: VerificationAttachment[]) => VerificationAttachment[]) => void;
  max?: number;
  maxBytes?: number;
  accept?: string;
}) {
  const [error, setError] = useState("");
  const maxMb = Math.round(maxBytes / (1024 * 1024));
  return (
    <div>
      {files.length > 0 && (
        <div className="space-y-1.5 mb-2">
          {files.map((d, idx) => (
            <div key={idx} className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/30">
              <div className="flex items-center gap-2 min-w-0">
                <svg className="w-4 h-4 text-accent shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" /></svg>
                <p className="text-xs font-bold text-slate-700 dark:text-slate-200 truncate">{d.filename || `Attachment ${idx + 1}`}</p>
              </div>
              <button
                type="button"
                onClick={() => onChange((p) => p.filter((_, i) => i !== idx))}
                className="p-1 text-slate-400 hover:text-[#e22635] hover:bg-[#e22635]/8 rounded transition-all shrink-0"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
          ))}
        </div>
      )}
      {files.length < max && (
        <label className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/50 cursor-pointer hover:border-primary/50 transition-all">
          <svg className="w-4 h-4 text-slate-400 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
          <span className="text-xs text-slate-500 dark:text-slate-400 flex-1">
            Add attachment ({files.length}/{max}) — PDF, DOC, JPEG, PNG, up to {maxMb} MB each
          </span>
          <input
            type="file"
            multiple
            accept={accept}
            className="hidden"
            onChange={(e) => {
              const picked = Array.from(e.target.files ?? []);
              e.target.value = "";
              setError("");
              const oversized = picked.filter((f) => f.size > maxBytes);
              if (oversized.length > 0) setError(`${oversized.map((f) => f.name).join(", ")} ${oversized.length > 1 ? "are" : "is"} larger than ${maxMb} MB.`);
              picked
                .filter((f) => f.size <= maxBytes)
                .slice(0, Math.max(0, max - files.length))
                .forEach((file) => {
                  const r = new FileReader();
                  r.onload = (ev) => onChange((p) => (p.length >= max ? p : [...p, { filename: file.name, dataUrl: ev.target?.result as string }]));
                  r.readAsDataURL(file);
                });
            }}
          />
        </label>
      )}
      {error && <p className="text-[10px] text-[#e22635] mt-1">{error}</p>}
    </div>
  );
}
