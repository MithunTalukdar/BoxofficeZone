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
  LayoutTemplate,
  Maximize2,
  Palette,
  Redo2,
  Save,
  ShieldCheck,
  Sparkles,
  Ticket,
  Trash2,
  Type,
  Undo2,
  UploadCloud,
} from "lucide-react";
import { CREATIVE_FONT_OPTIONS } from "@/lib/fonts/creative-fonts";
import CanvasEditor, {
  CanvasBackgroundControls,
  DEFAULT_FRAME,
  type CanvasScene,
  type CanvasElement,
  type CanvasEditorHandle,
  type CanvasBackground,
  type CanvasFrame,
  type SelectionInfo,
} from "@/components/canvas/CanvasEditor";
import { downloadPng, downloadJpeg, downloadPdf } from "@/lib/canvas-export";
import { SUBMISSION_BUTTON_FILES, TICKET_BUTTON_FILES, assetPath, niceName, getBrandKitAssets } from "@/lib/brand-assets";
import { IMAGE_SPECS, imageSpecHint } from "@/lib/image-upload";
import { LAUREL_DESIGNS, OFFICIAL_SEALS, POSTER_DESIGN_PRESETS } from "@/lib/creative/design-library";

export interface PosterTemplate {
  id: string;
  label: string;
  w: number;
  h: number;
}

export interface PosterAdCreatorProps {
  title: string;
  subtitle: string;
  templates: PosterTemplate[];
  defaultTemplateId: string;
  filenamePrefix: string;
  configEndpoint: string;
  membershipEndpoint: string;
  showSubmissionButtons?: boolean;
  showTicketButtons?: boolean;
  showBrandKit?: boolean;
  buildDefaultElements: (w: number, h: number) => CanvasElement[];
  defaultBackground: CanvasBackground;
  canManage?: boolean;
}

const CUSTOM_ID = "custom";
const MAX_DISPLAY_WIDTH = 640;
const MAX_DISPLAY_HEIGHT = 600;

function displaySizeFor(w: number, h: number) {
  const scale = Math.min(MAX_DISPLAY_WIDTH / w, MAX_DISPLAY_HEIGHT / h, 1);
  return { width: Math.round(w * scale), height: Math.round(h * scale) };
}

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

function AssetInsertGrid({ assets, onInsert, lightBg = false }: { assets: { key: string; name: string; src: string }[]; onInsert: (url: string) => void; lightBg?: boolean }) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {assets.map((a) => (
        <button
          key={a.key}
          type="button"
          onClick={() => onInsert(a.src)}
          title={a.name}
          style={lightBg ? { backgroundColor: "#ffffff" } : undefined}
          className={`rounded-xl border transition-colors p-1.5 flex flex-col items-center gap-1 ${
            lightBg
              ? "border-slate-700 hover:border-primary"
              : "border-slate-700 bg-slate-800/60 hover:border-primary hover:bg-slate-800"
          }`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={a.src} alt={a.name} className="h-10 w-full object-contain" />
          <span
            style={lightBg ? { color: "#0f172a" } : undefined}
            className={`truncate max-w-full text-[8.5px] font-bold ${lightBg ? "" : "text-slate-300"}`}
          >
            {a.name}
          </span>
        </button>
      ))}
    </div>
  );
}

