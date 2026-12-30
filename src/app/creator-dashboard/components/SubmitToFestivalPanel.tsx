"use client";

import { usePanelRequest } from "@/hooks/usePanelRequest";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import type { NavSection } from "./types";
import { SkeletonList } from "./Skeleton";

interface Project { id: string; title: string; category: string | null; runtime: string | null; coverImage: string | null; }
interface FestivalCategory { id: string; name: string; }
interface OpenFestival { id: string; name: string; slug: string; coverImage: string | null; submissionCloseDate: string | null; categories: FestivalCategory[]; }

const inp = "w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-xs text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-red focus:ring-1 focus:ring-red/20 transition-all";
const lbl = "block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5";

export default function SubmitToFestivalPanel({ onNavigate }: { onNavigate?: (section: NavSection) => void }) {
  const searchParams = useSearchParams();
  const [projects, setProjects] = useState<Project[]>([]);
  const [festivals, setFestivals] = useState<OpenFestival[]>([]);

  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [selectedFestivalId, setSelectedFestivalId] = useState("");
  const [selectedCategoryId, setSelectedCategoryId] = useState("");

  const [showNewProject, setShowNewProject] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newCategory, setNewCategory] = useState("");
  const [newRuntime, setNewRuntime] = useState("");
  const [newCoverImage, setNewCoverImage] = useState("");
  const [creatingProject, setCreatingProject] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const { loading, failed: loadFailed, reload: load } = usePanelRequest(searchParams.toString(), async signal => {
    const [projRes, festRes] = await Promise.all([
      fetch("/api/v1/projects/me", { signal }),
      fetch("/api/v1/festivals/open", { signal }),
    ]);
    const projJson = await projRes.json().catch(() => ({ data: [] }));
    const festJson = await festRes.json().catch(() => ({ data: [] }));
    if (!projRes.ok || !festRes.ok) throw new Error("Dashboard data unavailable");
    if (signal.aborted) return;
    const proj = projJson.data ?? [];
    const fests: OpenFestival[] = festJson.data ?? [];
    setProjects(proj);
    setFestivals(fests);
    setShowNewProject(proj.length === 0);

    const presetFestivalId = searchParams.get("festivalId");
    const presetCategoryId = searchParams.get("categoryId");
    if (presetFestivalId && fests.some(f => f.id === presetFestivalId)) {
      setSelectedFestivalId(presetFestivalId);
      if (presetCategoryId) setSelectedCategoryId(presetCategoryId);
    }
  });



  const selectedFestival = festivals.find(f => f.id === selectedFestivalId);

  const createProject = async () => {
    if (!newTitle.trim()) return;
    setCreatingProject(true);
    setError(null);
    try {
      const res = await fetch("/api/v1/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: newTitle, category: newCategory, runtime: newRuntime, coverImage: newCoverImage }),
      });
      const json = await res.json();
      if (res.ok) {
        setProjects(prev => [json.data, ...prev]);
        setSelectedProjectId(json.data.id);
        setShowNewProject(false);
        setNewTitle(""); setNewCategory(""); setNewRuntime(""); setNewCoverImage("");
      } else {
        setError(json.error?.message ?? "Failed to create project.");
      }
    } finally {
      setCreatingProject(false);
    }
  };

  const submit = async () => {
    if (!selectedProjectId || !selectedFestivalId || !selectedCategoryId) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/v1/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId: selectedProjectId, festivalId: selectedFestivalId, categoryId: selectedCategoryId }),
      });
      const json = await res.json();
      if (res.ok) {
        setSuccess(true);
      } else {
        setError(json.error?.message ?? "Failed to submit.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loadFailed) return <div role="alert" className="glass rounded-xl p-5">Unable to load this section. <button className="font-bold underline" onClick={load}>Try again</button></div>;

  if (loading) {
    return (
      <div className="glass rounded-lg p-6">
        <SkeletonList rows={4} />
      </div>
    );
  }

  if (success) {
    return (
      <div className="glass rounded-lg p-10 text-center space-y-4">
        <div className="w-14 h-14 rounded-full bg-emerald-500/10 flex items-center justify-center mx-auto">
          <svg className="w-7 h-7 text-emerald-500" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h2 className="font-serif text-xl font-bold text-slate-900 dark:text-white">Submission sent</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">Your project has been submitted. Track its status from My Submissions.</p>
        <button onClick={() => onNavigate?.("submissions")} className="btn-red text-sm px-5 py-2.5">
          Go to My Submissions
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="glass rounded-lg p-6 space-y-6">
        <div>
          <h2 className="font-serif text-xl font-bold text-slate-900 dark:text-white mb-1">Submit to Festival</h2>
          <p className="text-sm text-slate-400">Pick a project and a festival to submit your work for consideration.</p>
        </div>

        {error && (
          <div className="p-3 bg-red/10 border border-red/20 text-red rounded-lg text-xs font-medium">{error}</div>
        )}

        {/* Project selection */}
        <div>
          <label className={lbl}>Project</label>
          {!showNewProject && projects.length > 0 ? (
            <div className="space-y-2">
              <select value={selectedProjectId} onChange={e => setSelectedProjectId(e.target.value)} className={inp}>
                <option value="">Select a project…</option>
                {projects.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}
              </select>
              <button type="button" onClick={() => setShowNewProject(true)} className="text-xs font-bold text-red hover:underline">
                + Create a new project
              </button>
            </div>
          ) : (
            <div className="space-y-3 p-4 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/30">
              <input type="text" value={newTitle} onChange={e => setNewTitle(e.target.value)} placeholder="Project title" className={inp} />
              <div className="grid grid-cols-2 gap-3">
                <input type="text" value={newCategory} onChange={e => setNewCategory(e.target.value)} placeholder="Category (e.g. Short Film)" className={inp} />
                <input type="text" value={newRuntime} onChange={e => setNewRuntime(e.target.value)} placeholder="Runtime (e.g. 18 min)" className={inp} />
              </div>
              <input type="text" value={newCoverImage} onChange={e => setNewCoverImage(e.target.value)} placeholder="Cover image URL (optional)" className={inp} />
              <div className="flex items-center gap-3">
                <button type="button" onClick={createProject} disabled={creatingProject || !newTitle.trim()} className="btn-red text-xs px-4 py-2 disabled:opacity-60">
                  {creatingProject ? "Creating…" : "Create Project"}
                </button>
                {projects.length > 0 && (
                  <button type="button" onClick={() => setShowNewProject(false)} className="text-xs font-bold text-slate-500 hover:underline">
                    Use an existing project instead
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Festival selection */}
        <div>
          <label className={lbl}>Festival</label>
          <select
            value={selectedFestivalId}
            onChange={e => { setSelectedFestivalId(e.target.value); setSelectedCategoryId(""); }}
            className={inp}
          >
            <option value="">Select a festival…</option>
            {festivals.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
          </select>
          {festivals.length === 0 && (
            <p className="text-[11px] text-slate-400 mt-1.5">No festivals are currently accepting submissions.</p>
          )}
        </div>

        {/* Category selection */}
        {selectedFestival && (
          <div>
            <label className={lbl}>Category</label>
            <select value={selectedCategoryId} onChange={e => setSelectedCategoryId(e.target.value)} className={inp}>
              <option value="">Select a category…</option>
              {selectedFestival.categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
        )}

        <button
          onClick={submit}
          disabled={submitting || !selectedProjectId || !selectedFestivalId || !selectedCategoryId}
          className="btn-red w-full py-3 text-sm font-bold disabled:opacity-60"
        >
          {submitting ? "Submitting…" : "Submit Project"}
        </button>
      </div>
    </div>
  );
}
