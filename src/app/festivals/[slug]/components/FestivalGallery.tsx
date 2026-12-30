"use client";

import { useState, useEffect } from "react";
import type { Festival } from "@/lib/data";
import { usePageDict } from "@/context/LanguageContext";
import { pageDictionaries } from "@/lib/i18n/pages/festivalDetail";

/* ── Icons ── */
function IconImage() {
  return (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
      <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
      <circle cx="8.5" cy="8.5" r="1.5" />
      <polyline points="21 15 16 10 5 21" />
    </svg>
  );
}

function IconArrowLeft() {
  return (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M19 12H5M12 19l-7-7 7-7" />
    </svg>
  );
}

// function SectionTitle({ children }: { children: React.ReactNode }) {
//   return (
//     <h2 className="font-serif tracking-tight text-2xl md:text-3xl font-bold text-slate-900 dark:text-white mb-8 flex items-center gap-3">
//       {children}
//     </h2>
//   );
// }

export default function FestivalGallery({ fest }: { fest: Festival }) {
  const t = usePageDict(pageDictionaries);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [isExpanded, setIsExpanded] = useState(false);
  const gallery = fest.gallery ?? [];

  const showPrev = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (lightboxIndex !== null && gallery.length > 0) {
      setLightboxIndex((prev) => (prev === null ? null : (prev - 1 + gallery.length) % gallery.length));
    }
  };

  const showNext = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (lightboxIndex !== null && gallery.length > 0) {
      setLightboxIndex((prev) => (prev === null ? null : (prev + 1) % gallery.length));
    }
  };

  useEffect(() => {
    if (lightboxIndex !== null) {
      document.body.style.overflow = "hidden";
      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === "ArrowLeft") {
          setLightboxIndex((prev) => (prev === null ? null : (prev - 1 + gallery.length) % gallery.length));
        } else if (e.key === "ArrowRight") {
          setLightboxIndex((prev) => (prev === null ? null : (prev + 1) % gallery.length));
        } else if (e.key === "Escape") {
          setLightboxIndex(null);
        }
      };
      window.addEventListener("keydown", handleKeyDown);
      return () => {
        window.removeEventListener("keydown", handleKeyDown);
      };
    } else {
      document.body.style.overflow = "unset";
    }
  }, [lightboxIndex, gallery.length]);

  if (gallery.length === 0) return null;

  // Up front: the organizer's featured images (default: the first 4). "View all"
  // opens every image they uploaded (up to 20).
  const featured = fest.galleryFeatured && fest.galleryFeatured.length > 0 ? fest.galleryFeatured : gallery.slice(0, 4);
  const hasMore = gallery.length > featured.length;
  const displayedImages = isExpanded ? gallery : featured;

  return (
    <div>
      {/* Grid view */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {displayedImages.map((src, i) => {
          const isLastItemAndHasMore = !isExpanded && hasMore && i === displayedImages.length - 1;
          const remainingCount = gallery.length - featured.length;

          return (
            <div
              key={i}
              className="event-card rounded-lg overflow-hidden cursor-pointer group relative aspect-video"
              onClick={() => {
                if (isLastItemAndHasMore) {
                  setIsExpanded(true);
                } else {
                  setLightboxIndex(isExpanded ? i : Math.max(0, gallery.indexOf(src)));
                }
              }}
            >
              <img
                src={src}
                alt={`${fest.name} gallery ${i + 1}`}
                className="event-img w-full h-full object-cover rounded-lg"
                loading="lazy"
              />

              {isLastItemAndHasMore ? (
                /* "View All +Remaining" overlay */
                <div className="absolute inset-0 bg-slate-950/40 group-hover:bg-slate-950/70 transition-all duration-300 rounded-lg flex flex-col items-center justify-center p-3 text-center">
                  <span className="text-slate-300 text-base md:text-lg font-light tracking-wide transition-all duration-300 opacity-0 group-hover:opacity-100 drop-shadow-sm transform translate-y-1 group-hover:translate-y-0">
                    {t.gallery.moreCount.replace("{count}", String(remainingCount))}
                  </span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsExpanded(true);
                    }}
                    className="mt-2 px-3 py-1.5 border border-white/50 hover:border-white hover:bg-white/10 text-white rounded-lg text-[10px] md:text-xs font-semibold transition-all transform translate-y-1 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 duration-300"
                  >
                    {t.gallery.viewAll}
                  </button>
                </div>
              ) : (
                /* Regular hover overlay */
                <div className="absolute inset-0 bg-slate-900/0 group-hover:bg-slate-900/30 transition-colors duration-300 rounded-lg flex items-center justify-center">
                  <svg
                    className="w-8 h-8 text-white opacity-0 group-hover:opacity-100 transition-opacity duration-300 drop-shadow-lg"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    viewBox="0 0 24 24"
                  >
                    <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
                  </svg>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {isExpanded && hasMore && (
        <div className="mt-6 flex justify-center">
          <button
            onClick={() => setIsExpanded(false)}
            className="px-5 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors shadow-sm text-xs"
          >
            {t.gallery.showLess}
          </button>
        </div>
      )}

      {/* Lightbox */}
      {lightboxIndex !== null && (
        <div
          className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/95 backdrop-blur-md p-4"
          onClick={() => setLightboxIndex(null)}
        >
          {/* Close button */}
          <button
            className="fixed top-6 right-6 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors z-[130]"
            onClick={(e) => {
              e.stopPropagation();
              setLightboxIndex(null);
            }}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>

          {/* Previous Button */}
          <button
            className="fixed left-6 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors z-[130] hover:scale-105 active:scale-95"
            onClick={showPrev}
            title={t.gallery.previousImage}
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
          </button>

          {/* Image */}
          <img
            src={gallery[lightboxIndex]}
            alt={t.gallery.lightboxAlt}
            className="max-w-full max-h-[80vh] sm:max-h-[85vh] object-contain rounded-lg shadow-2xl relative z-[120] select-none"
            onClick={(e) => e.stopPropagation()}
          />

          {/* Next Button */}
          <button
            className="fixed right-6 top-1/2 -translate-y-1/2 w-12 h-12 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors z-[130] hover:scale-105 active:scale-95"
            onClick={showNext}
            title={t.gallery.nextImage}
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>
          </button>

          {/* Counter */}
          <div className="fixed bottom-6 left-1/2 -translate-x-1/2 bg-black/60 backdrop-blur-sm text-white/95 text-xs px-3.5 py-1.5 rounded-full font-semibold z-[130] border border-white/15 shadow-lg select-none">
            {lightboxIndex + 1} / {gallery.length}
          </div>
        </div>
      )}
    </div>
  );
}
