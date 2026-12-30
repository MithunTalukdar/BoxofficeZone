"use client";

import { CREATIVE_FONT_OPTIONS } from "@/lib/fonts/creative-fonts";
import { IMAGE_SPECS, checkImageFile } from "@/lib/image-upload";
import ImageSpecHint from "@/components/ImageSpecHint";

export interface TextStyle {
  font: string;
  size: number;
  bold?: boolean;
  italic?: boolean;
}

export function TypographyRow({ label, value, onChange }: { label: string; value: TextStyle; onChange: (v: TextStyle) => void }) {
  const bold = value.bold !== false;
  const italic = !!value.italic;
  return (
    <div className="flex items-center gap-2">
      <span className="w-24 shrink-0 text-[11px] font-bold text-slate-650 dark:text-slate-400">{label}</span>
      <select
        value={value.font}
        onChange={(e) => onChange({ ...value, font: e.target.value })}
        style={{ fontFamily: value.font }}
        className="flex-1 min-w-0 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1.5 text-[11px] text-slate-800 dark:text-white focus:outline-none focus:border-primary"
      >
        {CREATIVE_FONT_OPTIONS.map((f) => (
          <option key={f.label} value={f.value} style={{ fontFamily: f.value }}>
            {f.label}
          </option>
        ))}
      </select>
      <button
        type="button"
        onClick={() => onChange({ ...value, bold: !bold })}
        aria-pressed={bold}
        title="Bold"
        className={`w-7 h-7 shrink-0 rounded-lg border text-[12px] font-bold flex items-center justify-center transition-colors ${
          bold
            ? "bg-primary border-primary text-white"
            : "bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-650 dark:text-slate-300"
        }`}
      >
        B
      </button>
      <button
        type="button"
        onClick={() => onChange({ ...value, italic: !italic })}
        aria-pressed={italic}
        title="Italic"
        className={`w-7 h-7 shrink-0 rounded-lg border text-[12px] italic font-bold flex items-center justify-center transition-colors ${
          italic
            ? "bg-primary border-primary text-white"
            : "bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-650 dark:text-slate-300"
        }`}
      >
        I
      </button>
      <input
        type="number"
        min={6}
        max={96}
        value={value.size}
        onChange={(e) => {
          const next = Number(e.target.value);
          if (!Number.isNaN(next)) onChange({ ...value, size: Math.max(6, Math.min(96, next)) });
        }}
        className="w-14 shrink-0 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1.5 text-[11px] text-slate-800 dark:text-white focus:outline-none focus:border-primary"
      />
      <span className="w-4 shrink-0 text-[10px] text-slate-400">px</span>
    </div>
  );
}

// Shared "Upload Custom Background" control — file → data URL, with a
// preview swatch and remove action. Used by the Ad and Certificate
// creators; the Laurel Creator has its own upload flow (a full laurel
// replacement image rather than a canvas backdrop).
export function BackgroundUpload({ value, onChange }: { value: string | null; onChange: (dataUrl: string | null) => void }) {
  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const sizeError = checkImageFile(file, IMAGE_SPECS.background);
    if (sizeError) { alert(sizeError); return; }
    const reader = new FileReader();
    reader.onload = () => onChange(typeof reader.result === "string" ? reader.result : null);
    reader.readAsDataURL(file);
  };

  return (
    <div>
      <label className="block text-xs font-bold text-slate-650 dark:text-slate-400 mb-2">Custom Background Image</label>
      <div className="border border-dashed border-slate-200 dark:border-slate-750 rounded-xl p-4 text-center hover:border-slate-350 dark:hover:border-slate-650 transition-colors relative">
        <input type="file" accept="image/*" onChange={handleFile} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
        <svg className="w-6 h-6 mx-auto text-slate-400 mb-2" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
        <p className="text-[11px] font-bold text-slate-700 dark:text-slate-300">Click to upload a background photo</p>
        <p className="text-[10px] text-slate-400 mt-1">Replaces the preset background</p>
        <ImageSpecHint spec={IMAGE_SPECS.background} className="text-[10px] text-slate-400 mt-0.5" />
      </div>
      {value && (
        <div className="mt-3 flex items-center gap-3 p-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={value} alt="Custom background preview" className="w-10 h-10 rounded object-cover shrink-0" />
          <span className="text-xs text-slate-650 dark:text-slate-300 flex-1">Custom background applied</span>
          <button onClick={() => onChange(null)} type="button" className="text-xs font-bold text-red-500 hover:underline shrink-0">
            Remove
          </button>
        </div>
      )}
    </div>
  );
}
