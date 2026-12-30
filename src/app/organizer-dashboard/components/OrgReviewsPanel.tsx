"use client";

import { useState, useEffect } from "react";
import { useUser } from "@/context/UserContext";
import { SkeletonList } from "./Skeleton";

type ReviewCriterion = { id: string; key: string; label: string; sortOrder: number; active: boolean };

type OrgReview = {
  id: string;
  reviewer: string;
  project: string;
  rating: number;
  overall: number;
  categoryRatings: Record<string, number>;
  date: string;
  text: string;
  reply: string;
  visible: boolean;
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

function CategoryRatingsGrid({ overall, categoryRatings, criteria }: { overall: number; categoryRatings: Record<string, number>; criteria: ReviewCriterion[] }) {
  const rows = [
    { label: "Overall Rating", value: overall },
    ...criteria.filter((c) => categoryRatings[c.key] !== undefined).map((c) => ({ label: c.label, value: categoryRatings[c.key] })),
  ];
  const mid = Math.ceil(rows.length / 2);
  const left = rows.slice(0, mid);
  const right = rows.slice(mid);
  return (
    <div className="grid grid-cols-2 gap-x-6 gap-y-2 bg-slate-50 dark:bg-slate-800/60 rounded-lg px-4 py-3">
      <div className="space-y-2">
        {left.map(({ label, value }) => (
          <div key={label} className="flex items-center justify-between gap-3">
            <span className="text-xs text-slate-600 dark:text-slate-400 w-28 shrink-0">{label}</span>
            <StarRating rating={value} size="xs" />
          </div>
        ))}
      </div>
      <div className="space-y-2">
        {right.map(({ label, value }) => (
          <div key={label} className="flex items-center justify-between gap-3">
            <span className="text-xs text-slate-600 dark:text-slate-400 w-28 shrink-0">{label}</span>
            <StarRating rating={value} size="xs" />
          </div>
        ))}
      </div>
    </div>
  );
}

function initials(name: string) {
  return name.split(" ").filter(Boolean).map(n => n.charAt(0)).join("").toUpperCase().slice(0, 2) || "?";
}

function ReviewCard({
  rev,
  criteria,
  organizerInitials,
  editingReply,
  replyDraft,
  onStartReply,
  onDraftChange,
  onCancelReply,
  onSaveReply,
  onToggleVisibility,
  onDelete,
}: {
  rev: OrgReview;
  criteria: ReviewCriterion[];
  organizerInitials: string;
  editingReply: boolean;
  replyDraft: string;
  onStartReply: () => void;
  onDraftChange: (val: string) => void;
  onCancelReply: () => void;
  onSaveReply: () => void;
  onToggleVisibility: () => void;
  onDelete: () => void;
}) {
  return (
    <div className={`bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-5 space-y-4 transition-all ${rev.visible ? "" : "opacity-60"}`}>

      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-[#015fa6] text-white flex items-center justify-center text-xs font-black shrink-0 shadow-sm">
            {initials(rev.reviewer)}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 min-w-0">
              <p className="text-sm font-bold text-slate-800 dark:text-white truncate">{rev.reviewer}</p>
              <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-400/10 border border-amber-200 dark:border-amber-400/20 shrink-0">
                <svg className="w-3 h-3 text-amber-400" fill="currentColor" viewBox="0 0 20 20"><path d={STAR_PATH} /></svg>
                <span className="text-[11px] font-bold text-amber-500">{rev.rating.toFixed(1)}</span>
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5 truncate">{rev.project} &middot; {rev.date}</p>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={onToggleVisibility}
            title={rev.visible ? "Hide on public profile" : "Show on public profile"}
            className="p-1.5 rounded-lg text-slate-400 hover:text-accent hover:bg-primary/8 transition-all"
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
            </svg>
          </button>
          <button onClick={onDelete} className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-all">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
          </button>
        </div>
      </div>

      {/* Category Ratings */}
      <CategoryRatingsGrid overall={rev.overall} categoryRatings={rev.categoryRatings} criteria={criteria} />

      {/* Review text with reviewer avatar */}
      <div className="flex gap-3 items-start">
        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-[#015fa6] text-white flex items-center justify-center text-xs font-black shrink-0 shadow-sm mt-1">
          {initials(rev.reviewer)}
        </div>
        <div className="flex-1 bg-slate-50 dark:bg-slate-800 rounded-lg px-4 py-3">
          <div className="flex items-center justify-between gap-2 mb-2">
            <p className="text-xs font-bold text-slate-800 dark:text-white">{rev.reviewer}</p>
            <span className="text-xs text-slate-400 dark:text-slate-500 shrink-0 font-medium">{rev.date}</span>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{rev.text}</p>
        </div>
      </div>

      {/* Reply */}
      {editingReply ? (
        <div className="flex gap-3 items-start">
          <div className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center text-xs font-black shrink-0 shadow-sm border border-slate-200/50 dark:border-slate-700/50 mt-1">
            {organizerInitials}
          </div>
          <div className="flex-1 space-y-2.5">
            <textarea
              value={replyDraft}
              onChange={e => onDraftChange(e.target.value)}
              rows={3}
              placeholder="Write a reply to this creator or submitter..."
              className="w-full px-3 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white resize-none focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
            <div className="flex justify-end gap-2">
              <button onClick={onCancelReply} className="px-3 py-1.5 rounded-lg text-xs font-bold border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all">Cancel</button>
              <button onClick={onSaveReply} className="px-3 py-1.5 rounded-lg text-xs font-bold bg-primary text-white hover:bg-primary/90 transition-all">Save Reply</button>
            </div>
          </div>
        </div>
      ) : rev.reply ? (
        <div className="flex gap-3 items-start">
          <div className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center text-xs font-black shrink-0 shadow-sm border border-slate-200/50 dark:border-slate-700/50 mt-1">
            {organizerInitials}
          </div>
          <div className="flex-1 bg-slate-50 dark:bg-slate-800 rounded-lg px-4 py-3">
            <div className="flex items-center justify-between gap-2 mb-2">
              <p className="text-xs font-bold text-slate-800 dark:text-white">Your Reply</p>
              <button onClick={onStartReply} className="text-[10px] font-bold text-accent hover:underline shrink-0">Edit</button>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{rev.reply}</p>
          </div>
        </div>
      ) : (
        <button onClick={onStartReply} className="text-xs font-bold text-accent hover:underline flex items-center gap-1.5">
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" /></svg>
          Respond to creator
        </button>
      )}
    </div>
  );
}

export default function OrgReviewsPanel() {
  const { user } = useUser();
  const organizerInitials = user?.name ? initials(user.name) : "F";

  const [reviews, setReviews] = useState<OrgReview[]>([]);
  const [criteria, setCriteria] = useState<ReviewCriterion[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [replyDraft, setReplyDraft] = useState<Record<string, string>>({});
  const [editingReply, setEditingReply] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | "pending" | "5" | "4" | "3" | "2" | "1">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<"newest" | "oldest" | "highest" | "lowest">("newest");

  const load = () => {
    setLoading(true);
    setLoadError("");
    Promise.all([
      fetch("/api/v1/organizer/reviews").then((res) => res.json().catch(() => null).then((json) => ({ ok: res.ok, json }))),
      fetch("/api/v1/review-criteria").then((res) => res.json().catch(() => null).then((json) => ({ ok: res.ok, json }))),
    ])
      .then(([revRes, critRes]) => {
        if (!revRes.ok || !revRes.json?.data) {
          setReviews([]);
          setLoadError(revRes.json?.error?.message ?? "Could not load reviews.");
          return;
        }
        setReviews(revRes.json.data);
        if (critRes.ok && Array.isArray(critRes.json?.data)) setCriteria(critRes.json.data);
      })
      .catch(() => {
        setReviews([]);
        setLoadError("Could not load reviews.");
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const t = setTimeout(load, 0);
    return () => clearTimeout(t);
  }, []);

  const avgRating = reviews.length ? (reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length).toFixed(1) : "0.0";
  const replyRate = reviews.length ? Math.round((reviews.filter(r => r.reply).length / reviews.length) * 100) : 0;

  const filtered = reviews
    .filter(r => filter === "all" || (filter === "pending" ? !r.reply : r.rating === Number(filter)))
    .filter(r => {
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return r.reviewer.toLowerCase().includes(q) || r.project.toLowerCase().includes(q) || r.text.toLowerCase().includes(q);
    })
    .sort((a, b) => {
      if (sortBy === "highest") return b.rating - a.rating;
      if (sortBy === "lowest") return a.rating - b.rating;
      if (sortBy === "oldest") return new Date(a.date).getTime() - new Date(b.date).getTime();
      return new Date(b.date).getTime() - new Date(a.date).getTime();
    });

  const handleSaveReply = async (id: string) => {
    const reply = replyDraft[id] ?? "";
    const prev = reviews;
    setActionError("");
    setReviews(cur => cur.map(r => r.id === id ? { ...r, reply } : r));
    setEditingReply(null);
    try {
      const res = await fetch(`/api/v1/organizer/reviews/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reply }),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        setReviews(prev);
        setActionError(json?.error?.message ?? "Could not save reply.");
      }
    } catch {
      setReviews(prev);
      setActionError("Could not save reply.");
    }
  };

  const handleToggleVisibility = async (id: string) => {
    const prev = reviews;
    const next = reviews.find(r => r.id === id);
    setActionError("");
    setReviews(cur => cur.map(r => r.id === id ? { ...r, visible: !r.visible } : r));
    try {
      const res = await fetch(`/api/v1/organizer/reviews/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ visible: next ? !next.visible : true }),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        setReviews(prev);
        setActionError(json?.error?.message ?? "Could not update review visibility.");
      }
    } catch {
      setReviews(prev);
      setActionError("Could not update review visibility.");
    }
  };

  const handleDelete = async (id: string) => {
    const prev = reviews;
    setActionError("");
    setReviews(cur => cur.filter(r => r.id !== id));
    try {
      const res = await fetch(`/api/v1/organizer/reviews/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        setReviews(prev);
        setActionError(json?.error?.message ?? "Could not delete review.");
      }
    } catch {
      setReviews(prev);
      setActionError("Could not delete review.");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">Creator &amp; Submitter Reviews</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">Read feedback left by submitters and project creators, post reply notes, and configure visibility on public pages.</p>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: "Overall Rating", value: avgRating, sub: "out of 5 stars" },
          { label: "Total Reviews", value: reviews.length.toString(), sub: "creator entries" },
          { label: "4+ Star Reviews", value: reviews.filter(r => r.rating >= 4).length.toString(), sub: "positive reports" },
          { label: "Reply Rate", value: `${replyRate}%`, sub: "replies completed" },
        ].map(stat => (
          <div key={stat.label} className="rounded-lg p-4 text-center border bg-white dark:bg-slate-900 border-slate-100 dark:border-slate-800">
            <p className="text-2xl font-black text-accent">{stat.value}</p>
            <p className="text-xs font-bold text-slate-600 dark:text-slate-300 mt-0.5">{stat.label}</p>
            <p className="text-[10px] text-slate-400">{stat.sub}</p>
          </div>
        ))}
      </div>

      {/* Filters, Search and Sort Row */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex gap-1.5 flex-wrap">
          {(["all", "pending", "5", "4", "3", "2", "1"] as const).map(f => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all ${filter === f ? "bg-primary border-primary text-white" : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-primary/30"}`}
            >
              {f === "all" ? "All Reviews" : f === "pending" ? "Pending to Respond" : `${f} ★`}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px] md:flex-initial">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-slate-400 dark:text-slate-500">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </span>
            <input
              type="text"
              placeholder="Search reviewer, project, or text..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg pl-9 pr-3 py-2 text-slate-700 dark:text-slate-350 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400 shrink-0">Sort:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="text-xs font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-2.5 py-2 text-slate-700 dark:text-slate-350 focus:outline-none focus:ring-2 focus:ring-primary/20 cursor-pointer"
            >
              <option value="newest">Newest</option>
              <option value="oldest">Oldest</option>
              <option value="highest">Highest Rating</option>
              <option value="lowest">Lowest Rating</option>
            </select>
          </div>
        </div>
      </div>

      {/* Review list */}
      <div className="space-y-4">
        {actionError && (
          <div className="p-3 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 text-xs text-red-600 dark:text-red-400">
            {actionError}
          </div>
        )}
        {loading ? (
          <SkeletonList rows={4} withBadge={false} />
        ) : loadError ? (
          <div className="p-4 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 flex items-center justify-between gap-3">
            <p className="text-xs text-red-600 dark:text-red-400">{loadError}</p>
            <button type="button" onClick={load} className="px-3 py-1.5 rounded-lg text-xs font-bold border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300">Retry</button>
          </div>
        ) : (
          <>
            {filtered.map((rev) => (
              <ReviewCard
                key={rev.id}
                rev={rev}
                criteria={criteria}
                organizerInitials={organizerInitials}
                editingReply={editingReply === rev.id}
                replyDraft={replyDraft[rev.id] ?? rev.reply}
                onStartReply={() => { setEditingReply(rev.id); setReplyDraft(prev => ({ ...prev, [rev.id]: rev.reply })); }}
                onDraftChange={(val) => setReplyDraft(prev => ({ ...prev, [rev.id]: val }))}
                onCancelReply={() => setEditingReply(null)}
                onSaveReply={() => handleSaveReply(rev.id)}
                onToggleVisibility={() => handleToggleVisibility(rev.id)}
                onDelete={() => handleDelete(rev.id)}
              />
            ))}

            {filtered.length === 0 && (
              <div className="text-center py-16 text-slate-400">
                <p className="text-4xl mb-3">⭐</p>
                <p className="font-semibold">No reviews found for this filter.</p>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
