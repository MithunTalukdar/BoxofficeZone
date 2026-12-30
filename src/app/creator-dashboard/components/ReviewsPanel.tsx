"use client";

import { useState, useEffect } from "react";
import { useUser } from "@/context/UserContext";
import { motion, AnimatePresence } from "framer-motion";
import { SkeletonList } from "./Skeleton";

type CategoryRatings = Record<string, number>;
type ReviewCriterion = { id: string; key: string; label: string; sortOrder: number; active: boolean };

type ReviewVisibility = "public" | "private" | "anonymous";

const VISIBILITY_OPTIONS: { value: ReviewVisibility; title: string; desc: string }[] = [
  { value: "public", title: "Public.", desc: "Display review on festival's profile next to my name." },
  { value: "private", title: "Private.", desc: "Only the festival can see my review." },
  { value: "anonymous", title: "Anonymous.", desc: "The festival can see my review but I will remain anonymous." },
];

type Review = {
  id: string;
  festivalName: string;
  festivalInitials: string;
  date: string;
  text: string;
  overall: number;
  categoryRatings: CategoryRatings;
  visibility: ReviewVisibility;
  response?: string;
  responseDate?: string;
};

const STAR_PATH = "M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z";

function StarRating({ rating, size = "sm" }: { rating: number; size?: "sm" | "xs" }) {
  const dim = size === "xs" ? "w-3 h-3" : "w-3.5 h-3.5";
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map(s => (
        <svg key={s} className={`${dim} ${s <= rating ? "text-amber-400" : "text-slate-200 dark:text-slate-700"}`} fill="currentColor" viewBox="0 0 20 20">
          <path d={STAR_PATH} />
        </svg>
      ))}
    </div>
  );
}

function EditableStarRating({ rating, onChange }: { rating: number; onChange: (val: number) => void }) {
  const [hovered, setHovered] = useState(0);
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map(s => (
        <button key={s} type="button" onClick={() => onChange(s)} onMouseEnter={() => setHovered(s)} onMouseLeave={() => setHovered(0)} className="focus:outline-none">
          <svg className={`w-4 h-4 transition-colors ${s <= (hovered || rating) ? "text-amber-400" : "text-slate-200 dark:text-slate-700"}`} fill="currentColor" viewBox="0 0 20 20">
            <path d={STAR_PATH} />
          </svg>
        </button>
      ))}
    </div>
  );
}

function buildRatingRows(overall: number, categoryRatings: CategoryRatings, criteria: ReviewCriterion[]) {
  return [
    { label: "Overall Rating", key: "overall", value: overall },
    ...criteria
      .filter((c) => categoryRatings[c.key] !== undefined)
      .map((c) => ({ label: c.label, key: c.key, value: categoryRatings[c.key] })),
  ];
}

function CategoryRatingsGrid({ overall, categoryRatings, criteria }: { overall: number; categoryRatings: CategoryRatings; criteria: ReviewCriterion[] }) {
  const rows = buildRatingRows(overall, categoryRatings, criteria);
  const mid = Math.ceil(rows.length / 2);
  const left = rows.slice(0, mid);
  const right = rows.slice(mid);
  return (
    <div className="grid grid-cols-2 gap-x-6 gap-y-2 bg-slate-50 dark:bg-slate-800/60 rounded-lg px-4 py-3">
      <div className="space-y-2">
        {left.map(({ label, key, value }) => (
          <div key={key} className="flex items-center justify-between gap-3">
            <span className="text-xs text-slate-600 dark:text-slate-400 w-28 shrink-0">{label}</span>
            <StarRating rating={value} size="xs" />
          </div>
        ))}
      </div>
      <div className="space-y-2">
        {right.map(({ label, key, value }) => (
          <div key={key} className="flex items-center justify-between gap-3">
            <span className="text-xs text-slate-600 dark:text-slate-400 w-28 shrink-0">{label}</span>
            <StarRating rating={value} size="xs" />
          </div>
        ))}
      </div>
    </div>
  );
}

