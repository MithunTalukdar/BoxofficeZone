"use client";

import { panelJson, usePanelRequest } from "@/hooks/usePanelRequest";
import { useEffect, useState } from "react";
import {
  Award,
  Check,
  Download,
  FileCode2,
  Image as ImageIcon,
  Mail,
  Palette,
  Save,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import { IMAGE_SPECS, checkImageFile } from "@/lib/image-upload";
import ImageSpecHint from "@/components/ImageSpecHint";
import { CREATIVE_FONT_OPTIONS } from "@/lib/fonts/creative-fonts";
import { TypographyRow, type TextStyle } from "./shared/TypographyRow";
import { normalizeSelectionStatusLabel } from "@/lib/submission-status";
import { LAUREL_DESIGNS, LAUREL_FINISHES, type LaurelDesignMeta } from "@/lib/creative/design-library";

interface QualifyingSubmission {
  id: string;
  projectTitle: string;
  creatorName: string;
  creatorEmail?: string;
  status: string;
  alreadySent: boolean;
}

type LaurelTagFilter = "All" | LaurelDesignMeta["tag"];
type StageMode = "finish" | "checker" | "dark" | "light";

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export default function OrgLaurelCreatorPanel({ canManage = true }: { canManage?: boolean }) {
  const [laurelType, setLaurelType] = useState<
    "Official Selection" | "Selected" | "Award/Prize Winner" | "Winner" | "Nominee" | "Finalist" | "Semi-Finalist" | "Quarter-Finalist" | "Honourable Mention"
  >("Official Selection");
  const [festivalYear, setFestivalYear] = useState("2026");
  const [festivalName, setFestivalName] = useState("Berlin Indie Film Festival");
  const [laurelColor, setLaurelColor] = useState<string>(LAUREL_FINISHES[2].color); // Imperial Gold default for wow factor!
  const [laurelBg, setLaurelBg] = useState<string>(LAUREL_FINISHES[2].bg);
  const [isBlackOnWhite, setIsBlackOnWhite] = useState(false);
  const [stageMode, setStageMode] = useState<StageMode>("finish");
  const [tagFilter, setTagFilter] = useState<LaurelTagFilter>("All");
  const [customCategory, setCustomCategory] = useState("Best Sci-Fi Short");
  const [showCategory, setShowCategory] = useState(true);
  const [laurelDesign, setLaurelDesign] = useState<string>("8");
  const [designMarkup, setDesignMarkup] = useState("");

  const [titleStyle, setTitleStyle] = useState<TextStyle>({ font: CREATIVE_FONT_OPTIONS[3].value, size: 15, bold: true });
  const [typeStyle, setTypeStyle] = useState<TextStyle>({ font: CREATIVE_FONT_OPTIONS[3].value, size: 21, bold: true });
  const [categoryStyle, setCategoryStyle] = useState<TextStyle>({ font: CREATIVE_FONT_OPTIONS[1].value, size: 12, bold: true });
  const [yearStyle, setYearStyle] = useState<TextStyle>({ font: CREATIVE_FONT_OPTIONS[7].value, size: 18, bold: true });

  const laurelStyleBlock = (prefix: string) => `
    .${prefix}-title { font-family: ${titleStyle.font}; font-size: ${titleStyle.size}px; fill: ${laurelColor}; font-weight: ${titleStyle.bold !== false ? "bold" : "normal"}; font-style: ${titleStyle.italic ? "italic" : "normal"}; text-anchor: middle; text-transform: uppercase; letter-spacing: 1.2px; }
    .${prefix}-type { font-family: ${typeStyle.font}; font-size: ${typeStyle.size}px; fill: ${laurelColor}; font-weight: ${typeStyle.bold !== false ? "900" : "normal"}; font-style: ${typeStyle.italic ? "italic" : "normal"}; text-anchor: middle; text-transform: uppercase; letter-spacing: 1.8px; }
    .${prefix}-category { font-family: ${categoryStyle.font}; font-size: ${categoryStyle.size}px; fill: ${laurelColor}; font-weight: ${categoryStyle.bold !== false ? "600" : "normal"}; font-style: ${categoryStyle.italic ? "italic" : "normal"}; text-anchor: middle; text-transform: uppercase; letter-spacing: 0.9px; }
    .${prefix}-year { font-family: ${yearStyle.font}; font-size: ${yearStyle.size}px; fill: ${laurelColor}; font-weight: ${yearStyle.bold !== false ? "bold" : "normal"}; font-style: ${yearStyle.italic ? "italic" : "normal"}; text-anchor: middle; letter-spacing: 2.4px; }
  `;

  useEffect(() => {
    let cancelled = false;
    fetch(`/laurel-designs/${laurelDesign}.svg`)
      .then((res) => res.text())
      .then((svgText) => {
        if (cancelled) return;
        const match = svgText.match(/<svg[^>]*>([\s\S]*)<\/svg>/);
        setDesignMarkup(match ? match[1] : "");
      })
      .catch(() => {
        if (!cancelled) setDesignMarkup("");
      });
    return () => {
      cancelled = true;
    };
  }, [laurelDesign]);

  // Restore previously saved template if present
  useEffect(() => {
    fetch("/api/v1/organizer/laurels/config")
      .then((r) => r.json())
      .then((json) => {
        const saved = json?.data;
        if (!saved) return;
        if (saved.laurelType) setLaurelType(saved.laurelType);
        if (saved.festivalYear) setFestivalYear(saved.festivalYear);
        if (saved.festivalName) setFestivalName(saved.festivalName);
        if (typeof saved.isBlackOnWhite === "boolean") setIsBlackOnWhite(saved.isBlackOnWhite);
        if (typeof saved.customColor === "string") setLaurelColor(saved.customColor);
        else if (typeof saved.isBlackOnWhite === "boolean") setLaurelColor(saved.isBlackOnWhite ? "#0B0D14" : "#FFFFFF");
        if (typeof saved.customBg === "string") setLaurelBg(saved.customBg);
        else if (typeof saved.isBlackOnWhite === "boolean") setLaurelBg(saved.isBlackOnWhite ? "#FFFFFF" : "#090A12");
        if (typeof saved.customCategory === "string") setCustomCategory(saved.customCategory);
        if (typeof saved.showCategory === "boolean") setShowCategory(saved.showCategory);
        if (saved.laurelDesign) setLaurelDesign(String(saved.laurelDesign));
        if (saved.titleStyle) setTitleStyle(saved.titleStyle);
        if (saved.typeStyle) setTypeStyle(saved.typeStyle);
        if (saved.categoryStyle) setCategoryStyle(saved.categoryStyle);
        if (saved.yearStyle) setYearStyle(saved.yearStyle);
      })
      .catch(() => {});
  }, []);

  const applyFinish = (finish: (typeof LAUREL_FINISHES)[number]) => {
    setLaurelColor(finish.color);
    setLaurelBg(finish.bg);
    setIsBlackOnWhite(finish.isBlackOnWhite);
    setStageMode("finish");
  };

  const [isSavingConfig, setIsSavingConfig] = useState(false);
  const [configSaved, setConfigSaved] = useState(false);
  const [configSaveError, setConfigSaveError] = useState("");
  const handleSaveTemplate = async () => {
    if (!canManage) return;
    setIsSavingConfig(true);
    setConfigSaveError("");
    try {
      const res = await fetch("/api/v1/organizer/laurels/config", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          laurelType,
          festivalYear,
          festivalName,
          isBlackOnWhite,
          customColor: laurelColor,
          customBg: laurelBg,
          customCategory,
          showCategory,
          laurelDesign,
          titleStyle,
          typeStyle,
          categoryStyle,
          yearStyle,
        }),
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

  // Re-color both fills AND strokes cleanly so our new geometric vector laurels adapt to gold/violet/silver/white!
  const wreathMarkup = designMarkup
    .replace(/fill="#[0-9a-fA-F]{3,8}"/g, 'fill="currentColor"')
    .replace(/stroke="#[0-9a-fA-F]{3,8}"/g, 'stroke="currentColor"');

  // Custom upload
  const [customLaurelFile, setCustomLaurelFile] = useState<File | null>(null);
  const [customLaurelPreview, setCustomLaurelPreview] = useState<string | null>(null);

  const buildLaurelSvg = () => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 595 395" width="595" height="395">
      <style>${laurelStyleBlock("dl")}</style>
      <g style="color: ${laurelColor}">${wreathMarkup}</g>
      <text x="297.5" y="150" class="dl-title">${escapeXml(festivalName || "YOUR FESTIVAL NAME")}</text>
      <text x="297.5" y="196" class="dl-type">${escapeXml(normalizeSelectionStatusLabel(laurelType))}</text>
      ${showCategory ? `<text x="297.5" y="230" class="dl-category">${escapeXml(customCategory || "CATEGORY NAME")}</text>` : ""}
      <text x="297.5" y="280" class="dl-year">${escapeXml(festivalYear || "2026")}</text>
    </svg>`;

  const svgToDataUrl = (svg: string) =>
    `data:image/svg+xml;base64,${typeof window !== "undefined" ? window.btoa(unescape(encodeURIComponent(svg))) : ""}`;

  const svgToTransparentPngDataUrl = (svg: string, scale = 3): Promise<string> =>
    new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = 595 * scale;
        canvas.height = 395 * scale;
        const ctx = canvas.getContext("2d");
        if (!ctx) return reject(new Error("Canvas not supported"));
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/png"));
      };
      img.onerror = reject;
      img.src = svgToDataUrl(svg);
    });

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    const sizeError = file && checkImageFile(file, IMAGE_SPECS.transparent);
    if (sizeError) {
      setConfigSaveError(sizeError);
      return;
    }
    if (file) {
      setConfigSaveError("");
      setCustomLaurelFile(file);
      setCustomLaurelPreview(URL.createObjectURL(file));
    }
  };

  const handleDownloadPng = async () => {
    const pngDataUrl = await svgToTransparentPngDataUrl(buildLaurelSvg(), 3);
    const a = document.createElement("a");
    a.href = pngDataUrl;
    a.download = `${festivalName.replace(/\s+/g, "_")}_Laurel_${laurelType.replace(/\s+/g, "_")}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleDownloadSvg = () => {
    const blob = new Blob([buildLaurelSvg()], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${festivalName.replace(/\s+/g, "_")}_Laurel_${laurelType.replace(/\s+/g, "_")}.svg`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Distribution
  const [submissions, setSubmissions] = useState<QualifyingSubmission[]>([]);
  const { loading: submissionsLoading, reload: loadSubmissions } = usePanelRequest(
    "mount",
    async (signal) => {
      const json = await panelJson("/api/v1/organizer/laurels", signal);
      if (signal.aborted) return;
      setSubmissions(json.data ?? []);
    },
    () => setSubmissions([]),
  );

  const [selectedProjectIds, setSelectedProjectIds] = useState<string[]>([]);
  const [emailSubject, setEmailSubject] = useState("Congratulations! Download your Official Festival Laurels");
  const [emailBody, setEmailBody] = useState(
    "Hi,\n\nWe are pleased to provide the official laurels for your project. You can download them directly from your BoxOfficeZone dashboard, or use the attachment on this email.\n\nBest regards,\nFestival Team",
  );
  const [showSendModal, setShowSendModal] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [sendError, setSendError] = useState("");
  const [sendSuccess, setSendSuccess] = useState(false);

  const handleSendLaurels = async () => {
    if (!canManage || selectedProjectIds.length === 0) return;
    setIsSending(true);
    setSendError("");
    try {
      const laurelImage = await svgToTransparentPngDataUrl(buildLaurelSvg(), 2);
      const res = await fetch("/api/v1/organizer/laurels", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          submissionIds: selectedProjectIds,
          laurelImage,
          laurelFilename: `${festivalName.replace(/\s+/g, "_")}_Laurel.png`,
          subject: emailSubject,
          body: emailBody,
        }),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        setSendError(json?.error?.message || "Failed to send laurels. Please try again.");
        return;
      }
      setShowSendModal(false);
      setSendSuccess(true);
      setSelectedProjectIds([]);
      loadSubmissions();
      setTimeout(() => setSendSuccess(false), 3000);
    } finally {
      setIsSending(false);
    }
  };

  const visibleDesigns = tagFilter === "All" ? LAUREL_DESIGNS : LAUREL_DESIGNS.filter((d) => d.tag === tagFilter);
  const activeDesignMeta = LAUREL_DESIGNS.find((d) => d.id === laurelDesign);
  const inp = "w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all";
  const stageStyle =
    stageMode === "checker"
      ? {
          backgroundImage:
            "linear-gradient(45deg, rgba(148,163,184,.28) 25%, transparent 25%), linear-gradient(-45deg, rgba(148,163,184,.28) 25%, transparent 25%), linear-gradient(45deg, transparent 75%, rgba(148,163,184,.28) 75%), linear-gradient(-45deg, transparent 75%, rgba(148,163,184,.28) 75%)",
          backgroundSize: "18px 18px",
          backgroundPosition: "0 0, 0 9px, 9px -9px, -9px 0",
          backgroundColor: "#0f172a",
        }
      : stageMode === "dark"
        ? { backgroundColor: "#090A12" }
        : stageMode === "light"
          ? { backgroundColor: "#FFFFFF" }
          : { backgroundColor: laurelBg };

  return (
    <div className="space-y-6">
      <div className="glass rounded-2xl p-4 sm:p-6 space-y-6">
        {/* Futuristic Studio Header */}
        <div className="flex flex-wrap md:flex-nowrap items-start justify-between gap-4 border-b border-slate-200/70 dark:border-white/10 pb-5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="font-serif text-2xl font-bold text-slate-900 dark:text-white">Laurel Studio</h2>
              <span className="inline-flex items-center gap-1 rounded-full border border-violet-500/35 bg-violet-500/12 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-violet-700 dark:text-violet-300">
                <Sparkles className="h-3 w-3" /> {LAUREL_DESIGNS.length} Designs · {LAUREL_FINISHES.length} Finishes
              </span>
            </div>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Design metallic, classic, modern, and 35mm cinema laurels with live transparent preview, SVG/PNG exports, and one-click distribution.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleSaveTemplate}
              disabled={!canManage || isSavingConfig}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-bold transition-all disabled:opacity-50 ${
                configSaved
                  ? "border-emerald-500/40 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300"
                  : "border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-primary"
              }`}
            >
              {configSaved ? <><Check className="h-3.5 w-3.5" /> Saved</> : isSavingConfig ? "Saving…" : <><Save className="h-3.5 w-3.5" /> Save Template</>}
            </button>
          </div>
        </div>

        {!canManage && (
          <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs font-semibold text-amber-800 dark:text-amber-300">
            Read-only access — only members with Creative manage permission can save templates or send laurels.
          </p>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Studio Controls */}
          <div className="lg:col-span-5 space-y-5">
            {/* Award & Text */}
            <div className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-slate-50/60 dark:bg-slate-900/35 p-4 space-y-3.5">
              <p className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-accent">
                <Award className="h-3.5 w-3.5" /> Text &amp; Award Details
              </p>
              <div>
                <label htmlFor="lc-type" className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1.5">Laurel Type</label>
                <select id="lc-type" value={laurelType} onChange={(e) => setLaurelType(e.target.value as typeof laurelType)} className={inp}>
                  <option value="Official Selection">Official Selection</option>
                  <option value="Selected">Selected</option>
                  <option value="Award/Prize Winner">Award/Prize Winner</option>
                  <option value="Winner">Winner</option>
                  <option value="Nominee">Nominee</option>
                  <option value="Finalist">Finalist</option>
                  <option value="Semi-Finalist">Semi-Finalist</option>
                  <option value="Quarter-Finalist">Quarter-Finalist</option>
                  <option value="Honourable Mention">Honorable Mention</option>
                </select>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label htmlFor="lc-name" className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1.5">Festival Name</label>
                  <input id="lc-name" type="text" value={festivalName} onChange={(e) => setFestivalName(e.target.value)} placeholder="Festival Name" className={inp} />
                </div>
                <div>
                  <label htmlFor="lc-year" className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1.5">Year</label>
                  <input id="lc-year" type="text" value={festivalYear} onChange={(e) => setFestivalYear(e.target.value)} placeholder="2026" className={inp} />
                </div>
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="lc-category" className="text-[11px] font-bold text-slate-600 dark:text-slate-300">Award / Category Text</label>
                  <input type="checkbox" checked={showCategory} onChange={(e) => setShowCategory(e.target.checked)} aria-label="Show award or category text" className="rounded border-slate-300 dark:border-slate-700 text-accent focus:ring-primary" />
                </div>
                {showCategory && (
                  <input id="lc-category" type="text" value={customCategory} onChange={(e) => setCustomCategory(e.target.value)} placeholder="e.g. Best Sci-Fi Short" className={inp} />
                )}
              </div>
            </div>

            {/* Laurel Design Gallery (14 designs + category filter) */}
            <div className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-slate-50/60 dark:bg-slate-900/35 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[11px] font-black uppercase tracking-wider text-accent">Wreath Design</p>
                <div className="flex flex-wrap gap-1">
                  {(["All", "Gala", "Modern", "Cinema", "Classic"] as const).map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => setTagFilter(tag)}
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold transition-colors ${
                        tagFilter === tag
                          ? "bg-primary text-white"
                          : "bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-primary/15"
                      }`}
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                {visibleDesigns.map((d) => {
                  const active = laurelDesign === d.id;
                  return (
                    <button
                      key={d.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setLaurelDesign(d.id)}
                      className={`group rounded-xl border p-1.5 text-center transition-all ${
                        active
                          ? "border-primary bg-primary/12 ring-1 ring-primary/40 shadow-sm"
                          : "border-slate-200 dark:border-slate-700/80 hover:border-primary/50 bg-white/70 dark:bg-slate-950/60"
                      }`}
                    >
                      <div className="aspect-[595/395] w-full rounded-lg p-1 flex items-center justify-center overflow-hidden border border-black/10" style={{ backgroundColor: "#ffffff" }}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={`/laurel-designs/${d.id}.svg`} alt={d.label} className="max-w-full max-h-full object-contain" />
                      </div>
                      <span className={`mt-1 block truncate text-[9.5px] font-bold ${active ? "text-accent" : "text-slate-600 dark:text-slate-400"}`}>
                        {d.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Metallic & Color Finishes */}
            <div className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-slate-50/60 dark:bg-slate-900/35 p-4 space-y-3">
              <p className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-accent">
                <Palette className="h-3.5 w-3.5" /> Color &amp; Metallic Finish
              </p>
              <div className="grid grid-cols-3 gap-2">
                {LAUREL_FINISHES.map((f) => {
                  const active = laurelColor.toLowerCase() === f.color.toLowerCase() && laurelBg.toLowerCase() === f.bg.toLowerCase();
                  return (
                    <button
                      key={f.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => applyFinish(f)}
                      className={`rounded-xl border px-2 py-2 text-left transition-all ${
                        active ? "border-primary bg-primary/12 ring-1 ring-primary/35" : "border-slate-200 dark:border-slate-700 hover:border-primary/50"
                      }`}
                    >
                      <span
                        className="mb-1.5 block h-5 w-full rounded-md border border-black/10"
                        style={{ background: f.swatchGradient ?? f.bg }}
                      />
                      <span className="block truncate text-[10px] font-bold text-slate-700 dark:text-slate-200">{f.label}</span>
                    </button>
                  );
                })}
              </div>
              <div className="grid grid-cols-2 gap-3 pt-1">
                <label className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/70 dark:bg-slate-900/60 px-3 py-2 text-[11px] font-bold">
                  <span>Ink / Wreath</span>
                  <input type="color" value={laurelColor} onChange={(e) => setLaurelColor(e.target.value)} className="h-6 w-8 cursor-pointer rounded border-0 bg-transparent" />
                </label>
                <label className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white/70 dark:bg-slate-900/60 px-3 py-2 text-[11px] font-bold">
                  <span>Backdrop</span>
                  <input type="color" value={laurelBg} onChange={(e) => { setLaurelBg(e.target.value); setStageMode("finish"); }} className="h-6 w-8 cursor-pointer rounded border-0 bg-transparent" />
                </label>
              </div>
            </div>

            {/* Typography */}
            <div className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-slate-50/60 dark:bg-slate-900/35 p-4 space-y-2.5">
              <p className="text-[11px] font-black uppercase tracking-wider text-accent">Typography</p>
              <TypographyRow label="Festival Name" value={titleStyle} onChange={setTitleStyle} />
              <TypographyRow label="Laurel Type" value={typeStyle} onChange={setTypeStyle} />
              {showCategory && <TypographyRow label="Category" value={categoryStyle} onChange={setCategoryStyle} />}
              <TypographyRow label="Year" value={yearStyle} onChange={setYearStyle} />
            </div>

            {/* Custom Laurel Upload */}
            <div className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-slate-50/60 dark:bg-slate-900/35 p-4 space-y-2.5">
              <p className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-accent">
                <Upload className="h-3.5 w-3.5" /> Upload Custom Laurel
              </p>
              <div className="relative rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-4 text-center hover:border-primary/60 transition-colors">
                <input type="file" accept="image/*" onChange={handleFileUpload} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" />
                <ImageIcon className="mx-auto mb-1.5 h-5 w-5 text-slate-400" />
                <p className="text-[11px] font-bold text-slate-700 dark:text-slate-200">Drop or click to upload PNG / SVG</p>
                <ImageSpecHint spec={IMAGE_SPECS.transparent} className="mt-0.5 text-[10px] text-slate-400" />
              </div>
              {customLaurelPreview && (
                <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-3 py-2">
                  <span className="truncate text-xs text-slate-700 dark:text-slate-300">{customLaurelFile?.name}</span>
                  <button type="button" onClick={() => { setCustomLaurelFile(null); setCustomLaurelPreview(null); }} className="inline-flex items-center gap-1 text-xs font-bold text-rose-500 hover:underline">
                    <X className="h-3.5 w-3.5" /> Remove
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Right Live Preview Stage */}
          <div className="lg:col-span-7 flex flex-col justify-between rounded-2xl border border-slate-200/80 dark:border-white/10 bg-gradient-to-br from-slate-100/90 via-white/80 to-violet-50/70 dark:from-[#0b0d18] dark:via-[#0f1122] dark:to-[#19102d] p-5 sm:p-6 min-h-[480px] lg:sticky lg:top-24 lg:self-start">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-200/70 dark:border-white/10">
              <div>
                <span className="text-[10px] font-black uppercase tracking-[0.2em] text-accent">Live Studio Preview</span>
                <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  {activeDesignMeta?.label ?? `Design ${laurelDesign}`} · Transparent export ready (1785 × 1185 px)
                </p>
              </div>
              <div className="inline-flex rounded-xl border border-slate-200 dark:border-white/10 bg-white/70 dark:bg-slate-900/70 p-0.5 text-[10px] font-bold">
                {([
                  ["finish", "Finish"],
                  ["checker", "Alpha"],
                  ["dark", "Dark"],
                  ["light", "White"],
                ] as const).map(([m, label]) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setStageMode(m)}
                    className={`rounded-lg px-2.5 py-1 transition-colors ${stageMode === m ? "bg-primary text-white" : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 flex items-center justify-center py-8">
              {customLaurelPreview ? (
                <div className="relative max-w-md w-full aspect-[595/395] rounded-2xl overflow-hidden shadow-2xl border border-white/15 flex items-center justify-center p-6" style={stageStyle}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={customLaurelPreview} className="max-w-full max-h-full object-contain" alt="Uploaded laurel preview" />
                </div>
              ) : (
                <div className="max-w-lg w-full aspect-[595/395] rounded-2xl overflow-hidden shadow-2xl border border-slate-300/60 dark:border-white/15 flex flex-col items-center justify-center p-5 text-center select-none transition-all duration-200" style={stageStyle}>
                  <svg className="w-full h-full" viewBox="0 0 595 395">
                    <style>{laurelStyleBlock("p")}</style>
                    <g style={{ color: laurelColor }} dangerouslySetInnerHTML={{ __html: wreathMarkup }} />
                    <text x="297.5" y="150" className="p-title">{festivalName || "YOUR FESTIVAL NAME"}</text>
                    <text x="297.5" y="196" className="p-type">{normalizeSelectionStatusLabel(laurelType)}</text>
                    {showCategory && <text x="297.5" y="230" className="p-category">{customCategory || "CATEGORY NAME"}</text>}
                    <text x="297.5" y="280" className="p-year">{festivalYear || "2026"}</text>
                  </svg>
                </div>
              )}
            </div>

            <div className="space-y-2.5 pt-4 border-t border-slate-200/70 dark:border-white/10">
              {configSaveError && <p role="alert" className="text-xs font-semibold text-rose-600 dark:text-rose-400">{configSaveError}</p>}
              <div className="flex flex-wrap items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={handleDownloadSvg}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-white/15 bg-white/70 dark:bg-slate-900/70 px-4 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-primary"
                >
                  <FileCode2 className="h-4 w-4" /> Vector SVG
                </button>
                <button
                  type="button"
                  onClick={() => void handleDownloadPng()}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#5B45D6] to-[#9B42D8] px-5 py-2.5 text-xs font-extrabold text-white shadow-lg shadow-violet-900/25 hover:brightness-110 transition"
                >
                  <Download className="h-4 w-4" /> Download Transparent PNG (3×)
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Distribution Section */}
      <div className="glass rounded-2xl p-4 sm:p-6">
        <h3 className="font-serif text-xl font-bold text-slate-900 dark:text-white mb-1">Distribute Laurels to Selected Projects</h3>
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-5">
          Send your customized laurel to nominees, official selections, finalists, and winners directly from your submissions.
        </p>

        {sendSuccess && (
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-2.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
            <Check className="h-4 w-4 shrink-0" />
            Laurels sent! Each creator was notified in their inbox and by email, and can download it from their dashboard.
          </div>
        )}

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300">Select Recipients</span>
            {submissions.length > 0 && (
              <button
                type="button"
                onClick={() => setSelectedProjectIds(selectedProjectIds.length === submissions.length ? [] : submissions.map((p) => p.id))}
                className="text-xs font-bold text-accent hover:underline"
              >
                {selectedProjectIds.length === submissions.length ? "Clear All" : "Select All"}
              </button>
            )}
          </div>

          {submissionsLoading ? (
            <div className="p-6 text-center text-xs text-slate-400">Loading eligible submissions…</div>
          ) : submissions.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center">
              <Award className="mx-auto mb-2 h-7 w-7 text-slate-400" />
              <p className="text-xs font-bold text-slate-600 dark:text-slate-300">No eligible submissions yet</p>
              <p className="mt-1 text-[11px] text-slate-400">Once you mark submissions as Nominee, Selected, Finalist, or Winner, they appear here.</p>
            </div>
          ) : (
            <div className="max-h-[340px] divide-y divide-slate-200/70 dark:divide-slate-800 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-800">
              {submissions.map((s) => {
                const isSelected = selectedProjectIds.includes(s.id);
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() =>
                      setSelectedProjectIds((prev) => (isSelected ? prev.filter((id) => id !== s.id) : [...prev, s.id]))
                    }
                    className={`w-full flex items-center justify-between gap-3 p-3.5 text-left transition-colors ${
                      isSelected ? "bg-primary/10" : "hover:bg-slate-50 dark:hover:bg-slate-900/40"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${isSelected ? "border-primary bg-primary text-white" : "border-slate-400/60"}`}>
                        {isSelected && <Check className="h-3 w-3" strokeWidth={3} />}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-slate-800 dark:text-white">{s.projectTitle}</p>
                        <p className="truncate text-[10px] text-slate-500 dark:text-slate-400">
                          {s.creatorName}{s.creatorEmail ? ` • ${s.creatorEmail}` : ""}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {s.alreadySent && (
                        <span className="rounded bg-slate-200/70 dark:bg-slate-800 px-1.5 py-0.5 text-[9px] font-black uppercase tracking-wide text-slate-500">Sent</span>
                      )}
                      <span className={`rounded-lg px-2 py-0.5 text-[10px] font-black ${
                        s.status === "Winner" || s.status === "Award/Prize Winner" ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" : "bg-primary/12 text-accent"
                      }`}>
                        {s.status}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <span className="text-xs text-slate-500 dark:text-slate-400">{selectedProjectIds.length} recipient(s) selected</span>
            <button
              type="button"
              onClick={() => canManage && setShowSendModal(true)}
              disabled={!canManage || selectedProjectIds.length === 0}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#5B45D6] to-[#9B42D8] px-6 py-2.5 text-xs font-extrabold text-white disabled:opacity-50"
            >
              <Mail className="h-4 w-4" /> Send Laurel
            </button>
          </div>
        </div>
      </div>

      {/* Send Modal */}
      {showSendModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="relative max-h-[90vh] w-full max-w-lg space-y-5 overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0d101c] p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-serif text-lg font-bold text-slate-900 dark:text-white">Send Laurel</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  To {selectedProjectIds.length} recipient{selectedProjectIds.length === 1 ? "" : "s"} — inbox, email, and Download Laurels panel.
                </p>
              </div>
              <button type="button" onClick={() => !isSending && setShowSendModal(false)} aria-label="Close modal" className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex aspect-[595/395] items-center justify-center overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 p-4" style={{ backgroundColor: laurelBg }}>
              <svg className="h-full w-full" viewBox="0 0 595 395">
                <style>{laurelStyleBlock("m")}</style>
                <g style={{ color: laurelColor }} dangerouslySetInnerHTML={{ __html: wreathMarkup }} />
                <text x="297.5" y="150" className="m-title">{festivalName || "YOUR FESTIVAL NAME"}</text>
                <text x="297.5" y="196" className="m-type">{normalizeSelectionStatusLabel(laurelType)}</text>
                {showCategory && <text x="297.5" y="230" className="m-category">{customCategory || "CATEGORY NAME"}</text>}
                <text x="297.5" y="280" className="m-year">{festivalYear || "2026"}</text>
              </svg>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5">Email Subject</label>
              <input type="text" value={emailSubject} onChange={(e) => setEmailSubject(e.target.value)} className={inp} />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1.5">Message Body</label>
              <textarea value={emailBody} onChange={(e) => setEmailBody(e.target.value)} rows={4} className={inp} />
            </div>
            {sendError && <p role="alert" className="text-xs font-semibold text-rose-500">{sendError}</p>}
            <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
              <button type="button" onClick={() => setShowSendModal(false)} disabled={isSending} className="btn-ghost px-4 py-2 text-xs">Cancel</button>
              <button type="button" onClick={() => void handleSendLaurels()} disabled={isSending} className="rounded-xl bg-gradient-to-r from-[#5B45D6] to-[#9B42D8] px-6 py-2.5 text-xs font-extrabold text-white disabled:opacity-50">
                {isSending ? "Sending…" : "Confirm & Send"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
