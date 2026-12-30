"use client";

import type { Festival } from "@/lib/data";
import { usePageDict } from "@/context/LanguageContext";
import { pageDictionaries } from "@/lib/i18n/pages/festivalDetail";

function IconBookOpen() {
  return (
    <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
    </svg>
  );
}

export default function FestivalNews({ fest }: { fest: Festival }) {
  const t = usePageDict(pageDictionaries);
  const news = fest.news || [];

  if (news.length === 0) return null;

  return (
    <div className="glass rounded-lg p-5 animate-fadeIn">
      <h3 className="text-sm font-bold text-slate-800 dark:text-white mb-4 flex items-center gap-2">
        <IconBookOpen />
        <span>{t.news.title}</span>
      </h3>
      <div className="space-y-4">
        {news.map((item, i) => (
          <a
            key={i}
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            className="group block"
          >
            <div className="flex gap-3">
              {item.imageUrl && (
                <div className="w-16 h-12 rounded-md overflow-hidden shrink-0 bg-slate-100 dark:bg-slate-900 border border-slate-200/20 dark:border-slate-800">
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-slate-800 dark:text-slate-100 group-hover:text-blue-600 dark:group-hover:text-blue-450 transition-colors line-clamp-2 leading-snug">
                  {item.title}
                </p>
                <div className="flex items-center gap-1.5 text-[10px] text-slate-400 dark:text-slate-500 mt-1">
                  <span className="font-semibold text-slate-500 dark:text-slate-400">{item.source}</span>
                </div>
              </div>
            </div>
          </a>
        ))}
      </div>
    </div>
  );
}
