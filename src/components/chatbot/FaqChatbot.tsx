"use client";

import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useUser } from "@/context/UserContext";

// useLayoutEffect warns during SSR ("does nothing on the server") — fall
// back to useEffect there. In the browser this runs synchronously before
// paint, so the sessionStorage-driven show/hide decision below never
// flashes the launcher on then off across a page navigation.
const useIsomorphicLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

type ChatbotQuestion = {
  id: string;
  question: string;
  answer: string;
};

type ChatbotCategory = {
  id: string;
  key: string;
  label: string;
  icon: string;
  isSupportLink: boolean;
  introText: string | null;
  ctaLabel: string | null;
  ctaUrl: string | null;
  supportEmail: string | null;
  supportHours: string | null;
  questions: ChatbotQuestion[];
};

const DISMISSED_KEY = "faq_chatbot_dismissed";

// Most site navigation (Navbar etc.) uses plain <a> links, i.e. full page
// reloads rather than client-side transitions — so a page switch and a
// browser refresh are the same event as far as JS state goes. sessionStorage
// is the only thing that survives both: it persists across reloads/navigation
// within the tab, and only clears when the tab/window is closed.
function readDismissed() {
  if (typeof window === "undefined") return false;
  return sessionStorage.getItem(DISMISSED_KEY) === "1";
}

function CategoryIcon({ icon, className }: { icon: string; className?: string }) {
  const cls = className ?? "w-5 h-5";
  switch (icon) {
    case "upload":
      return (
        <svg className={cls} fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 7.5L12 3m0 0L7.5 7.5M12 3v13.5" />
        </svg>
      );
    case "festival":
      return (
        <svg className={cls} fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0H5m9-14h1m-1 4h1M9 7h1m-1 4h1M9 21v-4a1 1 0 011-1h4a1 1 0 011 1v4" />
        </svg>
      );
    case "ticket":
    case "tickets":
      return (
        <svg className={cls} fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z" />
        </svg>
      );
    case "megaphone":
      return (
        <svg className={cls} fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M11 5.882V19.24a1.76 1.76 0 01-3.417.592l-2.147-6.15M18 13.5a3 3 0 000-6M5.436 13.683A4.001 4.001 0 017 6h1.832c4.1 0 7.625-1.234 9.168-3v14c-1.543-1.766-5.067-3-9.168-3H7a3.988 3.988 0 01-1.564-.317z" />
        </svg>
      );
    case "support":
      return (
        <svg className={cls} fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      );
    default:
      return (
        <svg className={cls} fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      );
  }
}