function EditableCategoryRatingsGrid({
  overall,
  categoryRatings,
  criteria,
  onOverallChange,
  onCategoryChange,
}: {
  overall: number;
  categoryRatings: CategoryRatings;
  criteria: ReviewCriterion[];
  onOverallChange: (val: number) => void;
  onCategoryChange: (key: string, val: number) => void;
}) {
  const rows = [
    { label: "Overall Rating", key: "overall", value: overall, onChange: onOverallChange },
    ...criteria.map((c) => ({
      label: c.label,
      key: c.key,
      value: categoryRatings[c.key] ?? 5,
      onChange: (val: number) => onCategoryChange(c.key, val),
    })),
  ];
  const mid = Math.ceil(rows.length / 2);
  const left = rows.slice(0, mid);
  const right = rows.slice(mid);
  return (
    <div className="grid grid-cols-2 gap-x-6 gap-y-2.5 bg-slate-50 dark:bg-slate-800/60 rounded-lg px-4 py-3">
      <div className="space-y-2.5">
        {left.map(({ label, key, value, onChange }) => (
          <div key={key} className="flex items-center justify-between gap-3">
            <span className="text-xs text-slate-600 dark:text-slate-400 w-28 shrink-0">{label}</span>
            <EditableStarRating rating={value} onChange={onChange} />
          </div>
        ))}
      </div>
      <div className="space-y-2.5">
        {right.map(({ label, key, value, onChange }) => (
          <div key={key} className="flex items-center justify-between gap-3">
            <span className="text-xs text-slate-600 dark:text-slate-400 w-28 shrink-0">{label}</span>
            <EditableStarRating rating={value} onChange={onChange} />
          </div>
        ))}
      </div>
    </div>
  );
}

