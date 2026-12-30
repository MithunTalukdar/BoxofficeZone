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

export default function ProfileNav({
  tabs,
  activeTab,
  onTabClick,
}: {
  tabs: Tab[];
  activeTab: string | string[];
  onTabClick: (id: string) => void;
}) {
  const activeIds = Array.isArray(activeTab) ? activeTab : [activeTab];
  const [stuck, setStuck] = useState(false);
  const isWide = useIsWide();
  const navRef = useRef<HTMLDivElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const activeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onScroll = () => setStuck(window.scrollY > 380);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Scroll active tab button into view inside the scrollable nav — scrolls
  // only the nav's own horizontal strip (scrollerRef). `scrollIntoView` on
  // the button itself walks up to the window as its "nearest" vertical
  // scroll container (this nav has no vertical overflow of its own), and
  // during the sticky nav's transition can force the whole page to jump
  // scroll position while the visitor is scrolling — hence computing the
  // horizontal offset manually and calling scrollTo on scrollerRef alone.
  useEffect(() => {
    const scroller = scrollerRef.current;
    const btn = activeRef.current;
    if (!scroller || !btn) return;
    const target = btn.offsetLeft - scroller.clientWidth / 2 + btn.offsetWidth / 2;
    scroller.scrollTo({ left: target, behavior: "smooth" });
  }, [activeIds.join(",")]);

  return (
    <div
      ref={navRef}
      className={`sticky top-[72px] z-40 transition-all duration-300 ${
        stuck
          ? "bg-white/95 dark:bg-slate-950/95 backdrop-blur-xl border-b border-slate-200 dark:border-slate-800 shadow-sm"
          : "bg-white/80 dark:bg-slate-950/80 backdrop-blur-md border-b border-slate-200/50 dark:border-slate-800/50"
      }`}
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div ref={scrollerRef} className="flex items-center gap-0 overflow-x-auto no-scrollbar">
          {tabs.map(({ id, label }) => {
            const isActive = activeIds.includes(id);
            return (
              <button
                key={id}
                ref={isActive ? activeRef : null}
                onClick={() => onTabClick(id)}
                className={`relative shrink-0 px-4 py-4 text-sm font-semibold transition-colors duration-200 whitespace-nowrap ${
                  isActive
                    ? "text-red dark:text-red font-bold"
                    : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                }`}
              >
                {label}
                {isActive && (
                  <span className="absolute bottom-0 left-4 right-4 h-0.5 bg-red rounded-full" />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