export default function FaqChatbot() {
  const [open, setOpen] = useState(false);
  // `ready` gates the very first paint: nothing renders until the
  // sessionStorage check below has run, so there's no visible flash of the
  // launcher appearing and then disappearing on a dismissed page.
  const [ready, setReady] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [categories, setCategories] = useState<ChatbotCategory[]>([]);
  const [view, setView] = useState<"menu" | "questions" | "answer">("menu");
  const [activeCategory, setActiveCategory] = useState<ChatbotCategory | null>(null);
  const [activeQuestion, setActiveQuestion] = useState<ChatbotQuestion | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [composerText, setComposerText] = useState("");
  const [customReply, setCustomReply] = useState<{
    prompt: string;
    answer: string;
    matchedQuestion?: ChatbotQuestion | null;
    matchedCategory?: ChatbotCategory | null;
  } | null>(null);
  const { user } = useUser();

  // Only two support pages actually exist — one per dashboard — so a
  // logged-out visitor has nowhere to land on; they get the mailto instead.
  const dashboardSupportUrl = user
    ? user.role === "organizer"
      ? "/organizer-dashboard?section=support"
      : "/creator-dashboard?section=support"
    : null;
  // Fallback links elsewhere in the widget ("Contact Support") point here —
  // the support ticket form when signed in, otherwise a plain mailto.
  const supportFallbackHref = dashboardSupportUrl ?? "mailto:support@boxofficezone.com";

  useIsomorphicLayoutEffect(() => {
    setDismissed(readDismissed());
    setReady(true);
  }, []);

  useEffect(() => {
    if (!open || loaded) return;
    fetch("/api/v1/public/chatbot")
      .then((r) => r.json())
      .then((json) => setCategories(json.data ?? []))
      .catch(() => setCategories([]))
      .finally(() => setLoaded(true));
  }, [open, loaded]);

  useEffect(() => {
    const showChat = () => {
      setDismissed(false);
      setOpen(true);
    };
    window.addEventListener("open-festival-chat", showChat);
    return () => window.removeEventListener("open-festival-chat", showChat);
  }, []);

  const openWidget = () => setOpen(true);
  const closeWidget = () => setOpen(false);

  // Fully dismisses the widget (launcher included) for the rest of this
  // browser tab session — survives page switches and refreshes, resets once
  // the tab/window is closed.
  const dismissWidget = () => {
    setOpen(false);
    setDismissed(true);
    sessionStorage.setItem(DISMISSED_KEY, "1");
  };

  const pickCategory = (c: ChatbotCategory) => {
    setCustomReply(null);
    setActiveCategory(c);
    setView("questions");
  };

  const pickQuestion = (q: ChatbotQuestion) => {
    setCustomReply(null);
    setActiveQuestion(q);
    setView("answer");
  };

  const goBack = () => {
    setCustomReply(null);
    if (view === "answer") {
      setActiveQuestion(null);
      setView("questions");
    } else if (view === "questions") {
      setActiveCategory(null);
      setView("menu");
    }
  };

  const handleComposerSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const text = composerText.trim();
    if (!text || !loaded) return;
    const rawWords = text.toLowerCase().split(/\s+/).filter((w) => w.length >= 2);
    const words = rawWords.length > 0 ? rawWords : [text.toLowerCase()];
    let bestScore = 0;
    let bestMatch: { category: ChatbotCategory; question: ChatbotQuestion } | null = null;
    const needle = text.toLowerCase();

    for (const c of categories) {
      for (const q of c.questions ?? []) {
        const hay = `${q.question} ${q.answer} ${c.label}`.toLowerCase();
        let score = hay.includes(needle) ? 10 : 0;
        for (const w of words) {
          if (hay.includes(w)) score += 1;
        }
        if (score > bestScore) {
          bestScore = score;
          bestMatch = { category: c, question: q };
        }
      }
    }

    setComposerText("");
    if (bestMatch) {
      setActiveCategory(bestMatch.category);
      setActiveQuestion(bestMatch.question);
      setCustomReply({
        prompt: text,
        answer: bestMatch.question.answer,
        matchedQuestion: bestMatch.question,
        matchedCategory: bestMatch.category,
      });
      setView("answer");
    } else {
      setCustomReply({
        prompt: text,
        answer: "I couldn't find an exact FAQ match for that yet. Explore our quick topics above or reach out directly to our support team.",
        matchedQuestion: null,
        matchedCategory: null,
      });
      setView("answer");
    }
  };

  const title =
    view === "menu"
      ? "Festival Concierge"
      : view === "questions"
        ? activeCategory?.label ?? "Festival Concierge"
        : activeCategory?.label ?? "Festival Concierge";

  const filteredQuestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const results: { category: ChatbotCategory; question: ChatbotQuestion }[] = [];
    for (const c of categories) {
      for (const item of c.questions ?? []) {
        if (item.question.toLowerCase().includes(q) || item.answer.toLowerCase().includes(q)) {
          results.push({ category: c, question: item });
        }
      }
    }
    return results.slice(0, 6);
  }, [categories, searchQuery]);

  if (!ready || dismissed) return null;

  return (
    <>
      <div className="help-launcher fixed bottom-5 right-5 z-[160]">
        <div className="relative">
          {!open && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -inset-1 rounded-full opacity-55 blur-md animate-pulse"
              style={{ background: "linear-gradient(135deg, var(--brand), var(--accent-end))" }}
            />
          )}
          <button
            type="button"
            onClick={open ? closeWidget : openWidget}
            aria-expanded={open}
            aria-controls={open ? "festival-assistant" : undefined}
            aria-label={open ? "Close support chat" : "Open festival chat"}
            className="relative h-13 sm:h-14 px-4 sm:px-5 rounded-full flex items-center justify-center gap-2.5 text-white shadow-[0_14px_36px_rgba(113,53,230,0.45)] border border-white/25 backdrop-blur-xl transition-all duration-300 hover:scale-105 active:scale-95"
            style={{ background: "linear-gradient(135deg, #6631df 0%, #8637e8 55%, #a21e83 100%)" }}
          >
            {open ? (
              <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.25" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
            ) : (
              <>
                <span className="relative flex h-2.5 w-2.5 shrink-0">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-300 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-400" />
                </span>
                <svg className="w-5 h-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.9" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 15a2 2 0 01-2 2H7l-4 4V6a2 2 0 012-2h14a2 2 0 012 2v9z" />
                </svg>
                <span className="hidden sm:inline text-xs font-extrabold tracking-wide whitespace-nowrap">
                  Festival Chat<span className="hub-agent hidden"> &middot; AI Agent</span>
                </span>
              </>
            )}
          </button>
          {!open && (
            <button
              type="button"
              onClick={dismissWidget}
              aria-label="Dismiss support chat"
              title="Dismiss"
              className="absolute -top-1.5 -right-1.5 w-5.5 h-5.5 rounded-full bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200 dark:border-white/15 text-slate-500 dark:text-slate-300 flex items-center justify-center shadow-md hover:text-red-500 hover:border-red-300 transition-colors"
            >
              <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
          )}
        </div>
      </div>

      <AnimatePresence>
      {open && (
        <motion.div
          id="festival-assistant"
          role="region"
          aria-label={title}
          onKeyDown={event => {
            if (event.key === "Escape") {
              event.stopPropagation();
              closeWidget();
              document.querySelector<HTMLButtonElement>('[aria-controls="festival-assistant"]')?.focus();
            }
          }}
          initial={{ opacity: 0, y: 18, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 14, scale: 0.97 }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          className="fixed bottom-24 right-5 z-[160] w-[92vw] max-w-[404px] max-h-[min(650px,78vh)] flex flex-col rounded-3xl shadow-[0_30px_80px_rgba(8,6,28,0.6)] border border-violet-400/25 bg-white/92 dark:bg-[#090c1e]/92 backdrop-blur-2xl overflow-hidden"
        >
          {/* Cosmic Header with Glowing AI Bot Avatar Orb */}
          <div
            className="relative flex items-center gap-3 px-4 py-4 shrink-0 text-white overflow-hidden border-b border-white/15"
            style={{ background: "linear-gradient(125deg, #4c1d95 0%, #6d28d9 48%, #a21caf 100%)" }}
          >
            <div className="pointer-events-none absolute -right-10 -top-10 w-36 h-36 rounded-full bg-fuchsia-400/25 blur-2xl" />
            {view !== "menu" && (
              <button onClick={goBack} aria-label="Back" className="relative z-10 p-1.5 -ml-1 rounded-full bg-white/12 hover:bg-white/22 transition-colors shrink-0 cursor-pointer">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" /></svg>
              </button>
            )}
            <div className="relative z-10 w-10 h-10 rounded-full bg-linear-to-br from-violet-400 to-fuchsia-500 border border-white/40 shadow-[0_0_20px_rgba(192,132,252,0.7)] flex items-center justify-center shrink-0">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 15a2 2 0 01-2 2H7l-4 4V6a2 2 0 012-2h14a2 2 0 012 2v9z" />
              </svg>
            </div>
            <div className="relative z-10 min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <p className="text-sm font-black tracking-tight truncate">{title}</p>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold bg-emerald-500/20 text-emerald-200 border border-emerald-400/40 shrink-0">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-300 animate-pulse" />
                  Instant Answers
                </span>
              </div>
              <p className="text-[11px] text-white/80 mt-0.5 truncate">
                {view === "menu" ? "AI Assistant · Available 24/7" : "BoxOfficeZone Concierge"}
              </p>
            </div>
            <button onClick={closeWidget} aria-label="Close" className="relative z-10 w-8 h-8 rounded-full flex items-center justify-center bg-white/12 hover:bg-white/22 transition-colors shrink-0 cursor-pointer">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
          </div>

          <div className="flex-1 overflow-y-auto">
            {!loaded ? (
              <div className="p-6 space-y-2.5">
                {[...Array(4)].map((_, i) => (
                  <div key={i} className="h-12 rounded-2xl bg-slate-200/60 dark:bg-white/[0.06] animate-pulse" />
                ))}
              </div>
            ) : view === "menu" ? (
              <div className="p-4 space-y-4">
                <div className="flex items-start gap-2.5">
                  <div className="w-8 h-8 rounded-full shrink-0 flex items-center justify-center text-white text-xs font-black shadow-md" style={{ background: "linear-gradient(135deg, var(--brand) 0%, #a21e83 100%)" }}>
                    BZ
                  </div>
                  <div className="rounded-2xl rounded-tl-sm px-3.5 py-2.5 text-sm text-slate-700 dark:text-slate-100 bg-white/80 dark:bg-white/[0.07] border border-slate-200/70 dark:border-white/12 backdrop-blur-md max-w-[85%] shadow-xs">
                    Welcome to BoxOfficeZone! Ask about submissions, passes, or select a topic below.
                  </div>
                </div>

                {/* Glowing Violet Search Input */}
                {categories.length > 0 && (
                  <div className="relative">
                    <svg className="w-4 h-4 text-violet-500 dark:text-violet-300 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                      <circle cx="11" cy="11" r="8" />
                      <path d="m21 21-4.35-4.35" />
                    </svg>
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search festival help, tickets, formats..."
                      aria-label="Search festival help"
                      className="w-full pl-10 pr-3.5 py-2.5 text-xs rounded-2xl bg-white/80 dark:bg-white/[0.06] border border-violet-400/35 text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-500/20"
                    />
                  </div>
                )}

                {searchQuery.trim() ? (
                  <div className="space-y-2">
                    {filteredQuestions.map(({ category, question }) => (
                      <button
                        key={question.id}
                        onClick={() => {
                          setCustomReply(null);
                          setActiveCategory(category);
                          setActiveQuestion(question);
                          setView("answer");
                        }}
                        className="w-full flex items-center gap-2.5 px-3.5 py-3 rounded-2xl border border-slate-200/80 dark:border-white/12 bg-white/75 dark:bg-white/[0.05] text-left text-xs font-semibold text-slate-700 dark:text-slate-100 hover:border-violet-400/50 hover:bg-primary/5 dark:hover:bg-white/[0.09] transition-all cursor-pointer"
                      >
                        <span className="flex-1">{question.question}</span>
                        <span className="text-[10px] font-bold text-accent shrink-0">{category.label}</span>
                      </button>
                    ))}
                    {filteredQuestions.length === 0 && (
                      <p className="text-xs text-slate-500 dark:text-slate-400 text-center py-4">
                        No matching answers.{" "}
                        <a href={supportFallbackHref} className="text-accent font-bold hover:underline">Contact Support</a>
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2.5">
                    {categories.map((c, idx) => {
                      const isLastOdd = idx === categories.length - 1 && categories.length % 2 === 1;
                      return (
                        <button
                          key={c.id}
                          onClick={() => pickCategory(c)}
                          className={`${isLastOdd ? "col-span-2 flex-row items-center" : "flex-col items-start"} flex gap-2.5 p-3.5 rounded-2xl border border-slate-200/80 dark:border-white/12 bg-white/75 dark:bg-white/[0.05] backdrop-blur-md text-left hover:border-violet-400/55 hover:bg-violet-500/8 dark:hover:bg-white/[0.09] hover:-translate-y-0.5 transition-all group cursor-pointer`}
                        >
                          <span className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 bg-violet-500/15 text-accent border border-violet-400/25 group-hover:scale-105 transition-transform">
                            <CategoryIcon icon={c.icon} className="w-4.5 h-4.5" />
                          </span>
                          <span className="text-xs sm:text-[13px] font-bold text-slate-800 dark:text-slate-100 leading-snug">
                            {c.label}
                          </span>
                        </button>
                      );
                    })}
                    {!categories.length && (
                      <p className="col-span-2 text-xs text-slate-400 text-center py-6">No topics available right now.</p>
                    )}
                  </div>
                )}
              </div>
            ) : view === "questions" && activeCategory ? (
              activeCategory.isSupportLink ? (
                <div className="p-4 space-y-4">
                  <div className="rounded-2xl p-4 bg-white/75 dark:bg-white/[0.06] border border-slate-200/70 dark:border-white/12">
                    <p className="text-sm text-slate-600 dark:text-slate-200 leading-relaxed">
                      {activeCategory.introText ?? "Need help? Our support team is here to assist you."}
                    </p>
                  </div>
                  <div className="flex flex-col gap-2">
                    {dashboardSupportUrl ? (
                      <>
                        <a
                          href={dashboardSupportUrl}
                          className="btn-red w-full text-center py-3 text-sm font-black rounded-full"
                        >
                          {activeCategory.ctaLabel || "Open Support Form"}
                        </a>
                        {activeCategory.supportEmail && (
                          <a href={`mailto:${activeCategory.supportEmail}`} className="text-xs text-center text-accent font-bold hover:underline">
                            Email us — {activeCategory.supportEmail}
                          </a>
                        )}
                      </>
                    ) : activeCategory.supportEmail ? (
                      <>
                        <a
                          href={`mailto:${activeCategory.supportEmail}`}
                          className="btn-red w-full text-center py-3 text-sm font-black rounded-full"
                        >
                          Email Us — {activeCategory.supportEmail}
                        </a>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 text-center">
                          Sign in to open a support ticket instead.
                        </p>
                      </>
                    ) : null}
                  </div>
                  {activeCategory.supportHours && (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 text-center border-t border-slate-200/70 dark:border-white/10 pt-3">
                      Support hours: {activeCategory.supportHours}
                    </p>
                  )}
                </div>
              ) : (
                <div className="p-4 space-y-2">
                  {activeCategory.questions.map((q) => (
                    <button
                      key={q.id}
                      onClick={() => pickQuestion(q)}
                      className="w-full flex items-center gap-2 px-3.5 py-3 rounded-2xl border border-slate-200/80 dark:border-white/12 bg-white/75 dark:bg-white/[0.05] text-left text-sm font-semibold text-slate-800 dark:text-slate-100 hover:border-violet-400/50 hover:bg-primary/5 dark:hover:bg-white/[0.09] transition-all group cursor-pointer"
                    >
                      <span className="flex-1">{q.question}</span>
                      <svg className="w-4 h-4 text-slate-400 dark:text-slate-500 group-hover:text-accent shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /></svg>
                    </button>
                  ))}
                  {!activeCategory.questions.length && (
                    <p className="text-xs text-slate-400 text-center py-6">No questions here yet.</p>
                  )}
                  <div className="pt-2 text-center">
                    <a href={supportFallbackHref} className="text-xs font-bold text-accent hover:underline">
                      Still can&apos;t find your answer? Contact Support
                    </a>
                  </div>
                </div>
              )
            ) : view === "answer" && (activeQuestion || customReply) ? (
              <div className="p-4 space-y-4">
                <div className="flex items-start gap-2.5 justify-end">
                  <div className="bg-linear-to-br from-brand to-accent-end rounded-2xl rounded-tr-sm px-4 py-2.5 text-sm font-bold text-white max-w-[85%] shadow-md">
                    {customReply?.prompt ?? activeQuestion?.question}
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <div className="w-8 h-8 rounded-full shrink-0 flex items-center justify-center text-white text-xs font-black shadow-md" style={{ background: "linear-gradient(135deg, var(--brand) 0%, #a21e83 100%)" }}>
                    BZ
                  </div>
                  <div className="bg-white/85 dark:bg-white/[0.07] border border-slate-200/75 dark:border-white/12 backdrop-blur-md rounded-2xl rounded-tl-sm px-4 py-3 text-sm text-slate-700 dark:text-slate-100 leading-relaxed max-w-[85%] shadow-xs space-y-2">
                    <p>{customReply?.answer ?? activeQuestion?.answer}</p>
                  </div>
                </div>

                {/* Quick-reply pills when viewing an answer */}
                {activeCategory && activeCategory.questions.length > 1 && (
                  <div className="flex flex-wrap gap-1.5 pl-10">
                    {activeCategory.questions
                      .filter((q) => q.id !== activeQuestion?.id)
                      .slice(0, 3)
                      .map((q) => (
                        <button
                          key={q.id}
                          type="button"
                          onClick={() => pickQuestion(q)}
                          className="text-left text-[11px] font-semibold px-3 py-1.5 rounded-full bg-violet-500/10 text-accent border border-violet-400/25 hover:border-violet-400/60 transition-colors cursor-pointer"
                        >
                          {q.question}
                        </button>
                      ))}
                  </div>
                )}

                <div className="pt-3 text-center border-t border-slate-200/70 dark:border-white/10">
                  <a href={supportFallbackHref} className="text-xs font-bold text-accent hover:underline">
                    Still need help? Contact Support
                  </a>
                </div>
              </div>
            ) : null}
          </div>

          {/* Bottom Composer Input Bar */}
          <form
            onSubmit={handleComposerSubmit}
            className="shrink-0 p-3 border-t border-slate-200/75 dark:border-white/12 bg-white/85 dark:bg-[#070918]/90 backdrop-blur-xl flex items-center gap-2"
          >
            <input
              type="text"
              value={composerText}
              onChange={(e) => setComposerText(e.target.value)}
              placeholder="Ask anything about BoxOfficeZone..."
              aria-label="Ask anything about BoxOfficeZone"
              className="flex-1 min-w-0 px-3.5 py-2 rounded-full text-xs bg-slate-100/90 dark:bg-white/[0.06] border border-slate-200/80 dark:border-white/12 text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-violet-400"
            />
            <button
              type="submit"
              aria-label="Send question"
              disabled={!loaded || !composerText.trim()}
              className="w-9 h-9 rounded-full btn-red flex items-center justify-center shrink-0 disabled:opacity-40 cursor-pointer"
            >
              <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" />
              </svg>
            </button>
          </form>
        </motion.div>
      )}
      </AnimatePresence>
    </>
  );
}