export default function PosterAdCreator({
  title,
  subtitle,
  templates,
  defaultTemplateId,
  filenamePrefix,
  configEndpoint,
  membershipEndpoint,
  showSubmissionButtons = false,
  showTicketButtons = false,
  showBrandKit = false,
  buildDefaultElements,
  defaultBackground,
  canManage = true,
}: PosterAdCreatorProps) {
  const buildDefaultScene = useCallback(
    (templateId: string, customSize?: { w: number; h: number }): CanvasScene => {
      const t =
        templateId === CUSTOM_ID
          ? { id: CUSTOM_ID, label: "Custom", w: customSize?.w ?? 1080, h: customSize?.h ?? 1080 }
          : templates.find((x) => x.id === templateId) ?? templates[0];
      const { w, h } = t;
      return { width: w, height: h, background: defaultBackground, frame: DEFAULT_FRAME, elements: buildDefaultElements(w, h) };
    },
    [templates, defaultBackground, buildDefaultElements],
  );

  const [selectedTemplate, setSelectedTemplate] = useState(defaultTemplateId);
  const [selectedPresetId, setSelectedPresetId] = useState<string>("default");
  const [initialScene, setInitialScene] = useState<CanvasScene | null>(null);
  const [background, setBackgroundState] = useState<CanvasBackground>(defaultBackground);
  const [frame, setFrameState] = useState<CanvasFrame>(DEFAULT_FRAME);
  const [mountKey, setMountKey] = useState(0);
  type PanelId = "presets" | "laurels" | "seals" | "background" | "format" | "frame" | "submission" | "ticket" | "brandkit" | null;
  const [openPanel, setOpenPanel] = useState<PanelId>("laurels");
  const [selection, setSelection] = useState<SelectionInfo | null>(null);
  const [history, setHistory] = useState({ canUndo: false, canRedo: false });
  const [customWidth, setCustomWidth] = useState(1080);
  const [customHeight, setCustomHeight] = useState(1080);
  const [membership, setMembership] = useState<"Pro" | "Premium" | undefined>(undefined);

  const activeTemplate =
    selectedTemplate === CUSTOM_ID
      ? { id: CUSTOM_ID, label: "Custom", w: customWidth, h: customHeight }
      : templates.find((t) => t.id === selectedTemplate) ?? templates[0];
  const displaySize = displaySizeFor(activeTemplate.w, activeTemplate.h);

  const editorRef = useRef<CanvasEditorHandle | null>(null);
  const handleReady = useCallback((handle: CanvasEditorHandle) => {
    editorRef.current = handle;
  }, []);

  const applyPreset = (presetId: string, overrideTemplate?: { w: number; h: number }) => {
    const w = overrideTemplate?.w ?? activeTemplate.w;
    const h = overrideTemplate?.h ?? activeTemplate.h;
    const preset = POSTER_DESIGN_PRESETS.find((p) => p.id === presetId);
    const scene: CanvasScene = preset
      ? { width: w, height: h, ...preset.build(w, h) }
      : buildDefaultScene(selectedTemplate, { w, h });
    setSelectedPresetId(presetId);
    setInitialScene(scene);
    setBackgroundState(scene.background);
    setFrameState(scene.frame ?? DEFAULT_FRAME);
    setSelection(null);
    setHistory({ canUndo: false, canRedo: false });
    setMountKey((k) => k + 1);
  };

  const switchTemplate = (id: string, customSize?: { w: number; h: number }) => {
    const target =
      id === CUSTOM_ID
        ? { w: customSize?.w ?? 1080, h: customSize?.h ?? 1080 }
        : templates.find((x) => x.id === id) ?? templates[0];
    setSelectedTemplate(id);
    if (selectedPresetId !== "default") {
      applyPreset(selectedPresetId, { w: target.w, h: target.h });
      return;
    }
    const scene = buildDefaultScene(id, customSize);
    setInitialScene(scene);
    setBackgroundState(scene.background);
    setFrameState(scene.frame ?? DEFAULT_FRAME);
    setSelection(null);
    setHistory({ canUndo: false, canRedo: false });
    setMountKey((k) => k + 1);
  };

  useEffect(() => {
    fetch(configEndpoint)
      .then((r) => r.json())
      .then((json) => {
        const saved = json?.data;
        if (saved?.scene) {
          setSelectedTemplate(saved.selectedTemplate ?? defaultTemplateId);
          setInitialScene(saved.scene);
          setBackgroundState(saved.scene.background);
          setFrameState(saved.scene.frame ?? DEFAULT_FRAME);
        } else {
          setInitialScene(buildDefaultScene(defaultTemplateId));
        }
      })
      .catch(() => setInitialScene(buildDefaultScene(defaultTemplateId)));
    // Runs once per config endpoint slot.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [configEndpoint]);

  useEffect(() => {
    fetch(membershipEndpoint)
      .then((r) => r.json())
      .then((json) => setMembership(json?.data?.membership))
      .catch(() => setMembership(undefined));
  }, [membershipEndpoint]);

  const handleBackgroundChange = (bg: CanvasBackground) => {
    setBackgroundState(bg);
    editorRef.current?.setBackground(bg);
  };

  const handleFrameChange = (f: CanvasFrame) => {
    setFrameState(f);
    editorRef.current?.setFrame(f);
  };

  const insertAsset = (url: string) => editorRef.current?.addImageFromUrl(url);

  const [isSavingConfig, setIsSavingConfig] = useState(false);
  const [configSaved, setConfigSaved] = useState(false);
  const [configSaveError, setConfigSaveError] = useState("");
  const handleSaveTemplate = async () => {
    if (!canManage || !editorRef.current) return;
    setIsSavingConfig(true);
    setConfigSaveError("");
    try {
      const scene = editorRef.current.getScene();
      const res = await fetch(configEndpoint, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ selectedTemplate, scene }),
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

  const [exportFormat, setExportFormat] = useState<"png" | "jpeg" | "pdf">("png");
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState("");

  const handleExport = () => {
    if (!editorRef.current) return;
    setIsExporting(true);
    setExportError("");
    try {
      const base = `${filenamePrefix}_${selectedPresetId}_${selectedTemplate}`;
      if (exportFormat === "pdf") {
        const dataUrl = editorRef.current.getDataUrl(2, "png");
        downloadPdf(dataUrl, activeTemplate.w, activeTemplate.h, `${base}.pdf`);
      } else if (exportFormat === "jpeg") {
        const dataUrl = editorRef.current.getDataUrl(2, "jpeg");
        downloadJpeg(dataUrl, `${base}.jpg`);
      } else {
        const dataUrl = editorRef.current.getDataUrl(2, "png");
        downloadPng(dataUrl, `${base}.png`);
      }
    } catch {
      setExportError("Failed to export the graphic. Please try again.");
    } finally {
      setIsExporting(false);
    }
  };

  const brandKitAssets = getBrandKitAssets(membership);

  return (
    <div className="space-y-6">
      {/* Studio Header + Design Presets Gallery */}
      <div className="glass rounded-2xl p-4 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="font-serif text-2xl font-bold text-slate-900 dark:text-white">{title}</h2>
              <span className="inline-flex items-center gap-1 rounded-full border border-fuchsia-500/35 bg-fuchsia-500/12 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-fuchsia-700 dark:text-fuchsia-300">
                <Sparkles className="h-3 w-3" /> {POSTER_DESIGN_PRESETS.length} Presets · {LAUREL_DESIGNS.length} Laurels
              </span>
            </div>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>
          </div>
          <span className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-900/50 px-3 py-1.5 font-mono text-[11px] font-bold text-slate-600 dark:text-slate-300">
            {activeTemplate.label} · {activeTemplate.w}×{activeTemplate.h}
          </span>
        </div>

        {!canManage && (
          <p className="rounded-xl border border-amber-500/25 bg-amber-500/10 px-3.5 py-2 text-xs font-semibold text-amber-700 dark:text-amber-300">
            Read-only access — only members with Creative manage permission can save templates.
          </p>
        )}

        {/* Instant Winner / Selection / Premiere / Deadline Design Presets */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-black uppercase tracking-wider text-accent">Instant Design Presets</span>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">One-click winner, nominee, premiere &amp; ticket layouts</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {POSTER_DESIGN_PRESETS.map((preset) => {
              const active = selectedPresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => applyPreset(preset.id)}
                  className={`group relative rounded-xl border p-2 text-left transition-all ${
                    active
                      ? "border-primary bg-primary/12 ring-1 ring-primary/45 shadow-md"
                      : "border-slate-200 dark:border-slate-700/80 hover:border-primary/50 bg-white/60 dark:bg-slate-900/40"
                  }`}
                >
                  <div
                    className="relative h-14 w-full overflow-hidden rounded-lg border border-white/15 flex items-end p-2"
                    style={{ background: preset.swatch }}
                  >
                    <span className="rounded-full bg-black/50 px-2 py-0.5 text-[9px] font-black uppercase tracking-wider text-white backdrop-blur-xs">
                      {preset.badge}
                    </span>
                    {active && (
                      <span className="absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-white shadow">
                        <Check className="h-3 w-3" strokeWidth={3} />
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 truncate text-xs font-extrabold text-slate-800 dark:text-white">{preset.label}</p>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Interactive Canvas Studio */}
      <div className="rounded-2xl overflow-hidden border border-slate-800 bg-[#0a0e17] shadow-2xl">
        {/* Top bar */}
        <div className="flex flex-nowrap items-center gap-2 px-4 py-2.5 bg-slate-900 border-b border-slate-800 h-14 overflow-x-auto overflow-y-hidden [&>*]:shrink-0">
          <button type="button" onClick={() => editorRef.current?.undo()} disabled={!history.canUndo} title="Undo" className="w-8 h-8 rounded-lg border border-slate-700 bg-slate-800 text-slate-300 hover:text-accent flex items-center justify-center disabled:opacity-30">
            <Undo2 className="w-4 h-4" />
          </button>
          <button type="button" onClick={() => editorRef.current?.redo()} disabled={!history.canRedo} title="Redo" className="w-8 h-8 rounded-lg border border-slate-700 bg-slate-800 text-slate-300 hover:text-accent flex items-center justify-center disabled:opacity-30">
            <Redo2 className="w-4 h-4" />
          </button>
          <div className="w-px h-6 bg-slate-700 mx-1" />
          {selection?.kind === "text" ? (
            <>
              <select
                value={selection.fontFamily}
                onChange={(e) => editorRef.current?.setTextProp({ fontFamily: e.target.value })}
                style={{ fontFamily: selection.fontFamily }}
                className="px-2 py-1.5 rounded-lg text-[11px] bg-slate-800 border border-slate-700 text-slate-200"
              >
                {CREATIVE_FONT_OPTIONS.map((f) => (
                  <option key={f.label} value={f.value} style={{ fontFamily: f.value }}>{f.label}</option>
                ))}
              </select>
              <input type="number" min={6} max={200} value={selection.fontSize} onChange={(e) => editorRef.current?.setTextProp({ fontSize: Math.max(6, Math.min(200, Number(e.target.value) || selection.fontSize)) })} className="w-14 px-2 py-1.5 rounded-lg text-[11px] bg-slate-800 border border-slate-700 text-slate-200" />
              <input type="color" value={selection.fill} onChange={(e) => editorRef.current?.setTextProp({ fill: e.target.value })} className="w-8 h-8 rounded cursor-pointer bg-transparent" />
              <button type="button" onClick={() => editorRef.current?.setTextProp({ fontWeight: selection.bold ? "normal" : "bold" })} className={`w-8 h-8 rounded-lg text-xs font-black border ${selection.bold ? "bg-primary text-white border-primary" : "bg-slate-800 border-slate-700 text-slate-300"}`}>B</button>
              <button type="button" onClick={() => editorRef.current?.setTextProp({ fontStyle: selection.italic ? "normal" : "italic" })} className={`w-8 h-8 rounded-lg text-xs italic font-bold border ${selection.italic ? "bg-primary text-white border-primary" : "bg-slate-800 border-slate-700 text-slate-300"}`}>I</button>
              <button type="button" onClick={() => editorRef.current?.setTextProp({ underline: !selection.underline })} className={`w-8 h-8 rounded-lg text-xs underline font-bold border ${selection.underline ? "bg-primary text-white border-primary" : "bg-slate-800 border-slate-700 text-slate-300"}`}>U</button>
              <button type="button" onClick={() => editorRef.current?.setTextProp({ textAlign: "left" })} className={`w-8 h-8 rounded-lg border flex items-center justify-center ${selection.align === "left" ? "bg-primary text-white border-primary" : "bg-slate-800 border-slate-700 text-slate-300"}`}><AlignLeft className="w-3.5 h-3.5" /></button>
              <button type="button" onClick={() => editorRef.current?.setTextProp({ textAlign: "center" })} className={`w-8 h-8 rounded-lg border flex items-center justify-center ${selection.align === "center" ? "bg-primary text-white border-primary" : "bg-slate-800 border-slate-700 text-slate-300"}`}><AlignCenter className="w-3.5 h-3.5" /></button>
              <button type="button" onClick={() => editorRef.current?.setTextProp({ textAlign: "right" })} className={`w-8 h-8 rounded-lg border flex items-center justify-center ${selection.align === "right" ? "bg-primary text-white border-primary" : "bg-slate-800 border-slate-700 text-slate-300"}`}><AlignRight className="w-3.5 h-3.5" /></button>
              <div className="w-px h-6 bg-slate-700 mx-1" />
            </>
          ) : (
            <span className="hidden xl:inline text-[11px] text-slate-400 whitespace-nowrap">Select any element to customize font, color, or layering.</span>
          )}
          {selection && (
            <>
              <button type="button" onClick={() => editorRef.current?.reorder("front")} title="Bring to front" className="w-8 h-8 rounded-lg border border-slate-700 bg-slate-800 text-slate-300 hover:text-accent flex items-center justify-center"><ArrowUp className="w-3.5 h-3.5" /></button>
              <button type="button" onClick={() => editorRef.current?.reorder("back")} title="Send to back" className="w-8 h-8 rounded-lg border border-slate-700 bg-slate-800 text-slate-300 hover:text-accent flex items-center justify-center"><ArrowDown className="w-3.5 h-3.5" /></button>
              <button type="button" onClick={() => { editorRef.current?.deleteSelected(); setSelection(null); }} title="Delete" className="w-8 h-8 rounded-lg border border-rose-900/60 bg-slate-800 text-rose-400 hover:bg-rose-900/20 flex items-center justify-center"><Trash2 className="w-3.5 h-3.5" /></button>
            </>
          )}

          <div className="flex-1" />
          {(configSaveError || exportError) && <p className="text-[11px] text-rose-400 whitespace-nowrap">{configSaveError || exportError}</p>}
          <button
            type="button"
            onClick={() => void handleSaveTemplate()}
            disabled={!canManage || isSavingConfig}
            className={`text-xs px-4 py-2 rounded-xl font-bold flex items-center justify-center gap-1.5 border transition-colors disabled:opacity-50 whitespace-nowrap ${
              configSaved ? "border-emerald-500/40 text-emerald-400 bg-emerald-500/10" : "border-slate-700 text-slate-200 hover:border-primary"
            }`}
          >
            {configSaved ? <><Check className="w-3.5 h-3.5" /> Saved</> : isSavingConfig ? "Saving…" : <><Save className="w-3.5 h-3.5" /> Save Template</>}
          </button>
          <div className="flex rounded-lg border border-slate-700 overflow-hidden">
            {(["png", "jpeg", "pdf"] as const).map((fmt) => (
              <button key={fmt} type="button" onClick={() => setExportFormat(fmt)} className={`whitespace-nowrap px-2.5 py-2 text-[10px] font-black uppercase ${exportFormat === fmt ? "bg-primary text-white" : "bg-slate-800 text-slate-400 hover:bg-slate-700"}`}>
                {fmt}
              </button>
            ))}
          </div>
          <button type="button" onClick={handleExport} disabled={isExporting} className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#5B45D6] to-[#9B42D8] px-5 py-2 text-xs font-extrabold text-white disabled:opacity-50 whitespace-nowrap">
            <Download className="w-4 h-4" />
            {isExporting ? "Exporting…" : `Export ${exportFormat.toUpperCase()}`}
          </button>
        </div>

        <div className="hub-studio flex">
          {/* Icon rail */}
          <div className="w-[76px] shrink-0 border-r border-slate-800 flex flex-col items-center gap-1 py-3 bg-slate-900/70 overflow-y-auto">
            <RailButton label="Text" onClick={() => editorRef.current?.addText()}>
              <Type className="w-5 h-5" />
            </RailButton>
            <label className="w-14 h-14 rounded-xl flex flex-col items-center justify-center gap-1 text-slate-400 hover:bg-slate-800/70 hover:text-slate-100 transition-colors cursor-pointer">
              <ImageIcon className="w-5 h-5" />
              <span className="text-[9px] font-bold">Image</span>
              <input type="file" accept="image/*" className="hidden" title={imageSpecHint(IMAGE_SPECS.generic)} onChange={(e) => { const f = e.target.files?.[0]; if (f) editorRef.current?.addImage(f); e.target.value = ""; }} />
            </label>
            <RailButton label="Laurels" active={openPanel === "laurels"} onClick={() => setOpenPanel(openPanel === "laurels" ? null : "laurels")}>
              <Award className="w-5 h-5" />
            </RailButton>
            <RailButton label="Seals" active={openPanel === "seals"} onClick={() => setOpenPanel(openPanel === "seals" ? null : "seals")}>
              <ShieldCheck className="w-5 h-5" />
            </RailButton>
            <RailButton label="Presets" active={openPanel === "presets"} onClick={() => setOpenPanel(openPanel === "presets" ? null : "presets")}>
              <LayoutTemplate className="w-5 h-5" />
            </RailButton>
            <RailButton label="Backdrop" active={openPanel === "background"} onClick={() => setOpenPanel(openPanel === "background" ? null : "background")}>
              <Layers className="w-5 h-5" />
            </RailButton>
            <RailButton label="Format" active={openPanel === "format"} onClick={() => setOpenPanel(openPanel === "format" ? null : "format")}>
              <Maximize2 className="w-5 h-5" />
            </RailButton>
            <RailButton label="Frame" active={openPanel === "frame"} onClick={() => setOpenPanel(openPanel === "frame" ? null : "frame")}>
              <Frame className="w-5 h-5" />
            </RailButton>
            {showSubmissionButtons && (
              <RailButton label="Submit" active={openPanel === "submission"} onClick={() => setOpenPanel(openPanel === "submission" ? null : "submission")}>
                <UploadCloud className="w-5 h-5" />
              </RailButton>
            )}
            {showTicketButtons && (
              <RailButton label="Ticket" active={openPanel === "ticket"} onClick={() => setOpenPanel(openPanel === "ticket" ? null : "ticket")}>
                <Ticket className="w-5 h-5" />
              </RailButton>
            )}
            {showBrandKit && (
              <RailButton label="Brand Kit" active={openPanel === "brandkit"} onClick={() => setOpenPanel(openPanel === "brandkit" ? null : "brandkit")}>
                <Palette className="w-5 h-5" />
              </RailButton>
            )}
          </div>

          {/* Flyout */}
          {openPanel && (
            <div className="w-64 shrink-0 border-r border-slate-800 p-4 bg-slate-900/50 overflow-y-auto max-h-[68vh]">
              {openPanel === "laurels" && (
                <div className="space-y-3">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Festival Laurels ({LAUREL_DESIGNS.length})</p>
                  <p className="text-[10px] text-slate-500">Click any laurel to drop it onto your poster or ad.</p>
                  <AssetInsertGrid lightBg assets={LAUREL_DESIGNS.map((d) => ({ key: d.id, name: d.label, src: `/laurel-designs/${d.id}.svg` }))} onInsert={insertAsset} />
                </div>
              )}
              {openPanel === "seals" && (
                <div className="space-y-3">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Official Seals &amp; Badges</p>
                  <p className="text-[10px] text-slate-500">Drop metallic winner seals, jury crests, and ribbons.</p>
                  <AssetInsertGrid assets={[...OFFICIAL_SEALS]} onInsert={insertAsset} />
                </div>
              )}
              {openPanel === "presets" && (
                <div className="space-y-2">
                  <p className="text-[10px] text-slate-400 mb-2">Load a pre-styled layout at the current canvas size.</p>
                  {POSTER_DESIGN_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => applyPreset(p.id)}
                      className={`w-full flex items-center gap-2.5 rounded-xl border p-2 text-left transition-all ${
                        selectedPresetId === p.id ? "border-primary bg-primary/15 text-accent" : "border-slate-700 text-slate-300 hover:bg-slate-800/70"
                      }`}
                    >
                      <span className="h-7 w-7 shrink-0 rounded-lg border border-white/15" style={{ background: p.swatch }} />
                      <span className="min-w-0">
                        <span className="block truncate text-[11px] font-bold">{p.label}</span>
                        <span className="block text-[9px] opacity-70">{p.badge}</span>
                      </span>
                    </button>
                  ))}
                </div>
              )}
              {openPanel === "background" && <CanvasBackgroundControls background={background} onChange={handleBackgroundChange} />}
              {openPanel === "format" && (
                <div className="space-y-2">
                  <p className="text-[10px] text-slate-400 mb-2">Switch canvas aspect ratio or set custom dimensions.</p>
                  {templates.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => switchTemplate(t.id)}
                      className={`w-full py-2 px-3 text-[11px] font-bold rounded-xl border text-left transition-all flex items-center justify-between ${
                        selectedTemplate === t.id ? "bg-primary/15 text-accent border-primary/45" : "border-slate-700 text-slate-300 hover:bg-slate-800/60"
                      }`}
                    >
                      <span>{t.label}</span>
                      <span className="font-mono text-[9px] opacity-70">{t.w}×{t.h}</span>
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => switchTemplate(CUSTOM_ID, { w: customWidth, h: customHeight })}
                    className={`w-full py-2 px-3 text-[11px] font-bold rounded-xl border text-left transition-all ${
                      selectedTemplate === CUSTOM_ID ? "bg-primary/15 text-accent border-primary/45" : "border-slate-700 text-slate-300 hover:bg-slate-800/60"
                    }`}
                  >
                    Custom Width / Height
                  </button>
                  {selectedTemplate === CUSTOM_ID && (
                    <div className="flex items-center gap-1.5 pt-1">
                      <input type="number" min={100} max={4000} value={customWidth} onChange={(e) => setCustomWidth(Math.max(100, Math.min(4000, Number(e.target.value) || customWidth)))} className="w-16 px-2 py-1.5 rounded-lg text-[11px] bg-slate-800 border border-slate-700 text-slate-200" />
                      <span className="text-slate-500 text-[11px]">×</span>
                      <input type="number" min={100} max={4000} value={customHeight} onChange={(e) => setCustomHeight(Math.max(100, Math.min(4000, Number(e.target.value) || customHeight)))} className="w-16 px-2 py-1.5 rounded-lg text-[11px] bg-slate-800 border border-slate-700 text-slate-200" />
                      <button type="button" onClick={() => switchTemplate(CUSTOM_ID, { w: customWidth, h: customHeight })} className="flex-1 py-1.5 rounded-lg text-[10px] font-bold bg-primary text-white">Apply</button>
                    </div>
                  )}
                </div>
              )}
              {openPanel === "frame" && (
                <div className="space-y-4">
                  <p className="text-[10px] text-slate-400">Adds a border around the exported graphic.</p>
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
              {openPanel === "submission" && (
                <div className="space-y-3">
                  <p className="text-[10px] text-slate-400">Click a button to drop it onto the canvas.</p>
                  <AssetInsertGrid assets={SUBMISSION_BUTTON_FILES.map((f) => ({ key: f, name: niceName(f), src: assetPath("Submission Buttons", f) }))} onInsert={insertAsset} />
                </div>
              )}
              {openPanel === "ticket" && (
                <div className="space-y-3">
                  <p className="text-[10px] text-slate-400">Click a button to drop it onto the canvas.</p>
                  <AssetInsertGrid assets={TICKET_BUTTON_FILES.map((f) => ({ key: f, name: niceName(f), src: assetPath("Ticket Buttons", f) }))} onInsert={insertAsset} />
                </div>
              )}
              {openPanel === "brandkit" && (
                <div className="space-y-3">
                  <p className="text-[10px] text-slate-400">Official logos, icons, and member badges.</p>
                  <AssetInsertGrid assets={brandKitAssets} onInsert={insertAsset} />
                </div>
              )}
            </div>
          )}

          {/* Canvas area */}
          <div className="hub-artboard flex-1 flex items-center justify-center p-6 sm:p-10 bg-slate-200 dark:bg-slate-950 min-h-[64vh] overflow-auto">
            {initialScene && (
              <CanvasEditor
                key={mountKey}
                initialScene={initialScene}
                displayWidth={displaySize.width}
                displayHeight={displaySize.height}
                onReady={handleReady}
                onSelectionChange={setSelection}
                onHistoryChange={setHistory}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
