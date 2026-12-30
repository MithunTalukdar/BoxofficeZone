"use client";

import { useState } from "react";
import { usePanelRequest } from "@/hooks/usePanelRequest";
import { SkeletonList } from "./Skeleton";

type QuestionRow = {
  id: string;
  categoryId: string;
  question: string;
  answer: string;
  order: number;
  isActive: boolean;
};

type CategoryRow = {
  id: string;
  key: string;
  label: string;
  icon: string;
  order: number;
  isActive: boolean;
  isSupportLink: boolean;
  introText: string | null;
  ctaLabel: string | null;
  ctaUrl: string | null;
  supportEmail: string | null;
  supportHours: string | null;
  questions: QuestionRow[];
};

const inputCls =
  "w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all";
const labelCls = "block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5";

const ICON_OPTIONS: { value: string; label: string }[] = [
  { value: "chat", label: "Chat bubble" },
  { value: "upload", label: "Upload" },
  { value: "festival", label: "Festival" },
  { value: "ticket", label: "Ticket" },
  { value: "megaphone", label: "Megaphone" },
  { value: "tickets", label: "Tickets" },
  { value: "support", label: "Support" },
];

function slugify(input: string) {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function CategoryModal({
  initial,
  onClose,
  onSaved,
}: {
  initial: CategoryRow | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [label, setLabel] = useState(initial?.label ?? "");
  const [key, setKey] = useState(initial?.key ?? "");
  const [keyTouched, setKeyTouched] = useState(!!initial);
  const [icon, setIcon] = useState(initial?.icon ?? "chat");
  const [isActive, setIsActive] = useState(initial?.isActive ?? true);
  const [isSupportLink, setIsSupportLink] = useState(initial?.isSupportLink ?? false);
  const [introText, setIntroText] = useState(initial?.introText ?? "");
  const [ctaLabel, setCtaLabel] = useState(initial?.ctaLabel ?? "");
  const [ctaUrl, setCtaUrl] = useState(initial?.ctaUrl ?? "");
  const [supportEmail, setSupportEmail] = useState(initial?.supportEmail ?? "");
  const [supportHours, setSupportHours] = useState(initial?.supportHours ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const valid = label.trim() && key.trim();

  const handleSave = async () => {
    if (!valid) return;
    setSaving(true);
    setError("");
    try {
      const body = {
        label: label.trim(),
        key: key.trim(),
        icon,
        isActive,
        isSupportLink,
        introText: introText.trim() || null,
        ctaLabel: ctaLabel.trim() || null,
        ctaUrl: ctaUrl.trim() || null,
        supportEmail: supportEmail.trim() || null,
        supportHours: supportHours.trim() || null,
      };
      const res = await fetch(
        initial ? `/api/v1/admin/chatbot/categories/${initial.id}` : "/api/v1/admin/chatbot/categories",
        {
          method: initial ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        },
      );
      if (res.ok) {
        onSaved();
        onClose();
      } else {
        const json = await res.json().catch(() => null);
        setError(json?.error?.message ?? "Something went wrong.");
      }
    } catch {
      setError("Something went wrong.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-slate-950/70 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-lg max-h-[90vh] flex flex-col bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-slate-100 dark:border-slate-800 shrink-0">
          <h2 className="text-base font-black text-slate-900 dark:text-white">{initial ? "Edit Category" : "New Category"}</h2>
          <button onClick={onClose} className="p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800">
            <svg className="w-4.5 h-4.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          <div>
            <label className={labelCls}>Button Label</label>
            <input
              className={inputCls}
              value={label}
              onChange={(e) => {
                setLabel(e.target.value);
                if (!keyTouched) setKey(slugify(e.target.value));
              }}
              placeholder="e.g. Submit My Project"
            />
          </div>

          <div>
            <label className={labelCls}>Key (stable, used internally)</label>
            <input
              className={inputCls}
              value={key}
              onChange={(e) => {
                setKeyTouched(true);
                setKey(slugify(e.target.value));
              }}
              placeholder="e.g. submit-my-project"
            />
          </div>

          <div>
            <label className={labelCls}>Icon</label>
            <select className={inputCls} value={icon} onChange={(e) => setIcon(e.target.value)}>
              {ICON_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>

          <div className="flex items-center gap-6">
            <label className="flex items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-300">
              <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} className="rounded" />
              Active (shown in widget)
            </label>
            <label className="flex items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-300">
              <input type="checkbox" checked={isSupportLink} onChange={(e) => setIsSupportLink(e.target.checked)} className="rounded" />
              Support content block (no Q&A list)
            </label>
          </div>

          {isSupportLink && (
            <div className="space-y-3 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700">
              <div>
                <label className={labelCls}>Intro Text</label>
                <textarea className={`${inputCls} min-h-20 resize-y`} value={introText} onChange={(e) => setIntroText(e.target.value)} placeholder="Welcome to the BoxOfficeZone Support Center..." />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>CTA Button Label</label>
                  <input className={inputCls} value={ctaLabel} onChange={(e) => setCtaLabel(e.target.value)} placeholder="Open Support Form" />
                </div>
                <div>
                  <label className={labelCls}>CTA Button URL</label>
                  <input className={inputCls} value={ctaUrl} onChange={(e) => setCtaUrl(e.target.value)} placeholder="/support" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>Support Email</label>
                  <input className={inputCls} value={supportEmail} onChange={(e) => setSupportEmail(e.target.value)} placeholder="support@boxofficezone.com" />
                </div>
                <div>
                  <label className={labelCls}>Support Hours</label>
                  <input className={inputCls} value={supportHours} onChange={(e) => setSupportHours(e.target.value)} placeholder="Mon-Sat, 10am-10pm IST" />
                </div>
              </div>
            </div>
          )}

          {error && <p className="text-xs text-red-500">{error}</p>}
        </div>

        <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 shrink-0">
          <button
            onClick={handleSave}
            disabled={saving || !valid}
            className="w-full py-3 rounded-xl text-sm font-black text-white bg-primary hover:bg-primary/90 transition-all disabled:opacity-60"
          >
            {saving ? "Saving..." : "Save Category"}
          </button>
        </div>
      </div>
    </div>
  );
}

function QuestionModal({
  categoryId,
  initial,
  onClose,
  onSaved,
}: {
  categoryId: string;
  initial: QuestionRow | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [question, setQuestion] = useState(initial?.question ?? "");
  const [answer, setAnswer] = useState(initial?.answer ?? "");
  const [isActive, setIsActive] = useState(initial?.isActive ?? true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const valid = question.trim() && answer.trim();

  const handleSave = async () => {
    if (!valid) return;
    setSaving(true);
    setError("");
    try {
      const body = initial
        ? { question: question.trim(), answer: answer.trim(), isActive }
        : { categoryId, question: question.trim(), answer: answer.trim(), isActive };
      const res = await fetch(
        initial ? `/api/v1/admin/chatbot/questions/${initial.id}` : "/api/v1/admin/chatbot/questions",
        {
          method: initial ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        },
      );
      if (res.ok) {
        onSaved();
        onClose();
      } else {
        const json = await res.json().catch(() => null);
        setError(json?.error?.message ?? "Something went wrong.");
      }
    } catch {
      setError("Something went wrong.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-slate-950/70 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-lg max-h-[90vh] flex flex-col bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-slate-100 dark:border-slate-800 shrink-0">
          <h2 className="text-base font-black text-slate-900 dark:text-white">{initial ? "Edit Question" : "New Question"}</h2>
          <button onClick={onClose} className="p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800">
            <svg className="w-4.5 h-4.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          <div>
            <label className={labelCls}>Question</label>
            <input className={inputCls} value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="e.g. How do I create an account?" />
          </div>
          <div>
            <label className={labelCls}>Answer</label>
            <textarea className={`${inputCls} min-h-28 resize-y`} value={answer} onChange={(e) => setAnswer(e.target.value)} placeholder="Click Sign Up, choose Creator..." />
          </div>
          <label className="flex items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-300">
            <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} className="rounded" />
            Active (shown in widget)
          </label>

          {error && <p className="text-xs text-red-500">{error}</p>}
        </div>

        <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 shrink-0">
          <button
            onClick={handleSave}
            disabled={saving || !valid}
            className="w-full py-3 rounded-xl text-sm font-black text-white bg-primary hover:bg-primary/90 transition-all disabled:opacity-60"
          >
            {saving ? "Saving..." : "Save Question"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function AdminChatbotPanel() {
  const [categories, setCategories] = useState<CategoryRow[] | null>(null);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [categoryModal, setCategoryModal] = useState<{ open: boolean; row: CategoryRow | null }>({ open: false, row: null });
  const [questionModal, setQuestionModal] = useState<{ open: boolean; row: QuestionRow | null }>({ open: false, row: null });

  const { loading, failed, reload: load } = usePanelRequest("mount", async signal => {
    const res = await fetch("/api/v1/admin/chatbot/categories", { signal });
    const json = await res.json().catch(() => null);
    if (signal.aborted) return;
    if (!res.ok || !json?.data) {
      setLoadError(json?.error?.message ?? "Could not load chatbot categories.");
      throw new Error("Chatbot load failed");
    }
    setLoadError("");
    const data: CategoryRow[] = json.data;
    setCategories(data);
    setSelectedId((prev) => (prev && data.some((c) => c.id === prev) ? prev : data[0]?.id ?? null));
  }, () => setCategories(null));


  const selected = categories?.find((c) => c.id === selectedId) ?? null;

  const removeCategory = async (id: string) => {
    if (!confirm("Delete this category and all its questions? This cannot be undone.")) return;
    const prev = categories;
    const prevSelected = selectedId;
    setActionError("");
    setCategories((cur) => cur?.filter((c) => c.id !== id) ?? null);
    if (selectedId === id) setSelectedId(null);
    try {
      const res = await fetch(`/api/v1/admin/chatbot/categories/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        setCategories(prev);
        setSelectedId(prevSelected);
        setActionError(json?.error?.message ?? "Could not delete category.");
      }
    } catch {
      setCategories(prev);
      setSelectedId(prevSelected);
      setActionError("Could not delete category.");
    }
  };

  const moveCategory = async (index: number, direction: -1 | 1) => {
    const list = categories ?? [];
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= list.length) return;
    const a = list[index];
    const b = list[targetIndex];
    const reordered = [...list];
    [reordered[index], reordered[targetIndex]] = [reordered[targetIndex], reordered[index]];
    setActionError("");
    setCategories(reordered);
    try {
      const responses = await Promise.all([
        fetch(`/api/v1/admin/chatbot/categories/${a.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ order: b.order }) }),
        fetch(`/api/v1/admin/chatbot/categories/${b.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ order: a.order }) }),
      ]);
      if (responses.some((r) => !r.ok)) {
        setCategories(list);
        setActionError("Could not reorder categories.");
      }
    } catch {
      setCategories(list);
      setActionError("Could not reorder categories.");
    }
  };

  const toggleCategoryActive = async (row: CategoryRow) => {
    const prev = categories;
    setActionError("");
    setCategories((cur) => cur?.map((c) => (c.id === row.id ? { ...c, isActive: !c.isActive } : c)) ?? null);
    try {
      const res = await fetch(`/api/v1/admin/chatbot/categories/${row.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !row.isActive }),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        setCategories(prev);
        setActionError(json?.error?.message ?? "Could not update category.");
      }
    } catch {
      setCategories(prev);
      setActionError("Could not update category.");
    }
  };

  const removeQuestion = async (id: string) => {
    if (!confirm("Delete this question? This cannot be undone.")) return;
    const prev = categories;
    setActionError("");
    setCategories((cur) => cur?.map((c) => (c.id === selectedId ? { ...c, questions: c.questions.filter((q) => q.id !== id) } : c)) ?? null);
    try {
      const res = await fetch(`/api/v1/admin/chatbot/questions/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        setCategories(prev);
        setActionError(json?.error?.message ?? "Could not delete question.");
      }
    } catch {
      setCategories(prev);
      setActionError("Could not delete question.");
    }
  };

  const moveQuestion = async (index: number, direction: -1 | 1) => {
    const prev = categories;
    const list = selected?.questions ?? [];
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= list.length) return;
    const a = list[index];
    const b = list[targetIndex];
    const reordered = [...list];
    [reordered[index], reordered[targetIndex]] = [reordered[targetIndex], reordered[index]];
    setActionError("");
    setCategories((cur) => cur?.map((c) => (c.id === selectedId ? { ...c, questions: reordered } : c)) ?? null);
    try {
      const responses = await Promise.all([
        fetch(`/api/v1/admin/chatbot/questions/${a.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ order: b.order }) }),
        fetch(`/api/v1/admin/chatbot/questions/${b.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ order: a.order }) }),
      ]);
      if (responses.some((r) => !r.ok)) {
        setCategories(prev);
        setActionError("Could not reorder questions.");
      }
    } catch {
      setCategories(prev);
      setActionError("Could not reorder questions.");
    }
  };

  const toggleQuestionActive = async (row: QuestionRow) => {
    const prev = categories;
    setActionError("");
    setCategories((cur) => cur?.map((c) => (c.id === selectedId ? { ...c, questions: c.questions.map((q) => (q.id === row.id ? { ...q, isActive: !q.isActive } : q)) } : c)) ?? null);
    try {
      const res = await fetch(`/api/v1/admin/chatbot/questions/${row.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !row.isActive }),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        setCategories(prev);
        setActionError(json?.error?.message ?? "Could not update question.");
      }
    } catch {
      setCategories(prev);
      setActionError("Could not update question.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-xl font-black text-slate-900 dark:text-white">FAQ Chatbot</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Manage the quick-action categories and Q&A shown in the site-wide chatbot widget.</p>
        </div>
        <button onClick={() => setCategoryModal({ open: true, row: null })} className="px-4 py-2 rounded-lg text-xs font-bold text-white bg-primary hover:bg-primary/90 transition-all">
          + New Category
        </button>
      </div>

      {actionError && (
        <div className="p-3 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 text-xs text-red-600 dark:text-red-400">
          {actionError}
        </div>
      )}

      {loading ? (
        <SkeletonList rows={5} />
      ) : failed || !categories ? (
        <div className="p-4 rounded-xl border border-red-200 dark:border-red-900/50 bg-red-50/60 dark:bg-red-950/20 flex items-center justify-between gap-3">
          <p className="text-xs text-red-600 dark:text-red-400">{loadError || "Could not load chatbot categories."}</p>
          <button type="button" onClick={load} className="px-3 py-1.5 rounded-lg text-xs font-bold border border-red-300 dark:border-red-800 text-red-700 dark:text-red-300">Retry</button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-4">
          <div className="glass rounded-2xl border border-slate-200/60 dark:border-slate-800/80 divide-y divide-slate-100 dark:divide-slate-800/60">
            {(categories ?? []).map((c, index) => (
              <div
                key={c.id}
                onClick={() => setSelectedId(c.id)}
                className={`flex items-center gap-2 p-3 cursor-pointer transition-all ${selectedId === c.id ? "bg-primary/5 dark:bg-primary/10" : "hover:bg-slate-50 dark:hover:bg-slate-800/40"}`}
              >
                <div className="flex flex-col shrink-0">
                  <button onClick={(e) => { e.stopPropagation(); moveCategory(index, -1); }} disabled={index === 0} className="p-0.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 disabled:opacity-20">
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 15l7-7 7 7" /></svg>
                  </button>
                  <button onClick={(e) => { e.stopPropagation(); moveCategory(index, 1); }} disabled={index === (categories?.length ?? 0) - 1} className="p-0.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 disabled:opacity-20">
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>
                  </button>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-slate-900 dark:text-white truncate">{c.label}</p>
                  <p className="text-[11px] text-slate-400 truncate">{c.isSupportLink ? "Support block" : `${c.questions.length} question${c.questions.length === 1 ? "" : "s"}`}</p>
                </div>
                {!c.isActive && (
                  <span className="text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400 shrink-0">Hidden</span>
                )}
              </div>
            ))}
            {!categories?.length && <p className="p-6 text-sm text-slate-400 text-center">No categories yet.</p>}
          </div>

          <div className="glass rounded-2xl border border-slate-200/60 dark:border-slate-800/80 p-5">
            {!selected ? (
              <p className="text-sm text-slate-400 text-center py-10">Select a category to manage its content.</p>
            ) : (
              <div className="space-y-5">
                <div className="flex items-start justify-between gap-4 flex-wrap">
                  <div>
                    <h2 className="text-base font-black text-slate-900 dark:text-white">{selected.label}</h2>
                    <p className="text-xs text-slate-400">Key: {selected.key}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <label className="flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-300">
                      <input type="checkbox" checked={selected.isActive} onChange={() => toggleCategoryActive(selected)} className="rounded" />
                      Active
                    </label>
                    <button onClick={() => setCategoryModal({ open: true, row: selected })} className="px-3 py-1.5 rounded-lg text-xs font-bold text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-primary/40 hover:text-accent transition-all">
                      Edit
                    </button>
                    <button onClick={() => removeCategory(selected.id)} className="px-3 py-1.5 rounded-lg text-xs font-bold text-red-500 border border-red-200 dark:border-red-900/40 hover:bg-red-50 dark:hover:bg-red-900/10 transition-all">
                      Delete
                    </button>
                  </div>
                </div>

                {selected.isSupportLink ? (
                  <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 space-y-1.5 text-sm">
                    <p className="text-slate-700 dark:text-slate-300">{selected.introText || <span className="text-slate-400 italic">No intro text set.</span>}</p>
                    {selected.ctaLabel && <p className="text-xs text-slate-500">CTA: <span className="font-bold text-accent">{selected.ctaLabel}</span> → {selected.ctaUrl}</p>}
                    {selected.supportEmail && <p className="text-xs text-slate-500">Email: {selected.supportEmail}</p>}
                    {selected.supportHours && <p className="text-xs text-slate-500">Hours: {selected.supportHours}</p>}
                  </div>
                ) : (
                  <>
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300">Questions</h3>
                      <button onClick={() => setQuestionModal({ open: true, row: null })} className="px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-primary hover:bg-primary/90 transition-all">
                        + New Question
                      </button>
                    </div>
                    <div className="divide-y divide-slate-100 dark:divide-slate-800/60 border border-slate-100 dark:border-slate-800/60 rounded-xl overflow-hidden">
                      {selected.questions.map((q, index) => (
                        <div key={q.id} className="flex items-center gap-3 p-3 flex-wrap">
                          <div className="flex flex-col shrink-0">
                            <button onClick={() => moveQuestion(index, -1)} disabled={index === 0} className="p-0.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 disabled:opacity-20">
                              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 15l7-7 7 7" /></svg>
                            </button>
                            <button onClick={() => moveQuestion(index, 1)} disabled={index === selected.questions.length - 1} className="p-0.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 disabled:opacity-20">
                              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>
                            </button>
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-bold text-slate-900 dark:text-white truncate">{q.question}</p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1">{q.answer}</p>
                          </div>
                          {!q.isActive && (
                            <span className="text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400 shrink-0">Hidden</span>
                          )}
                          <label className="flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-300 shrink-0">
                            <input type="checkbox" checked={q.isActive} onChange={() => toggleQuestionActive(q)} className="rounded" />
                          </label>
                          <button onClick={() => setQuestionModal({ open: true, row: q })} className="shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-primary/40 hover:text-accent transition-all">
                            Edit
                          </button>
                          <button onClick={() => removeQuestion(q.id)} className="shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold text-red-500 border border-red-200 dark:border-red-900/40 hover:bg-red-50 dark:hover:bg-red-900/10 transition-all">
                            Delete
                          </button>
                        </div>
                      ))}
                      {!selected.questions.length && <p className="p-6 text-sm text-slate-400 text-center">No questions yet.</p>}
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {categoryModal.open && (
        <CategoryModal initial={categoryModal.row} onClose={() => setCategoryModal({ open: false, row: null })} onSaved={load} />
      )}
      {questionModal.open && selected && (
        <QuestionModal categoryId={selected.id} initial={questionModal.row} onClose={() => setQuestionModal({ open: false, row: null })} onSaved={load} />
      )}
    </div>
  );
}
