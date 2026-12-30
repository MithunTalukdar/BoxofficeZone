"use client";

import { creator } from "@/lib/creators";

function IconBookOpen() {
  return (
    <svg className="w-5 h-5 text-primary shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25" />
    </svg>
  );
}

export default function ProfileRecognition({ creator }: { creator: creator }) {
  const accreditations = creator.accreditations ?? [];

  if (accreditations.length === 0) return null;

  return (
    <div className="space-y-6">
      <h2 className="font-sans tracking-tight text-2xl md:text-2xl text-slate-900 dark:text-white flex items-center gap-2.5">
        <IconBookOpen /> <span>Recognition</span>
      </h2>

      <div className="space-y-3">
        {accreditations.map((item, i) => (
          <div
            key={i}
            className="glass rounded-lg p-4 flex items-start gap-4 hover:shadow-md transition-shadow"
          >
            {/* Org initials badge */}
            <div className="shrink-0 w-11 h-11 rounded-full bg-blue-500/10 dark:bg-blue-500/20 border border-blue-500/20 flex items-center justify-center text-blue-600 dark:text-blue-400 font-bold text-sm">
              {item.organization
                .split(" ")
                .slice(0, 2)
                .map((w) => w[0])
                .join("")}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-800 dark:text-white leading-snug">
                    {item.title}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {item.organization}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {item.country && (
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                      {item.country}
                    </span>
                  )}
                  {item.date && (
                    <span className="text-[10px] text-slate-400 dark:text-slate-500">
                      {item.date}
                    </span>
                  )}
                </div>
              </div>
              {item.description && (
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
                  {item.description}
                </p>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
