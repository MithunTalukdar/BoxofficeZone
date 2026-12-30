"use client";

import { useState, useEffect } from "react";
import type { Festival, FestivalReview } from "@/lib/data";
import { usePageDict } from "@/context/LanguageContext";
import { pageDictionaries } from "@/lib/i18n/pages/festivalDetail";

type ReviewCriterion = { id: string; key: string; label: string; sortOrder: number; active: boolean };

/* ── Icons ── */
function IconStarFull() {
  return (
    <svg className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    </svg>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="font-sans tracking-tight text-2xl md:text-2xl text-slate-900 dark:text-white flex items-center gap-2.5">
      {children}
    </h2>
  );
}

function StarRow({ rating, size = "w-3.5 h-3.5" }: { rating: number; size?: string }) {
  return (
    <div className="flex items-center gap-0.5 shrink-0">
      {Array.from({ length: 5 }).map((_, i) => (
        <svg
          key={i}
          className={`${size} ${i < rating ? "text-orange-500" : "text-slate-250 dark:text-slate-800"}`}
          fill="currentColor"
          viewBox="0 0 24 24"
        >
          <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
        </svg>
      ))}
    </div>
  );
}

export default function FestivalReviews({ fest, isOrganizerViewer = false }: { fest: Festival; isOrganizerViewer?: boolean }) {
  const t = usePageDict(pageDictionaries);
  const [reviews, setReviews] = useState<FestivalReview[]>(fest.reviews ?? []);
  const [criteria, setCriteria] = useState<ReviewCriterion[]>([]);
  const [sortBy, setSortBy] = useState<"newest" | "highest" | "lowest">("newest");
  const [filterStars, setFilterStars] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [isExpanded, setIsExpanded] = useState(false);
  const [isWriteModalOpen, setIsWriteModalOpen] = useState(false);

  useEffect(() => {
    fetch("/api/v1/review-criteria")
      .then((r) => r.json())
      .then((json) => setCriteria(json.data ?? []))
      .catch(() => setCriteria([]));
  }, []);

  // Form states
  const [newName, setNewName] = useState("");
  const [newText, setNewText] = useState("");
  const [newVisibility, setNewVisibility] = useState<"public" | "private" | "anonymous">("public");
  const [newOverall, setNewOverall] = useState(5);
  const [newSubRatings, setNewSubRatings] = useState<Record<string, number>>({});

  // Once the admin-configured categories load, default every one to 5 stars.
  useEffect(() => {
    if (criteria.length === 0) return;
    const t = setTimeout(() => {
      setNewSubRatings((prev) => {
        const next = { ...prev };
        for (const c of criteria) if (next[c.key] === undefined) next[c.key] = 5;
        return next;
      });
    }, 0);
    return () => clearTimeout(t);
  }, [criteria]);

  const currentMonthYear = () => {
    const d = new Date();
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    return `${months[d.getMonth()]} ${d.getFullYear()}`;
  };

  const handleReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newText.trim()) return;

    const newReview: FestivalReview = {
      name: newVisibility === "anonymous" ? "Anonymous" : newName,
      rating: newOverall,
      text: newText,
      date: currentMonthYear(),
      visibility: newVisibility,
      subRatings: { ...newSubRatings },
    };

    setReviews((prev) => [newReview, ...prev]);
    setIsWriteModalOpen(false);

    // Reset fields
    setNewName("");
    setNewText("");
    setNewVisibility("public");
    setNewOverall(5);
    setNewSubRatings(Object.fromEntries(criteria.map((c) => [c.key, 5])));
  };

  const hasReviews = reviews.length > 0;
  const avg = hasReviews ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : 0;
  const rounded = Math.round(avg * 10) / 10;

  // Distribution
  const dist = [5, 4, 3, 2, 1].map((star) => {
    const count = reviews.filter((r) => r.rating === star).length;
    const pct = hasReviews ? Math.round((count / reviews.length) * 100) : 0;
    return { star, count, pct };
  });

  // Sub-ratings calculations, averaged across whichever reviews recorded
  // that admin-configured category.
  const getSubRatingAverage = (key: string) => {
    const reviewsWithSub = reviews.filter((r) => r.subRatings && r.subRatings[key] !== undefined);
    if (reviewsWithSub.length === 0) return null;
    const sum = reviewsWithSub.reduce((s, r) => s + (r.subRatings![key] ?? 0), 0);
    return Math.round(sum / reviewsWithSub.length);
  };

  const subRatings = [
    { label: t.reviews.subRatingLabels.overall, rating: Math.round(avg) },
    ...criteria
      .map((c) => ({ label: c.label, rating: getSubRatingAverage(c.key) }))
      .filter((s): s is { label: string; rating: number } => s.rating !== null),
  ];

  // Filtering reviews
  const filteredReviews = reviews.filter((review) => {
    if (filterStars !== null && review.rating !== filterStars) {
      return false;
    }
    if (searchQuery.trim() !== "") {
      const q = searchQuery.toLowerCase();
      const nameMatch = review.name.toLowerCase().includes(q);
      const textMatch = review.text.toLowerCase().includes(q);
      return nameMatch || textMatch;
    }
    return true;
  });

  // Sorting reviews
  const sortedReviews = [...filteredReviews].sort((a, b) => {
    if (sortBy === "highest") {
      return b.rating - a.rating;
    }
    if (sortBy === "lowest") {
      return a.rating - b.rating;
    }
    // newest
    const dateA = new Date(a.date).getTime();
    const dateB = new Date(b.date).getTime();
    return dateB - dateA;
  });

  // Paginated/displayed reviews (only first 4 reviews show initially unless expanded)
  const displayedReviews = isExpanded ? sortedReviews : sortedReviews.slice(0, 4);

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <SectionTitle>
          <IconStarFull /> <span>{t.reviews.title}</span>
        </SectionTitle>

        <div className="flex flex-wrap items-center gap-3">
          {/* Search box */}
          <div className="relative flex-1 min-w-[200px] sm:flex-initial">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-slate-450">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </span>
            <input
              type="text"
              placeholder={t.reviews.searchPlaceholder}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg pl-9 pr-3 py-2.5 text-slate-700 dark:text-slate-300 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </div>

          {/* Sort dropdown */}
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400 shrink-0">{t.reviews.sort}</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as "newest" | "highest" | "lowest")}
              className="text-xs font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-2.5 py-2.5 text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            >
              <option value="newest">{t.reviews.sortNewest}</option>
              <option value="highest">{t.reviews.sortHighest}</option>
              <option value="lowest">{t.reviews.sortLowest}</option>
            </select>
          </div>
        </div>
      </div>

      {/* Summary dashboard */}
      <div className="glass rounded-lg p-6 mb-8">
        <div className="flex flex-col sm:flex-row gap-6 items-center sm:items-start">
          {/* Big score */}
          <div className="text-center shrink-0">
            <div className="text-6xl font-black text-slate-900 dark:text-white leading-none mb-1">
              {rounded}
            </div>
            <StarRow rating={Math.round(avg)} size="w-4 h-4 justify-center" />
            <p className="text-xs text-slate-400 mt-1.5">
              {reviews.length} {reviews.length !== 1 ? t.reviews.reviewPlural : t.reviews.reviewSingular}
            </p>
          </div>

          {/* Distribution bars */}
          <div className="flex-1 w-full space-y-1.5">
            {dist.map(({ star, count, pct }) => {
              const isSelected = filterStars === star;
              return (
                <button
                  key={star}
                  onClick={() => setFilterStars(isSelected ? null : star)}
                  className={`flex items-center gap-2 w-full text-left p-1 rounded-lg transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/40 group ${isSelected ? "bg-blue-50/50 dark:bg-blue-900/20" : ""
                    }`}
                >
                  <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 w-4 shrink-0">
                    {star}
                  </span>
                  <svg
                    className={`w-3.5 h-3.5 shrink-0 transition-colors ${isSelected
                      ? "text-orange-500"
                      : "text-slate-300 dark:text-slate-600 group-hover:text-orange-400"
                      }`}
                    fill="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                  </svg>
                  <div className="flex-1 h-2 rounded-full bg-slate-100 dark:bg-slate-850 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-700 ${isSelected ? "bg-orange-500" : "bg-orange-400 dark:bg-orange-500/80"
                        }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="text-xs text-slate-450 dark:text-slate-400 w-6 text-right shrink-0">
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Sub-ratings Grid matching screenshot */}
        <div className="mt-6 pt-6 border-t border-slate-100 dark:border-slate-800/60">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-16 gap-y-3.5">
            {subRatings.map((sub, sIdx) => (
              <div key={sIdx} className="flex items-center gap-4 text-sm">
                <span className="w-36 text-slate-650 dark:text-slate-400 font-medium shrink-0">
                  {sub.label}
                </span>
                <StarRow rating={sub.rating} size="w-4 h-4" />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Header and Write a Review Button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">
            {t.reviews.allReviews} ({reviews.length})
          </h3>
          {filteredReviews.length !== reviews.length && (
            <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">
              {t.reviews.showingOf.replace("{shown}", String(filteredReviews.length)).replace("{total}", String(reviews.length))}
            </p>
          )}
        </div>
        {!isOrganizerViewer && (
          <div className="flex flex-wrap items-center gap-3">
            {/* Write a Review Button */}
            <button
              onClick={() => setIsWriteModalOpen(true)}
              className="text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 transition-colors rounded-lg px-4 py-2.5 flex items-center gap-1.5 shadow-sm"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
              </svg>
              {t.reviews.writeReview}
            </button>
          </div>
        )}
      </div>

      {/* Active filter pill */}
      {(filterStars !== null || searchQuery !== "") && (
        <div className="flex flex-wrap items-center gap-2 mb-6 bg-slate-50 dark:bg-slate-900/30 p-2.5 rounded-lg border border-slate-100 dark:border-slate-800/60">
          <span className="text-xs text-slate-500 dark:text-slate-400">{t.reviews.activeFilters}</span>
          {filterStars !== null && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold bg-orange-50 dark:bg-orange-950/40 text-orange-700 dark:text-orange-400 border border-orange-200/50 dark:border-orange-900/50 rounded-full px-2.5 py-1">
              {t.reviews.starsLabel.replace("{n}", String(filterStars))}
              <button onClick={() => setFilterStars(null)} className="hover:text-orange-950 dark:hover:text-orange-200 font-bold ml-1">
                &times;
              </button>
            </span>
          )}
          {searchQuery !== "" && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-400 border border-blue-200/50 dark:border-blue-900/50 rounded-full px-2.5 py-1">
              {t.reviews.searchLabel.replace("{q}", searchQuery)}
              <button onClick={() => setSearchQuery("")} className="hover:text-blue-950 dark:hover:text-blue-200 font-bold ml-1">
                &times;
              </button>
            </span>
          )}
          <button
            onClick={() => {
              setFilterStars(null);
              setSearchQuery("");
            }}
            className="text-xs text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 font-medium ml-auto"
          >
            {t.reviews.clearAll}
          </button>
        </div>
      )}

      {/* Review cards */}
      {displayedReviews.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {displayedReviews.map((review, i) => (
            <div
              key={i}
              className="glass rounded-lg p-5 flex flex-col gap-3 hover:shadow-md transition-shadow"
            >
              <div className="flex items-start gap-3">
                {/* Avatar */}
                <div className="shrink-0 w-10 h-10 rounded-full overflow-hidden bg-slate-200 dark:bg-slate-700 border-2 border-white dark:border-slate-600">
                  {review.avatar ? (
                    <img src={review.avatar} alt={review.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-sm font-bold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800">
                      {review.name.charAt(0).toUpperCase()}
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-slate-800 dark:text-white truncate">
                      {review.name}
                    </span>
                    <span className="text-xs text-slate-400 dark:text-slate-500 shrink-0">{review.date}</span>
                  </div>
                  <StarRow rating={review.rating} />
                </div>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed italic">
                &quot;{review.text}&quot;
              </p>
              {review.response && (
                <div className="flex gap-3 items-start mt-1 pt-3 border-t border-slate-100 dark:border-slate-800/60">
                  <div className="shrink-0 w-8 h-8 rounded-full overflow-hidden bg-slate-200 dark:bg-slate-700 border-2 border-white dark:border-slate-600">
                    {fest.logo ? (
                      <img src={fest.logo} alt={fest.name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-xs font-bold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800">
                        {fest.name.charAt(0).toUpperCase()}
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <p className="text-xs font-bold text-slate-800 dark:text-white">
                        {fest.name}
                      </p>
                      {review.responseDate && (
                        <span className="text-xs text-slate-400 dark:text-slate-500 shrink-0">
                          {review.responseDate}
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {review.response}
                    </p>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-10 glass rounded-lg border border-dashed border-slate-200 dark:border-slate-800">
          <p className="text-sm text-slate-500 dark:text-slate-400">{t.reviews.noReviewsFound}</p>
        </div>
      )}

      {/* See More Button */}
      {sortedReviews.length > 4 && (
        <div className="flex justify-center mt-6">
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="px-5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-900/50 hover:bg-slate-100 dark:hover:bg-slate-800 text-sm font-semibold text-slate-700 dark:text-slate-300 transition-all flex items-center gap-2 hover:shadow-sm"
          >
            {isExpanded ? (
              <>
                {t.reviews.showLess}
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 15l7-7 7 7" />
                </svg>
              </>
            ) : (
              <>
                {t.reviews.seeMoreReviews}
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                </svg>
              </>
            )}
          </button>
        </div>
      )}

      {/* Write a Review Modal */}
      {isWriteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg max-w-xl w-full max-h-[90vh] overflow-y-auto shadow-2xl flex flex-col">
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-100 dark:border-slate-800/80 flex items-center justify-between shrink-0">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
                {t.reviews.modal.title}
              </h3>
              <button
                onClick={() => setIsWriteModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 font-medium p-1 transition-colors"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Modal Body / Form */}
            <form onSubmit={handleReviewSubmit} className="p-6 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1.5 uppercase tracking-wider">
                    {t.reviews.modal.yourName}
                  </label>
                  <input
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder={t.reviews.modal.yourNamePlaceholder}
                    className="w-full text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-3.5 py-2 text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1.5 uppercase tracking-wider">
                    {t.reviews.modal.reviewDate}
                  </label>
                  <input
                    type="text"
                    disabled
                    value={currentMonthYear()}
                    className="w-full text-sm bg-slate-100 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-lg px-3.5 py-2 text-slate-400 dark:text-slate-500 focus:outline-none cursor-not-allowed"
                  />
                </div>
              </div>

              {/* Sub-ratings Interactive Stars */}
              <div className="border-t border-b border-slate-100 dark:border-slate-800/60 py-4 my-2">
                <h4 className="text-xs font-bold text-slate-500 dark:text-slate-400 mb-3.5 uppercase tracking-wider">
                  {t.reviews.modal.rateFestival}
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3.5">
                  {[
                    { key: "overall", label: t.reviews.subRatingLabels.overall, value: newOverall, onChange: setNewOverall },
                    ...criteria.map((c) => ({
                      key: c.key,
                      label: c.label,
                      value: newSubRatings[c.key] ?? 5,
                      onChange: (val: number) => setNewSubRatings((prev) => ({ ...prev, [c.key]: val })),
                    })),
                  ].map(({ key, label, value, onChange }) => (
                    <div key={key} className="flex items-center justify-between gap-4">
                      <span className="text-sm font-medium text-slate-700 dark:text-slate-300 shrink-0">
                        {label}
                      </span>
                      <div className="flex items-center gap-0.5">
                        {Array.from({ length: 5 }).map((_, starIdx) => {
                          const starVal = starIdx + 1;
                          return (
                            <button
                              type="button"
                              key={starIdx}
                              onClick={() => onChange(starVal)}
                              className="text-slate-300 dark:text-slate-700 hover:scale-110 transition-transform focus:outline-none p-0.5"
                            >
                              <svg
                                className={`w-5 h-5 ${starVal <= value ? "text-orange-500" : "text-slate-200 dark:text-slate-850"
                                  }`}
                                fill="currentColor"
                                viewBox="0 0 24 24"
                              >
                                <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                              </svg>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 mb-1.5 uppercase tracking-wider">
                  {t.reviews.modal.reviewText}
                </label>
                <textarea
                  required
                  rows={4}
                  value={newText}
                  onChange={(e) => setNewText(e.target.value)}
                  placeholder={t.reviews.modal.reviewTextPlaceholder}
                  className="w-full text-sm bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-3.5 py-2 text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 resize-none"
                />
              </div>

              {/* Visibility */}
              <div className="border border-slate-100 dark:border-slate-800/60 rounded-lg p-4">
                <h4 className="text-xs font-bold text-slate-500 dark:text-slate-400 mb-3 uppercase tracking-wider">
                  {t.reviews.modal.visibilityQuestion}
                </h4>
                <div className="space-y-2.5">
                  {([
                    { value: "public", label: t.reviews.modal.visibilityPublicLabel, desc: t.reviews.modal.visibilityPublicDesc },
                    { value: "private", label: t.reviews.modal.visibilityPrivateLabel, desc: t.reviews.modal.visibilityPrivateDesc },
                    { value: "anonymous", label: t.reviews.modal.visibilityAnonymousLabel, desc: t.reviews.modal.visibilityAnonymousDesc },
                  ] as const).map(({ value, label, desc }) => (
                    <label
                      key={value}
                      className="flex items-start gap-2.5 cursor-pointer group"
                    >
                      <div className="relative mt-0.5 shrink-0">
                        <input
                          type="radio"
                          name="visibility"
                          value={value}
                          checked={newVisibility === value}
                          onChange={() => setNewVisibility(value)}
                          className="sr-only"
                        />
                        <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center transition-colors ${newVisibility === value
                          ? "border-blue-600 dark:border-blue-500"
                          : "border-slate-300 dark:border-slate-600 group-hover:border-blue-400 dark:group-hover:border-blue-600"
                          }`}>
                          {newVisibility === value && (
                            <div className="w-2 h-2 rounded-full bg-blue-600 dark:bg-blue-500" />
                          )}
                        </div>
                      </div>
                      <div className="text-sm leading-snug">
                        <span className={`font-semibold ${newVisibility === value ? "text-blue-600 dark:text-blue-400" : "text-slate-700 dark:text-slate-300"}`}>
                          {label}.
                        </span>{" "}
                        <span className="text-slate-500 dark:text-slate-400">{desc}</span>
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              {/* Form buttons */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-800/80 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsWriteModalOpen(false)}
                  className="text-xs font-bold text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 border border-slate-200 dark:border-slate-800 rounded-lg px-4 py-2 bg-white dark:bg-slate-900 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 transition-colors rounded-lg px-5 py-2 shadow-sm"
                >
                  Submit Review
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
