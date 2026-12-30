"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Calendar, Globe, MapPin, Search, Users, Award, Clock } from "lucide-react";
import { useCurrency } from "@/context/CurrencyContext";
import {
  WORKSHOP_CATEGORIES,
  WORKSHOP_FORMATS,
  WORKSHOP_MODES,
  WORKSHOP_SKILL_LEVELS,
  WORKSHOP_STATUS_LABELS,
  type WorkshopStatus,
} from "@/lib/workshops/constants";

type WorkshopCard = {
  id: string;
  slug: string;
  title: string;
  category: string;
  subject: string;
  formatType: string;
  skillLevel: string;
  mode: string;
  targetAudience: string;
  status: WorkshopStatus;
  coverImage: string | null;
  language: string;
  durationMinutes: number;
  startAt: string | null;
  venueName: string | null;
  currency: string;
  minPrice: number;
  availableSeats: number;
  totalCapacity: number;
  certificateIncluded: boolean;
  avgRating: number | null;
  reviewCount: number;
  provider: { displayName: string; verificationStatus: string } | null;
};

export default function WorkshopsDirectoryClient() {
  const { formatConverted } = useCurrency();
  const [audience, setAudience] = useState("");
  const [category, setCategory] = useState("");
  const [format, setFormat] = useState("");
  const [mode, setMode] = useState("");
  const [skillLevel, setSkillLevel] = useState("");
  const [q, setQ] = useState("");
  const [items, setItems] = useState<WorkshopCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [reloadTick, setReloadTick] = useState(0);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams();
    if (audience) params.set("audience", audience);
    if (category) params.set("category", category);
    if (format) params.set("format", format);
    if (mode) params.set("mode", mode);
    if (skillLevel) params.set("skillLevel", skillLevel);
    if (q.trim()) params.set("q", q.trim());

    const t = setTimeout(() => {
      setLoading(true);
      setLoadError("");
      fetch(`/api/v1/workshops?${params.toString()}`)
        .then(async (res) => {
          const json = await res.json().catch(() => null);
          if (!res.ok) throw new Error(json?.error?.message || "Could not load workshops.");
          if (active) setItems(Array.isArray(json?.data) ? json.data : []);
        })
        .catch((err) => {
          if (active) setLoadError(err instanceof Error ? err.message : "Could not load workshops.");
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 0);

    return () => {
      active = false;
      clearTimeout(t);
    };
  }, [audience, category, format, mode, skillLevel, q, reloadTick]);

  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
            Live Workshops &amp; Training
          </p>
          <h2 className="mt-1 font-serif text-3xl font-black text-slate-900 dark:text-white sm:text-4xl">
            Browse Workshops
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-slate-600 dark:text-slate-300">
            Search certified workshops, master classes, bootcamps and mentoring sessions for Creators, Submitters and Festival Organizers.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/creator-dashboard?section=workshops"
            className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-800 hover:border-indigo-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          >
            Host as Creator
          </Link>
          <Link
            href="/organizer-dashboard?section=workshops"
            className="btn-red rounded-xl px-4 py-2.5 text-xs font-bold"
          >
            Host as Organizer
          </Link>
        </div>
      </div>

      {/* Filters */}
      <div className="glass mb-8 grid grid-cols-1 gap-3 rounded-3xl p-4 sm:grid-cols-2 lg:grid-cols-6 border-violet-400/20">
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search workshops, subjects, topics..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
        </div>
        <select
          value={audience}
          onChange={(e) => setAudience(e.target.value)}
          aria-label="Target Audience"
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
        >
          <option value="">All Audiences</option>
          <option value="creator">Creators / Submitters</option>
          <option value="organizer">Festival Organizers</option>
        </select>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          aria-label="Category"
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
        >
          <option value="">All Categories</option>
          {WORKSHOP_CATEGORIES.map((c) => (
            <option key={c.category} value={c.category}>
              {c.category}
            </option>
          ))}
        </select>
        <select
          value={format}
          onChange={(e) => setFormat(e.target.value)}
          aria-label="Format"
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
        >
          <option value="">All Formats</option>
          {WORKSHOP_FORMATS.map((f) => (
            <option key={f} value={f}>
              {f}
            </option>
          ))}
        </select>
        <select
          value={mode}
          onChange={(e) => setMode(e.target.value)}
          aria-label="Mode"
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
        >
          <option value="">All Modes</option>
          {WORKSHOP_MODES.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
        <select
          value={skillLevel}
          onChange={(e) => setSkillLevel(e.target.value)}
          aria-label="Skill Level"
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 sm:col-span-2 lg:col-span-6 lg:max-w-xs dark:border-slate-700 dark:bg-slate-800 dark:text-white"
        >
          <option value="">All Skill Levels</option>
          {WORKSHOP_SKILL_LEVELS.map((l) => (
            <option key={l} value={l}>
              {l}
            </option>
          ))}
        </select>
      </div>

      {loadError ? (
        <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center dark:border-red-500/30 dark:bg-red-500/10">
          <p className="text-sm font-semibold text-red-700 dark:text-red-300">{loadError}</p>
          <button
            type="button"
            onClick={() => setReloadTick((n) => n + 1)}
            className="mt-3 rounded-lg bg-red-600 px-4 py-2 text-xs font-bold text-white"
          >
            Retry
          </button>
        </div>
      ) : loading ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-64 animate-pulse rounded-2xl bg-slate-200/70 dark:bg-slate-800/60" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white/70 p-12 text-center dark:border-white/15 dark:bg-slate-900/40">
          <h3 className="text-lg font-black text-slate-900 dark:text-white">No published workshops match yet</h3>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-600 dark:text-slate-300">
            Instructors, trainers and festival organizations can register a Workshop Provider Profile in their dashboard to submit workshops for review.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((w) => (
            <Link
              key={w.id}
              href={`/workshops/${w.slug}`}
              className="cinema-card-holo glass group flex flex-col overflow-hidden rounded-3xl border border-slate-200/80 hover:border-violet-400/60 dark:border-white/15"
            >
              <div className="relative h-44 bg-gradient-to-br from-indigo-900 via-violet-900 to-slate-900">
                {w.coverImage && (
                  <img src={w.coverImage} alt={w.title} className="h-full w-full object-cover" />
                )}
                <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                  <span className="rounded-full bg-black/65 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white backdrop-blur">
                    {w.formatType}
                  </span>
                  <span className="rounded-full bg-indigo-600/90 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white">
                    {WORKSHOP_STATUS_LABELS[w.status] ?? w.status}
                  </span>
                </div>
              </div>
              <div className="flex flex-1 flex-col p-5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                  {w.category} {w.subject ? `· ${w.subject}` : ""}
                </p>
                <h3 className="mt-1.5 text-lg font-black text-slate-900 group-hover:text-indigo-600 dark:text-white dark:group-hover:text-indigo-300">
                  {w.title}
                </h3>
                {w.provider && (
                  <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                    by {w.provider.displayName}
                    {w.provider.verificationStatus === "verified" && (
                      <span className="ml-1.5 rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300">
                        Verified
                      </span>
                    )}
                  </p>
                )}
                <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-xs text-slate-600 dark:text-slate-300">
                  <span className="inline-flex items-center gap-1">
                    {w.mode.includes("Online") ? <Globe className="h-3.5 w-3.5" /> : <MapPin className="h-3.5 w-3.5" />}
                    {w.mode}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    {w.durationMinutes} min
                  </span>
                  {w.startAt && (
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5" />
                      {new Date(w.startAt).toLocaleDateString()}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1">
                    <Users className="h-3.5 w-3.5" />
                    {w.availableSeats} / {w.totalCapacity} seats
                  </span>
                  {w.certificateIncluded && (
                    <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-300">
                      <Award className="h-3.5 w-3.5" />
                      Certificate
                    </span>
                  )}
                </div>
                <div className="cinema-pass-perf -mx-5 px-5 mt-auto flex items-center justify-between pt-4 text-sm font-black">
                  <span className="inline-flex items-center rounded-full bg-violet-500/10 px-3 py-1 text-xs font-extrabold text-violet-700 dark:bg-violet-500/20 dark:text-violet-200 border border-violet-400/30">
                    {w.minPrice <= 0 ? "Free" : `From ${formatConverted(w.minPrice, w.currency)}`}
                  </span>
                  <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
                    View Details →
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}
