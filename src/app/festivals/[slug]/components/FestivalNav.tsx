"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";

type Tab = { id: string; label: string };

function useIsWide() {
  return useSyncExternalStore(
    (callback) => {
      const media = window.matchMedia("(min-width: 1024px)");
      media.addEventListener("change", callback);
      return () => media.removeEventListener("change", callback);
    },
    () => window.matchMedia("(min-width: 1024px)").matches,
    () => false
  );
}

export default function FestivalNav({
  action,
  tabs,
  activeTab,
  onTabClick,
}: {
  action?: React.ReactNode;
  tabs: Tab[];
  activeTab: string;
  onTabClick: (id: string) => void;
}) {
  const [stuck, setStuck] = useState(false);
  const isWide = useIsWide();
  const navRef = useRef<HTMLDivElement>(null);
  const stripRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onScroll = () => setStuck(window.scrollY > 380);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Centre the active tab button inside the horizontally scrollable strip.
  //
  // This deliberately moves `scrollLeft` by hand instead of calling
  // scrollIntoView: that scrolls EVERY scrollable ancestor including the
  // document, and since `activeTab` is driven by the page's scroll-spy
  // observer, each new section would smooth-scroll the window back up and
  // fight the reader on the way down. Nothing here can touch vertical scroll.
  useEffect(() => {
    const strip = stripRef.current;
    const btn = activeRef.current;
    if (!strip || !btn) return;

    const stripBox = strip.getBoundingClientRect();
    const btnBox = btn.getBoundingClientRect();
    // Offset that would put the button in the middle of the visible strip,
    // clamped to the strip's own scroll range.
    const delta = btnBox.left - stripBox.left - (stripBox.width - btnBox.width) / 2;
    const max = strip.scrollWidth - strip.clientWidth;
    const left = Math.max(0, Math.min(strip.scrollLeft + delta, max));
    if (Math.abs(left - strip.scrollLeft) < 1) return;

    strip.scrollTo({ left, behavior: "smooth" });
  }, [activeTab]);

  return (
    <div
      ref={navRef}
      className={`sticky top-[76px] z-40 transition-all duration-300 py-2.5 ${
        stuck
          ? "bg-white/90 dark:bg-[#070813]/90 backdrop-blur-2xl border-b border-slate-200 dark:border-white/12 shadow-lg"
          : "bg-white/75 dark:bg-[#070813]/75 backdrop-blur-xl border-b border-slate-200/50 dark:border-white/10"
      }`}
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center gap-3">
        <div
          ref={stripRef}
          className="min-w-0 flex-1 flex items-center gap-1.5 overflow-x-auto no-scrollbar p-1 rounded-full bg-slate-100/80 dark:bg-white/[0.05] border border-slate-200/70 dark:border-white/10"
        >
          {tabs.map(({ id, label }) => {
            const isActive = activeTab === id || (
              isWide &&
              (activeTab === "dates" || activeTab === "categories") &&
              (id === "dates" || id === "categories")
            );
            return (
              <button
                key={id}
                aria-current={isActive ? "location" : undefined}
                ref={activeTab === id ? activeRef : null}
                onClick={() => onTabClick(id)}
                className={`relative shrink-0 px-3 py-1.5 rounded-full text-xs sm:text-[13px] font-bold transition-all duration-200 whitespace-nowrap cursor-pointer ${
                  isActive
                    ? "bg-white dark:bg-white/14 text-slate-900 dark:text-white shadow-sm border border-violet-400/30"
                    : "text-slate-500 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-white/50 dark:hover:bg-white/[0.06]"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
        {action}
      </div>
    </div>
  );
}
