"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import * as Icons from "lucide-react";
import CustomMarkdown from "./CustomMarkdown";
import { usePageDict } from "@/context/LanguageContext";
import { pageDictionaries } from "@/lib/i18n/pages/terms";

// Structural (non-translatable) document/category metadata — the actual
// translated title/description/searchTags/lastUpdated/body text comes from
// the terms i18n dict, keyed by the same slugs used here.
const CATEGORY_STRUCTURE: { id: "general" | "privacy" | "financial" | "regulations"; slugs: string[] }[] = [
  { id: "general", slugs: ["terms-of-use", "terms-and-conditions", "legal-notice", "about-us"] },
  { id: "privacy", slugs: ["privacy-policy", "data-policy", "cookie-settings"] },
  { id: "financial", slugs: ["pricing-policy", "membership-terms", "refund-and-cancellation-policy"] },
  { id: "regulations", slugs: ["terms-of-festivals", "terms-of-submitters", "deactivation-policy", "support"] },
];

const ICON_NAMES = {
  "terms-of-use": "FileText",
  "terms-and-conditions": "FileText",
  "legal-notice": "Scale",
  "about-us": "Info",
  "privacy-policy": "Shield",
  "data-policy": "Database",
  "cookie-settings": "Cookie",
  "pricing-policy": "CreditCard",
  "membership-terms": "Layers",
  "refund-and-cancellation-policy": "RefreshCw",
  "terms-of-festivals": "Award",
  "terms-of-submitters": "UserCheck",
  "deactivation-policy": "UserX",
  support: "HelpCircle",
} as const;

// Helper component to dynamically render Lucide icons by name
function DynamicIcon({ name, className }: { name: (typeof ICON_NAMES)[keyof typeof ICON_NAMES]; className?: string }) {
  const IconComponent = Icons[name];
  if (!IconComponent) return <Icons.FileText className={className} />;
  return <IconComponent className={className} />;
}

