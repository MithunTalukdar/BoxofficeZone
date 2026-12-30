"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { BookOpen, Film, HelpCircle, Mail, RefreshCw, Search, ShieldCheck, MessageSquare } from "lucide-react";

type FaqQuestion = { id: string; question: string; answer: string };
type FaqCategory = {
  id: string;
  key: string;
  label: string;
  isSupportLink: boolean;
  introText: string | null;
  supportEmail: string | null;
  supportHours: string | null;
  questions: FaqQuestion[];
};

export default function HelpCenterClient({ embedded = false }: { embedded?: boolean }) {
  const [categories, setCategories] = useState<FaqCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [query, setQuery] = useState("");
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let active = true;
    const t = setTimeout(() => {
      setLoading(true);
      setLoadError("");
      fetch("/api/v1/public/chatbot")
        .then(async (res) => {
          const json = await res.json().catch(() => null);
          if (!res.ok) throw new Error(json?.error?.message || "Could not load Help Center FAQs.");
          if (active) setCategories(Array.isArray(json?.data) ? json.data : []);
        })
        .catch((err) => {
          if (active) setLoadError(err instanceof Error ? err.message : "Could not load Help Center FAQs.");
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 0);
    return () => {
      active = false;
      clearTimeout(t);
    };
  }, [reloadTick]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return categories
      .filter((c) => !c.isSupportLink)
      .map((c) => ({
        ...c,
        questions: q
          ? c.questions.filter(
              (item) =>
                item.question.toLowerCase().includes(q) ||
                item.answer.toLowerCase().includes(q) ||
                c.label.toLowerCase().includes(q)
            )
          : c.questions,
      }))
      .filter((c) => c.questions.length > 0);
  }, [categories, query]);

  return (
    <div className={embedded ? "space-y-6" : "mx-auto max-w-5xl px-4 pb-24 pt-28 sm:px-6 lg:px-8 space-y-8"}>
      <div>
        <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-violet-700 dark:text-violet-300">
          <HelpCircle className="h-4 w-4" /> BoxOfficeZone Help Center
        </p>
        <h1 className={embedded ? "mt-1 text-2xl font-black text-slate-900 dark:text-white" : "mt-2 font-serif text-3xl font-black text-slate-900 dark:text-white sm:text-4xl"}>
          Help Center &amp; FAQs
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-600 dark:text-slate-300">
          Browse verified answers managed by BoxOfficeZone Admin, embedding instructions, DCP specifications and support resources.
        </p>
      </div>

      {/* Resource shortcuts */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <Link href="/help/project-media" className="cinema-card-holo glass rounded-2xl border border-slate-200/80 p-4 hover:border-violet-400/60 dark:border-white/15">
          <Film className="h-5 w-5 text-violet-600 dark:text-violet-400" />
          <p className="mt-2 text-sm font-bold text-slate-900 dark:text-white">Embed Guide</p>
          <p className="mt-0.5 text-xs text-slate-500">Vimeo, YouTube, Wistia, Audio &amp; Docs</p>
        </Link>
        <Link href="/dcp-required" className="cinema-card-holo glass rounded-2xl border border-slate-200/80 p-4 hover:border-violet-400/60 dark:border-white/15">
          <BookOpen className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
          <p className="mt-2 text-sm font-bold text-slate-900 dark:text-white">DCP Required</p>
          <p className="mt-0.5 text-xs text-slate-500">2K/4K, SMPTE, KDM &amp; checklist</p>
        </Link>
        <Link href="/terms?tab=support" className="cinema-card-holo glass rounded-2xl border border-slate-200/80 p-4 hover:border-violet-400/60 dark:border-white/15">
          <ShieldCheck className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
          <p className="mt-2 text-sm font-bold text-slate-900 dark:text-white">Policy &amp; Rules FAQ</p>
          <p className="mt-0.5 text-xs text-slate-500">Submissions, rights &amp; refunds</p>
        </Link>
        <Link href="/contact" className="cinema-card-holo glass rounded-2xl border border-slate-200/80 p-4 hover:border-violet-400/60 dark:border-white/15">
          <Mail className="h-5 w-5 text-rose-600 dark:text-rose-400" />
          <p className="mt-2 text-sm font-bold text-slate-900 dark:text-white">Contact Support</p>
          <p className="mt-0.5 text-xs text-slate-500">Mon–Sat, 10 a.m. – 6 p.m. (IST)</p>
        </Link>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search frequently asked questions..."
          className="w-full rounded-2xl border border-slate-200 bg-white py-3.5 pl-11 pr-4 text-sm text-slate-900 shadow-sm focus:border-violet-500 focus:outline-none dark:border-white/10 dark:bg-slate-900 dark:text-white"
        />
      </div>

      {loadError ? (
        <div role="alert" className="flex items-center justify-between rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
          <span>{loadError}</span>
          <button type="button" onClick={() => setReloadTick((n) => n + 1)} className="inline-flex items-center gap-1 font-bold underline">
            <RefreshCw className="h-3.5 w-3.5" /> Retry
          </button>
        </div>
      ) : loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-20 animate-pulse rounded-2xl bg-slate-200/70 dark:bg-slate-800/60" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center space-y-3 dark:border-white/15 dark:bg-slate-900/50">
          <MessageSquare className="mx-auto h-7 w-7 text-slate-400" />
          <p className="text-sm font-bold text-slate-800 dark:text-slate-100">
            {query ? "No FAQ entries matched your search." : "No custom FAQ entries published yet."}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Administrators can publish FAQs anytime under Admin → FAQ Chatbot. Meanwhile, see our full policy Q&amp;A.
          </p>
          <Link href="/terms?tab=support" className="inline-block rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white dark:bg-violet-600">
            Open Policy &amp; Rules FAQ
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {filtered.map((category) => (
            <section
              key={category.id}
              className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-3 dark:border-white/10 dark:bg-slate-900/70"
            >
              <h2 className="text-lg font-black text-slate-900 dark:text-white">{category.label}</h2>
              <div className="divide-y divide-slate-100 dark:divide-white/10">
                {category.questions.map((item) => (
                  <details key={item.id} className="group py-3">
                    <summary className="cursor-pointer list-none font-semibold text-sm text-slate-900 dark:text-white flex items-center justify-between gap-2">
                      <span>{item.question}</span>
                      <span className="text-violet-600 group-open:rotate-45 transition-transform text-lg leading-none">+</span>
                    </summary>
                    <p className="mt-2 whitespace-pre-line text-sm leading-6 text-slate-600 dark:text-slate-300">
                      {item.answer}
                    </p>
                  </details>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
