"use client";

import { useState, useMemo } from "react";
import { creator } from "@/lib/creators";
import ProjectCard from "./ProjectCard";
import { usePageDict } from "@/context/LanguageContext";
import { pageDictionaries } from "@/lib/i18n/pages/creators";

interface ProjectsListProps {
  creator: creator;
}

export default function ProjectsList({ creator }: ProjectsListProps) {
  const t = usePageDict(pageDictionaries);
  const { projects } = creator;

  // Group projects by creator's role dynamically supporting multiple roles per project
  const groupedProjects = useMemo(() => {
    const groups: Record<string, typeof projects> = {};
    projects.forEach((project) => {
      // The creator's own explicit choice at upload time (CreateProjectPanel's
      // "Show this project in my profile as" picker) always wins over the
      // credit-matching heuristic below — it's a deliberate choice, and can
      // name roles that don't literally match a credit entry.
      const explicitRoles = (project.profileRoles ?? []).filter((r) => r.trim());
      if (explicitRoles.length > 0) {
        explicitRoles.forEach((role) => {
          if (!groups[role]) groups[role] = [];
          if (!groups[role].some((p) => p.id === project.id)) groups[role].push(project);
        });
        return;
      }

      // Find all credits matching this creator's name
      const matchingCredits = project.credits?.filter(
        (c) => c.name.toLowerCase() === creator.name.toLowerCase()
      ) ?? [];

      if (matchingCredits.length > 0) {
        matchingCredits.forEach((credit) => {
          const role = credit.role;
          if (!groups[role]) {
            groups[role] = [];
          }
          if (!groups[role].some((p) => p.id === project.id)) {
            groups[role].push(project);
          }
        });
      } else {
        // Fallback to the creator's main designation
        const role = creator.designation || "Contributor";
        if (!groups[role]) {
          groups[role] = [];
        }
        groups[role].push(project);
      }
    });
    return groups;
  }, [projects, creator.name, creator.designation]);

  // Track expanded state for each role group (all expanded by default)
  const [expandedRoles, setExpandedRoles] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    Object.keys(groupedProjects).forEach((role) => {
      initial[role] = true;
    });
    return initial;
  });

  const toggleRole = (role: string) => {
    setExpandedRoles((prev) => ({
      ...prev,
      [role]: !prev[role],
    }));
  };

  return (
    <div className="space-y-6">

      {projects.length === 0 ? (
        <div className="glass backdrop-blur-sm bg-slate-50/50 dark:bg-slate-950/20 border border-slate-200/40 dark:border-slate-800/35 rounded-2xl p-12 text-center">
          <div className="w-14 h-14 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center mx-auto mb-4 text-slate-400">
            <svg className="w-7 h-7" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 10l4.553-2.069A1 1 0 0121 8.87V15.13a1 1 0 01-1.447.9L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
            </svg>
          </div>
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
            {t.projects.noProjects}
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {Object.entries(groupedProjects).map(([role, roleProjects]) => {
            const isExpanded = expandedRoles[role] ?? true;
            return (
              <div key={role} className="space-y-4">
                {/* Collapsible Role Header Card */}
                <button
                  onClick={() => toggleRole(role)}
                  className="w-full flex items-center justify-between p-4 rounded-lg bg-white/10 dark:bg-slate-900/40 border border-slate-200/25 dark:border-slate-800/25 transition-all duration-300 hover:bg-white/20 dark:hover:bg-slate-900/60 shadow-sm"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-medium text-slate-800 dark:text-white font-sans leading-none">
                      {t.projects.asRolePrefix} {role}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-primary/10 text-primary border border-primary/15">
                      {roleProjects.length} {roleProjects.length === 1 ? t.projects.project : t.projects.projectsPlural}
                    </span>
                  </div>
                  <svg
                    className={`w-4 h-4 text-slate-400 transition-transform duration-300 ${isExpanded ? "rotate-180" : ""}`}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                  </svg>
                </button>

                {/* Role Projects List Grid */}
                {isExpanded && (
                  <div className="space-y-5 pl-2 border-l border-slate-200/10 dark:border-slate-800/10 transition-all duration-300">
                    {roleProjects.map((project) => (
                      <ProjectCard key={project.id} project={project} />
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