export default function TermsClient() {
  const t = usePageDict(pageDictionaries);
  const searchParams = useSearchParams();
  const router = useRouter();

  // Active tab state driven by URL parameters (fallback to 'terms-of-use')
  const activeSlug = searchParams.get("tab") || "terms-of-use";

  // Local state for UI search, mobile menu, and share notification
  const [searchQuery, setSearchQuery] = useState("");
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [copiedSlug, setCopiedSlug] = useState(false);
  const [activeHeadingId, setActiveHeadingId] = useState("");

  const contentRef = useRef<HTMLDivElement>(null);

  // Translated categories/documents, built from the static structure above
  // plus the current locale's dictionary text.
  const policyCategories = useMemo(() => {
    return CATEGORY_STRUCTURE.map((cat) => ({
      id: cat.id,
      title: t.categories[cat.id].title,
      description: t.categories[cat.id].description,
      items: cat.slugs.map((slug) => {
        const doc = t.documents[slug as keyof typeof t.documents];
        return {
          slug,
          iconName: ICON_NAMES[slug as keyof typeof ICON_NAMES] ?? "FileText",
          title: doc.title,
          description: doc.description,
          searchTags: doc.searchTags,
          lastUpdated: doc.lastUpdated,
          body: doc.body,
        };
      }),
    }));
  }, [t]);

  const allPolicyDocuments = useMemo(
    () => policyCategories.flatMap((category) => category.items),
    [policyCategories]
  );

  // Find the active document
  const activeDoc = useMemo(() => {
    return allPolicyDocuments.find((doc) => doc.slug === activeSlug) || allPolicyDocuments[0];
  }, [activeSlug, allPolicyDocuments]);

  const docMetadata = useMemo(() => {
    return { title: activeDoc.title, lastUpdated: activeDoc.lastUpdated };
  }, [activeDoc]);

  const bodyContent = activeDoc.body;

  // Table of Contents headings parsing
  const headings = useMemo(() => {
    const headingLines = bodyContent.split("\n").filter(line => line.trim().startsWith("### "));
    return headingLines.map(line => {
      const text = line.replace("### ", "").trim();
      const id = text
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");
      return { text, id };
    });
  }, [bodyContent]);

  // Filter documents in real-time based on title, description, and search tags
  const filteredCategories = useMemo(() => {
    if (!searchQuery.trim()) return policyCategories;

    const query = searchQuery.toLowerCase().trim();
    return policyCategories
      .map(category => {
        const matchingItems = category.items.filter(item => {
          return (
            item.title.toLowerCase().includes(query) ||
            item.description.toLowerCase().includes(query) ||
            item.searchTags.some(tag => tag.toLowerCase().includes(query))
          );
        });
        return {
          ...category,
          items: matchingItems
        };
      })
      .filter(category => category.items.length > 0);
  }, [searchQuery, policyCategories]);

  // Synchronize Scrollspy for Table of Contents
  useEffect(() => {
    const handleScroll = () => {
      if (!headings.length) return;

      const scrollPosition = window.scrollY + 120; // 120px offset
      let currentActiveId = headings[0].id;

      for (let i = 0; i < headings.length; i++) {
        const element = document.getElementById(headings[i].id);
        if (element) {
          const top = element.offsetTop;
          if (scrollPosition >= top) {
            currentActiveId = headings[i].id;
          } else {
            break;
          }
        }
      }
      setActiveHeadingId(currentActiveId);
    };

    window.addEventListener("scroll", handleScroll);
    // Trigger once on mount/doc change
    setTimeout(handleScroll, 100);

    return () => window.removeEventListener("scroll", handleScroll);
  }, [headings, activeSlug]);

  // Lock body scroll when mobile policies drawer is open
  useEffect(() => {
    if (isMobileMenuOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    // Cleanup body overflow on unmount
    return () => {
      document.body.style.overflow = "";
    };
  }, [isMobileMenuOpen]);

  // Update tab in URL
  const handleTabChange = (slug: string) => {
    router.push(`/terms?tab=${slug}`, { scroll: false });
    setIsMobileMenuOpen(false);
    // Smooth scroll to top of reader card on tab click
    if (contentRef.current) {
      window.scrollTo({
        top: contentRef.current.offsetTop - 100,
        behavior: "smooth"
      });
    }
  };

  // Copy current URL to clipboard
  const handleShare = () => {
    const shareUrl = `${window.location.origin}/terms?tab=${activeDoc.slug}`;
    navigator.clipboard.writeText(shareUrl).then(() => {
      setCopiedSlug(true);
      setTimeout(() => setCopiedSlug(false), 2500);
    });
  };

  // Print current active document
  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="policy-page min-h-screen bg-slate-50 dark:bg-black relative pb-20 transition-colors duration-300">
      {/* Constrained Orbs Overflow Container */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
        {/* Decorative Orbs */}
        <div className="orb bg-red w-[400px] h-[400px] -top-40 -left-40 dark:opacity-20" />
        <div className="orb bg-blue-500 w-[500px] h-[500px] top-[40%] right-[-100px] dark:opacity-[0.08]" />
      </div>

      {/* Hero Header Area */}
      <div className="relative pt-32 pb-16 px-4 sm:px-6 lg:px-8 text-center border-b border-slate-200/50 dark:border-slate-800/40 hero-gradient">
        <div className="max-w-4xl mx-auto z-10 relative">
          <motion.span
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="section-label mb-4"
          >
            {t.heroLabel}
          </motion.span>
          <motion.h1
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="text-4xl sm:text-5xl font-black text-slate-900 dark:text-white tracking-tight mb-4"
          >
            {t.heroTitlePrefix} <span className="text-gradient">{t.heroTitleHighlight}</span>
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="text-slate-500 dark:text-slate-400 text-lg max-w-2xl mx-auto leading-relaxed mb-8 font-medium"
          >
            {t.heroSubtitle}
          </motion.p>

          {/* Sleek Search Bar */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="max-w-xl mx-auto relative glass dark:bg-slate-900/60 rounded-2xl shadow-xl border border-slate-200/60 dark:border-slate-800 p-1.5 flex items-center"
          >
            <Icons.Search className="w-5 h-5 text-slate-400 ml-4 shrink-0" />
            <input
              type="text"
              placeholder={t.searchPlaceholder}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-transparent border-0 outline-none text-slate-800 dark:text-slate-100 font-medium px-4 py-3 placeholder:text-slate-400/80 text-[15px]"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="p-1 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 mr-2 transition-colors text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <Icons.X className="w-4 h-4" />
              </button>
            )}
          </motion.div>
        </div>
      </div>

      {/* Main Content Grid Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">

          {/* ── LEFT COLUMN: DESKTOP STICKY SIDEBAR (Col span 3) ── */}
          <div className="hidden lg:block lg:col-span-3 sticky top-28 max-h-[calc(100vh-140px)] overflow-y-auto no-scrollbar pr-2">
            <div className="space-y-6">
              {filteredCategories.length > 0 ? (
                filteredCategories.map((category) => (
                  <div key={category.id} className="space-y-2.5">
                    <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 dark:text-slate-500 pl-3">
                      {category.title}
                    </h4>
                    <div className="space-y-1">
                      {category.items.map((item) => {
                        const isActive = item.slug === activeDoc.slug;
                        return (
                          <button
                            key={item.slug}
                            onClick={() => handleTabChange(item.slug)}
                            className={`w-full text-left flex gap-3.5 items-center px-4 py-3.5 rounded-xl transition-all relative font-semibold text-[14px] ${isActive
                              ? "text-white bg-linear-to-r from-primary to-primary-dark shadow-md dark:shadow-blue-900/10"
                              : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/70 dark:hover:bg-slate-900/50"
                              }`}
                          >
                            <DynamicIcon
                              name={item.iconName}
                              className={`w-[18px] h-[18px] shrink-0 ${isActive ? "text-white" : "text-slate-400 group-hover:text-slate-900"}`}
                            />
                            <span className="truncate">{item.title}</span>

                            {isActive && (
                              <motion.span
                                layoutId="activeSidebarIndicator"
                                className="absolute right-3.5 w-1.5 h-1.5 rounded-full bg-white"
                                transition={{ type: "spring", stiffness: 380, damping: 30 }}
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-10 px-4 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800">
                  <Icons.Search className="w-8 h-8 text-slate-300 dark:text-slate-700 mx-auto mb-3" />
                  <p className="text-slate-500 dark:text-slate-400 text-sm font-semibold">{t.noPoliciesMatched}</p>
                </div>
              )}
            </div>
          </div>

          {/* ── CENTER + RIGHT COLUMNS: READER AND TOC (Col span 9) ── */}
          <div ref={contentRef} className="col-span-1 lg:col-span-9 grid grid-cols-1 md:grid-cols-12 gap-8 items-start">

            {/* Main Policy Document Card (Col span 9 on medium screens, full on mobile) */}
            <div className="col-span-1 md:col-span-9 lg:col-span-9">

              {/* Mobile selector for policies (lg:hidden, sits directly above content) */}
              <div className="lg:hidden mb-5">
                <button
                  onClick={() => setIsMobileMenuOpen(true)}
                  className="w-full flex items-center justify-between bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl px-5 py-4 text-slate-800 dark:text-slate-200 font-bold shadow-xs hover:bg-slate-50 dark:hover:bg-slate-800/20 transition-all cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-red dark:text-blue-400 shrink-0">
                      <DynamicIcon name={activeDoc.iconName} className="w-[16px] h-[16px]" />
                    </div>
                    <span className="text-sm font-semibold">{activeDoc.title}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-400 dark:text-slate-500">
                    <span>{t.browsePolicies}</span>
                    <Icons.ChevronRight className="w-4 h-4 transform rotate-90" />
                  </div>
                </button>
              </div>

              <motion.div
                key={activeDoc.slug}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4 }}
                className="bg-white dark:bg-slate-900/20 rounded-3xl border border-slate-200/60 dark:border-slate-800/80 shadow-md shadow-slate-100/50 dark:shadow-none p-6 md:p-8 lg:p-10 relative overflow-hidden"
              >
                {/* Print/Share Toolbar */}
                <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800/80 pb-6 mb-8 gap-4 flex-wrap">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-150 dark:border-slate-800 flex items-center justify-center text-red dark:text-blue-400 shrink-0">
                      <DynamicIcon name={activeDoc.iconName} className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="text-2xl font-black text-slate-900 dark:text-white leading-tight font-serif">
                        {docMetadata.title.split("&").reduce<React.ReactNode[]>((acc, part, i, arr) => {
                          acc.push(part);
                          if (i < arr.length - 1) acc.push(<span key={i} className="font-sans font-normal">&amp;</span>);
                          return acc;
                        }, [])}
                      </h2>
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-400 dark:text-slate-500 mt-1">
                        <Icons.Calendar className="w-3.5 h-3.5" />
                        <span>{t.lastUpdatedLabel} {docMetadata.lastUpdated}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-2 shrink-0">
                    <button
                      onClick={handleShare}
                      className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-transparent text-slate-600 dark:text-slate-300 transition-all hover:bg-slate-50 dark:hover:bg-slate-800 relative cursor-pointer"
                      title={t.copyShareLinkTitle}
                    >
                      <Icons.Share2 className="w-4 h-4" />
                      <span>{copiedSlug ? t.linkCopied : t.shareLink}</span>
                      {/* {copiedSlug && (
                        <motion.div
                          initial={{ opacity: 0, scale: 0.9 }}
                          animate={{ opacity: 1, scale: 1 }}
                          className="absolute -top-10 left-1/2 -translate-x-1/2 bg-slate-900 dark:bg-white text-white dark:text-black text-[10px] py-1 px-2.5 rounded-md font-bold shadow-md whitespace-nowrap pointer-events-none"
                        >
                          Copied to Clipboard!
                        </motion.div>
                      )} */}
                    </button>
                    <button
                      onClick={handlePrint}
                      className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-transparent text-slate-600 dark:text-slate-300 transition-all hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                      title={t.printDocumentTitle}
                    >
                      <Icons.Printer className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Markdown Parser Area */}
                <div className="policy-prose-wrap">
                  <CustomMarkdown content={bodyContent} />
                </div>
              </motion.div>
            </div>

            {/* ── RIGHT PANEL: TABLE OF CONTENTS (Col span 3) ── */}
            {headings.length > 0 && (
              <div className="hidden md:block md:col-span-3 sticky top-28 max-h-[calc(100vh-140px)] overflow-y-auto overflow-x-hidden pl-4 border-l border-slate-200/60 dark:border-slate-800/60">
                <div className="space-y-4">
                  <h4 className="text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500 flex items-center gap-1.5">
                    <Icons.Menu className="w-3.5 h-3.5" />
                    <span>{t.tableOfContents}</span>
                  </h4>
                  <nav className="space-y-3">
                    {headings.map((heading) => {
                      const isActive = heading.id === activeHeadingId;
                      return (
                        <a
                          key={heading.id}
                          href={`#${heading.id}`}
                          onClick={(e) => {
                            e.preventDefault();
                            document.getElementById(heading.id)?.scrollIntoView({
                              behavior: "smooth"
                            });
                          }}
                          className={`block text-[13px] leading-relaxed transition-all font-semibold hover:translate-x-0.5 transform ${isActive
                            ? "text-red dark:text-blue-400 pl-2 border-l-2 border-red dark:border-blue-400"
                            : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 pl-0"
                            }`}
                        >
                          {heading.text}
                        </a>
                      );
                    })}
                  </nav>
                </div>
              </div>
            )}

          </div>

        </div>
      </div>

      {/* ── MOBILE ACCESSIBILITY: FLOAT MENU ICON ── */}
      <div className="lg:hidden fixed bottom-4 right-4 z-50">
        <button
          onClick={() => setIsMobileMenuOpen(true)}
          className="flex items-center justify-center bg-linear-to-r from-primary to-primary-dark text-white rounded-full shadow-2xl hover:scale-105 active:scale-95 transition-all cursor-pointer w-14 h-14"
          aria-label={t.browsePoliciesAria}
        >
          <Icons.Menu className="w-5 h-5" />
        </button>
      </div>

      <AnimatePresence>
        {isMobileMenuOpen && (
          <div className="lg:hidden fixed inset-0 z-50 overflow-hidden">
            {/* Overlay */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.6 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsMobileMenuOpen(false)}
              className="absolute inset-0 bg-black backdrop-blur-xs"
            />
            {/* Drawer */}
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 220 }}
              className="absolute right-0 top-0 bottom-0 w-full max-w-sm bg-white dark:bg-slate-950 shadow-2xl p-6 overflow-y-auto flex flex-col"
            >
              <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-900 pb-4 mb-6">
                <span className="text-base font-extrabold text-slate-800 dark:text-white">{t.allPolicies}</span>
                <button
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="p-1.5 rounded-full hover:bg-slate-100 dark:hover:bg-slate-900 transition-colors text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                >
                  <Icons.X className="w-5 h-5" />
                </button>
              </div>

              {/* Sidebar filter within Mobile drawer */}
              <div className="space-y-6 flex-1 pr-1">
                {filteredCategories.length > 0 ? (
                  filteredCategories.map((category) => (
                    <div key={category.id} className="space-y-2.5">
                      <h4 className="text-[10px] font-black uppercase tracking-wider text-slate-400 dark:text-slate-500 pl-2">
                        {category.title}
                      </h4>
                      <div className="space-y-1">
                        {category.items.map((item) => {
                          const isActive = item.slug === activeDoc.slug;
                          return (
                            <button
                              key={item.slug}
                              onClick={() => handleTabChange(item.slug)}
                              className={`w-full text-left flex gap-3 items-center px-4 py-3 rounded-xl transition-all relative font-bold text-[13.5px] ${isActive
                                ? "text-white bg-linear-to-r from-primary to-primary-dark shadow-md shadow-blue-500/10"
                                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/70 dark:hover:bg-slate-900/50"
                                }`}
                            >
                              <DynamicIcon name={item.iconName} className="w-[16px] h-[16px]" />
                              <span>{item.title}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-12 px-4 rounded-xl border border-dashed border-slate-200 dark:border-slate-800">
                    <Icons.Search className="w-8 h-8 text-slate-300 dark:text-slate-700 mx-auto mb-3" />
                    <p className="text-slate-500 dark:text-slate-400 text-sm font-semibold">{t.noPoliciesMatchedShort}</p>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
