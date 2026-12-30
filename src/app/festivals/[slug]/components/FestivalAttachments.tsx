import type { Festival } from "@/lib/data";
import { usePageDict } from "@/context/LanguageContext";
import { pageDictionaries } from "@/lib/i18n/pages/festivalDetail";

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

function IconExternal() {
  return (
    <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6M15 3h6v6M10 14L21 3" />
    </svg>
  );
}

// Best-effort file extension for the little type badge (e.g. PDF, DOCX).
function extOf(a: { title: string; url: string }): string | null {
  const m = (a.url.split("?")[0] || a.title).match(/\.([a-z0-9]{2,5})$/i);
  return m ? m[1].toUpperCase() : null;
}

export default function FestivalAttachments({ fest }: { fest: Festival }) {
  const t = usePageDict(pageDictionaries).attachments;
  const attachments = (fest.attachments ?? []).filter((a) => a.url && a.url.trim());

  if (attachments.length === 0) return null;

  const heading = (fest.attachmentsLabel && fest.attachmentsLabel.trim()) || t.title;

  return (
    <div className="glass rounded-lg p-5 animate-fadeIn">
      <h3 className="text-sm font-bold text-slate-800 dark:text-white mb-4 flex items-center gap-2">
        <IconPaperclip />
        <span>{heading}</span>
      </h3>
      <div className="space-y-3">
        {attachments.map((a, i) => {
          const isLink = a.fileType === "link";
          const badge = isLink ? "LINK" : extOf(a);
          return (
            <div
              key={`${a.url}-${i}`}
              className="flex items-center justify-between p-3 rounded-lg bg-slate-50/50 dark:bg-slate-900/40 border border-slate-100 dark:border-slate-800/80 group"
            >
              <div className="min-w-0 flex-1 pr-3">
                <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate leading-snug">
                  {a.title || a.url}
                </p>
                {badge && (
                  <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5">
                    <span className="font-semibold uppercase px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/40 dark:border-slate-700/45 text-[9px]">
                      {badge}
                    </span>
                  </p>
                )}
              </div>
              <a
                href={a.url}
                {...(isLink
                  ? { target: "_blank", rel: "noopener noreferrer" }
                  : { download: true })}
                className="p-2 rounded-md bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 border border-slate-200/60 dark:border-slate-700/60 hover:border-blue-300 dark:hover:border-blue-700 shadow-xs hover:shadow-sm active:scale-95 transition-all duration-200 shrink-0"
                title={`${isLink ? t.open : t.download} ${a.title || ""}`.trim()}
              >
                {isLink ? <IconExternal /> : <IconDownload />}
              </a>
            </div>
          );
        })}
      </div>
    </div>
  );
}
