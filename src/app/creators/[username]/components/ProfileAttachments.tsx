"use client";

import { creator } from "@/lib/creators";

function IconPaperclip() {
  return (
    <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path d="M21.44 11.05l-9.19 9.19a6 6 0 01-8.49-8.49l9.19-9.19a4 4 0 015.66 5.66l-9.2 9.19a2 2 0 01-2.83-2.83l8.49-8.48" />
    </svg>
  );
}

function IconDownload() {
  return (
    <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3" />
    </svg>
  );
}

export default function ProfileAttachments({ creator }: { creator: creator }) {
  const attachments = creator.attachments ?? [];

  if (attachments.length === 0) return null;

  return (
    <div className="glass rounded-lg p-5 animate-fadeIn">
      <h3 className="text-sm font-bold text-slate-800 dark:text-white mb-4 flex items-center gap-2">
        <IconPaperclip />
        <span>Files & Attachments</span>
      </h3>
      <div className="space-y-3">
        {attachments.map((attachment, i) => (
          <div
            key={i}
            className="flex items-center justify-between p-3 rounded-lg bg-slate-50/50 dark:bg-slate-900/40 border border-slate-100 dark:border-slate-800/80 group"
          >
            <div className="min-w-0 flex-1 pr-3">
              <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate leading-snug">
                {attachment.title}
              </p>
              {(attachment.fileSize || attachment.fileType) && (
                <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5">
                  {attachment.fileType && (
                    <span className="font-semibold uppercase mr-1.5 px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/40 dark:border-slate-700/45 text-[9px]">
                      {attachment.fileType}
                    </span>
                  )}
                  {attachment.fileSize}
                </p>
              )}
            </div>
            <a
              href={attachment.url}
              download
              className="p-2 rounded-md bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 border border-slate-200/60 dark:border-slate-700/60 hover:border-blue-300 dark:hover:border-blue-700 shadow-xs hover:shadow-sm active:scale-95 transition-all duration-200 shrink-0"
              title={`Download ${attachment.title}`}
            >
              <IconDownload />
            </a>
          </div>
        ))}
      </div>
    </div>
  );
}
