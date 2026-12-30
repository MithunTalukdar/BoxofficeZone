"use client";

import { useState, useEffect } from "react";
import { type Project } from "@/lib/data";
import ProjectCard from "@/app/projects/components/ProjectCard";
import { SkeletonList } from "./Skeleton";

type CustomList = {
  id: string;
  name: string;
  description: string;
  projects: Project[];
};

export default function OrgWishlistPanel() {
  const [tab, setTab] = useState<"favorites" | "custom">("favorites");
  const [selectedListId, setSelectedListId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState("");
  const [attempt, setAttempt] = useState(0);

  // Favorites & Recommendations State
  const [favorites, setFavorites] = useState<Project[]>([]);
  const [recommendations, setRecommendations] = useState<Project[]>([]);

  // Custom Lists State
  const [customLists, setCustomLists] = useState<CustomList[]>([]);

  // All public projects (for the "Add Projects" picker)
  const [allProjects, setAllProjects] = useState<Project[]>([]);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      fetch("/api/v1/organizer/wishlist", { signal: controller.signal }),
      fetch("/api/v1/organizer/wishlist/lists", { signal: controller.signal }),
      fetch("/api/v1/projects", { signal: controller.signal }),
    ])
      .then(async ([wishlistRes, listsRes, projectsRes]) => {
        if (controller.signal.aborted) return;
        if (wishlistRes.status === 403 || listsRes.status === 403) {
          setLoadError("My Wishlist is personal to the organizer owner and isn't available in a team workspace.");
          return;
        }
        if (!wishlistRes.ok || !listsRes.ok || !projectsRes.ok) {
          setLoadError("Couldn't load your wishlist. Please try again.");
          return;
        }
        const [wishlist, lists, projects] = await Promise.all([
          wishlistRes.json(),
          listsRes.json(),
          projectsRes.json(),
        ]);
        if (controller.signal.aborted) return;
        setFavorites(wishlist.data?.favorites ?? []);
        setRecommendations(wishlist.data?.recommendations ?? []);
        setCustomLists(lists.data ?? []);
        setAllProjects(projects.data ?? []);
        setLoadError(null);
      })
      .catch((err) => {
        if ((err as { name?: string })?.name === "AbortError") return;
        setLoadError("Couldn't load your wishlist. Please try again.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [attempt]);

  // Modal / Form States
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newListName, setNewListName] = useState("");
  const [newListDesc, setNewListDesc] = useState("");
  const [showAddSelect, setShowAddSelect] = useState(false);

  const handleCreateList = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newListName.trim()) return;
    setActionError("");
    try {
      const res = await fetch("/api/v1/organizer/wishlist/lists", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newListName, description: newListDesc || undefined }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.data) {
        setActionError(json?.error?.message ?? "Couldn't create the list. Please try again.");
        return;
      }
      setCustomLists((prev) => [...prev, json.data]);
      setNewListName("");
      setNewListDesc("");
      setShowCreateModal(false);
    } catch {
      setActionError("Couldn't reach the server to create the list.");
    }
  };

  const handleDeleteList = async (listId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const prevLists = customLists;
    const prevSelected = selectedListId;
    setActionError("");
    setCustomLists(customLists.filter(l => l.id !== listId));
    if (selectedListId === listId) {
      setSelectedListId(null);
    }
    try {
      const res = await fetch(`/api/v1/organizer/wishlist/lists/${listId}`, { method: "DELETE" });
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        setCustomLists(prevLists);
        setSelectedListId(prevSelected);
        setActionError(json?.error?.message ?? "Couldn't delete that list.");
      }
    } catch {
      setCustomLists(prevLists);
      setSelectedListId(prevSelected);
      setActionError("Couldn't reach the server to delete that list.");
    }
  };

  const handleAddProject = async (projId: string) => {
    const proj = allProjects.find(p => String(p.id) === projId);
    if (!proj || !selectedListId) return;
    const prevLists = customLists;
    setActionError("");
    setCustomLists(lists =>
      lists.map(l => {
        if (l.id === selectedListId) {
          if (l.projects.some(p => String(p.id) === projId)) return l;
          return { ...l, projects: [...l.projects, proj] };
        }
        return l;
      })
    );
    setShowAddSelect(false);
    try {
      const res = await fetch(`/api/v1/organizer/wishlist/lists/${selectedListId}/projects`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId: projId }),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        setCustomLists(prevLists);
        setActionError(json?.error?.message ?? "Couldn't add that project to the list.");
      }
    } catch {
      setCustomLists(prevLists);
      setActionError("Couldn't reach the server to add that project.");
    }
  };

  const handleRemoveProject = async (projId: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (!selectedListId) return;
    const prevLists = customLists;
    setActionError("");
    setCustomLists(lists =>
      lists.map(l => {
        if (l.id === selectedListId) {
          return { ...l, projects: l.projects.filter(p => String(p.id) !== projId) };
        }
        return l;
      })
    );
    try {
      const res = await fetch(`/api/v1/organizer/wishlist/lists/${selectedListId}/projects/${projId}`, { method: "DELETE" });
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        setCustomLists(prevLists);
        setActionError(json?.error?.message ?? "Couldn't remove that project from the list.");
      }
    } catch {
      setCustomLists(prevLists);
      setActionError("Couldn't reach the server to remove that project.");
    }
  };

  const activeList = customLists.find(l => l.id === selectedListId);
  const availableToInsert = activeList
    ? allProjects.filter(p => !activeList.projects.some(ap => String(ap.id) === String(p.id)))
    : [];

  const handleRemoveFavorite = async (projId: string) => {
    const prevFavorites = favorites;
    setActionError("");
    setFavorites(favorites.filter(p => String(p.id) !== projId));
    try {
      const res = await fetch(`/api/v1/organizer/wishlist/favorites/${projId}`, { method: "DELETE" });
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        setFavorites(prevFavorites);
        setActionError(json?.error?.message ?? "Couldn't remove that favorite.");
        return;
      }
      window.dispatchEvent(new Event("wishlistUpdated"));
    } catch {
      setFavorites(prevFavorites);
      setActionError("Couldn't reach the server to update favorites.");
    }
  };

  const handleAddFavorite = async (proj: Project) => {
    const prevFavorites = favorites;
    setActionError("");
    setFavorites(prev => (prev.some(p => String(p.id) === String(proj.id)) ? prev : [...prev, proj]));
    try {
      const res = await fetch("/api/v1/organizer/wishlist/favorites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId: String(proj.id) }),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        setFavorites(prevFavorites);
        setActionError(json?.error?.message ?? "Couldn't save that favorite.");
        return;
      }
      window.dispatchEvent(new Event("wishlistUpdated"));
    } catch {
      setFavorites(prevFavorites);
      setActionError("Couldn't reach the server to update favorites.");
    }
  };

  const handleRemoveRecommendation = (projId: string) => {
    setRecommendations(recommendations.filter(p => String(p.id) !== projId));
  };

  const inp = "w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all";

  return (
    <div className="space-y-6">
      {/* Create List Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className="relative w-full max-w-md bg-white dark:bg-[#0a0a0a] rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-serif text-lg font-bold text-slate-900 dark:text-white">Create Custom List</h3>
              <button onClick={() => setShowCreateModal(false)} className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-all">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
            <form onSubmit={handleCreateList} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">List Name</label>
                <input type="text" required placeholder="e.g. Animation Picks, European Shorts" value={newListName} onChange={e => setNewListName(e.target.value)} className={inp} />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Description (Optional)</label>
                <textarea rows={3} placeholder="What is this list for?" value={newListDesc} onChange={e => setNewListDesc(e.target.value)} className={inp + " resize-none"} />
              </div>
              <div className="flex items-center justify-end gap-3 pt-2">
                <button type="button" onClick={() => setShowCreateModal(false)} className="btn-ghost text-xs px-4 py-2">Cancel</button>
                <button type="submit" className="btn-red text-xs px-5 py-2">Create List</button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="glass rounded-lg p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="font-serif text-xl font-bold text-slate-900 dark:text-white">My Wishlist</h2>
            <p className="text-sm text-slate-400 mt-0.5">Save standout projects, discover recommendations, or organize into custom lists.</p>
          </div>
          {tab === "custom" && !selectedListId && (
            <button onClick={() => setShowCreateModal(true)} className="btn-red text-xs px-4 py-2 flex items-center gap-1.5">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg>
              New Custom List
            </button>
          )}
        </div>

        {/* Tab switcher */}
        <div className="flex gap-2 mb-6">
          {([{ id: "favorites" as const, label: "Favorites" }, { id: "custom" as const, label: "Custom Lists" }]).map(t => (
            <button key={t.id} onClick={() => { setTab(t.id); setSelectedListId(null); }}
              className={`text-xs font-bold px-4 py-2 rounded-lg border transition-all ${tab === t.id ? "bg-primary text-white border-primary shadow" : "border-slate-200 dark:border-slate-700 text-slate-500 hover:border-primary/40"}`}>
              {t.label}
            </button>
          ))}
        </div>

        {actionError && (
          <div role="alert" className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-red-200 dark:border-red-900/40 bg-red-50/70 dark:bg-red-950/30 px-4 py-3 text-xs text-red-700 dark:text-red-300">
            <span>{actionError}</span>
            <button type="button" onClick={() => setActionError("")} className="font-bold hover:underline shrink-0">Dismiss</button>
          </div>
        )}

        {/* Favorites tab */}
        {tab === "favorites" && (
          loading ? (
            <SkeletonList rows={4} />
          ) : loadError ? (
            <div role="alert" className="text-center py-12 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl space-y-3">
              <p className="font-bold text-slate-700 dark:text-slate-300">{loadError}</p>
              <button
                type="button"
                onClick={() => {
                  setLoading(true);
                  setLoadError(null);
                  setAttempt((n) => n + 1);
                }}
                className="btn-ghost text-xs px-4 py-2 border"
              >
                Retry
              </button>
            </div>
          ) : (
          <div className="space-y-8">
            <div>
              {favorites.length === 0 ? (
                <div className="text-center py-12 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
                  <p className="font-bold text-slate-700 dark:text-slate-300">No favourite projects yet</p>
                  <p className="text-xs text-slate-400 mt-1">Heart a project from the projects page to save it here.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-5">
                  {favorites.map(proj => (
                    <div key={proj.id} className="relative group">
                      <ProjectCard
                        project={proj}
                        isFavorite={true}
                        onFavToggle={(fav) => {
                          if (!fav) {
                            handleRemoveFavorite(String(proj.id));
                          }
                        }}
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-4">
              <h3 className="font-serif text-lg font-bold text-slate-900 dark:text-white mb-4">Recommended Projects For You</h3>
              {recommendations.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-8">No recommendations at this time.</p>
              ) : (
                <div className="grid grid-cols-1 gap-5">
                  {recommendations.map(proj => (
                    <div key={proj.id} className="relative group">
                      <ProjectCard
                        project={proj}
                        isFavorite={false}
                        onFavToggle={(fav) => {
                          if (fav) {
                            handleAddFavorite(proj);
                            handleRemoveRecommendation(String(proj.id));
                          }
                        }}
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
          )
        )}

        {/* Custom Lists tab */}
        {tab === "custom" && (
          loadError ? (
            <div role="alert" className="text-center py-12 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl space-y-3">
              <p className="font-bold text-slate-700 dark:text-slate-300">{loadError}</p>
              <button
                type="button"
                onClick={() => {
                  setLoading(true);
                  setLoadError(null);
                  setAttempt((n) => n + 1);
                }}
                className="btn-ghost text-xs px-4 py-2 border"
              >
                Retry
              </button>
            </div>
          ) : (
          <>
            {!selectedListId ? (
              customLists.length === 0 ? (
                <div className="text-center py-12">
                  <div className="w-14 h-14 bg-primary/8 rounded-lg flex items-center justify-center mx-auto mb-3">
                    <svg className="w-7 h-7 text-accent" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg>
                  </div>
                  <p className="font-bold text-slate-700 dark:text-slate-300">Create a Custom List</p>
                  <p className="text-xs text-slate-400 mt-1 mb-4">Organize projects into themed collections.</p>
                  <button onClick={() => setShowCreateModal(true)} className="btn-red text-xs px-5 py-2.5">New Custom List</button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {customLists.map(list => (
                    <div key={list.id} onClick={() => setSelectedListId(list.id)}
                      className="glass border border-slate-200 dark:border-slate-800 rounded-xl p-5 hover:border-primary/30 transition-all cursor-pointer flex flex-col justify-between group relative overflow-hidden">
                      <div>
                        <div className="flex items-start justify-between gap-3 mb-2">
                          <h3 className="font-serif text-base font-bold text-slate-900 dark:text-white group-hover:text-accent transition-colors">{list.name}</h3>
                          <button onClick={e => handleDeleteList(list.id, e)} className="p-1.5 text-slate-400 hover:text-[#e22635] hover:bg-[#e22635]/8 rounded-lg transition-all">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                          </button>
                        </div>
                        <p className="text-xs text-slate-400 mb-4 line-clamp-2">{list.description || "No description provided."}</p>
                      </div>
                      <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-800/60 pt-3">
                        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">{list.projects.length} Project{list.projects.length !== 1 ? "s" : ""}</span>
                        <span className="text-xs font-black text-accent flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                          View List <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /></svg>
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )
            ) : (
              activeList && (
                <div className="space-y-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800/80 pb-5">
                    <div>
                      <button onClick={() => setSelectedListId(null)} className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 font-bold mb-2">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" /></svg>
                        Back to Custom Lists
                      </button>
                      <h3 className="font-serif text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        {activeList.name}
                        <span className="font-sans text-[10px] font-bold px-2 py-0.5 rounded bg-primary/10 text-accent">{activeList.projects.length} Project{activeList.projects.length !== 1 ? "s" : ""}</span>
                      </h3>
                      <p className="text-xs text-slate-400 mt-1">{activeList.description}</p>
                    </div>
                    <div className="relative shrink-0">
                      <button onClick={() => setShowAddSelect(!showAddSelect)} className="btn-red text-xs px-4 py-2 flex items-center gap-1.5">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg>
                        Add Projects
                      </button>
                      {showAddSelect && (
                        <div className="absolute right-0 mt-2 z-30 w-64 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-2xl p-2 max-h-60 overflow-y-auto">
                          {availableToInsert.length === 0 ? (
                            <p className="text-xs text-slate-400 text-center py-4">All projects are already added.</p>
                          ) : availableToInsert.map(proj => (
                            <button key={proj.id} onClick={() => handleAddProject(String(proj.id))}
                              className="w-full text-left px-3 py-2 rounded-lg text-xs hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200">
                              <p className="font-bold truncate">{proj.title}</p>
                              <p className="text-[10px] text-slate-400">{proj.creatorName} · {proj.category}</p>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {activeList.projects.length === 0 ? (
                    <div className="text-center py-12 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
                      <p className="font-bold text-slate-700 dark:text-slate-300">This list is empty</p>
                      <p className="text-xs text-slate-400 mt-1 mb-4">Click &quot;Add Projects&quot; to populate your list.</p>
                      <button onClick={() => setShowAddSelect(true)} className="btn-ghost text-xs px-4 py-2">Add First Project</button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-5">
                      {activeList.projects.map(proj => (
                        <div key={proj.id} className="relative group">
                          <ProjectCard
                            project={proj}
                            isFavorite={true}
                            onFavToggle={(fav) => {
                              if (!fav) {
                                handleRemoveProject(String(proj.id));
                              }
                            }}
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )
            )}
          </>
          )
        )}
      </div>
    </div>
  );
}
