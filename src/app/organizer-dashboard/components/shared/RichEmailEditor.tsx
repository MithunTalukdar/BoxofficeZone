"use client";

import { useCallback, useEffect, useRef, type ReactNode } from "react";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Columns2,
  Eye,
  Italic,
  List,
  ListOrdered,
  PenLine,
  Redo2,
  RemoveFormatting,
  Strikethrough,
  Underline,
  Undo2,
  Sparkles,
} from "lucide-react";
import { emailPreview } from "@/lib/email-preview";

function ToolBtn({
  title,
  onClick,
  children,
}: {
  title: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      onMouseDown={(e) => {
        e.preventDefault();
        onClick();
      }}
      className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-500 dark:text-slate-300 hover:bg-violet-500/15 hover:text-violet-600 dark:hover:text-violet-200 transition-colors cursor-pointer"
    >
      {children}
    </button>
  );
}

const ToolSep = () => <div className="w-px h-4 bg-slate-200 dark:bg-white/10 mx-0.5 shrink-0" />;

function countWords(html: string): { words: number; chars: number } {
  const plain = html
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!plain) return { words: 0, chars: 0 };
  return { words: plain.split(" ").length, chars: plain.length };
}

export function RichEmailEditor({
  value,
  onChange,
  variables,
}: {
  value: string;
  onChange: (html: string) => void;
  variables: readonly string[];
}) {
  const ref = useRef<HTMLDivElement>(null);
  const lastRef = useRef(value);

  useEffect(() => {
    if (ref.current && value !== lastRef.current) {
      ref.current.innerHTML = emailPreview(value);
      lastRef.current = value;
    }
  }, [value]);

  const exec = useCallback((cmd: string, val?: string) => {
    document.execCommand(cmd, false, val);
    ref.current?.focus();
  }, []);

  const flush = () => {
    if (ref.current) {
      lastRef.current = ref.current.innerHTML;
      onChange(emailPreview(ref.current.innerHTML));
    }
  };

  const applyFontSize = (px: string) => {
    exec("fontSize", "7");
    ref.current?.querySelectorAll("font[size='7']").forEach((el) => {
      (el as HTMLElement).removeAttribute("size");
      (el as HTMLElement).style.fontSize = px;
    });
    flush();
  };

  const applyFont = (family: string) => {
    const map: Record<string, string> = {
      sans: "ui-sans-serif, system-ui, sans-serif",
      serif: "Georgia, 'Times New Roman', serif",
      mono: "ui-monospace, 'Courier New', monospace",
    };
    exec("fontName", map[family]);
    flush();
  };

  const insertVar = (v: string) => {
    ref.current?.focus();
    document.execCommand("insertText", false, v);
    flush();
  };

  const stats = countWords(value);

  return (
    <div className="flex flex-col border border-slate-200/80 dark:border-white/10 rounded-2xl overflow-hidden flex-1 bg-white dark:bg-slate-950/80 shadow-inner">
      {/* Modern Glass Formatting Toolbar */}
      <div className="flex flex-wrap items-center gap-0.5 px-2.5 py-2 bg-slate-50/90 dark:bg-slate-900/90 border-b border-slate-200/80 dark:border-white/10 shrink-0">
        <select
          aria-label="Font family"
          onMouseDown={(e) => e.stopPropagation()}
          onChange={(e) => applyFont(e.target.value)}
          className="h-7 px-2 text-[11px] font-bold rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 focus:outline-none focus:border-primary mr-1"
        >
          <option value="sans">Sans</option>
          <option value="serif">Serif</option>
          <option value="mono">Mono</option>
        </select>
        <select
          aria-label="Font size"
          onMouseDown={(e) => e.stopPropagation()}
          onChange={(e) => applyFontSize(e.target.value)}
          defaultValue="14px"
          className="h-7 px-2 text-[11px] font-bold rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-200 focus:outline-none focus:border-primary mr-1"
        >
          {["11", "12", "13", "14", "16", "18", "20", "24"].map((s) => (
            <option key={s} value={s + "px"}>{s}px</option>
          ))}
        </select>
        <ToolSep />
        <ToolBtn title="Bold" onClick={() => { exec("bold"); flush(); }}><Bold className="w-3.5 h-3.5" /></ToolBtn>
        <ToolBtn title="Italic" onClick={() => { exec("italic"); flush(); }}><Italic className="w-3.5 h-3.5" /></ToolBtn>
        <ToolBtn title="Underline" onClick={() => { exec("underline"); flush(); }}><Underline className="w-3.5 h-3.5" /></ToolBtn>
        <ToolBtn title="Strikethrough" onClick={() => { exec("strikeThrough"); flush(); }}><Strikethrough className="w-3.5 h-3.5" /></ToolBtn>
        <ToolSep />
        <ToolBtn title="Align left" onClick={() => { exec("justifyLeft"); flush(); }}><AlignLeft className="w-3.5 h-3.5" /></ToolBtn>
        <ToolBtn title="Align center" onClick={() => { exec("justifyCenter"); flush(); }}><AlignCenter className="w-3.5 h-3.5" /></ToolBtn>
        <ToolBtn title="Align right" onClick={() => { exec("justifyRight"); flush(); }}><AlignRight className="w-3.5 h-3.5" /></ToolBtn>
        <ToolSep />
        <ToolBtn title="Bullet list" onClick={() => { exec("insertUnorderedList"); flush(); }}><List className="w-3.5 h-3.5" /></ToolBtn>
        <ToolBtn title="Numbered list" onClick={() => { exec("insertOrderedList"); flush(); }}><ListOrdered className="w-3.5 h-3.5" /></ToolBtn>
        <ToolSep />
        <ToolBtn title="Undo" onClick={() => { exec("undo"); flush(); }}><Undo2 className="w-3.5 h-3.5" /></ToolBtn>
        <ToolBtn title="Redo" onClick={() => { exec("redo"); flush(); }}><Redo2 className="w-3.5 h-3.5" /></ToolBtn>
        <ToolBtn title="Clear formatting" onClick={() => { exec("removeFormat"); flush(); }}><RemoveFormatting className="w-3.5 h-3.5" /></ToolBtn>
      </div>

      {/* Personalization Variable Chips */}
      {variables.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 px-3 py-2 bg-violet-500/[0.04] dark:bg-violet-500/[0.06] border-b border-slate-100 dark:border-white/10 shrink-0">
          <span className="inline-flex items-center gap-1 text-[10px] font-black text-violet-600 dark:text-violet-300 uppercase tracking-wider mr-1">
            <Sparkles className="w-3 h-3" />
            Insert Token
          </span>
          {variables.map((v) => (
            <button
              key={v}
              type="button"
              title={`Click to insert ${v} at cursor`}
              onMouseDown={(e) => {
                e.preventDefault();
                insertVar(v);
              }}
              className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-white/80 dark:bg-slate-900/80 text-violet-700 dark:text-violet-200 border border-violet-500/25 hover:bg-violet-500/15 hover:border-violet-500/50 transition-all font-mono cursor-pointer"
            >
              + {v}
            </button>
          ))}
        </div>
      )}

      {/* Editable Content Area */}
      <div
        ref={ref}
        contentEditable
        role="textbox"
        aria-label="Email body"
        aria-multiline="true"
        suppressContentEditableWarning
        onInput={flush}
        className="flex-1 min-h-[260px] p-4 sm:p-5 text-sm text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-950 focus:outline-none leading-relaxed overflow-y-auto"
        dangerouslySetInnerHTML={{ __html: emailPreview(value) }}
      />

      {/* Live Stats Footer */}
      <div className="flex items-center justify-between px-3.5 py-1.5 bg-slate-50/80 dark:bg-slate-900/60 border-t border-slate-100 dark:border-white/10 text-[10px] text-slate-400 shrink-0">
        <span>Tokens update automatically when sent</span>
        <span className="font-mono font-semibold">
          {stats.words} words · {stats.chars} chars
        </span>
      </div>
    </div>
  );
}

