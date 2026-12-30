"use client";

import { panelJson, usePanelRequest } from "@/hooks/usePanelRequest";

import { useState, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { SkeletonList } from "./Skeleton";
import ConfirmModal from "./attendees/ConfirmModal";
import { useProjectTaxonomy } from "@/lib/useProjectTaxonomy";
import {
  JUDGE_PERMISSION_PRESETS, JUDGE_PERMISSION_LABELS, JUDGE_PERMISSION_KEYS,
  CUSTOM_JUDGE_PERMISSION_PRESET, DEFAULT_JUDGE_PERMISSION_PRESET,
  normalizeJudgePermissions, matchJudgePermissionPreset,
  type JudgePermissions,
} from "@/lib/judge-permissions";
import { JUDGING_FORM_DEFAULT_PROJECT_TYPE } from "@/lib/judging-form-defaults";

/* ── Types ──────────────────────────────────────────── */
interface Judge {
  id: string; name: string; email: string; specialization: string;
  assigned: number; completed: number; pending: number; status: string;
  avatar: string; joinDate: string; hasLogin: boolean;
  permissions: JudgePermissions; permissionPreset: string;
}

interface Submission {
  id: string; title: string; creator: string; category: string;
  trackingId: string; judgeId: string | null; reviewed: boolean;
}

function initials(name: string) {
  return name.split(" ").map(p => p[0]).join("").slice(0, 2).toUpperCase();
}

function pct(j: { completed: number; assigned: number }) {
  return j.assigned ? Math.round((j.completed / j.assigned) * 100) : 0;
}

/* ── Projects assignment modal — wired to real submissions ──────────── */
function ProjectsModal({ judge, submissions, onClose, onAssign, onUnassign, isMutating }: {
  judge: { id: string; name: string; avatar: string };
  submissions: Submission[];
  onClose: () => void;
  onAssign: (id: string) => void;
  onUnassign: (id: string) => void;
  isMutating: boolean;
}) {
  const [search, setSearch] = useState("");
  const assigned = submissions.filter(s => s.judgeId === judge.id);
  const completedCount = assigned.filter(s => s.reviewed).length;
  const available = submissions.filter(s => s.judgeId !== judge.id && (
    !search || s.title.toLowerCase().includes(search.toLowerCase()) || s.creator.toLowerCase().includes(search.toLowerCase())
  ));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <motion.div
        initial={{ scale: 0.96, opacity: 0, y: 16 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.96, opacity: 0, y: 16 }}
        transition={{ duration: 0.2, ease: "easeOut" }}
        onClick={e => e.stopPropagation()}
        className="relative w-full max-w-lg bg-white dark:bg-[#0d1117] rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col"
        style={{ maxHeight: "85vh" }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-primary-dark flex items-center justify-center text-white text-xs font-black">{judge.avatar}</div>
            <div>
              <h3 className="text-sm font-black text-slate-900 dark:text-white">{judge.name}</h3>
              <p className="text-[10px] text-slate-400">{completedCount}/{assigned.length} completed</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-white rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-all">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Assigned */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Assigned ({assigned.length})</p>
              {assigned.length > 0 && (
                <div className="flex items-center gap-2">
                  <div className="w-24 h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div className={`h-full rounded-full transition-all ${completedCount === assigned.length ? "bg-[#1cac78]" : "bg-primary"}`} style={{ width: `${assigned.length ? (completedCount / assigned.length) * 100 : 0}%` }} />
                  </div>
                  <span className="text-[10px] font-bold text-slate-400">{completedCount}/{assigned.length}</span>
                </div>
              )}
            </div>
            {assigned.length === 0 ? (
              <p className="text-xs text-slate-400 italic">No projects assigned yet.</p>
            ) : (
              <div className="space-y-2">
                {assigned.map(s => (
                  <div key={s.id} className={`flex items-center gap-3 p-3 rounded-lg border transition-all ${s.reviewed ? "border-[#1cac78]/20 bg-[#1cac78]/5 dark:bg-[#1cac78]/5" : "border-slate-100 dark:border-slate-800 bg-slate-50/30 dark:bg-slate-900/20"}`}>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <p className="text-xs font-bold text-slate-800 dark:text-white truncate">{s.title}</p>
                        {s.reviewed
                          ? <span className="shrink-0 text-[9px] font-black px-1.5 py-0.5 rounded-full bg-[#1cac78]/15 text-[#1cac78]">Judged</span>
                          : <span className="shrink-0 text-[9px] font-black px-1.5 py-0.5 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-400">Pending</span>
                        }
                      </div>
                      <div className="flex items-center gap-2 text-[10px] text-slate-400">
                        <span>{s.creator}</span>
                        <span className="w-px h-2.5 bg-slate-300 dark:bg-slate-700" />
                        <span>{s.category}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button disabled={isMutating} onClick={() => onUnassign(s.id)} className="px-2.5 py-1 rounded-lg border border-red-500/30 text-[10px] font-bold text-red-500 hover:bg-red-500/8 transition-all disabled:opacity-50">Remove</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Add more */}
          <div>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-2">Add Project</p>
            <div className="relative mb-2">
              <input
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search by title or creator…"
                className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg pl-8 pr-3 py-2 text-xs text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary transition-all"
              />
              <svg className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
            </div>
            {available.length === 0 ? (
              <p className="text-xs text-slate-400 italic">No available projects.</p>
            ) : (
              <div className="space-y-1.5">
                {available.map(s => (
                  <div key={s.id} className="flex items-center gap-3 p-2.5 rounded-lg border border-slate-100 dark:border-slate-800/60 hover:border-primary/25 transition-all">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap mb-0.5">
                        <p className="text-xs font-bold text-slate-700 dark:text-slate-200 truncate">{s.title}</p>
                        {s.judgeId && <span className="shrink-0 text-[9px] font-black px-1.5 py-0.5 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400">Reassign</span>}
                      </div>
                      <div className="flex items-center gap-2 text-[10px] text-slate-400">
                        <span>{s.creator}</span>
                        <span className="w-px h-2.5 bg-slate-300 dark:bg-slate-700" />
                        <span>{s.category}</span>
                      </div>
                    </div>
                    <button disabled={isMutating} onClick={() => onAssign(s.id)} className="px-3 py-1 rounded-lg bg-primary/10 text-[10px] font-bold text-accent hover:bg-primary/20 transition-all shrink-0 disabled:opacity-50">Assign</button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
}

/* ── Judge permission editor — shared by Invite and Edit Permissions modals ── */
function JudgePermissionsEditor({ permissions, preset, onChange }: {
  permissions: JudgePermissions;
  preset: string;
  onChange: (permissions: JudgePermissions, preset: string) => void;
}) {
  const applyPreset = (name: string) => {
    const found = JUDGE_PERMISSION_PRESETS.find(p => p.name === name);
    if (found) onChange({ ...found.permissions }, name);
  };
  const toggle = (key: keyof JudgePermissions) => {
    const next = { ...permissions, [key]: !permissions[key] };
    onChange(next, matchJudgePermissionPreset(next));
  };

  return (
    <div className="space-y-2.5">
      <div>
        <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5 uppercase">Permissions Preset</label>
        <select value={preset} onChange={e => applyPreset(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs font-bold text-slate-800 dark:text-white focus:outline-none focus:border-primary">
          {JUDGE_PERMISSION_PRESETS.map(p => <option key={p.name} value={p.name}>{p.name}</option>)}
          <option value={CUSTOM_JUDGE_PERMISSION_PRESET}>{CUSTOM_JUDGE_PERMISSION_PRESET}</option>
        </select>
      </div>
      <div className="space-y-1.5">
        {JUDGE_PERMISSION_KEYS.map(key => (
          <button key={key} type="button" onClick={() => toggle(key)}
            className={`w-full flex items-center justify-between gap-3 p-2.5 rounded-lg border text-left transition-all ${permissions[key] ? "border-primary bg-primary/8" : "border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600"}`}>
            <div className="min-w-0">
              <p className={`text-xs font-bold ${permissions[key] ? "text-accent" : "text-slate-700 dark:text-slate-200"}`}>{JUDGE_PERMISSION_LABELS[key].label}</p>
              <p className="text-[10px] text-slate-400 mt-0.5">{JUDGE_PERMISSION_LABELS[key].desc}</p>
            </div>
            <div className={`w-4 h-4 rounded border-2 flex items-center justify-center shrink-0 transition-all ${permissions[key] ? "bg-primary border-primary" : "border-slate-300 dark:border-slate-600"}`}>
              {permissions[key] && <svg className="w-2.5 h-2.5 text-white" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>}
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

/* ── Judging Form Builder — persisted per (festival, project type) via /api/v1/organizer/judging-form ── */

const RECOMMENDATION_OPTIONS = [
  { label: "Decline", icon: <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>, color: "border-red-500/30 text-red-500 dark:text-red-400" },
  { label: "Maybe", icon: <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>, color: "border-amber-500/30 text-amber-500 dark:text-amber-400" },
  { label: "Advance", icon: <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M14 10h4.764a2 2 0 011.789 2.894l-3.5 7A2 2 0 0115.263 21h-4.017c-.163 0-.326-.02-.485-.06L7 20m7-10V5a2 2 0 00-2-2h-.095c-.5 0-.905.405-.905.905 0 .714-.211 1.412-.608 2.006L7 11v9m7-10h-2M7 20H5a2 2 0 01-2-2v-6a2 2 0 012-2h2.5" /></svg>, color: "border-primary/30 text-accent" },
  { label: "Outstanding", icon: <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2l2.4 7.4H22l-6.2 4.5 2.4 7.4L12 17l-6.2 4.3 2.4-7.4L2 9.4h7.6L12 2z" /></svg>, color: "border-violet-500/30 text-violet-500 dark:text-violet-400" },
];

function JudgingFormBuilder() {
  const { projectTypes: taxonomyTypes } = useProjectTaxonomy();
  const [projectType, setProjectType] = useState(JUDGING_FORM_DEFAULT_PROJECT_TYPE);
  const [formMode, setFormMode] = useState<"default" | "custom">("default");
  const [fields, setFields] = useState<string[]>([]);
  const [isDefaultVariant, setIsDefaultVariant] = useState(false);
  const [newField, setNewField] = useState("");
  const [addingField, setAddingField] = useState(false);
  const [showComments, setShowComments] = useState(true);
  const [showRecommendation, setShowRecommendation] = useState(true);
  const [customQuestions, setCustomQuestions] = useState<{ id: string; question: string; type: "text" | "paragraph" | "checkbox" | "dropdown" | "yesno"; options?: string[]; required?: boolean }[]>([]);
  const [addingQuestion, setAddingQuestion] = useState(false);
  const [newQ, setNewQ] = useState<{ question: string; type: "text" | "paragraph" | "checkbox" | "dropdown" | "yesno"; options: string[]; optionInput: string; required: boolean }>({ question: "", type: "text", options: [], optionInput: "", required: false });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [configuredTypes, setConfiguredTypes] = useState<Record<string, boolean>>({});

  const { loading, failed: variantFailed, reload: retryVariant } = usePanelRequest(projectType, async signal => {
    const { data } = await panelJson("/api/v1/organizer/judging-form?projectType=" + encodeURIComponent(projectType), signal);
    if (signal.aborted) return;
    if (!data) throw new Error("No judging form");
    setFormMode(data.mode);
    setFields(data.criteria);
    setIsDefaultVariant(!!data.isDefaultVariant);
    setShowComments(data.showComments);
    setShowRecommendation(data.showRecommendation);
    setCustomQuestions(data.customQuestions ?? []);
  }, () => setSaveError("Could not load the judging form."));

  useEffect(() => {
    fetch("/api/v1/organizer/judging-form/variants")
      .then(async (res) => {
        const json = await res.json().catch(() => null);
        if (!res.ok) throw new Error(json?.error?.message ?? "Could not load judging form variants.");
        const rows = (json?.data ?? []) as { projectType: string; isDefaultVariant: boolean }[];
        setConfiguredTypes(Object.fromEntries(rows.map(r => [r.projectType, true])));
      })
      .catch((err) => {
        setSaveError(err instanceof Error && err.message ? err.message : "Could not load judging form variants.");
      });
  }, []);

  const handleProjectTypeChange = (type: string) => {
    setProjectType(type);
  };

  const removeField = (i: number) => setFields(p => p.filter((_, idx) => idx !== i));
  const addField = () => {
    if (newField.trim()) { setFields(p => [...p, newField.trim()]); setNewField(""); setAddingField(false); }
  };
  const saveForm = async () => {
    setSaving(true);
    setSaveError(null);
    try {
      const res = await fetch("/api/v1/organizer/judging-form", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectType, isDefaultVariant, mode: formMode, criteria: fields, showComments, showRecommendation, customQuestions }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSaveError(json.error?.message ?? "Failed to save judging form.");
        return;
      }
      setConfiguredTypes(p => ({ ...p, [projectType]: true }));
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <SkeletonList rows={4} />;

  if (variantFailed) return <p role="alert">Could not load the judging form. <button onClick={retryVariant}>Try again</button></p>;

  return (
    <div className="space-y-5">
      {/* Project Type + Form Mode row */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div className="space-y-1.5">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Project Type <span className="normal-case font-normal">(each type gets its own judging form)</span></p>
          <div className="flex flex-wrap gap-1.5">
            {(taxonomyTypes.length ? taxonomyTypes : [JUDGING_FORM_DEFAULT_PROJECT_TYPE]).map(t => (
              <button key={t} onClick={() => handleProjectTypeChange(t)}
                className={`relative px-3 py-1.5 rounded-lg border text-xs font-bold transition-all ${projectType === t ? "bg-primary border-primary text-white" : "border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:border-primary/40 hover:text-accent"}`}>
                {t}
                {configuredTypes[t] && <span className={`absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full ${projectType === t ? "bg-white" : "bg-[#1cac78]"}`} title="Configured" />}
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800/60 shrink-0">
          {(["default", "custom"] as const).map(m => (
            <button key={m} onClick={() => setFormMode(m)}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all capitalize ${formMode === m ? "bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm" : "text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"}`}>
              {m === "default" ? "Default Form" : "Custom Form"}
            </button>
          ))}
        </div>
      </div>

      {/* Two-column layout: criteria + preview */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">

        {/* LEFT — Criteria editor */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Rating Criteria <span className="normal-case font-normal">(scored /10)</span></p>
            <span className="text-[10px] font-bold text-slate-400">{fields.length} fields</span>
          </div>
          <div className="space-y-1.5">
            {fields.map((f, i) => (
              <div key={i} className="flex items-center gap-2 p-2.5 rounded-lg border border-slate-100 dark:border-slate-800/80 bg-slate-50/20 dark:bg-slate-900/20 group hover:border-primary/20 transition-all">
                <span className="w-5 h-5 rounded-md bg-primary/10 text-accent text-[9px] font-black flex items-center justify-center shrink-0">{i + 1}</span>
                {formMode === "custom" ? (
                  <input
                    value={f}
                    onChange={e => setFields(p => p.map((x, idx) => idx === i ? e.target.value : x))}
                    className="flex-1 bg-transparent text-xs font-bold text-slate-800 dark:text-white focus:outline-none"
                  />
                ) : (
                  <span className="flex-1 text-xs font-bold text-slate-800 dark:text-white">{f}</span>
                )}
                <span className="text-[9px] font-black text-slate-300 dark:text-slate-600 shrink-0">/10</span>
                {formMode === "custom" && (
                  <button onClick={() => removeField(i)} className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-red-500 transition-all">
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                  </button>
                )}
              </div>
            ))}

            {/* Add field */}
            {formMode === "custom" && (
              addingField ? (
                <div className="flex items-center gap-2 p-2.5 rounded-lg border-2 border-dashed border-primary/40 bg-primary/5">
                  <input
                    autoFocus
                    value={newField}
                    onChange={e => setNewField(e.target.value)}
                    onKeyDown={e => { if (e.key === "Enter") addField(); if (e.key === "Escape") { setAddingField(false); setNewField(""); } }}
                    placeholder="e.g. Visual Effects"
                    className="flex-1 bg-transparent text-xs font-bold text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none"
                  />
                  <button onClick={addField} className="px-2.5 py-1 rounded-lg bg-primary text-white text-[10px] font-black">Add</button>
                  <button onClick={() => { setAddingField(false); setNewField(""); }} className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-[10px] font-bold text-slate-500">Cancel</button>
                </div>
              ) : (
                <button onClick={() => setAddingField(true)} className="w-full flex items-center justify-center gap-1.5 py-2.5 rounded-lg border-2 border-dashed border-slate-200 dark:border-slate-700 text-[10px] font-bold text-slate-400 hover:border-primary/40 hover:text-accent transition-all">
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg>
                  Add a Field
                </button>
              )
            )}
          </div>

          {/* Extras */}
          <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-2">Additional Sections</p>
            {[
              { label: "Comment Field", desc: "Judges can leave written feedback", value: showComments, set: setShowComments },
              { label: "Recommendation", desc: "Decline / Maybe / Advance / Outstanding", value: showRecommendation, set: setShowRecommendation },
              { label: "Use as Fallback", desc: "Judge this form for any project type with no form of its own", value: isDefaultVariant, set: setIsDefaultVariant },
            ].map(opt => (
              <button key={opt.label} type="button" onClick={() => opt.set(!opt.value)}
                className={`w-full flex items-center justify-between gap-3 p-3 rounded-lg border-2 text-left transition-all ${opt.value ? "border-primary bg-primary/8" : "border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600"}`}>
                <div>
                  <p className={`text-xs font-bold ${opt.value ? "text-accent" : "text-slate-700 dark:text-slate-200"}`}>{opt.label}</p>
                  <p className="text-[10px] text-slate-400 mt-0.5">{opt.desc}</p>
                </div>
                <div className={`w-4 h-4 rounded border-2 flex items-center justify-center shrink-0 transition-all ${opt.value ? "bg-primary border-primary" : "border-slate-300 dark:border-slate-600"}`}>
                  {opt.value && <svg className="w-2.5 h-2.5 text-white" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>}
                </div>
              </button>
            ))}
          </div>

          {/* Custom Questions — custom mode only */}
          {formMode === "custom" && (
            <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div className="flex items-center justify-between">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Custom Questions</p>
                {customQuestions.length > 0 && <span className="text-[10px] font-bold text-slate-400">{customQuestions.length} added</span>}
              </div>

              {customQuestions.map((q, i) => (
                <div key={q.id} className="flex items-start gap-2 p-3 rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50/20 dark:bg-slate-900/20 group">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <p className="text-xs font-bold text-slate-800 dark:text-white leading-tight">{q.question}</p>
                      {q.required && <span className="text-[8px] font-black text-[#e22635] uppercase tracking-wider">*Required</span>}
                    </div>
                    <span className={`inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-full text-[9px] font-black ${
                      q.type === "text" ? "bg-blue-500/10 text-blue-500" :
                      q.type === "paragraph" ? "bg-indigo-500/10 text-indigo-500" :
                      q.type === "checkbox" ? "bg-emerald-500/10 text-[#1cac78]" :
                      q.type === "dropdown" ? "bg-violet-500/10 text-violet-500" :
                      "bg-amber-500/10 text-amber-500"
                    }`}>
                      {{ text: "Short Text", paragraph: "Paragraph", checkbox: "Checkbox", dropdown: "Dropdown", yesno: "Yes / No" }[q.type]}
                    </span>
                  </div>
                  <button onClick={() => setCustomQuestions(p => p.filter((_, idx) => idx !== i))} className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-red-500 transition-all shrink-0">
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                  </button>
                </div>
              ))}

              {addingQuestion ? (
                <div className="p-3 rounded-lg border-2 border-dashed border-primary/40 bg-primary/5 space-y-2.5">
                  <input
                    autoFocus
                    value={newQ.question}
                    onChange={e => setNewQ(p => ({ ...p, question: e.target.value }))}
                    placeholder="Enter your question…"
                    className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs font-bold text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary transition-all"
                  />
                  <div className="grid grid-cols-5 gap-1.5">
                    {([
                      { key: "text" as const, label: "Text", icon: "T" },
                      { key: "paragraph" as const, label: "Para", icon: "¶" },
                      { key: "checkbox" as const, label: "Check", icon: "☑" },
                      { key: "dropdown" as const, label: "Drop", icon: "▾" },
                      { key: "yesno" as const, label: "Yes/No", icon: "?" },
                    ]).map(t => (
                      <button key={t.key} type="button" onClick={() => setNewQ(p => ({ ...p, type: t.key }))}
                        className={`py-1.5 rounded-lg border text-[9px] font-black transition-all flex flex-col items-center gap-0.5 ${newQ.type === t.key ? "border-primary bg-primary text-white" : "border-slate-200 dark:border-slate-700 text-slate-500 hover:border-primary/40"}`}>
                        <span className="text-[11px]">{t.icon}</span>
                        <span>{t.label}</span>
                      </button>
                    ))}
                  </div>
                  {/* Type-specific extra fields */}
                  {newQ.type === "dropdown" && (
                    <div className="space-y-1.5">
                      <p className="text-[9px] font-black text-slate-400 uppercase tracking-wider">Dropdown Options</p>
                      {(newQ.options || []).map((opt, i) => (
                        <div key={i} className="flex items-center gap-1.5">
                          <span className="flex-1 px-2 py-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[10px] text-slate-700 dark:text-slate-300">{opt}</span>
                          <button type="button" onClick={() => setNewQ(p => ({ ...p, options: p.options.filter((_, j) => j !== i) }))} className="text-red-400 hover:text-red-500 text-[10px] font-black px-1">✕</button>
                        </div>
                      ))}
                      <div className="flex gap-1.5">
                        <input
                          value={newQ.optionInput}
                          onChange={e => setNewQ(p => ({ ...p, optionInput: e.target.value }))}
                          onKeyDown={e => { if (e.key === "Enter" && newQ.optionInput.trim()) { setNewQ(p => ({ ...p, options: [...p.options, p.optionInput.trim()], optionInput: "" })); e.preventDefault(); } }}
                          placeholder="Add option…"
                          className="flex-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1 text-[10px] text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary transition-all"
                        />
                        <button type="button" onClick={() => { if (newQ.optionInput.trim()) setNewQ(p => ({ ...p, options: [...p.options, p.optionInput.trim()], optionInput: "" })); }} className="px-2 py-1 rounded-lg bg-primary/10 text-accent text-[9px] font-black border border-primary/30 hover:bg-primary/20 transition-all">+ Add</button>
                      </div>
                    </div>
                  )}
                  {newQ.type === "checkbox" && (
                    <div className="space-y-1.5">
                      <p className="text-[9px] font-black text-slate-400 uppercase tracking-wider">Checkbox Options</p>
                      {(newQ.options || []).map((opt, i) => (
                        <div key={i} className="flex items-center gap-1.5">
                          <div className="w-3.5 h-3.5 rounded border-2 border-slate-300 dark:border-slate-600 shrink-0" />
                          <span className="flex-1 px-2 py-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[10px] text-slate-700 dark:text-slate-300">{opt}</span>
                          <button type="button" onClick={() => setNewQ(p => ({ ...p, options: p.options.filter((_, j) => j !== i) }))} className="text-red-400 hover:text-red-500 text-[10px] font-black px-1">✕</button>
                        </div>
                      ))}
                      <div className="flex gap-1.5">
                        <input
                          value={newQ.optionInput}
                          onChange={e => setNewQ(p => ({ ...p, optionInput: e.target.value }))}
                          onKeyDown={e => { if (e.key === "Enter" && newQ.optionInput.trim()) { setNewQ(p => ({ ...p, options: [...p.options, p.optionInput.trim()], optionInput: "" })); e.preventDefault(); } }}
                          placeholder="Add option…"
                          className="flex-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1 text-[10px] text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary transition-all"
                        />
                        <button type="button" onClick={() => { if (newQ.optionInput.trim()) setNewQ(p => ({ ...p, options: [...p.options, p.optionInput.trim()], optionInput: "" })); }} className="px-2 py-1 rounded-lg bg-primary/10 text-accent text-[9px] font-black border border-primary/30 hover:bg-primary/20 transition-all">+ Add</button>
                      </div>
                    </div>
                  )}
                  {newQ.type === "yesno" && (
                    <div className="flex gap-2">
                      <div className="flex-1 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-center text-[10px] font-bold text-slate-500">Yes</div>
                      <div className="flex-1 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-center text-[10px] font-bold text-slate-500">No</div>
                    </div>
                  )}
                  {newQ.type === "text" && (
                    <div className="h-7 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 flex items-center px-2"><span className="text-[10px] text-slate-400 italic">Short text answer</span></div>
                  )}
                  {newQ.type === "paragraph" && (
                    <div className="h-14 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 flex items-start px-2 pt-1.5"><span className="text-[10px] text-slate-400 italic">Long text answer…</span></div>
                  )}
                  <button type="button" onClick={() => setNewQ(p => ({ ...p, required: !p.required }))}
                    className={`flex items-center justify-between w-full px-3 py-2 rounded-lg border-2 transition-all ${newQ.required ? "border-[#e22635]/50 bg-[#e22635]/5" : "border-slate-200 dark:border-slate-700"}`}>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-black text-slate-600 dark:text-slate-300 uppercase tracking-wider">Required</span>
                      <span className="text-[9px] text-slate-400">Submitter must answer this</span>
                    </div>
                    <div className={`w-8 h-4 rounded-full transition-all relative ${newQ.required ? "bg-[#e22635]" : "bg-slate-200 dark:bg-slate-700"}`}>
                      <div className={`absolute top-0.5 w-3 h-3 rounded-full bg-white shadow transition-all ${newQ.required ? "left-4" : "left-0.5"}`} />
                    </div>
                  </button>
                  <div className="flex gap-2">
                    <button onClick={() => {
                      if (newQ.question.trim()) {
                        setCustomQuestions(p => [...p, { id: `q-${Date.now()}`, question: newQ.question, type: newQ.type, options: (newQ.type === "dropdown" || newQ.type === "checkbox") ? (newQ.options || []) : undefined, required: newQ.required }]);
                        setNewQ({ question: "", type: "text", options: [], optionInput: "", required: false });
                        setAddingQuestion(false);
                      }
                    }} className="flex-1 py-1.5 rounded-lg bg-primary text-white text-[10px] font-black">Add Question</button>
                    <button onClick={() => { setAddingQuestion(false); setNewQ({ question: "", type: "text", options: [], optionInput: "", required: false }); }} className="px-4 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-[10px] font-bold text-slate-500">Cancel</button>
                  </div>
                </div>
              ) : (
                <button onClick={() => setAddingQuestion(true)} className="w-full flex items-center justify-center gap-1.5 py-2.5 rounded-lg border-2 border-dashed border-slate-200 dark:border-slate-700 text-[10px] font-bold text-slate-400 hover:border-primary/40 hover:text-accent transition-all">
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg>
                  Add Custom Question
                </button>
              )}
            </div>
          )}
        </div>

        {/* RIGHT — Live preview */}
        <div className="space-y-3">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Preview</p>
          <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-900/40 overflow-hidden">
            {/* Preview header */}
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-700 bg-gradient-to-r from-primary/10 to-transparent flex items-center justify-between">
              <div>
                <p className="text-xs font-black text-slate-800 dark:text-white">{projectType} Judging Form</p>
                <p className="text-[10px] text-slate-400 mt-0.5">{formMode === "default" ? "Default" : "Custom"} · {fields.length} criteria · /10 each</p>
              </div>
              <div className="text-right">
                <p className="text-[10px] text-slate-400">Overall</p>
                <p className="text-lg font-black text-accent">—<span className="text-xs text-slate-400 font-bold">/10</span></p>
              </div>
            </div>
            {/* Criteria rows */}
            <div className="p-3 space-y-1.5 max-h-64 overflow-y-auto">
              {fields.map((f, i) => (
                <div key={i} className="flex items-center justify-between gap-3 py-1.5 px-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800/40 transition-all">
                  <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300 flex-1">{f}</span>
                  <div className="flex items-center gap-0.5 shrink-0">
                    {Array.from({ length: 10 }).map((_, si) => (
                      <svg key={si} className={`w-2.5 h-2.5 ${si < 3 ? "text-amber-400" : "text-slate-200 dark:text-slate-700"}`} fill="currentColor" viewBox="0 0 24 24"><path d="M12 2l2.4 7.4H22l-6.2 4.5 2.4 7.4L12 17l-6.2 4.3 2.4-7.4L2 9.4h7.6L12 2z" /></svg>
                    ))}
                    <span className="text-[9px] font-black text-slate-400 ml-1">3/10</span>
                  </div>
                </div>
              ))}
            </div>
            {/* Comment preview */}
            {showComments && (
              <div className="mx-3 mb-3 p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/40">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5">Comments</p>
                <p className="text-[10px] text-slate-400 italic">Write your feedback about this submission…</p>
              </div>
            )}
            {/* Recommendation preview */}
            {showRecommendation && (
              <div className="mx-3 mb-3">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider mb-1.5">Recommendation</p>
                <div className="flex flex-wrap gap-1.5">
                  {RECOMMENDATION_OPTIONS.map(r => (
                    <span key={r.label} className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[10px] font-bold ${r.color}`}>{r.icon}{r.label}</span>
                  ))}
                </div>
              </div>
            )}
            {/* Custom questions preview */}
            {formMode === "custom" && customQuestions.length > 0 && (
              <div className="mx-3 mb-3 space-y-2">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Custom Questions</p>
                {customQuestions.map(q => (
                  <div key={q.id} className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/40">
                    <div className="flex items-center gap-1 mb-1.5"><p className="text-[10px] font-bold text-slate-700 dark:text-slate-300">{q.question}</p>{q.required && <span className="text-[#e22635] text-[10px] font-black">*</span>}</div>
                    {q.type === "text" && <div className="h-6 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />}
                    {q.type === "paragraph" && <div className="h-12 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />}
                    {q.type === "checkbox" && (q.options && q.options.length > 0 ? (
                      <div className="space-y-1">
                        {q.options.map((opt, i) => <div key={i} className="flex items-center gap-1.5"><div className="w-3 h-3 rounded border border-slate-300 dark:border-slate-600 shrink-0" /><span className="text-[9px] text-slate-500 dark:text-slate-400">{opt}</span></div>)}
                      </div>
                    ) : <div className="flex items-center gap-1.5"><div className="w-3 h-3 rounded border border-slate-300 dark:border-slate-600" /><span className="text-[9px] text-slate-400">Option</span></div>)}
                    {q.type === "dropdown" && (q.options && q.options.length > 0 ? (
                      <div className="space-y-1">
                        {q.options.map((opt, i) => <div key={i} className="flex items-center justify-between px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"><span className="text-[9px] text-slate-500 dark:text-slate-400">{opt}</span></div>)}
                      </div>
                    ) : <div className="flex items-center justify-between px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"><span className="text-[9px] text-slate-400">Select an option</span><span className="text-[9px] text-slate-400">▾</span></div>)}
                    {q.type === "yesno" && <div className="flex gap-2"><span className="px-3 py-0.5 rounded border border-slate-200 dark:border-slate-700 text-[9px] font-bold text-slate-500">Yes</span><span className="px-3 py-0.5 rounded border border-slate-200 dark:border-slate-700 text-[9px] font-bold text-slate-500">No</span></div>}
                  </div>
                ))}
              </div>
            )}
          </div>
          {saveError && <p className="text-xs font-bold text-red-500">{saveError}</p>}
          <button onClick={saveForm} disabled={saving} className="w-full py-2.5 rounded-lg bg-primary text-white text-xs font-black hover:bg-[#015fa3] transition-all flex items-center justify-center gap-2 disabled:opacity-60">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
            {saving ? "Saving…" : saved ? "Saved!" : "Save Form"}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ── Main Panel ─────────────────────────────────────── */
function OrgManageJudgesPanel() {
  const [activeTab, setActiveTab] = useState<"judges" | "forms" | "insights">("judges");
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [judgeFilter, setJudgeFilter] = useState<"all" | "active" | "not-active" | "completed">("all");
  const [judgeSearch, setJudgeSearch] = useState("");
  const [subStatusFilter, setSubStatusFilter] = useState<"all" | "reviewed" | "pending" | "unassigned">("all");
  const defaultInvitePermissions = JUDGE_PERMISSION_PRESETS.find(p => p.name === DEFAULT_JUDGE_PERMISSION_PRESET)!.permissions;
  const [inviteForm, setInviteForm] = useState({ name: "", email: "", specialization: "General", permissions: defaultInvitePermissions, permissionPreset: DEFAULT_JUDGE_PERMISSION_PRESET });
  const [isInviting, setIsInviting] = useState(false);
  const [projectsJudge, setProjectsJudge] = useState<string | null>(null);
  const [isMutating, setIsMutating] = useState(false);
  const [inviteLoginBusyId, setInviteLoginBusyId] = useState<string | null>(null);
  const [inviteLoginMessage, setInviteLoginMessage] = useState<{ id: string; text: string } | null>(null);
  const [judgeToRemove, setJudgeToRemove] = useState<{ id: string; name: string } | null>(null);
  const [isRemoving, setIsRemoving] = useState(false);
  const [permissionsJudge, setPermissionsJudge] = useState<Judge | null>(null);
  const [editPermissions, setEditPermissions] = useState<{ permissions: JudgePermissions; preset: string } | null>(null);
  const [isSavingPermissions, setIsSavingPermissions] = useState(false);

  const [judges, setJudges] = useState<Judge[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);

  const { loading, failed: loadFailed, reload: loadAll } = usePanelRequest("mount", async signal => {
    const [jRes, sRes] = await Promise.all([
      fetch("/api/v1/organizer/judges", { signal }),
      fetch("/api/v1/organizer/submissions", { signal }),
    ]);
    const jJson = await jRes.json().catch(() => ({ data: [] }));
    const sJson = await sRes.json().catch(() => ({ data: [] }));
    if (!jRes.ok || !sRes.ok) throw new Error("Dashboard data unavailable");
    if (signal.aborted) return;

    const judgeData = (jJson.data ?? []) as Array<{
      id: string; name: string; email: string; specialization: string;
      assigned: number; completed: number; pending: number; status: string; invitedAt: string; hasLogin: boolean;
      permissionPreset: string;
      canChangeSelectionStatus: boolean; canChangeSubmissionStatus: boolean; canAddNotes: boolean; canDownloadProject: boolean; canViewProject: boolean;
    }>;
    setJudges(judgeData.map(j => ({
      id: j.id, name: j.name, email: j.email, specialization: j.specialization,
      assigned: j.assigned, completed: j.completed, pending: j.pending, status: j.status,
      avatar: initials(j.name), hasLogin: j.hasLogin,
      joinDate: new Date(j.invitedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
      permissionPreset: j.permissionPreset,
      permissions: normalizeJudgePermissions({
        canChangeSelectionStatus: j.canChangeSelectionStatus, canChangeSubmissionStatus: j.canChangeSubmissionStatus,
        canAddNotes: j.canAddNotes, canDownloadProject: j.canDownloadProject, canViewProject: j.canViewProject,
      }),
    })));

    const subData = (sJson.data ?? []) as Array<{
      id: string; project: string; creator: string; categories: { category: string }[];
      trackingNumber: string; judgeId: string; selectionStatus: string;
    }>;
    setSubmissions(subData.map(s => ({
      id: s.id,
      title: s.project,
      creator: s.creator,
      category: s.categories?.[0]?.category ?? "—",
      trackingId: s.trackingNumber,
      judgeId: s.judgeId || null,
      reviewed: s.selectionStatus !== "Under Review",
    })));
  });



  const sendInvitation = async () => {
    if (!inviteForm.name.trim() || !inviteForm.email.trim()) return;
    setIsInviting(true);
    try {
      const res = await fetch("/api/v1/organizer/judges", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(inviteForm),
      });
      if (res.ok) {
        loadAll();
        setInviteForm({ name: "", email: "", specialization: "General", permissions: defaultInvitePermissions, permissionPreset: DEFAULT_JUDGE_PERMISSION_PRESET });
        setIsInviteModalOpen(false);
      }
    } finally {
      setIsInviting(false);
    }
  };

  const savePermissions = async () => {
    if (!permissionsJudge || !editPermissions) return;
    setIsSavingPermissions(true);
    try {
      const res = await fetch(`/api/v1/organizer/judges/${permissionsJudge.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ permissions: editPermissions.permissions, permissionPreset: editPermissions.preset }),
      });
      if (res.ok) {
        loadAll();
        setPermissionsJudge(null);
      }
    } finally {
      setIsSavingPermissions(false);
    }
  };

  const sendLoginInvite = async (judgeId: string) => {
    setInviteLoginBusyId(judgeId);
    setInviteLoginMessage(null);
    try {
      const res = await fetch(`/api/v1/organizer/judges/${judgeId}/invite-login`, { method: "POST" });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setInviteLoginMessage({ id: judgeId, text: json.error?.message ?? "Failed to send login invite." });
        return;
      }
      setInviteLoginMessage({ id: judgeId, text: json.data?.resent ? "Login details resent." : json.data?.linkedExisting ? "Judge access added to their existing account." : "Login invite sent." });
      loadAll();
    } finally {
      setInviteLoginBusyId(null);
    }
  };

  const removeJudge = async () => {
    if (!judgeToRemove) return;
    setIsRemoving(true);
    try {
      const res = await fetch(`/api/v1/organizer/judges/${judgeToRemove.id}`, { method: "DELETE" });
      if (res.ok) {
        setJudgeToRemove(null);
        loadAll();
      }
    } finally {
      setIsRemoving(false);
    }
  };

  const assignSubmission = async (submissionId: string, judgeId: string | null) => {
    setIsMutating(true);
    // Optimistic local update so the modal feels instant.
    setSubmissions(p => p.map(s => s.id === submissionId ? { ...s, judgeId } : s));
    try {
      await fetch(`/api/v1/organizer/submissions/${submissionId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ judgeId }),
      });
      loadAll();
    } finally {
      setIsMutating(false);
    }
  };

  if (loadFailed) return <div role="alert" className="glass rounded-xl p-5">Unable to load this section. <button className="font-bold underline" onClick={loadAll}>Try again</button></div>;

  return (
    <div className="space-y-6">
      <div className="glass rounded-lg p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h2 className="font-serif text-xl font-bold text-slate-900 dark:text-white">Manage Judges</h2>
            <p className="text-sm text-slate-400 mt-0.5">Create judges, customize judging forms, and track progress</p>
          </div>
          <button onClick={() => setIsInviteModalOpen(true)} className="btn-red text-xs px-4 py-2.5 flex items-center gap-1.5">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" /></svg>
            Invite Judge
          </button>
        </div>

        {/* Tabs — card style */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
          {[
            { id: "judges" as const, label: "Judges Panel", desc: "View and manage all judges", icon: <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><circle cx="9" cy="7" r="3" strokeLinecap="round" strokeLinejoin="round" /><path strokeLinecap="round" strokeLinejoin="round" d="M3 21v-2a4 4 0 014-4h4a4 4 0 014 4v2" /><path strokeLinecap="round" strokeLinejoin="round" d="M16 3.13a4 4 0 010 7.75M21 21v-2a4 4 0 00-3-3.85" /></svg>, accent: "from-primary/10 to-primary/5 border-primary/20", activeAccent: "from-primary/20 to-primary/10 border-primary/60", iconBg: "bg-primary/10 text-accent", activeIconBg: "bg-primary text-white" },
            { id: "forms" as const, label: "Judging Form", desc: "Customize evaluation criteria", icon: <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>, accent: "from-violet-500/10 to-violet-500/5 border-violet-500/20", activeAccent: "from-violet-500/20 to-violet-500/10 border-violet-500/60", iconBg: "bg-violet-500/10 text-violet-500", activeIconBg: "bg-violet-500 text-white" },
            { id: "insights" as const, label: "Insights & Summary", desc: "Track progress and performance", icon: <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>, accent: "from-[#1cac78]/10 to-[#1cac78]/5 border-[#1cac78]/20", activeAccent: "from-[#1cac78]/20 to-[#1cac78]/10 border-[#1cac78]/60", iconBg: "bg-[#1cac78]/10 text-[#1cac78]", activeIconBg: "bg-[#1cac78] text-white" },
          ].map(t => (
            <button key={t.id} onClick={() => setActiveTab(t.id)}
              className={`flex items-center gap-3 p-3.5 rounded-xl border bg-gradient-to-br transition-all text-left ${activeTab === t.id ? t.activeAccent : `${t.accent} hover:opacity-90`}`}>
              <div className={`p-2 rounded-lg shrink-0 transition-all ${activeTab === t.id ? t.activeIconBg : t.iconBg}`}>{t.icon}</div>
              <div className="min-w-0">
                <p className={`text-xs font-black truncate ${activeTab === t.id ? "text-slate-900 dark:text-white" : "text-slate-600 dark:text-slate-400"}`}>{t.label}</p>
                <p className="text-[10px] text-slate-400 truncate">{t.desc}</p>
              </div>
            </button>
          ))}
        </div>

        {/* Judges Panel */}
        {activeTab === "judges" && (
          <div className="space-y-4">
            {loading && <SkeletonList rows={3} />}
            {!loading && (
              <>
                {/* Search + Filter row */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                  <div className="relative">
                    <input
                      type="text"
                      value={judgeSearch}
                      onChange={e => setJudgeSearch(e.target.value)}
                      placeholder="Search judges…"
                      className="bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary transition-all w-full sm:w-52"
                    />
                    <svg className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {([
                      { key: "all", label: "All" },
                      { key: "active", label: "Active" },
                      { key: "not-active", label: "Not Active" },
                      { key: "completed", label: "Completed" },
                    ] as const).map(f => (
                      <button key={f.key} onClick={() => setJudgeFilter(f.key)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all ${judgeFilter === f.key ? "bg-primary text-white border-primary" : "border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 hover:border-primary/40 hover:text-accent"}`}>
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="space-y-3">
                  {judges.length === 0 && <p className="text-sm text-slate-400 text-center py-8">No judges yet. Invite one to get started.</p>}
                  {judges.filter(j => {
                    if (judgeSearch && !j.name.toLowerCase().includes(judgeSearch.toLowerCase()) && !j.email.toLowerCase().includes(judgeSearch.toLowerCase())) return false;
                    if (judgeFilter === "active") return j.assigned > 0 && j.completed < j.assigned;
                    if (judgeFilter === "not-active") return j.assigned === 0;
                    if (judgeFilter === "completed") return j.assigned > 0 && j.completed === j.assigned;
                    return true;
                  }).map(j => (
                    <div key={j.id} className="p-4 rounded-lg border border-slate-100 dark:border-slate-800/80 bg-slate-50/30 dark:bg-slate-900/20 hover:border-primary/25 transition-all">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-4 flex-1 min-w-0">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-primary-dark flex items-center justify-center text-white text-xs font-black shrink-0">{j.avatar}</div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                            <p className="text-sm font-bold text-slate-800 dark:text-white">{j.name}</p>
                            <span className={`text-[9px] font-black px-2 py-0.5 rounded-full ${j.assigned > 0 ? "bg-[#1cac78]/10 text-[#1cac78]" : "bg-slate-200 dark:bg-slate-700 text-slate-400"}`}>{j.assigned > 0 ? "Active" : "Not Active"}</span>
                          </div>
                          <div className="flex items-center gap-3 text-[10px] text-slate-400 flex-wrap">
                            <span>{j.specialization}</span>
                            <span className="w-px h-3 bg-slate-200 dark:bg-slate-700" />
                            <span>{j.email}</span>
                            <span className="w-px h-3 bg-slate-200 dark:bg-slate-700" />
                            <span>Joined: {j.joinDate}</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 shrink-0 self-end sm:self-auto sm:ml-4">
                        <button
                          onClick={() => setProjectsJudge(j.id)}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-[10px] font-bold text-slate-600 dark:text-slate-300 hover:border-primary/40 hover:text-accent hover:bg-primary/5 transition-all"
                        >
                          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M7 4v16M17 4v16M3 8h4m10 0h4M3 16h4m10 0h4M4 20h16a1 1 0 001-1V5a1 1 0 00-1-1H4a1 1 0 00-1 1v14a1 1 0 001 1z" /></svg>
                          Projects
                          <span className="px-1.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-[9px] font-black text-slate-500">{j.assigned}</span>
                        </button>
                        <button
                          disabled={inviteLoginBusyId === j.id}
                          onClick={() => sendLoginInvite(j.id)}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-[10px] font-bold text-slate-600 dark:text-slate-300 hover:border-primary/40 hover:text-accent hover:bg-primary/5 transition-all disabled:opacity-50"
                        >
                          {inviteLoginBusyId === j.id ? "Sending…" : j.hasLogin ? "Resend Login Details" : "Send Login Invite"}
                        </button>
                        <button
                          onClick={() => { setPermissionsJudge(j); setEditPermissions({ permissions: j.permissions, preset: j.permissionPreset }); }}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-[10px] font-bold text-slate-600 dark:text-slate-300 hover:border-primary/40 hover:text-accent hover:bg-primary/5 transition-all"
                        >
                          Permissions
                        </button>
                        <div className="text-right hidden sm:block">
                          <p className="text-xs font-bold text-slate-700 dark:text-slate-300">{j.completed}/{j.assigned}</p>
                          <p className="text-[10px] text-slate-400">Completed</p>
                        </div>
                        <div className="w-20 h-2 bg-slate-100 dark:bg-slate-800/60 rounded-full overflow-hidden">
                          <div className={`h-full rounded-full transition-all ${j.assigned > 0 && j.completed === j.assigned ? "bg-[#1cac78]" : "bg-primary"}`} style={{ width: `${pct(j)}%` }} />
                        </div>
                        <button
                          onClick={() => setJudgeToRemove({ id: j.id, name: j.name })}
                          title="Remove judge"
                          className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-400 hover:border-red-500/40 hover:text-red-500 hover:bg-red-500/5 transition-all"
                        >
                          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                        </button>
                      </div>
                      </div>
                      {inviteLoginMessage?.id === j.id && (
                        <p className="text-[10px] font-bold text-accent mt-1 sm:text-right">{inviteLoginMessage.text}</p>
                      )}
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {/* Judging Form */}
        {activeTab === "forms" && <JudgingFormBuilder />}

        {/* Insights */}
        {activeTab === "insights" && !loading && (() => {
          const totalSubs = submissions.length;
          const assignedSubs = submissions.filter(s => s.judgeId);
          const totalAssigned = assignedSubs.length;
          const reviewedSubs = assignedSubs.filter(s => s.reviewed);
          const pendingSubs = assignedSubs.filter(s => !s.reviewed);
          const totalReviewed = reviewedSubs.length;
          const totalPending = pendingSubs.length;
          const overallPct = totalAssigned ? Math.round((totalReviewed / totalAssigned) * 100) : 0;
          const activeJudges = judges.filter(j => j.assigned > 0).length;
          const circumference = 2 * Math.PI * 36;
          const dashOffset = circumference - (overallPct / 100) * circumference;

          return (
            <div className="space-y-4">
              {/* Stat cards */}
              <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
                {[
                  { label: "Total Submissions", value: totalSubs, sub: `${totalAssigned} assigned · ${totalSubs - totalAssigned} unassigned`, icon: <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg>, color: "text-violet-500", bg: "bg-violet-500/10", ring: "ring-violet-500/20" },
                  { label: "Active Judges", value: activeJudges, sub: `of ${judges.length} total`, icon: <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0" /></svg>, color: "text-accent", bg: "bg-primary/10", ring: "ring-primary/20" },
                  { label: "Judged", value: totalReviewed, sub: `of ${totalAssigned} assigned`, icon: <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>, color: "text-[#1cac78]", bg: "bg-[#1cac78]/10", ring: "ring-[#1cac78]/20" },
                  { label: "Pending", value: totalPending, sub: "awaiting judgement", icon: <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>, color: "text-amber-500", bg: "bg-amber-500/10", ring: "ring-amber-500/20" },
                ].map(s => (
                  <div key={s.label} className={`glass rounded-xl p-4 ring-1 ${s.ring} flex items-center gap-3`}>
                    <div className={`${s.bg} ${s.color} p-2.5 rounded-xl shrink-0`}>{s.icon}</div>
                    <div className="min-w-0">
                      <p className={`text-2xl font-extrabold ${s.color} leading-none`}>{s.value}</p>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">{s.label}</p>
                      <p className="text-[9px] text-slate-400 mt-0.5">{s.sub}</p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Middle row: overall ring + submission list */}
              <div className="grid grid-cols-1 xl:grid-cols-5 gap-4">
                {/* Overall completion ring */}
                <div className="xl:col-span-2 glass rounded-xl p-5 flex flex-col items-center justify-between gap-3">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider w-full">Overall Progress</p>
                  <div className="relative flex items-center justify-center">
                    <svg width="100" height="100" className="-rotate-90">
                      <circle cx="50" cy="50" r="36" fill="none" stroke="currentColor" strokeWidth="8" className="text-slate-100 dark:text-slate-800" />
                      <circle cx="50" cy="50" r="36" fill="none" stroke="url(#insightGrad)" strokeWidth="8" strokeLinecap="round"
                        strokeDasharray={circumference} strokeDashoffset={dashOffset} style={{ transition: "stroke-dashoffset 1s ease" }} />
                      <defs>
                        <linearGradient id="insightGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                          <stop offset="0%" stopColor="#0177cf" />
                          <stop offset="100%" stopColor="#1cac78" />
                        </linearGradient>
                      </defs>
                    </svg>
                    <div className="absolute text-center">
                      <p className="text-xl font-extrabold text-slate-800 dark:text-white leading-none">{overallPct}%</p>
                      <p className="text-[8px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">Done</p>
                    </div>
                  </div>
                  <div className="w-full grid grid-cols-3 gap-2 mt-4">
                    {[
                      { label: "Total Submissions", value: totalAssigned, color: "text-accent" },
                      { label: "Total Judged", value: totalReviewed, color: "text-[#1cac78]" },
                      { label: "Total Left", value: totalPending, color: "text-amber-500" },
                    ].map(x => (
                      <div key={x.label} className="text-center p-2 rounded-lg bg-slate-50 dark:bg-slate-800/40">
                        <p className={`text-base font-extrabold ${x.color}`}>{x.value}</p>
                        <p className="text-[9px] font-bold text-slate-400 uppercase leading-tight">{x.label.split(" ").slice(0, 1).join(" ")}<br />{x.label.split(" ").slice(1).join(" ")}</p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Submissions status list */}
                <div className="xl:col-span-3 glass rounded-xl p-5">
                  <div className="flex items-center justify-between mb-3">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Submission Status</p>
                    <select
                      value={subStatusFilter}
                      onChange={e => setSubStatusFilter(e.target.value as typeof subStatusFilter)}
                      className="text-[10px] font-bold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1 text-slate-600 dark:text-slate-300 focus:outline-none focus:border-primary transition-all cursor-pointer"
                    >
                      <option value="all">All</option>
                      <option value="reviewed">Judged</option>
                      <option value="pending">Pending</option>
                      <option value="unassigned">Unassigned</option>
                    </select>
                  </div>
                  <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1 no-scrollbar">
                    {submissions.length === 0 && <p className="text-xs text-slate-400 text-center py-6">No submissions yet.</p>}
                    {submissions.filter(s => {
                      const assigned = !!s.judgeId;
                      if (subStatusFilter === "reviewed") return assigned && s.reviewed;
                      if (subStatusFilter === "pending") return assigned && !s.reviewed;
                      if (subStatusFilter === "unassigned") return !assigned;
                      return true;
                    }).map(s => {
                      const assigned = !!s.judgeId;
                      const assignedJudge = judges.find(j => j.id === s.judgeId);
                      return (
                        <div key={s.id} className={`flex items-center gap-3 py-1.5 px-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-all group ${!assigned ? "opacity-50" : ""}`}>
                          <div className={`w-1.5 h-1.5 rounded-full shrink-0 ${!assigned ? "bg-slate-300 dark:bg-slate-600" : s.reviewed ? "bg-[#1cac78]" : "bg-amber-400"}`} />
                          <div className="flex-1 min-w-0">
                            <p className="text-[11px] font-bold text-slate-700 dark:text-slate-300 truncate">{s.title}</p>
                            <p className="text-[9px] text-slate-400 truncate">{s.creator} · {s.category}</p>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {assigned && assignedJudge ? (
                              <>
                                <div className="w-5 h-5 rounded-full bg-gradient-to-br from-primary to-primary-dark flex items-center justify-center text-white text-[7px] font-black ring-1 ring-white dark:ring-slate-900" title={assignedJudge.name}>{assignedJudge.avatar}</div>
                                <span className={`px-1.5 py-0.5 rounded-md text-[9px] font-black ${s.reviewed ? "bg-[#1cac78]/10 text-[#1cac78]" : "bg-amber-500/10 text-amber-500"}`}>{s.reviewed ? "Judged" : "Pending"}</span>
                              </>
                            ) : (
                              <span className="px-1.5 py-0.5 rounded-md text-[9px] font-black bg-slate-100 dark:bg-slate-800 text-slate-400">Unassigned</span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Judge performance breakdown */}
              <div className="glass rounded-xl p-5">
                <div className="flex items-center justify-between mb-4">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-wider">Judge Performance</p>
                  <p className="text-[9px] text-slate-400">{activeJudges} active · {judges.length - activeJudges} not started</p>
                </div>
                <div className="space-y-3">
                  {judges.length === 0 && <p className="text-xs text-slate-400 text-center py-6">No judges yet.</p>}
                  {judges.map(j => {
                    const isDone = j.assigned > 0 && j.completed === j.assigned;
                    const isInactive = j.assigned === 0;
                    const p = pct(j);
                    return (
                      <div key={j.id} className={`flex items-center gap-3 p-3 rounded-xl border transition-all ${isDone ? "border-[#1cac78]/30 bg-[#1cac78]/5" : isInactive ? "border-slate-100 dark:border-slate-800/60 opacity-50" : "border-slate-100 dark:border-slate-800/60"}`}>
                        <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-white text-[11px] font-black shrink-0 ${isDone ? "bg-gradient-to-br from-[#1cac78] to-[#0f8a5f]" : "bg-gradient-to-br from-primary to-primary-dark"}`}>{j.avatar}</div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between mb-1.5 gap-2 flex-wrap">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <p className="text-xs font-bold text-slate-700 dark:text-slate-300">{j.name}</p>
                              <span className="text-[10px] text-slate-400">({j.email})</span>
                              {isDone && <span className="px-1.5 py-0.5 rounded-md text-[8px] font-black bg-[#1cac78]/15 text-[#1cac78]">DONE</span>}
                              {isInactive && <span className="px-1.5 py-0.5 rounded-md text-[8px] font-black bg-slate-100 dark:bg-slate-800 text-slate-400">NOT STARTED</span>}
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-[10px] font-black text-slate-600 dark:text-slate-400">{j.completed}<span className="text-slate-400 font-normal">/{j.assigned}</span></span>
                              <span className={`text-[10px] font-black min-w-[32px] text-right ${isDone ? "text-[#1cac78]" : "text-accent"}`}>{isInactive ? "—" : `${p}%`}</span>
                            </div>
                          </div>
                          <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800/60 rounded-full overflow-hidden">
                            <div className={`h-full rounded-full transition-all duration-700 ${isDone ? "bg-[#1cac78]" : "bg-gradient-to-r from-primary to-[#1cac78]"}`} style={{ width: `${p}%` }} />
                          </div>
                          {!isInactive && (
                            <div className="flex gap-3 mt-1 flex-wrap">
                              <span className="text-[9px] text-[#1cac78]">{j.completed} judged</span>
                              {j.assigned - j.completed > 0 && <span className="text-[9px] text-amber-500">{j.assigned - j.completed} pending</span>}
                              <span className="text-[9px] text-slate-400 ml-auto">Joined {j.joinDate}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })()}
        {activeTab === "insights" && loading && <SkeletonList rows={4} />}
      </div>

      {/* Projects Modal */}
      <AnimatePresence>
        {projectsJudge && (() => {
          const j = judges.find(x => x.id === projectsJudge);
          if (!j) return null;
          return (
            <ProjectsModal
              judge={j}
              submissions={submissions}
              isMutating={isMutating}
              onClose={() => setProjectsJudge(null)}
              onAssign={sid => assignSubmission(sid, j.id)}
              onUnassign={sid => assignSubmission(sid, null)}
            />
          );
        })()}
      </AnimatePresence>

      {/* Invite Modal */}
      {isInviteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className="relative w-full max-w-md bg-white dark:bg-[#0a0a0a] rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-5 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-lg font-bold text-slate-900 dark:text-white">Invite Judge</h3>
              <button onClick={() => setIsInviteModalOpen(false)} className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg transition-all">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5 uppercase">Full Name</label>
                <input type="text" value={inviteForm.name} onChange={e => setInviteForm(p => ({ ...p, name: e.target.value }))} placeholder="Judge full name" className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs font-bold text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5 uppercase">Email</label>
                <input type="email" value={inviteForm.email} onChange={e => setInviteForm(p => ({ ...p, email: e.target.value }))} placeholder="judge@email.com" className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs font-bold text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5 uppercase">Specialization</label>
                <select value={inviteForm.specialization} onChange={e => setInviteForm(p => ({ ...p, specialization: e.target.value }))} className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs font-bold text-slate-800 dark:text-white focus:outline-none focus:border-primary">
                  {["General", "Feature Films", "Short Films", "Documentary", "Animation", "Experimental"].map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <JudgePermissionsEditor
                permissions={inviteForm.permissions}
                preset={inviteForm.permissionPreset}
                onChange={(permissions, permissionPreset) => setInviteForm(p => ({ ...p, permissions, permissionPreset }))}
              />
            </div>
            <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100 dark:border-slate-800/60">
              <button onClick={() => setIsInviteModalOpen(false)} className="btn-ghost text-xs px-4 py-2">Cancel</button>
              <button onClick={sendInvitation} disabled={isInviting} className="btn-red text-xs px-5 py-2 disabled:opacity-60">
                {isInviting ? "Sending…" : "Send Invitation"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Permissions Modal */}
      {permissionsJudge && editPermissions && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
          <div className="relative w-full max-w-md bg-white dark:bg-[#0a0a0a] rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-5 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-lg font-bold text-slate-900 dark:text-white">{permissionsJudge.name}&apos;s Permissions</h3>
              <button onClick={() => setPermissionsJudge(null)} className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg transition-all">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
            <JudgePermissionsEditor
              permissions={editPermissions.permissions}
              preset={editPermissions.preset}
              onChange={(permissions, preset) => setEditPermissions({ permissions, preset })}
            />
            <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100 dark:border-slate-800/60">
              <button onClick={() => setPermissionsJudge(null)} className="btn-ghost text-xs px-4 py-2">Cancel</button>
              <button onClick={savePermissions} disabled={isSavingPermissions} className="btn-red text-xs px-5 py-2 disabled:opacity-60">
                {isSavingPermissions ? "Saving…" : "Save Permissions"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Remove Judge Confirm */}
      <ConfirmModal
        open={!!judgeToRemove}
        title="Remove judge?"
        message={`${judgeToRemove?.name ?? "This judge"} will lose access and be unassigned from all submissions. This can't be undone.`}
        confirmLabel={isRemoving ? "Removing…" : "Remove Judge"}
        destructive
        onConfirm={removeJudge}
        onCancel={() => setJudgeToRemove(null)}
      />
    </div>
  );
}

export default OrgManageJudgesPanel;
