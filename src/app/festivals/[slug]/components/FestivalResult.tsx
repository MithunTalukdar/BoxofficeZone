import type { Festival } from "@/lib/data";
import { usePageDict } from "@/context/LanguageContext";
import { pageDictionaries } from "@/lib/i18n/pages/festivalDetail";

/* ── Icons ── */
function IconResult() {
  return (
    <svg className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
      <path d="M8 2v4" />
      <path d="M16 2v4" />
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <path d="m9 14 2 2 4-4" />
    </svg>
  );
}

function IconDownload() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <path d="M7 10l5 5 5-5" />
      <path d="M12 15V3" />
    </svg>
  );
}

function IconPaperclip() {
  return (
    <svg className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
      <path d="M21.44 11.05l-9.19 9.19a6 6 0 01-8.49-8.49l9.19-9.19a4 4 0 015.66 5.66l-9.2 9.19a2 2 0 01-2.83-2.83l8.49-8.48" />
    </svg>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="font-sans tracking-tight text-2xl md:text-2xl text-slate-900 dark:text-white mb-2 flex items-center gap-2.5">
      {children}
    </h2>
  );
}

export default function FestivalResult({ fest, compact = false }: { fest: Festival; compact?: boolean }) {
  const t = usePageDict(pageDictionaries);
  const result = fest.result;
  if (!result) return null;

  return (
    <div>
      {compact ? (
        <h2 className="font-sans tracking-tight text-base text-slate-900 dark:text-white mb-3 flex items-center gap-2">
          <IconResult /> <span>{t.result.title}</span>
        </h2>
      ) : (
        <>
          <SectionTitle>
            <IconResult /> <span>{t.result.title}</span>
          </SectionTitle>
          <p className="text-sm text-slate-500 dark:text-slate-400 mb-8">
            {t.result.subtitle}
          </p>
        </>
      )}

      <div className={`${compact ? "" : "max-w-xl"} rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 shadow-xl`}>
        {/* Image with edition badge */}
        <div className="relative">
          <img
            src={result.image}
            alt={result.title}
            className="w-full aspect-[16/9] object-cover"
            loading="lazy"
          />
          {result.edition && (
            <span className={`absolute top-3 left-3 rounded-md bg-red text-white font-black uppercase tracking-wider shadow-lg ${compact ? "px-2 py-0.5 text-[9px]" : "px-3 py-1 text-[11px]"}`}>
              {result.edition}
            </span>
          )}
        </div>

        {/* Body */}
        <div className={compact ? "p-4" : "p-6"}>
          <h3 className={`font-serif font-bold text-slate-900 dark:text-white leading-snug ${compact ? "text-base" : "text-xl"}`}>
            {result.title}
          </h3>
          <p className={`text-slate-500 dark:text-slate-400 leading-relaxed mt-1.5 ${compact ? "text-xs" : "text-sm mt-2"}`}>
            {result.description}
          </p>

          {/* Stats */}
          <div className={`pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 ${compact ? "mt-3 text-[10px]" : "mt-5 pt-4 text-[11px]"}`}>
            {result.selections !== undefined && (
              <span>{t.result.selections} <span className="text-slate-900 dark:text-white">{result.selections}</span></span>
            )}
            {result.awards !== undefined && (
              <span>{t.result.awards} <span className="text-slate-900 dark:text-white">{result.awards}</span></span>
            )}
          </div>

          {/* Download */}
          {result.downloadUrl && (
            <a
              href={result.downloadUrl}
              download
              className={`btn-red inline-flex items-center justify-center gap-2 rounded-lg font-bold text-white shadow-lg transition-all ${compact ? "mt-4 w-full px-4 py-2 text-xs" : "mt-5 px-5 py-2.5 text-sm"}`}
            >
              <IconDownload /> {t.result.downloadResults}
            </a>
          )}
        </div>
      </div>

      {/* Attachments list (like in the projects page) */}
      {result.attachments && result.attachments.length > 0 && (
        <div className={`mt-8 ${compact ? "" : "max-w-xl"} animate-fadeIn`}>
          {compact ? (
            <h3 className="font-sans tracking-tight text-base text-slate-900 dark:text-white mb-3 flex items-center gap-2">
              <IconPaperclip /> <span>{t.result.documentsAttachments}</span>
            </h3>
          ) : (
            <h3 className="font-sans tracking-tight text-2xl md:text-2xl text-slate-900 dark:text-white mb-2 flex items-center gap-2.5">
              <IconPaperclip /> <span>{t.result.documentsAttachments}</span>
            </h3>
          )}
          <div className="space-y-3">
            {result.attachments.map((attachment, i) => (
              <div
                key={i}
                className="flex items-center justify-between p-3.5 rounded-xl bg-slate-50/50 dark:bg-slate-900/40 border border-slate-100 dark:border-slate-800/60 group shadow-xs hover:shadow-sm transition-all duration-200"
              >
                <div className="min-w-0 flex-1 pr-3">
                  <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate leading-snug">
                    {attachment.title}
                  </p>
                  {attachment.description && (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-normal">
                      {attachment.description}
                    </p>
                  )}
                  {(attachment.fileSize || attachment.fileType) && (
                    <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1.5 flex items-center gap-1.5">
                      {attachment.fileType && (
                        <span className="font-semibold uppercase px-1.5 py-0.5 rounded bg-slate-100/80 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/45 dark:border-slate-700/50 text-[9px]">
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
                  className="p-2.5 rounded-lg bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 border border-slate-200/60 dark:border-slate-700/60 hover:border-blue-300 dark:hover:border-blue-700 shadow-sm hover:shadow active:scale-95 transition-all duration-200 shrink-0"
                  title={`${t.result.downloadPrefix} ${attachment.title}`}
                >
                  <IconDownload />
                </a>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