export function EmailViewSwitch({
  view,
  onChange,
}: {
  view: "split" | "editor" | "preview";
  onChange: (v: "split" | "editor" | "preview") => void;
}) {
  const items: { id: "split" | "editor" | "preview"; label: string; icon: ReactNode }[] = [
    { id: "split", label: "Split", icon: <Columns2 className="w-3 h-3" /> },
    { id: "editor", label: "Editor", icon: <PenLine className="w-3 h-3" /> },
    { id: "preview", label: "Preview", icon: <Eye className="w-3 h-3" /> },
  ];
  return (
    <div className="inline-flex items-center bg-slate-100 dark:bg-slate-800/90 border border-slate-200/70 dark:border-white/10 rounded-xl p-0.5 gap-0.5">
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          onClick={() => onChange(item.id)}
          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-black transition-all cursor-pointer ${
            view === item.id
              ? "bg-white dark:bg-slate-700 text-violet-600 dark:text-white shadow-sm"
              : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white"
          }`}
        >
          {item.icon}
          <span>{item.label}</span>
        </button>
      ))}
    </div>
  );
}

export function EmailKpiGrid({
  items,
}: {
  items: { label: string; value: number | string; tone: "violet" | "emerald" | "amber" | "sky"; icon: ReactNode }[];
}) {
  const toneMap = {
    violet: { text: "text-violet-600 dark:text-violet-300", bg: "bg-violet-500/10 text-violet-500 dark:text-violet-300", border: "border-violet-500/20" },
    emerald: { text: "text-emerald-600 dark:text-emerald-400", bg: "bg-emerald-500/10 text-emerald-500 dark:text-emerald-300", border: "border-emerald-500/20" },
    amber: { text: "text-amber-600 dark:text-amber-400", bg: "bg-amber-500/10 text-amber-500 dark:text-amber-300", border: "border-amber-500/20" },
    sky: { text: "text-sky-600 dark:text-sky-400", bg: "bg-sky-500/10 text-sky-500 dark:text-sky-300", border: "border-sky-500/20" },
  };
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      {items.map((item) => {
        const t = toneMap[item.tone];
        return (
          <div key={item.label} className={`glass rounded-2xl px-3.5 sm:px-4 py-3 border ${t.border} flex items-center justify-between gap-2 min-w-0`}>
            <div className="min-w-0 flex-1">
              <p className={`text-xl sm:text-2xl font-black tracking-tight ${t.text}`}>{item.value}</p>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 truncate mt-0.5">
                {item.label}
              </p>
            </div>
            <div className={`hidden sm:flex w-9 h-9 rounded-xl items-center justify-center shrink-0 ${t.bg}`}>
              {item.icon}
            </div>
          </div>
        );
      })}
    </div>
  );
}
