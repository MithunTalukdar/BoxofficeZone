"use client";

import { useState } from "react";
import {
  ACCEPTED_ATTACHMENT_TYPES,
  MAX_TICKET_ATTACHMENTS,
  MAX_TICKET_ATTACHMENT_SIZE_MB,
  fileToDataUrl,
  formatFileSize,
  isAcceptedAttachmentType,
  isTicketAttachmentTooLarge,
  isImageAttachment,
  dataUrlToBlobUrl,
  type TicketAttachmentDTO,
} from "@/lib/support-tickets-client";

export type PendingAttachment = { id: number; fileName: string; fileType: string; fileSize: string; url: string };

const FileIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h6.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V17a4 4 0 01-4 4H7z" />
    <path strokeLinecap="round" strokeLinejoin="round" d="M13 3v5a1 1 0 001 1h5" />
  </svg>
);

export function AttachmentPicker({
  attachments,
  onChange,
  disabled,
}: {
  attachments: PendingAttachment[];
  onChange: (next: PendingAttachment[]) => void;
  disabled?: boolean;
}) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const handleSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    if (files.length === 0) return;

    let err = "";
    const accepted: PendingAttachment[] = [];
    setBusy(true);

    for (const file of files) {
      if (attachments.length + accepted.length >= MAX_TICKET_ATTACHMENTS) {
        err = `You can only attach up to ${MAX_TICKET_ATTACHMENTS} files.`;
        break;
      }
      if (!isAcceptedAttachmentType(file)) {
        err = `"${file.name}" is not a supported file type.`;
        continue;
      }
      if (isTicketAttachmentTooLarge(file)) {
        err = `"${file.name}" exceeds the ${MAX_TICKET_ATTACHMENT_SIZE_MB} MB size limit.`;
        continue;
      }
      try {
        const dataUrl = await fileToDataUrl(file);
        accepted.push({
          id: Date.now() + Math.random(),
          fileName: file.name,
          fileType: file.type || "application/octet-stream",
          fileSize: formatFileSize(file.size),
          url: dataUrl,
        });
      } catch {
        err = `Failed to read "${file.name}".`;
      }
    }

    setBusy(false);
    setError(err);
    if (accepted.length > 0) onChange([...attachments, ...accepted]);
  };

  const remove = (id: number) => {
    onChange(attachments.filter(a => a.id !== id));
    setError("");
  };

  return (
    <div>
      <div className="flex items-center justify-between">
        <label className="text-xs font-bold text-slate-500 uppercase tracking-wide">Attachments</label>
        <span className="text-[10px] text-slate-400">
          {attachments.length}/{MAX_TICKET_ATTACHMENTS} files · Max {MAX_TICKET_ATTACHMENT_SIZE_MB} MB each
        </span>
      </div>

      {attachments.length > 0 && (
        <div className="flex flex-wrap gap-2 mt-2 mb-2">
          {attachments.map(a => (
            <div key={a.id} className="flex items-center gap-2 pl-1.5 pr-2 py-1.5 rounded-lg bg-black/5 dark:bg-white/5 border border-slate-200 dark:border-slate-700">
              {isImageAttachment(a) ? (
                <span className="w-8 h-8 rounded overflow-hidden shrink-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={a.url} alt={a.fileName} className="w-full h-full object-cover" />
                </span>
              ) : (
                <span className="w-8 h-8 rounded bg-slate-200 dark:bg-slate-700 flex items-center justify-center shrink-0 text-slate-500">
                  <FileIcon />
                </span>
              )}
              <div className="min-w-0">
                <p className="text-[11px] font-semibold truncate max-w-[140px]">{a.fileName}</p>
                <p className="text-[9px] opacity-60">{a.fileSize}</p>
              </div>
              <button
                type="button"
                onClick={() => remove(a.id)}
                disabled={disabled}
                className="ml-1 w-5 h-5 rounded-full bg-black/10 dark:bg-white/10 text-slate-500 dark:text-slate-300 flex items-center justify-center hover:bg-red-500 hover:text-white transition-colors shrink-0"
              >
                <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
          ))}
        </div>
      )}

      {attachments.length < MAX_TICKET_ATTACHMENTS && (
        <label className={`block border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-xl p-4 text-center transition-all ${disabled || busy ? "opacity-50 cursor-not-allowed" : "cursor-pointer hover:border-primary/50 hover:bg-primary/2"}`}>
          <p className="text-xs text-slate-400">
            {busy ? "Processing…" : (
              <>Drag & drop files here, or <span className="text-accent hover:underline">browse files</span></>
            )}
          </p>
          <input type="file" accept={ACCEPTED_ATTACHMENT_TYPES} multiple className="hidden" onChange={handleSelect} disabled={disabled || busy} />
        </label>
      )}

      {error && <p className="text-[11px] text-red-500 mt-1.5">{error}</p>}
    </div>
  );
}

export function AttachmentGallery({ attachments }: { attachments: TicketAttachmentDTO[] }) {
  if (attachments.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-2 mt-2">
      {attachments.map(a => (
        <div key={a.id} className="flex items-center gap-2 pl-1.5 pr-2 py-1.5 rounded-lg bg-black/5 dark:bg-white/5 border border-black/5 dark:border-white/10">
          {isImageAttachment(a) ? (
            <span className="w-8 h-8 rounded overflow-hidden shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={a.url} alt={a.fileName} className="w-full h-full object-cover" />
            </span>
          ) : (
            <span className="w-8 h-8 rounded bg-slate-200 dark:bg-slate-700 flex items-center justify-center shrink-0 text-slate-500">
              <FileIcon />
            </span>
          )}
          <div className="min-w-0">
            <p className="text-[11px] font-semibold truncate max-w-[120px]">{a.fileName}</p>
            {a.fileSize && <p className="text-[9px] opacity-60">{a.fileSize}</p>}
          </div>
          <div className="flex items-center gap-1 ml-1">
            <button
              type="button"
              title="View"
              onClick={() => {
                const blobUrl = dataUrlToBlobUrl(a.url);
                window.open(blobUrl, "_blank", "noopener,noreferrer");
                setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000);
              }}
              className="p-1 rounded hover:bg-black/10 dark:hover:bg-white/10 transition-colors"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
            </button>
            <button
              type="button"
              title="Download"
              onClick={() => {
                const blobUrl = dataUrlToBlobUrl(a.url);
                const link = document.createElement("a");
                link.href = blobUrl;
                link.download = a.fileName;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000);
              }}
              className="p-1 rounded hover:bg-black/10 dark:hover:bg-white/10 transition-colors"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M7 10l5 5 5-5M12 15V3" /></svg>
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