function ReviewCard({ r, criteria, onSave, onDelete }: {
  r: Review;
  criteria: ReviewCriterion[];
  onSave: (updated: Review) => void;
  onDelete: (id: string) => void;
}) {
  const { user } = useUser();
  const creatorName = user?.name || "You";
  const creatorInitials = user?.name
    ? user.name.split(" ").map((n: string) => n.charAt(0)).join("").toUpperCase()
    : "ME";

  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<Review>(r);
  const [logoError, setLogoError] = useState(false);
  const logoSrc = `/festival-logos/${r.festivalInitials.toLowerCase()}.png`;

  const handleSave = () => { onSave(draft); setEditing(false); };
  const handleCancel = () => { setDraft(r); setEditing(false); };

  const inputCls = "w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary/30";
  const allValues = [r.overall, ...Object.values(r.categoryRatings)];
  const avgGiven = (allValues.reduce((a, b) => a + b, 0) / allValues.length).toFixed(1);

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-5 space-y-4 transition-all">

      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center text-xs font-black text-accent shrink-0 overflow-hidden border border-slate-200 dark:border-slate-700">
            {!logoError ? (
              <img
                src={logoSrc}
                alt={r.festivalName}
                className="w-full h-full object-cover"
                onError={() => setLogoError(true)}
              />
            ) : (
              r.festivalInitials
            )}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <p className="text-sm font-bold text-slate-800 dark:text-white truncate">{r.festivalName}</p>
                <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-400/10 border border-amber-200 dark:border-amber-400/20 shrink-0">
                  <svg className="w-3 h-3 text-amber-400" fill="currentColor" viewBox="0 0 20 20"><path d={STAR_PATH} /></svg>
                  <span className="text-[11px] font-bold text-amber-500">{avgGiven}</span>
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {editing ? (
            <>
              <button onClick={handleSave} className="px-3 py-1.5 rounded-lg text-xs font-bold bg-primary text-white hover:bg-primary/90 transition-all">Save</button>
              <button onClick={handleCancel} className="px-3 py-1.5 rounded-lg text-xs font-bold border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all">Cancel</button>
            </>
          ) : (
            <button onClick={() => { setDraft(r); setEditing(true); }} title="Edit review" className="p-1.5 rounded-lg text-slate-400 hover:text-accent hover:bg-primary/8 transition-all">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
              </svg>
            </button>
          )}
          <button onClick={() => onDelete(r.id)} className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-all">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
          </button>
        </div>
      </div>

      {/* Visibility — editable only */}
      {editing && (
        <div className="bg-slate-50 dark:bg-slate-800/60 rounded-lg px-4 py-3.5">
          <p className="text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3">Who should see this review and Ratings?</p>
          <div className="space-y-2.5">
            {VISIBILITY_OPTIONS.map(opt => (
              <label key={opt.value} className="flex items-start gap-2.5 cursor-pointer">
                <input
                  type="radio"
                  name={`visibility-${r.id}`}
                  checked={draft.visibility === opt.value}
                  onChange={() => setDraft(d => ({ ...d, visibility: opt.value }))}
                  className="mt-0.5 w-4 h-4 accent-primary shrink-0"
                />
                <span className="text-xs leading-relaxed">
                  <span className="font-bold text-slate-800 dark:text-white">{opt.title}</span>{" "}
                  <span className="text-slate-500 dark:text-slate-400">{opt.desc}</span>
                </span>
              </label>
            ))}
          </div>
        </div>
      )}

      {/* Category Ratings */}
      {editing ? (
        <EditableCategoryRatingsGrid
          overall={draft.overall}
          categoryRatings={draft.categoryRatings}
          criteria={criteria}
          onOverallChange={(val) => setDraft((d) => ({ ...d, overall: val }))}
          onCategoryChange={(key, val) => setDraft((d) => ({ ...d, categoryRatings: { ...d.categoryRatings, [key]: val } }))}
        />
      ) : (
        <CategoryRatingsGrid overall={r.overall} categoryRatings={r.categoryRatings} criteria={criteria} />
      )}

      {/* Review text with Creator Avatar */}
      <div className="flex gap-3 items-start">
        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-[#015fa6] text-white flex items-center justify-center text-xs font-black shrink-0 shadow-sm mt-1">
          {creatorInitials}
        </div>
        <div className="flex-1 bg-slate-50 dark:bg-slate-800 rounded-lg px-4 py-3">
          <div className="flex items-center justify-between gap-2 mb-2">
            <p className="text-xs font-bold text-slate-800 dark:text-white">
              {creatorName}
            </p>
            <span className="text-xs text-slate-400 dark:text-slate-500 shrink-0 font-medium">
              {r.date}
            </span>
          </div>
          {editing ? (
            <textarea value={draft.text} onChange={e => setDraft(d => ({ ...d, text: e.target.value }))} rows={3} placeholder="Review text" className={`${inputCls} resize-none`} />
          ) : (
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{r.text}</p>
          )}
        </div>
      </div>

      {/* Festival Response */}
      {r.response && (
        <div className="flex gap-3 items-start">
          <div className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center text-xs font-black shrink-0 shadow-sm border border-slate-200/50 dark:border-slate-700/50 mt-1">
            {r.festivalInitials}
          </div>
          <div className="flex-1 bg-slate-50 dark:bg-slate-800 rounded-lg px-4 py-3">
            <div className="flex items-center justify-between gap-2 mb-2">
              <p className="text-xs font-bold text-slate-800 dark:text-white">
                {r.festivalName}
              </p>
              {r.responseDate && (
                <span className="text-xs text-slate-400 dark:text-slate-500 shrink-0 font-medium">
                  {r.responseDate}
                </span>
              )}
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {r.response}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

export type PendingReview = {
  id: string;
  festivalName: string;
  festivalInitials: string;
  project: string;
  result: string;
  date: string;
};

function PendingReviewCard({
  pr,
  onWriteClick
}: {
  pr: PendingReview;
  onWriteClick: () => void;
}) {
  const [imgError, setImgError] = useState(false);
  const logoSrc = `/festival-logos/${pr.festivalInitials.toLowerCase()}.png`;

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-lg p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all hover:border-primary/30 hover:shadow-sm">
      <div className="flex items-center gap-3">
        <div className="w-11 h-11 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-xs font-black text-accent shrink-0 overflow-hidden border border-slate-200 dark:border-slate-700">
          {!imgError ? (
            <img
              src={logoSrc}
              alt={pr.festivalName}
              className="w-full h-full object-cover"
              onError={() => setImgError(true)}
            />
          ) : (
            <span className="text-xs font-black text-accent">{pr.festivalInitials}</span>
          )}
        </div>
        <div>
          <h3 className="text-sm font-bold text-slate-800 dark:text-white">{pr.festivalName}</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Project: <span className="font-semibold text-slate-700 dark:text-slate-300">{pr.project}</span> · Result: <span className="font-semibold text-emerald-600 dark:text-emerald-400">{pr.result}</span>
          </p>
        </div>
      </div>
      <button
        onClick={onWriteClick}
        className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary hover:bg-primary-dark text-white rounded-lg text-xs font-bold transition-all shadow-md shadow-primary/20 shrink-0"
      >
        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
        </svg>
        Write Review
      </button>
    </div>
  );
}

export default function ReviewsPanel() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [pendingReviews, setPendingReviews] = useState<PendingReview[]>([]);
  const [criteria, setCriteria] = useState<ReviewCriterion[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);
  const [filter, setFilter] = useState<"all" | "pending" | "5" | "4" | "3" | "2" | "1">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<"newest" | "oldest" | "highest" | "lowest">("newest");

  const loadReviews = () => {
    setLoading(true);
    setLoadError("");
    Promise.all([
      fetch("/api/v1/reviews/me").then(async (res) => {
        const json = await res.json().catch(() => null);
        if (!res.ok) throw new Error(json?.error?.message ?? "Couldn't load your reviews.");
        return json;
      }),
      fetch("/api/v1/review-criteria").then(async (res) => {
        const json = await res.json().catch(() => null);
        if (!res.ok) throw new Error(json?.error?.message ?? "Couldn't load review criteria.");
        return json;
      }),
    ])
      .then(([reviewsJson, criteriaJson]) => {
        setReviews(reviewsJson?.data?.reviews ?? []);
        setPendingReviews(reviewsJson?.data?.pending ?? []);
        setCriteria(criteriaJson?.data ?? []);
      })
      .catch((err) => {
        setLoadError(err instanceof Error && err.message ? err.message : "Couldn't load reviews. Please try again.");
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const t = setTimeout(() => { loadReviews(); }, 0);
    return () => clearTimeout(t);
  }, []);

  // Modal State for writing reviews
  const [activePending, setActivePending] = useState<PendingReview | null>(null);
  const [newOverall, setNewOverall] = useState(5);
  const [newRatings, setNewRatings] = useState<CategoryRatings>({});
  const [newText, setNewText] = useState("");
  const [newVisibility, setNewVisibility] = useState<ReviewVisibility>("public");

  // Once the admin-configured categories load, default every one to 5 stars.
  useEffect(() => {
    if (criteria.length === 0) return;
    const t = setTimeout(() => {
      setNewRatings((prev) => {
        const next = { ...prev };
        for (const c of criteria) if (next[c.key] === undefined) next[c.key] = 5;
        return next;
      });
    }, 0);
    return () => clearTimeout(t);
  }, [criteria]);

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(5);
  const [isLimitDropdownOpen, setIsLimitDropdownOpen] = useState(false);

  const handleRatingChange = (key: string, val: number) => {
    setNewRatings(prev => ({ ...prev, [key]: val }));
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePending || !newText.trim() || submittingReview) return;

    setSubmitError("");
    setSubmittingReview(true);
    try {
      const res = await fetch("/api/v1/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ submissionId: activePending.id, text: newText, overall: newOverall, categoryRatings: newRatings, visibility: newVisibility }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.data) {
        setSubmitError(json?.error?.message ?? "Couldn't submit your review. Please try again.");
        return;
      }

      const newReview: Review = {
        id: json.data.id,
        festivalName: activePending.festivalName,
        festivalInitials: activePending.festivalInitials,
        date: new Date().toISOString().split("T")[0],
        text: newText,
        overall: newOverall,
        categoryRatings: newRatings,
        visibility: newVisibility,
      };

      setReviews(prev => [newReview, ...prev]);
      setPendingReviews(prev => prev.filter(p => p.id !== activePending.id));
      setActivePending(null);
      setNewText("");
      setNewOverall(5);
      setNewRatings(Object.fromEntries(criteria.map((c) => [c.key, 5])));
      setNewVisibility("public");
    } catch {
      setSubmitError("Couldn't reach the server to submit your review. Please try again.");
    } finally {
      setSubmittingReview(false);
    }
  };

  // Filter by rating & search query
  const filtered = filter === "pending"
    ? pendingReviews.filter(pr => {
      if (searchQuery.trim() !== "") {
        const q = searchQuery.toLowerCase();
        return pr.festivalName.toLowerCase().includes(q) || pr.project.toLowerCase().includes(q);
      }
      return true;
    })
    : reviews.filter(r => {
      // Star filter
      if (filter !== "all" && (r.overall ?? 0) !== Number(filter)) {
        return false;
      }
      // Search query filter (searches festivalName and text)
      if (searchQuery.trim() !== "") {
        const q = searchQuery.toLowerCase();
        const nameMatch = r.festivalName.toLowerCase().includes(q);
        const textMatch = r.text.toLowerCase().includes(q);
        return nameMatch || textMatch;
      }
      return true;
    });

  // Sort reviews/pending
  const sortedAndFiltered = [...filtered].sort((a, b) => {
    if (filter === "pending") {
      const dateA = new Date(a.date).getTime();
      const dateB = new Date(b.date).getTime();
      return sortBy === "oldest" ? dateA - dateB : dateB - dateA;
    }

    const rA = a as Review;
    const rB = b as Review;
    if (sortBy === "highest") {
      return (rB.overall ?? 0) - (rA.overall ?? 0);
    }
    if (sortBy === "lowest") {
      return (rA.overall ?? 0) - (rB.overall ?? 0);
    }
    const dateA = new Date(rA.date).getTime();
    const dateB = new Date(rB.date).getTime();
    return sortBy === "oldest" ? dateA - dateB : dateB - dateA;
  });

  // Pagination calculations
  const totalItems = sortedAndFiltered.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage) || 1;
  const activePage = Math.min(currentPage, totalPages);

  const startIndex = (activePage - 1) * itemsPerPage;
  const endIndex = Math.min(startIndex + itemsPerPage, totalItems);

  const paginatedReviews = sortedAndFiltered.slice(startIndex, endIndex);

  const avgRating = reviews.length
    ? (reviews.reduce((acc, r) => acc + (r.overall ?? 0), 0) / reviews.length).toFixed(1)
    : "0.0";

  const handleSave = async (updated: Review) => {
    const prevReviews = reviews;
    setActionError("");
    setReviews(prev => prev.map(r => r.id === updated.id ? updated : r));
    try {
      const res = await fetch(`/api/v1/reviews/${updated.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: updated.text, visibility: updated.visibility, overall: updated.overall, categoryRatings: updated.categoryRatings }),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        setReviews(prevReviews);
        setActionError(json?.error?.message ?? "Couldn't save your review changes.");
      }
    } catch {
      setReviews(prevReviews);
      setActionError("Couldn't reach the server to save your review changes.");
    }
  };
  const handleDelete = async (id: string) => {
    const prevReviews = reviews;
    setActionError("");
    setReviews(prev => prev.filter(r => r.id !== id));
    try {
      const res = await fetch(`/api/v1/reviews/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        setReviews(prevReviews);
        setActionError(json?.error?.message ?? "Couldn't delete that review.");
      }
    } catch {
      setReviews(prevReviews);
      setActionError("Couldn't reach the server to delete that review.");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">Reviews & Ratings</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Rate and review the festivals you have submitted to after decisions are announced.</p>
      </div>

      {/* Summary — also act as quick filters */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          {
            label: "Average Rating",
            value: avgRating,
            sub: "Highest First",
            active: filter === "all" && searchQuery === "" && sortBy === "highest",
            onClick: () => { setFilter("all"); setSearchQuery(""); setSortBy("highest"); setCurrentPage(1); },
          },
          {
            label: "Responded Reviews",
            value: reviews.length.toString(),
            sub: "View All",
            active: filter === "all" && searchQuery === "" && sortBy === "newest",
            onClick: () => { setFilter("all"); setSearchQuery(""); setSortBy("newest"); setCurrentPage(1); },
          },
          {
            label: "Pending Reviews",
            value: pendingReviews.length.toString(),
            sub: "Rate Festivals",
            active: filter === "pending",
            onClick: () => { setFilter("pending"); setSearchQuery(""); setSortBy("newest"); setCurrentPage(1); },
          },
        ].map(s => (
          <button
            key={s.label}
            type="button"
            onClick={s.onClick}
            aria-pressed={s.active}
            className={`rounded-lg p-4 text-center border transition-all cursor-pointer ${s.active
              ? "border-primary bg-primary/5 ring-1 ring-primary/20 shadow-sm"
              : "bg-white dark:bg-slate-900 border-slate-100 dark:border-slate-800 hover:border-primary/40 hover:bg-primary/[0.02]"}`}
          >
            <p className="text-2xl font-black text-accent">{s.value}</p>
            <p className="text-xs font-bold text-slate-600 dark:text-slate-300 mt-0.5">{s.label}</p>
            <p className={`text-[10px] ${s.active ? "text-accent font-semibold" : "text-slate-400"}`}>{s.sub}</p>
          </button>
        ))}
      </div>

      {/* Filters, Search and Sort Row */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Star Rating & Pending Filters */}
        <div className="flex gap-1.5 flex-wrap">
          {(["all", "pending", "5", "4", "3", "2", "1"] as const).map(f => (
            <button
              key={f}
              onClick={() => { setFilter(f); setCurrentPage(1); }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all ${filter === f ? "bg-primary border-primary text-white" : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-primary/30"}`}
            >
              {f === "all" ? "All Reviews" : f === "pending" ? "Pending Reviews" : `${f} ★`}
            </button>
          ))}
        </div>

        {/* Search & Sort Controls */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Search Input */}
          <div className="relative flex-1 min-w-[200px] md:flex-initial">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-slate-400 dark:text-slate-500">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </span>
            <input
              type="text"
              placeholder="Search reviews..."
              value={searchQuery}
              onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
              className="w-full text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg pl-9 pr-3 py-2 text-slate-700 dark:text-slate-350 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>

          {/* Sort Dropdown */}
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400 shrink-0">Sort:</span>
            <select
              value={sortBy}
              onChange={(e) => { setSortBy(e.target.value as "newest" | "oldest" | "highest" | "lowest"); setCurrentPage(1); }}
              className="text-xs font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-2.5 py-2 text-slate-700 dark:text-slate-350 focus:outline-none focus:ring-2 focus:ring-primary/20 cursor-pointer"
            >
              <option value="newest">Newest</option>
              <option value="oldest">Oldest</option>
              {filter !== "pending" && <option value="highest">Highest Rating</option>}
              {filter !== "pending" && <option value="lowest">Lowest Rating</option>}
            </select>
          </div>
        </div>
      </div>

      {/* Active filter pill */}
      {(filter !== "all" || searchQuery !== "") && (
        <div className="flex flex-wrap items-center gap-2 bg-slate-50 dark:bg-slate-855 p-2.5 rounded-lg border border-slate-100 dark:border-slate-800/60">
          <span className="text-xs text-slate-500 dark:text-slate-400">Active filters:</span>
          {filter !== "all" && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold bg-primary/10 text-accent border border-primary/20 rounded-full px-2.5 py-1">
              {filter === "pending" ? "Pending Reviews" : `${filter} Stars`}
              <button onClick={() => { setFilter("all"); setCurrentPage(1); }} className="hover:text-slate-900 dark:hover:text-white font-bold ml-1">
                &times;
              </button>
            </span>
          )}
          {searchQuery !== "" && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold bg-primary/10 text-accent border border-primary/20 rounded-full px-2.5 py-1">
              Search: &quot;{searchQuery}&quot;
              <button onClick={() => { setSearchQuery(""); setCurrentPage(1); }} className="hover:text-slate-900 dark:hover:text-white font-bold ml-1">
                &times;
              </button>
            </span>
          )}
          <button
            onClick={() => {
              setFilter("all");
              setSearchQuery("");
              setCurrentPage(1);
            }}
            className="text-xs text-accent hover:text-accent/80 font-medium ml-auto"
          >
            Clear all
          </button>
        </div>
      )}

      {/* Reviews List */}
      {actionError && (
        <div role="alert" className="flex items-center justify-between gap-2 text-xs text-red-700 dark:text-red-300 bg-red-50/70 dark:bg-red-950/30 border border-red-200 dark:border-red-900/40 rounded-lg px-3.5 py-2.5">
          <span>{actionError}</span>
          <button type="button" onClick={() => setActionError("")} className="font-bold hover:underline shrink-0">Dismiss</button>
        </div>
      )}
      <div className="space-y-4">
        {loading ? (
          <SkeletonList rows={4} withBadge={false} />
        ) : loadError ? (
          <div role="alert" className="text-center py-10 px-4 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-900/40 bg-red-50/60 dark:bg-red-950/20 rounded-xl space-y-3">
            <p className="font-semibold text-sm">{loadError}</p>
            <button type="button" onClick={loadReviews} className="btn-ghost text-xs px-4 py-1.5">Retry</button>
          </div>
        ) : (
          <>
            {filter === "pending" ? (
              (paginatedReviews as PendingReview[]).map(pr => (
                <PendingReviewCard
                  key={pr.id}
                  pr={pr}
                  onWriteClick={() => { setSubmitError(""); setActivePending(pr); }}
                />
              ))
            ) : (
              (paginatedReviews as Review[]).map(r => (
                <ReviewCard key={r.id} r={r} criteria={criteria} onSave={handleSave} onDelete={handleDelete} />
              ))
            )}
            {paginatedReviews.length === 0 && (
              <div className="text-center py-16 text-slate-400">
                <p className="text-4xl mb-3">⭐</p>
                <p className="font-semibold">
                  {filter === "pending" ? "No pending reviews found." : "No reviews found for this filter."}
                </p>
              </div>
            )}
          </>
        )}
      </div>

      {/* Pagination Footer */}
      {totalItems > 0 && (
        <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800/80 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-4 w-full sm:w-auto justify-between sm:justify-start">
            {/* Show items label */}
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Showing <span className="font-bold text-slate-800 dark:text-slate-200">{startIndex + 1}</span> to{" "}
              <span className="font-bold text-slate-800 dark:text-slate-200">{endIndex}</span> of{" "}
              <span className="font-bold text-slate-800 dark:text-slate-200">{totalItems}</span> items
            </p>

            {/* Limit selector */}
            <div className="relative shrink-0">
              <button
                onClick={() => setIsLimitDropdownOpen(!isLimitDropdownOpen)}
                className="text-[11px] font-bold px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-slate-900/50 text-slate-700 dark:text-slate-200 flex items-center gap-1.5 hover:border-primary/40 transition-colors"
              >
                <span className="text-slate-400 font-medium">Show:</span>
                <span className="text-accent">{itemsPerPage}</span>
                <svg className={`w-3 h-3 text-slate-400 transition-transform duration-200 ${isLimitDropdownOpen ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              {isLimitDropdownOpen && (
                <>
                  <div
                    className="fixed inset-0 z-30"
                    onClick={() => setIsLimitDropdownOpen(false)}
                  />
                  <div className="absolute left-0 bottom-full mb-1.5 w-28 rounded-lg bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 shadow-lg p-1 z-40">
                    {[5, 20, 50, 100].map((limit) => (
                      <button
                        key={limit}
                        onClick={() => {
                          setItemsPerPage(limit);
                          setCurrentPage(1);
                          setIsLimitDropdownOpen(false);
                        }}
                        className={`w-full text-left text-xs px-2.5 py-1.5 rounded-md font-semibold transition-colors ${itemsPerPage === limit
                          ? "bg-primary/10 text-accent font-bold"
                          : "text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50 hover:text-slate-900 dark:hover:text-white"
                          }`}
                      >
                        {limit} items
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Page buttons */}
          <div className="flex items-center gap-1.5">
            <button
              disabled={activePage === 1}
              onClick={() => setCurrentPage(activePage - 1)}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-300/80 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:hover:bg-transparent transition-all"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
              </svg>
            </button>

            {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
              <button
                key={p}
                onClick={() => setCurrentPage(p)}
                className={`min-w-8 h-8 flex items-center justify-center rounded-lg text-xs font-bold transition-all ${activePage === p
                  ? "bg-primary text-white shadow-md shadow-primary/15 font-black"
                  : "border border-slate-200 dark:border-slate-800/80 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                  }`}
              >
                {p}
              </button>
            ))}

            <button
              disabled={activePage === totalPages}
              onClick={() => setCurrentPage(activePage + 1)}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800/80 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:hover:bg-transparent transition-all"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
              </svg>
            </button>
          </div>
        </div>
      )}

      {/* Write Review Modal */}
      <AnimatePresence>
        {activePending && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-xl w-full p-6 shadow-2xl relative space-y-4 flex flex-col max-h-[90vh] overflow-y-auto"
            >
              <button
                type="button"
                onClick={() => setActivePending(null)}
                className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-900"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>

              <h3 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <svg className="w-5 h-5 text-amber-500 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
                </svg>
                <span>Rate <span className="font-normal">&</span> Review {activePending.festivalName}</span>
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Provide your rating and feedback for the film <span className="font-semibold text-slate-800 dark:text-slate-200">&quot;{activePending.project}&quot;</span> which was <span className="text-emerald-600 dark:text-emerald-450 font-semibold">{activePending.result}</span>.
              </p>

              <form onSubmit={handleReviewSubmit} className="space-y-4">
                {/* Category Ratings Grid */}
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Ratings</label>
                  <EditableCategoryRatingsGrid
                    overall={newOverall}
                    categoryRatings={newRatings}
                    criteria={criteria}
                    onOverallChange={setNewOverall}
                    onCategoryChange={handleRatingChange}
                  />
                </div>

                {/* Review Text */}
                <div className="space-y-2">
                  <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Review Text</label>
                  <textarea
                    required
                    rows={4}
                    value={newText}
                    onChange={e => setNewText(e.target.value)}
                    placeholder="Share your experience (venue, communication, crowd, hospitality, networking, etc.)..."
                    className="w-full px-3 py-2 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all resize-none"
                  />
                </div>

                {/* Visibility */}
                <div className="bg-slate-50 dark:bg-slate-900/50 rounded-lg px-4 py-3.5 border border-slate-200 dark:border-slate-800/80">
                  <p className="text-[11px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3">Who should see this review and Ratings?</p>
                  <div className="space-y-2.5">
                    {VISIBILITY_OPTIONS.map(opt => (
                      <label key={opt.value} className="flex items-start gap-2.5 cursor-pointer">
                        <input
                          type="radio"
                          name="new-visibility"
                          checked={newVisibility === opt.value}
                          onChange={() => setNewVisibility(opt.value)}
                          className="mt-0.5 w-4 h-4 accent-primary shrink-0"
                        />
                        <span className="text-xs leading-relaxed">
                          <span className="font-bold text-slate-800 dark:text-white">{opt.title}</span>{" "}
                          <span className="text-slate-500 dark:text-slate-400">{opt.desc}</span>
                        </span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Footer buttons */}
                {submitError && (
                  <p role="alert" className="text-xs font-semibold text-red-700 dark:text-red-300 bg-red-50/70 dark:bg-red-950/30 border border-red-200 dark:border-red-900/40 rounded-lg px-3 py-2">
                    {submitError}
                  </p>
                )}
                <div className="flex justify-end gap-3 pt-3 border-t border-slate-100 dark:border-slate-900">
                  <button
                    type="button"
                    disabled={submittingReview}
                    onClick={() => setActivePending(null)}
                    className="px-4 py-2 border border-slate-200 dark:border-slate-800 hover:border-red-500/40 rounded-lg text-xs font-bold text-slate-600 dark:text-slate-400 hover:text-red-500 hover:bg-red-500/5 transition-all disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submittingReview}
                    className="px-5 py-2 bg-primary hover:bg-primary-dark text-white rounded-lg text-xs font-bold transition-all shadow-md shadow-primary/15 disabled:opacity-50"
                  >
                    {submittingReview ? "Submitting…" : "Submit Review"}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
