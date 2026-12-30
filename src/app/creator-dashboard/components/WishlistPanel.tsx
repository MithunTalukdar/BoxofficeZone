"use client";

import { useState, useEffect } from "react";
import { type Festival } from "@/lib/data";
import FestivalCard from "@/app/festivals/components/FestivalCard";
import { SkeletonList } from "./Skeleton";

type CustomList = {
  id: string;
  name: string;
  description: string;
  festivals: Festival[];
};

function WishlistPanel() {
  const [tab, setTab] = useState<"favorites" | "custom">("favorites");
  const [selectedListId, setSelectedListId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");

  // Favorites & Recommendations State
  const [favorites, setFavorites] = useState<Festival[]>([]);
  const [recommendations, setRecommendations] = useState<Festival[]>([]);

  // Custom Lists State
  const [customLists, setCustomLists] = useState<CustomList[]>([]);

  // All public festivals (for the "Add Festivals" picker)
  const [allFestivals, setAllFestivals] = useState<Festival[]>([]);

  const loadWishlist = () => {
    setLoading(true);
    setLoadError("");
    Promise.all([
      fetch("/api/v1/wishlist").then(async (r) => {
        const j = await r.json().catch(() => null);
        if (!r.ok) throw new Error(j?.error?.message ?? "Couldn't load your wishlist.");
        return j;
      }),
      fetch("/api/v1/wishlist/lists").then(async (r) => {
        const j = await r.json().catch(() => null);
        if (!r.ok) throw new Error(j?.error?.message ?? "Couldn't load your custom lists.");
        return j;
      }),
      fetch("/api/v1/festivals").then(async (r) => {
        const j = await r.json().catch(() => null);
        if (!r.ok) throw new Error(j?.error?.message ?? "Couldn't load festivals.");
        return j;
      }),
    ])
      .then(([wishlist, lists, festivals]) => {
        setFavorites(wishlist?.data?.favorites ?? []);
        setRecommendations(wishlist?.data?.recommendations ?? []);
        setCustomLists(lists?.data ?? []);
        setAllFestivals(festivals?.data ?? []);
      })
      .catch((err) => {
        setLoadError(err instanceof Error && err.message ? err.message : "Couldn't load your wishlist. Please try again.");
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const t = setTimeout(loadWishlist, 0);
    return () => clearTimeout(t);
  }, []);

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
      const res = await fetch("/api/v1/wishlist/lists", {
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
      const res = await fetch(`/api/v1/wishlist/lists/${listId}`, { method: "DELETE" });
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

  const handleAddFestival = async (festId: string) => {
    const fest = allFestivals.find(f => String(f.id) === festId);
    if (!fest || !selectedListId) return;
    const prevLists = customLists;
    setActionError("");
    setCustomLists(lists =>
      lists.map(l => {
        if (l.id === selectedListId) {
          if (l.festivals.some(f => String(f.id) === festId)) return l;
          return { ...l, festivals: [...l.festivals, fest] };
        }
        return l;
      })
    );
    setShowAddSelect(false);
    try {
      const res = await fetch(`/api/v1/wishlist/lists/${selectedListId}/festivals`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ festivalId: festId }),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        setCustomLists(prevLists);
        setActionError(json?.error?.message ?? "Couldn't add that festival to the list.");
      }
    } catch {
      setCustomLists(prevLists);
      setActionError("Couldn't reach the server to add that festival.");
    }
  };

  const handleRemoveFestival = async (festId: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (!selectedListId) return;
    const prevLists = customLists;
    setActionError("");
    setCustomLists(lists =>
      lists.map(l => {
        if (l.id === selectedListId) {
          return { ...l, festivals: l.festivals.filter(f => String(f.id) !== festId) };
        }
        return l;
      })
    );
    try {
      const res = await fetch(`/api/v1/wishlist/lists/${selectedListId}/festivals/${festId}`, { method: "DELETE" });
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        setCustomLists(prevLists);
        setActionError(json?.error?.message ?? "Couldn't remove that festival from the list.");
      }
    } catch {
      setCustomLists(prevLists);
      setActionError("Couldn't reach the server to remove that festival.");
    }
  };

  const activeList = customLists.find(l => l.id === selectedListId);
  const availableToInsert = activeList
    ? allFestivals.filter(f => !activeList.festivals.some(af => String(af.id) === String(f.id)))
    : [];

  const handleRemoveFavorite = async (festId: string) => {
    const prevFavorites = favorites;
    setActionError("");
    setFavorites(favorites.filter(f => String(f.id) !== festId));
    try {
      const res = await fetch(`/api/v1/wishlist/favorites/${festId}`, { method: "DELETE" });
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

  const handleAddFavorite = async (fest: Festival) => {
    const prevFavorites = favorites;
    setActionError("");
    setFavorites(prev => (prev.some(f => String(f.id) === String(fest.id)) ? prev : [...prev, fest]));
    try {
      const res = await fetch("/api/v1/wishlist/favorites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ festivalId: String(fest.id) }),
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

  const handleRemoveRecommendation = (festId: string) => {
    setRecommendations(recommendations.filter(f => String(f.id) !== festId));
  };

  const inputClass =
    "w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all";

  return (
    <div className="space-y-6">
      {/* Create List Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className="relative w-full max-w-md bg-white dark:bg-[#0a0a0a] rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-serif text-lg font-bold text-slate-900 dark:text-white">Create Custom List</h3>
              <button
                onClick={() => setShowCreateModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-all"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <form onSubmit={handleCreateList} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">List Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Fall Submissions, US East Coast"
                  value={newListName}
                  onChange={e => setNewListName(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">Description (Optional)</label>
                <textarea
                  rows={3}
                  placeholder="What is this list for?"
                  value={newListDesc}
                  onChange={e => setNewListDesc(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all resize-none"
                />
              </div>
              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="btn-ghost text-xs px-4 py-2"
                >
                  Cancel
                </button>
                <button type="submit" className="btn-red text-xs px-5 py-2">
                  Create List
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Main Panel Content */}
      <div className="glass rounded-lg p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="font-serif text-xl font-bold text-slate-900 dark:text-white">My Wishlist</h2>
            <p className="text-sm text-slate-400 mt-0.5">Manage festivals you love, discover recommendations, or group into custom lists.</p>
          </div>
          {tab === "custom" && !selectedListId && (
            <button onClick={() => setShowCreateModal(true)} className="btn-red text-xs px-4 py-2 flex items-center gap-1.5">
              <svg className="w-4.5 h-4.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
              </svg>
              New Custom List
            </button>
          )}
        </div>

        {/* Tab switcher */}
        <div className="flex gap-2 mb-6">
          {[
            { id: "favorites" as const, label: "Favorites" },
            { id: "custom" as const, label: "Custom Lists" }
          ].map(t => (
            <button
              key={t.id}
              onClick={() => {
                setTab(t.id);
                setSelectedListId(null);
              }}
              className={`text-xs font-bold px-4 py-2 rounded-lg border transition-all ${tab === t.id
                ? "bg-primary text-white border-primary shadow"
                : "border-slate-200 dark:border-slate-700 text-slate-500 hover:border-primary/40"
                }`}
            >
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

        {/* Tab Content */}
        {tab === "favorites" && (
          loading ? (
            <SkeletonList rows={4} />
          ) : loadError ? (
            <div role="alert" className="text-center py-12 border border-dashed border-red-200 dark:border-red-900/40 bg-red-50/50 dark:bg-red-950/20 rounded-2xl space-y-3">
              <p className="font-bold text-red-700 dark:text-red-300">{loadError}</p>
              <button type="button" onClick={loadWishlist} className="btn-ghost text-xs px-4 py-2 border">Retry</button>
            </div>
          ) : (
          <div className="space-y-8">
            <div>
              {favorites.length === 0 ? (
                <div className="text-center py-12 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
                  <p className="font-bold text-slate-700 dark:text-slate-300">No favorite festivals yet</p>
                  <p className="text-xs text-slate-400 mt-1">Start bookmarking festivals to see them here.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-5">
                  {favorites.map(fest => (
                    <div key={fest.id} className="relative group">
                      <FestivalCard
                        fest={fest}
                        isFavorite={true}
                        onFavToggle={(fav) => {
                          if (!fav) {
                            handleRemoveFavorite(String(fest.id));
                          }
                        }}
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-6">
              <h3 className="font-serif text-lg font-bold text-slate-900 dark:text-white mb-4">Recommended Festivals For You</h3>
              {recommendations.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-xs text-slate-400 dark:text-slate-500">No recommendations available at this time.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-5">
                  {recommendations.map(fest => (
                    <div key={fest.id} className="relative group">
                      <FestivalCard
                        fest={fest}
                        isFavorite={false}
                        onFavToggle={(fav) => {
                          if (fav) {
                            handleAddFavorite(fest);
                            handleRemoveRecommendation(String(fest.id));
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

        {tab === "custom" && (
          <>
            {!selectedListId ? (
              customLists.length === 0 ? (
                <div className="text-center py-12">
                  <div className="w-14 h-14 bg-primary/8 rounded-lg flex items-center justify-center mx-auto mb-3">
                    <svg className="w-7 h-7 text-accent" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                    </svg>
                  </div>
                  <p className="font-bold text-slate-700 dark:text-slate-300">Create a Custom List</p>
                  <p className="text-xs text-slate-400 mt-1 mb-4">Organize festivals into themed collections.</p>
                  <button onClick={() => setShowCreateModal(true)} className="btn-red text-xs px-5 py-2.5">
                    New Custom List
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {customLists.map(list => (
                    <div
                      key={list.id}
                      onClick={() => setSelectedListId(list.id)}
                      className="glass border border-slate-200 dark:border-slate-800 rounded-xl p-5 hover:border-primary/30 transition-all cursor-pointer flex flex-col justify-between group relative overflow-hidden"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-3 mb-2">
                          <h3 className="font-serif text-base font-bold text-slate-900 dark:text-white group-hover:text-accent transition-colors">
                            {list.name}
                          </h3>
                          <button
                            onClick={e => handleDeleteList(list.id, e)}
                            title="Delete custom list"
                            className="p-1.5 text-slate-400 hover:text-[#e22635] hover:bg-[#e22635]/8 rounded-lg transition-all"
                          >
                            <svg className="w-4.5 h-4.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                          </button>
                        </div>
                        <p className="text-xs text-slate-400 mb-4 line-clamp-2">{list.description || "No description provided."}</p>
                      </div>
                      <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-800/60 pt-3">
                        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                          {list.festivals.length} Festival{list.festivals.length !== 1 ? "s" : ""}
                        </span>
                        <span className="text-xs font-black text-accent flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                          View List
                          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                          </svg>
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )
            ) : (
              activeList && (
                <div className="space-y-6">
                  {/* Custom List Header */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800/80 pb-5">
                    <div>
                      <button
                        onClick={() => setSelectedListId(null)}
                        className="inline-flex items-center gap-1 text-xs text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 font-bold mb-2"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                        </svg>
                        Back to Custom Lists
                      </button>
                      <h3 className="font-serif text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        {activeList.name}
                        <span className="font-sans text-[10px] font-bold px-2 py-0.5 rounded bg-primary/10 text-accent">
                          {activeList.festivals.length} Festival{activeList.festivals.length !== 1 ? "s" : ""}
                        </span>
                      </h3>
                      <p className="text-xs text-slate-400 mt-1">{activeList.description}</p>
                    </div>

                    <div className="relative shrink-0">
                      <button
                        onClick={() => setShowAddSelect(!showAddSelect)}
                        className="btn-red text-xs px-4 py-2 flex items-center gap-1.5"
                      >
                        <svg className="w-4.5 h-4.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                        </svg>
                        Add Festivals
                      </button>

                      {showAddSelect && (
                        <div className="absolute right-0 mt-2 z-30 w-64 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-2xl p-2 max-h-60 overflow-y-auto">
                          {availableToInsert.length === 0 ? (
                            <p className="text-xs text-slate-400 text-center py-4">All festivals are already added.</p>
                          ) : (
                            availableToInsert.map(fest => (
                              <button
                                key={fest.id}
                                onClick={() => handleAddFestival(String(fest.id))}
                                className="w-full text-left px-3 py-2 rounded-lg text-xs hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 truncate"
                              >
                                {fest.name}
                              </button>
                            ))
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Festivals in Custom List */}
                  {activeList.festivals.length === 0 ? (
                    <div className="text-center py-12 border border-dashed border-slate-200 dark:border-slate-800 rounded-2xl">
                      <p className="font-bold text-slate-700 dark:text-slate-300">This list is empty</p>
                      <p className="text-xs text-slate-400 mt-1 mb-4">Click &quot;Add Festivals&quot; to populate your list.</p>
                      <button onClick={() => setShowAddSelect(true)} className="btn-ghost text-xs px-4 py-2">
                        Add First Festival
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-5">
                      {activeList.festivals.map(fest => (
                        <div key={fest.id} className="relative group">
                          <FestivalCard
                            fest={fest}
                            isFavorite={true}
                            onFavToggle={(fav) => {
                              if (!fav) {
                                handleRemoveFestival(String(fest.id));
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
        )}
      </div>
    </div>
  );
}

export default WishlistPanel;
