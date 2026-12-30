"use client";

import { useState } from "react";
import type { Festival } from "@/lib/data";
import { usePageDict } from "@/context/LanguageContext";
import { pageDictionaries } from "@/lib/i18n/pages/festivalDetail";

/* ── Icons ── */
function IconBookOpen() {
  return (
    <svg className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
      <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
      <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
    </svg>
  );
}
function IconFileText() {
  return (
    <svg className="w-8 h-8" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
      <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="16" y1="13" x2="8" y2="13" />
      <line x1="16" y1="17" x2="8" y2="17" />
      <line x1="10" y1="9" x2="8" y2="9" />
    </svg>
  );
}
function IconAlertTriangle() {
  return (
    <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
      <path d="M12 9v4M12 17h.01" />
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

export default function FestivalRules({ fest }: { fest: Festival }) {
  const t = usePageDict(pageDictionaries).rules;
  const [expanded, setExpanded] = useState(false);
  const [expandedRules, setExpandedRules] = useState<Record<number, boolean>>({});
  const rules = fest.rules ?? [];
  const SHOW_LIMIT = 5;
  const visible = expanded ? rules : rules.slice(0, SHOW_LIMIT);

  const toggleRule = (index: number) => {
    setExpandedRules((prev) => ({
      ...prev,
      [index]: !prev[index],
    }));
  };

  if (rules.length === 0) {
    return (
      <div>
        <SectionTitle>
          <IconBookOpen /> <span>{t.title}</span>
        </SectionTitle>
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-8">
          {fest.rulesDescription || t.subtitle}
        </p>
        <div className="glass rounded-lg p-8 text-center text-slate-400 dark:text-slate-500 flex flex-col items-center justify-center gap-3">
          <IconFileText />
          <p className="text-sm">{t.comingSoon}</p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <SectionTitle>
        <IconBookOpen /> <span>Rules <span className="font-sans">&amp;</span> Regulations</span>
      </SectionTitle>
      <p className="text-sm text-slate-500 dark:text-slate-400 mb-8">
        {fest.rulesDescription || t.subtitle}
      </p>

      <div className="glass rounded-lg overflow-hidden">
        <ol className="divide-y divide-slate-100 dark:divide-slate-800">
          {visible.map((rule, i) => {
            const isOpen = !!expandedRules[i];
            return (
              <li
                key={i}
                className="transition-colors hover:bg-slate-50/20 dark:hover:bg-slate-800/10"
              >
                <button
                  onClick={() => toggleRule(i)}
                  className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left font-medium text-slate-800 dark:text-slate-200 group"
                >
                  <div className="flex items-center gap-4">
                    {/* Number badge */}
                    <span className="shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold bg-red/10 text-red border border-red/20">
                      {i + 1}
                    </span>
                    <span className="text-sm font-semibold text-slate-800 dark:text-slate-200 group-hover:text-red transition-colors">
                      {rule.title}
                    </span>
                  </div>
                  {/* Chevron Icon */}
                  <span className={`transform transition-transform duration-200 text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-300 shrink-0 ${isOpen ? "rotate-180" : ""}`}>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                    </svg>
                  </span>
                </button>
                {isOpen && (
                  <div className="px-5 pb-4 pl-[60px] animate-fadeIn">
                    <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                      {rule.description}
                    </p>
                  </div>
                )}
              </li>
            );
          })}
        </ol>

        {rules.length > SHOW_LIMIT && (
          <div className="px-5 py-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-800/20">
            <button
              onClick={() => setExpanded(!expanded)}
              className="text-sm font-semibold text-red hover:text-red/80 transition-colors flex items-center gap-1.5"
            >
              {expanded ? (
                <>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                    <path d="M18 15l-6-6-6 6" />
                  </svg>
                  {t.showLess}
                </>
              ) : (
                <>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                    <path d="M6 9l6 6 6-6" />
                  </svg>
                  {t.showAll.replace("{count}", String(rules.length))}
                </>
              )}
            </button>
          </div>
        )}
      </div>

      <p className="mt-4 text-xs text-slate-400 dark:text-slate-500 flex items-center gap-2">
        <IconAlertTriangle /> {t.disclaimer}
      </p>
    </div>
  );
}
