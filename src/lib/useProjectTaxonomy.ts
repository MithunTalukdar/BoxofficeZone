"use client";

import { sharedGet } from "@/lib/sharedGet";
import { useCallback, useEffect, useState } from "react";

type TypeLists = { categories: string[]; genres: string[] };

export type ProjectTaxonomy = {
  projectTypes: string[];
  /** Union across every project type (for "All" filters). */
  categories: string[];
  genres: string[];
  /** Each project type's own Categories and Genres. */
  byType: Record<string, TypeLists>;
  /**
   * Categories / Genres for one or more project types (union when several).
   * No type (or "All") gives every one. A type the admin no longer lists falls
   * back to every one too, so an older project's form isn't left empty.
   */
  categoriesFor: (types?: string | string[] | null) => string[];
  genresFor: (types?: string | string[] | null) => string[];
  loading: boolean;
};

const unique = (names: string[]) => Array.from(new Set(names));

/** Live Project Type/Category/Genre options, admin-managed via AdminProjectTaxonomyPanel. */
export function useProjectTaxonomy(enabled = true): ProjectTaxonomy {
  const [projectTypes, setProjectTypes] = useState<string[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [genres, setGenres] = useState<string[]>([]);
  const [byType, setByType] = useState<Record<string, TypeLists>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!enabled || !loading) return;
    let cancelled = false;
    sharedGet("/api/v1/project-types")
      .then((r) => r.json())
      .then((json) => {
        if (cancelled) return;
        setProjectTypes(json.data?.projectTypes ?? []);
        setCategories(json.data?.categories ?? []);
        setGenres(json.data?.genres ?? []);
        setByType(json.data?.byType ?? {});
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [enabled, loading]);

  const pick = useCallback(
    (key: keyof TypeLists, all: string[], types?: string | string[] | null) => {
      const wanted = (Array.isArray(types) ? types : types ? [types] : []).filter((t) => t && t !== "All" && byType[t]);
      if (wanted.length === 0) return all;
      return unique(wanted.flatMap((t) => byType[t][key]));
    },
    [byType],
  );
  const categoriesFor = useCallback((types?: string | string[] | null) => pick("categories", categories, types), [pick, categories]);
  const genresFor = useCallback((types?: string | string[] | null) => pick("genres", genres, types), [pick, genres]);

  return { projectTypes, categories, genres, byType, categoriesFor, genresFor, loading };
}
