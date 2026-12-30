"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  Award,
  Check,
  Download,
  Frame,
  Image as ImageIcon,
  Layers,
  Redo2,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
  Type,
  Undo2,
  Zap,
} from "lucide-react";
import { CREATIVE_FONT_OPTIONS } from "@/lib/fonts/creative-fonts";
import CanvasEditor, {
  CanvasBackgroundControls,
  DEFAULT_FRAME,
  type CanvasScene,
  type CanvasEditorHandle,
  type CanvasBackground,
  type CanvasFrame,
  type SelectionInfo,
} from "@/components/canvas/CanvasEditor";
import { downloadPng, downloadJpeg, downloadPdf } from "@/lib/canvas-export";
import { IMAGE_SPECS, imageSpecHint } from "@/lib/image-upload";
import {
  CERTIFICATE_AWARD_PRESETS,
  CERTIFICATE_TEMPLATES,
  LAUREL_DESIGNS,
  OFFICIAL_SEALS,
} from "@/lib/creative/design-library";

interface CertificateTrigger {
  status: string;
  active: boolean;
}

const CERTIFICATE_BACKGROUND_PRESETS = Array.from({ length: 9 }, (_, i) => `/certificate-backgrounds/${i + 1}.png`);
const MERGE_TAGS = ["{{creatorName}}", "{{projectTitle}}", "{{festivalName}}", "{{status}}", "{{category}}", "{{date}}"] as const;

const CERT_SIZE = { w: 1600, h: 1132 };
const MAX_DISPLAY_WIDTH = 740;
const MAX_DISPLAY_HEIGHT = 600;
const CERT_DISPLAY = (() => {
  const scale = Math.min(MAX_DISPLAY_WIDTH / CERT_SIZE.w, MAX_DISPLAY_HEIGHT / CERT_SIZE.h, 1);
  return { width: Math.round(CERT_SIZE.w * scale), height: Math.round(CERT_SIZE.h * scale) };
})();

function RailButton({ label, active, onClick, children }: { label: string; active?: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-14 h-14 rounded-xl flex flex-col items-center justify-center gap-1 transition-all ${
        active ? "bg-primary/20 text-accent ring-1 ring-primary/40" : "text-slate-400 hover:bg-slate-800/70 hover:text-slate-100"
      }`}
    >
      {children}
      <span className="text-[9px] font-bold">{label}</span>
    </button>
  );
}

type PanelId = "background" | "frame" | "seals" | "laurels" | null;

export default function OrgCertificateCreatorPanel({ canManage = true }: { canManage?: boolean }) {
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(CERTIFICATE_TEMPLATES[0].id);
  const [awardHeading, setAwardHeading] = useState<string>(CERTIFICATE_AWARD_PRESETS[0]);
  const [initialScene, setInitialScene] = useState<CanvasScene | null>(null);
  const [background, setBackgroundState] = useState<CanvasBackground>(() =>
    CERTIFICATE_TEMPLATES[0].buildScene(CERT_SIZE.w, CERT_SIZE.h, CERTIFICATE_AWARD_PRESETS[0]).background,
  );
  const [frame, setFrameState] = useState<CanvasFrame>(DEFAULT_FRAME);
  const [mountKey, setMountKey] = useState(0);
  const [openPanel, setOpenPanel] = useState<PanelId>("seals");
  const [selection, setSelection] = useState<SelectionInfo | null>(null);
  const [history, setHistory] = useState({ canUndo: false, canRedo: false });
  const [copiedTag, setCopiedTag] = useState<string | null>(null);

  const editorRef = useRef<CanvasEditorHandle | null>(null);
  const handleReady = useCallback((handle: CanvasEditorHandle) => {
    editorRef.current = handle;
  }, []);

  const applyTemplate = (templateId: string, heading = awardHeading) => {
    const tpl = CERTIFICATE_TEMPLATES.find((t) => t.id === templateId) ?? CERTIFICATE_TEMPLATES[0];
    const scene = tpl.buildScene(CERT_SIZE.w, CERT_SIZE.h, heading);
    setSelectedTemplateId(tpl.id);
    setInitialScene(scene);
    setBackgroundState(scene.background);
    setFrameState(scene.frame ?? DEFAULT_FRAME);
    setSelection(null);
    setHistory({ canUndo: false, canRedo: false });
    setMountKey((k) => k + 1);
  };

  const [triggers, setTriggers] = useState<CertificateTrigger[]>([
    { status: "Award/Prize Winner", active: false },
    { status: "Nominee", active: false },
    { status: "Selected", active: false },
  ]);
  const [triggersSaving, setTriggersSaving] = useState<string | null>(null);
  const [triggersError, setTriggersError] = useState("");

  useEffect(() => {
    fetch("/api/v1/organizer/certificates/rules")
      .then((r) => r.json())
      .then((json) => { if (Array.isArray(json?.data)) setTriggers(json.data); })
      .catch(() => {});
  }, []);

  const toggleTrigger = async (status: string) => {
    if (!canManage) return;
    const prev = triggers;
    const next = triggers.map((t) => (t.status === status ? { ...t, active: !t.active } : t));
    setTriggers(next);
    setTriggersSaving(status);
    setTriggersError("");
    try {
      const res = await fetch("/api/v1/organizer/certificates/rules", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rules: next }),
      });
      if (!res.ok) {
        setTriggers(prev);
        const json = await res.json().catch(() => null);
        setTriggersError(json?.error?.message || "Failed to save. Please try again.");
      }
    } catch {
      setTriggers(prev);
      setTriggersError("Failed to save. Please try again.");
    } finally {
      setTriggersSaving(null);
    }
  };

  useEffect(() => {
    fetch("/api/v1/organizer/certificates/config")
      .then((r) => r.json())
      .then((json) => {
        const saved = json?.data;
        if (saved?.scene) {
          setInitialScene(saved.scene);
          setBackgroundState(saved.scene.background);
          setFrameState(saved.scene.frame ?? DEFAULT_FRAME);
        } else {
          const def = CERTIFICATE_TEMPLATES[0].buildScene(CERT_SIZE.w, CERT_SIZE.h, CERTIFICATE_AWARD_PRESETS[0]);
          setInitialScene(def);
          setBackgroundState(def.background);
        }
      })
      .catch(() => {
        const def = CERTIFICATE_TEMPLATES[0].buildScene(CERT_SIZE.w, CERT_SIZE.h, CERTIFICATE_AWARD_PRESETS[0]);
        setInitialScene(def);
        setBackgroundState(def.background);
      });
  }, []);

  const handleBackgroundChange = (bg: CanvasBackground) => {
    setBackgroundState(bg);
    editorRef.current?.setBackground(bg);
  };

  const handleFrameChange = (f: CanvasFrame) => {
    setFrameState(f);
    editorRef.current?.setFrame(f);
  };

  const [isSavingConfig, setIsSavingConfig] = useState(false);
  const [configSaved, setConfigSaved] = useState(false);
  const [configSaveError, setConfigSaveError] = useState("");
  const handleSaveTemplate = async () => {
    if (!canManage || !editorRef.current) return;
    setIsSavingConfig(true);
    setConfigSaveError("");
    try {
      const scene = editorRef.current.getScene();
      const res = await fetch("/api/v1/organizer/certificates/config", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scene }),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        setConfigSaveError(json?.error?.message || "Failed to save template. Please try again.");
        return;
      }
      setConfigSaved(true);
      setTimeout(() => setConfigSaved(false), 2500);
    } finally {
      setIsSavingConfig(false);
    }
  };

  const [exportFormat, setExportFormat] = useState<"png" | "jpeg" | "pdf">("pdf");
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState("");

  const handleExport = () => {
    if (!editorRef.current) return;
    setIsExporting(true);
    setExportError("");
    try {
      const base = `Certificate_${selectedTemplateId}`;
      if (exportFormat === "pdf") {
        const dataUrl = editorRef.current.getDataUrl(2, "png");
        downloadPdf(dataUrl, CERT_SIZE.w, CERT_SIZE.h, `${base}.pdf`);
      } else if (exportFormat === "jpeg") {
        const dataUrl = editorRef.current.getDataUrl(2, "jpeg");
        downloadJpeg(dataUrl, `${base}.jpg`);
      } else {
        const dataUrl = editorRef.current.getDataUrl(2, "png");
        downloadPng(dataUrl, `${base}.png`);
      }
    } catch {
      setExportError("Failed to export the certificate. Please try again.");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header + Official Template Gallery */}
      <div className="glass rounded-2xl p-4 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="font-serif text-2xl font-bold text-slate-900 dark:text-white">Certificate Studio</h2>
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/35 bg-amber-500/12 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                <Sparkles className="h-3 w-3" /> {CERTIFICATE_TEMPLATES.length} Official Templates · {OFFICIAL_SEALS.length} Seals
              </span>
            </div>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Pick an official template, swap embossed seals or laurels, customize every word on the canvas, and export print-ready PDF / PNG / JPEG.
            </p>
          </div>
        </div>

        {/* Template Gallery */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-black uppercase tracking-wider text-accent">1. Choose Official Certificate Template</span>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">Click any template to load it onto the canvas</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {CERTIFICATE_TEMPLATES.map((tpl) => {
              const active = selectedTemplateId === tpl.id;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => applyTemplate(tpl.id)}
                  className={`group relative rounded-xl border p-2 text-left transition-all ${
                    active
                      ? "border-primary bg-primary/12 ring-1 ring-primary/45 shadow-md"
                      : "border-slate-200 dark:border-slate-700/80 hover:border-primary/50 bg-white/60 dark:bg-slate-900/40"
                  }`}
                >
                  <div
                    className="relative aspect-[1600/1132] w-full overflow-hidden rounded-lg border border-white/15 flex flex-col items-center justify-center p-2 text-center"
                    style={{ background: tpl.swatch }}
                  >
                    <div
                      className="absolute inset-1.5 rounded border"
                      style={{ borderColor: tpl.lightSwatch ? "rgba(15,23,42,0.28)" : "rgba(255,255,255,0.35)" }}
                    />
                    <Award
                      className="h-5 w-5"
                      style={{ color: tpl.lightSwatch ? "#1e293b" : "#ffffff" }}
                    />
                    <span
                      className="mt-1 text-[8px] font-black uppercase tracking-[0.18em]"
                      style={{ color: tpl.lightSwatch ? "#0f172a" : "rgba(255,255,255,0.95)" }}
                    >
                      Official
                    </span>
                    {active && (
                      <span className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-white shadow">
                        <Check className="h-3 w-3" strokeWidth={3} />
                      </span>
                    )}
                  </div>
                  <p className="mt-2 truncate text-xs font-extrabold text-slate-800 dark:text-white">{tpl.name}</p>
                  <p className="truncate text-[10px] text-slate-500 dark:text-slate-400">{tpl.subtitle}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Award Title Quick Presets */}
        <div className="space-y-2 pt-1 border-t border-slate-200/70 dark:border-white/10">
          <span className="block text-[11px] font-black uppercase tracking-wider text-accent">2. Award Title Preset</span>
          <div className="flex flex-wrap gap-1.5">
            {CERTIFICATE_AWARD_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  setAwardHeading(preset);
                  applyTemplate(selectedTemplateId, preset);
                }}
                className={`rounded-full px-3 py-1 text-[10px] font-bold transition-all border ${
                  awardHeading === preset
                    ? "border-primary bg-primary text-white shadow-sm"
                    : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-primary/50"
                }`}
              >
                {preset}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Canvas Studio Shell */}
      <div className="rounded-2xl overflow-hidden border border-slate-800 bg-[#0a0e17] shadow-2xl">
        {/* Top Toolbar */}
        <div className="flex flex-nowrap items-center gap-2 px-4 py-2.5 bg-slate-900 border-b border-slate-800 h-14 overflow-x-auto overflow-y-hidden">
          <button type="button" onClick={() => editorRef.current?.undo()} disabled={!history.canUndo} title="Undo" className="w-8 h-8 rounded-lg border border-slate-700 bg-slate-800 text-slate-300 hover:text-accent flex items-center justify-center disabled:opacity-30 shrink-0">
            <Undo2 className="w-4 h-4" />
          </button>
          <button type="button" onClick={() => editorRef.current?.redo()} disabled={!history.canRedo} title="Redo" className="w-8 h-8 rounded-lg border border-slate-700 bg-slate-800 text-slate-300 hover:text-accent flex items-center justify-center disabled:opacity-30 shrink-0">
            <Redo2 className="w-4 h-4" />
          </button>
          <div className="w-px h-6 bg-slate-700 mx-1 shrink-0" />
          {selection?.kind === "text" ? (
            <>
              <select
                value={selection.fontFamily}
                onChange={(e) => editorRef.current?.setTextProp({ fontFamily: e.target.value })}
                style={{ fontFamily: selection.fontFamily }}
                className="px-2 py-1.5 rounded-lg text-[11px] bg-slate-800 border border-slate-700 text-slate-200 shrink-0"
              >
                {CREATIVE_FONT_OPTIONS.map((f) => (
                  <option key={f.label} value={f.value} style={{ fontFamily: f.value }}>{f.label}</option>
                ))}
              </select>
              <input
                type="number"
                min={6}
                max={200}
                value={selection.fontSize}
                onChange={(e) => editorRef.current?.setTextProp({ fontSize: Math.max(6, Math.min(200, Number(e.target.value) || selection.fontSize)) })}
                className="w-14 px-2 py-1.5 rounded-lg text-[11px] bg-slate-800 border border-slate-700 text-slate-200 shrink-0"
              />
              <input type="color" value={selection.fill} onChange={(e) => editorRef.current?.setTextProp({ fill: e.target.value })} className="w-8 h-8 rounded cursor-pointer bg-transparent shrink-0" />
              <button type="button" onClick={() => editorRef.current?.setTextProp({ fontWeight: selection.bold ? "normal" : "bold" })} className={`w-8 h-8 rounded-lg text-xs font-black border shrink-0 ${selection.bold ? "bg-primary text-white border-primary" : "bg-slate-800 border-slate-700 text-slate-300"}`}>B</button>
              <button type="button" onClick={() => editorRef.current?.setTextProp({ fontStyle: selection.italic ? "normal" : "italic" })} className={`w-8 h-8 rounded-lg text-xs italic font-bold border shrink-0 ${selection.italic ? "bg-primary text-white border-primary" : "bg-slate-800 border-slate-700 text-slate-300"}`}>I</button>
              <button type="button" onClick={() => editorRef.current?.setTextProp({ underline: !selection.underline })} className={`w-8 h-8 rounded-lg text-xs underline font-bold border shrink-0 ${selection.underline ? "bg-primary text-white border-primary" : "bg-slate-800 border-slate-700 text-slate-300"}`}>U</button>
              <button type="button" onClick={() => editorRef.current?.setTextProp({ textAlign: "left" })} className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${selection.align === "left" ? "bg-primary text-white border-primary" : "bg-slate-800 border-slate-700 text-slate-300"}`}><AlignLeft className="w-3.5 h-3.5" /></button>
              <button type="button" onClick={() => editorRef.current?.setTextProp({ textAlign: "center" })} className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${selection.align === "center" ? "bg-primary text-white border-primary" : "bg-slate-800 border-slate-700 text-slate-300"}`}><AlignCenter className="w-3.5 h-3.5" /></button>
              <button type="button" onClick={() => editorRef.current?.setTextProp({ textAlign: "right" })} className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 ${selection.align === "right" ? "bg-primary text-white border-primary" : "bg-slate-800 border-slate-700 text-slate-300"}`}><AlignRight className="w-3.5 h-3.5" /></button>
              <div className="w-px h-6 bg-slate-700 mx-1 shrink-0" />
            </>
          ) : (
            <span className="hidden xl:inline text-[11px] text-slate-400 shrink-0 whitespace-nowrap">Double-click any text to edit, or add seals/laurels from the left rail.</span>
          )}
          {selection && (
            <>
              <button type="button" onClick={() => editorRef.current?.reorder("front")} title="Bring to front" className="w-8 h-8 rounded-lg border border-slate-700 bg-slate-800 text-slate-300 hover:text-accent flex items-center justify-center shrink-0"><ArrowUp className="w-3.5 h-3.5" /></button>
              <button type="button" onClick={() => editorRef.current?.reorder("back")} title="Send to back" className="w-8 h-8 rounded-lg border border-slate-700 bg-slate-800 text-slate-300 hover:text-accent flex items-center justify-center shrink-0"><ArrowDown className="w-3.5 h-3.5" /></button>
              <button type="button" onClick={() => { editorRef.current?.deleteSelected(); setSelection(null); }} title="Delete" className="w-8 h-8 rounded-lg border border-rose-900/60 bg-slate-800 text-rose-400 hover:bg-rose-900/20 flex items-center justify-center shrink-0"><Trash2 className="w-3.5 h-3.5" /></button>
            </>
          )}

          <div className="flex-1" />
          {(configSaveError || exportError) && <p className="text-[11px] text-rose-400 shrink-0 whitespace-nowrap">{configSaveError || exportError}</p>}
          <button
            type="button"
            onClick={() => void handleSaveTemplate()}
            disabled={!canManage || isSavingConfig}
            className={`text-xs px-4 py-2 rounded-xl font-bold flex items-center justify-center gap-1.5 border transition-colors disabled:opacity-50 shrink-0 whitespace-nowrap ${
              configSaved ? "border-emerald-500/40 text-emerald-400 bg-emerald-500/10" : "border-slate-700 text-slate-200 hover:border-primary"
            }`}
          >
            {configSaved ? <><Check className="w-3.5 h-3.5" /> Saved</> : isSavingConfig ? "Saving…" : <><Save className="w-3.5 h-3.5" /> Save Template</>}
          </button>
          <div className="flex rounded-lg border border-slate-700 overflow-hidden shrink-0">
            {(["png", "jpeg", "pdf"] as const).map((fmt) => (
              <button key={fmt} type="button" onClick={() => setExportFormat(fmt)} className={`shrink-0 whitespace-nowrap px-2.5 py-2 text-[10px] font-black uppercase ${exportFormat === fmt ? "bg-primary text-white" : "bg-slate-800 text-slate-400 hover:bg-slate-700"}`}>
                {fmt}
              </button>
            ))}
          </div>
          <button type="button" onClick={handleExport} disabled={isExporting} className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#5B45D6] to-[#9B42D8] px-5 py-2 text-xs font-extrabold text-white disabled:opacity-50 shrink-0 whitespace-nowrap">
            <Download className="w-4 h-4" />
            {isExporting ? "Exporting…" : `Download ${exportFormat.toUpperCase()}`}
          </button>
        </div>

        <div className="hub-studio flex">
          {/* Icon Rail */}
          <div className="w-[76px] shrink-0 border-r border-slate-800 flex flex-col items-center gap-1.5 py-3 bg-slate-900/70">
            <RailButton label="Text" onClick={() => editorRef.current?.addText()}>
              <Type className="w-5 h-5" />
            </RailButton>
            <label className="w-14 h-14 rounded-xl flex flex-col items-center justify-center gap-1 text-slate-400 hover:bg-slate-800/70 hover:text-slate-100 transition-colors cursor-pointer">
              <ImageIcon className="w-5 h-5" />
              <span className="text-[9px] font-bold">Image</span>
              <input type="file" accept="image/*" className="hidden" title={imageSpecHint(IMAGE_SPECS.generic)} onChange={(e) => { const f = e.target.files?.[0]; if (f) editorRef.current?.addImage(f); e.target.value = ""; }} />
            </label>
            <RailButton label="Seals" active={openPanel === "seals"} onClick={() => setOpenPanel(openPanel === "seals" ? null : "seals")}>
              <ShieldCheck className="w-5 h-5" />
            </RailButton>
            <RailButton label="Laurels" active={openPanel === "laurels"} onClick={() => setOpenPanel(openPanel === "laurels" ? null : "laurels")}>
              <Award className="w-5 h-5" />
            </RailButton>
            <RailButton label="Backdrop" active={openPanel === "background"} onClick={() => setOpenPanel(openPanel === "background" ? null : "background")}>
              <Layers className="w-5 h-5" />
            </RailButton>
            <RailButton label="Frame" active={openPanel === "frame"} onClick={() => setOpenPanel(openPanel === "frame" ? null : "frame")}>
              <Frame className="w-5 h-5" />
            </RailButton>
          </div>

          {/* Flyout */}
          {openPanel && (
            <div className="w-64 shrink-0 border-r border-slate-800 p-4 bg-slate-900/50 overflow-y-auto max-h-[68vh]">
              {openPanel === "seals" && (
                <div className="space-y-3">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Official Embossed Seals</p>
                  <p className="text-[10px] text-slate-500">Click any seal or ribbon to place it on your certificate.</p>
                  <div className="grid grid-cols-2 gap-2.5">
                    {OFFICIAL_SEALS.map((seal) => (
                      <button
                        key={seal.key}
                        type="button"
                        onClick={() => editorRef.current?.addImageFromUrl(seal.src)}
                        className="rounded-xl border border-slate-700 bg-slate-800/60 p-2 text-center hover:border-primary hover:bg-slate-800 transition-colors"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={seal.src} alt={seal.name} className="mx-auto h-14 w-14 object-contain" />
                        <span className="mt-1 block truncate text-[9px] font-bold text-slate-300">{seal.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {openPanel === "laurels" && (
                <div className="space-y-3">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Festival Laurels ({LAUREL_DESIGNS.length})</p>
                  <p className="text-[10px] text-slate-500">Click a laurel wreath to drop it straight onto the canvas.</p>
                  <div className="grid grid-cols-2 gap-2">
                    {LAUREL_DESIGNS.map((d) => (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => editorRef.current?.addImageFromUrl(`/laurel-designs/${d.id}.svg`)}
                        className="rounded-xl border border-slate-700 p-1.5 hover:border-primary transition-colors"
                        style={{ backgroundColor: "#ffffff" }}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={`/laurel-designs/${d.id}.svg`} alt={d.label} className="h-10 w-full object-contain" />
                        <span className="mt-0.5 block truncate text-[8.5px] font-bold" style={{ color: "#0f172a" }}>{d.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {openPanel === "background" && (
                <CanvasBackgroundControls background={background} onChange={handleBackgroundChange} presetImages={CERTIFICATE_BACKGROUND_PRESETS} />
              )}
              {openPanel === "frame" && (
                <div className="space-y-4">
                  <p className="text-[10px] text-slate-400">Adds an extra outer border around the exported certificate.</p>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 mb-1.5">Border Width</label>
                    <div className="flex items-center gap-2">
                      <input type="range" min={0} max={40} value={frame.width} onChange={(e) => handleFrameChange({ ...frame, width: Number(e.target.value) })} className="flex-1" />
                      <span className="w-8 shrink-0 text-right text-[11px] text-slate-300">{frame.width}</span>
                    </div>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 mb-1.5">Border Color</label>
                    <div className="flex items-center gap-2">
                      <input type="color" value={frame.color} onChange={(e) => handleFrameChange({ ...frame, color: e.target.value })} className="w-8 h-8 rounded cursor-pointer bg-transparent" />
                      <span className="text-[11px] text-slate-400 uppercase">{frame.color}</span>
                    </div>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 mb-1.5">Border Type</label>
                    <div className="flex rounded-lg border border-slate-700 overflow-hidden">
                      {(["solid", "dashed", "dotted"] as const).map((style) => (
                        <button key={style} type="button" onClick={() => handleFrameChange({ ...frame, style })} className={`flex-1 py-1.5 text-[10px] font-bold capitalize ${frame.style === style ? "bg-primary text-white" : "bg-slate-800 text-slate-400 hover:bg-slate-700"}`}>
                          {style}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Canvas */}
          <div className="hub-artboard flex-1 flex items-center justify-center p-6 sm:p-10 bg-slate-200 dark:bg-slate-950 min-h-[64vh] overflow-auto">
            {initialScene && (
              <CanvasEditor
                key={mountKey}
                initialScene={initialScene}
                displayWidth={CERT_DISPLAY.width}
                displayHeight={CERT_DISPLAY.height}
                onReady={handleReady}
                onSelectionChange={setSelection}
                onHistoryChange={setHistory}
              />
            )}
          </div>
        </div>
      </div>

      {/* Auto-Issuance Rules + Click-to-copy Merge Tags */}
      <div className="glass rounded-2xl p-4 sm:p-6 space-y-5">
        <div>
          <h3 className="font-serif text-xl font-bold text-slate-900 dark:text-white mb-1">Auto-Issuance Rules</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Automatically generate and email your saved certificate whenever submissions receive a qualifying status.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">Click to copy merge tag:</span>
          {MERGE_TAGS.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => {
                void navigator.clipboard.writeText(tag);
                setCopiedTag(tag);
                setTimeout(() => setCopiedTag(null), 1500);
              }}
              className={`rounded-lg border px-2.5 py-1 font-mono text-[10.5px] font-bold transition-colors ${
                copiedTag === tag
                  ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                  : "border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/60 text-accent hover:border-primary"
              }`}
            >
              {copiedTag === tag ? "Copied!" : tag}
            </button>
          ))}
        </div>

        {!canManage && (
          <p className="rounded-xl border border-amber-500/25 bg-amber-500/10 px-3.5 py-2 text-xs font-semibold text-amber-700 dark:text-amber-300">
            Read-only access — only members with Creative manage permission can save templates or change auto-delivery rules.
          </p>
        )}
        {triggersError && <p role="alert" className="text-xs font-semibold text-rose-500">{triggersError}</p>}

        <div className="divide-y divide-slate-200/70 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
          {triggers.map((trigger) => (
            <div key={trigger.status} className="flex flex-wrap items-center justify-between gap-3 p-4 hover:bg-slate-50/70 dark:hover:bg-slate-900/30">
              <div className="flex items-center gap-3">
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                  trigger.active ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300" : "bg-slate-200/70 dark:bg-slate-800 text-slate-400"
                }`}>
                  <Zap className="w-4 h-4" />
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-xs font-bold text-slate-800 dark:text-white">When project is set to</p>
                  <span className="text-[10px] font-black bg-primary/15 text-accent px-2.5 py-0.5 rounded-full">{trigger.status}</span>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {triggersSaving === trigger.status ? "Saving…" : trigger.active ? "Auto-deliver active" : "Disabled"}
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={trigger.active}
                  aria-label={`Auto-issue certificates for ${trigger.status}`}
                  disabled={!canManage || triggersSaving === trigger.status}
                  onClick={() => void toggleTrigger(trigger.status)}
                  className={`w-10 h-5 rounded-full p-0.5 transition-colors duration-200 disabled:opacity-60 ${
                    trigger.active ? "bg-emerald-500" : "bg-slate-300 dark:bg-slate-700"
                  }`}
                >
                  <div className={`w-4 h-4 rounded-full bg-white shadow transition-transform duration-200 ${trigger.active ? "translate-x-5" : ""}`} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
