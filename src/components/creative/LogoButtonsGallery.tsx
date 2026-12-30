"use client";

import { useEffect, useState } from "react";
import { Check, Code2, Copy, Download, Palette, Sparkles, Ticket, UploadCloud } from "lucide-react";
import { SUBMISSION_BUTTON_FILES, TICKET_BUTTON_FILES, assetPath, niceName, getBrandKitAssets } from "@/lib/brand-assets";

type Tab = "submission" | "ticket" | "brandkit";
type AssetFormat = "PNG" | "JPEG" | "JPG" | "WEBP";
type StageBg = "auto" | "dark" | "light" | "checker";

const ASSET_FORMATS: { id: AssetFormat; label: string }[] = [
  { id: "PNG", label: "PNG" },
  { id: "JPEG", label: "JPEG" },
  { id: "JPG", label: "JPG" },
  { id: "WEBP", label: "WebP" },
];

const SITE_ORIGIN = "https://boxofficezone.com";

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

async function downloadAssetAs(src: string, filenameBase: string, format: AssetFormat) {
  const res = await fetch(src);
  const blob = await res.blob();
  if (format === "PNG") {
    triggerBlobDownload(blob, `${filenameBase}.png`);
    return;
  }
  const bitmap = await createImageBitmap(blob);
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  if (format === "JPEG" || format === "JPG") {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.drawImage(bitmap, 0, 0);
  const mime = format === "WEBP" ? "image/webp" : "image/jpeg";
  const ext = format.toLowerCase();
  await new Promise<void>((resolve) => {
    canvas.toBlob((outBlob) => {
      if (outBlob) triggerBlobDownload(outBlob, `${filenameBase}.${ext}`);
      resolve();
    }, mime, 0.95);
  });
}

function Segmented<T extends string>({ options, value, onChange }: { options: { id: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="inline-flex flex-wrap rounded-lg bg-slate-100 dark:bg-slate-800/80 p-1 gap-0.5 w-full">
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          onClick={() => onChange(o.id)}
          className={`flex-1 px-2 py-1 rounded-md text-[10px] font-bold transition-all ${
            value === o.id ? "bg-white dark:bg-slate-950 text-accent shadow-sm" : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function CodeBox({ htmlCode, markdownCode }: { htmlCode: string; markdownCode: string }) {
  const [kind, setKind] = useState<"html" | "md">("html");
  const [copied, setCopied] = useState(false);
  const code = kind === "html" ? htmlCode : markdownCode;
  const copy = () => {
    void navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };
  return (
    <div className="relative rounded-xl bg-slate-950 border border-slate-800 overflow-hidden">
      <div className="flex items-center justify-between gap-2 px-3 py-1.5 border-b border-slate-800">
        <div className="inline-flex gap-1 text-[9px] font-black uppercase">
          <button type="button" onClick={() => setKind("html")} className={`rounded px-2 py-0.5 ${kind === "html" ? "bg-primary text-white" : "text-slate-400"}`}>HTML</button>
          <button type="button" onClick={() => setKind("md")} className={`rounded px-2 py-0.5 ${kind === "md" ? "bg-primary text-white" : "text-slate-400"}`}>Markdown</button>
        </div>
        <button
          type="button"
          onClick={copy}
          className={`flex items-center gap-1 text-[9.5px] font-bold px-2 py-1 rounded-md transition-all ${
            copied ? "bg-emerald-500/20 text-emerald-400" : "bg-slate-800 text-slate-300 hover:text-white"
          }`}
        >
          {copied ? <><Check className="w-3 h-3" /> Copied</> : <><Copy className="w-3 h-3" /> Copy</>}
        </button>
      </div>
      <pre className="text-[9.5px] text-emerald-400 font-mono px-3 py-2.5 overflow-x-auto whitespace-pre-wrap leading-relaxed">{code}</pre>
    </div>
  );
}

function stageBgStyle(mode: StageBg) {
  if (mode === "dark") return { backgroundColor: "#090A12" };
  if (mode === "light") return { backgroundColor: "#FFFFFF" };
  if (mode === "checker") {
    return {
      backgroundImage:
        "linear-gradient(45deg, rgba(148,163,184,.28) 25%, transparent 25%), linear-gradient(-45deg, rgba(148,163,184,.28) 25%, transparent 25%), linear-gradient(45deg, transparent 75%, rgba(148,163,184,.28) 75%), linear-gradient(-45deg, transparent 75%, rgba(148,163,184,.28) 75%)",
      backgroundSize: "14px 14px",
      backgroundPosition: "0 0, 0 7px, 7px -7px, -7px 0",
      backgroundColor: "#0f172a",
    };
  }
  return undefined;
}

function AssetCard({ src, name, linkUrl, stageBg }: { src: string; name: string; linkUrl: string; stageBg: StageBg }) {
  const [format, setFormat] = useState<AssetFormat>("PNG");
  const [downloading, setDownloading] = useState(false);
  const [done, setDone] = useState(false);
  const [showCode, setShowCode] = useState(false);

  const absoluteUrl = src.startsWith("/") ? `${SITE_ORIGIN}${src}` : src;
  const filenameBase = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
  const htmlCode = `<a href="${linkUrl}" target="_blank" rel="noopener">\n  <img src="${absoluteUrl}" alt="${name}" />\n</a>`;
  const markdownCode = `[![${name}](${absoluteUrl})](${linkUrl})`;

  const handleDownload = async () => {
    setDownloading(true);
    try {
      await downloadAssetAs(src, filenameBase, format);
      setDone(true);
      setTimeout(() => setDone(false), 1800);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white/80 dark:bg-slate-900/60 p-4 flex flex-col gap-3 hover:border-primary/45 transition-all shadow-sm">
      <div
        className="rounded-xl h-24 flex items-center justify-center overflow-hidden border border-slate-200/70 dark:border-white/10 bg-slate-50 dark:bg-slate-950/60 p-2"
        style={stageBgStyle(stageBg)}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={name} className="max-h-full max-w-full object-contain" />
      </div>

      <p className="text-xs font-extrabold text-slate-800 dark:text-slate-100 truncate" title={name}>{name}</p>

      <Segmented options={ASSET_FORMATS} value={format} onChange={setFormat} />

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => void handleDownload()}
          disabled={downloading}
          className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold transition-all disabled:opacity-60 ${
            done
              ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
              : "bg-gradient-to-r from-[#5B45D6] to-[#9B42D8] text-white hover:brightness-110"
          }`}
        >
          {done ? <><Check className="w-3.5 h-3.5" /> Saved</> : downloading ? "Preparing…" : <><Download className="w-3.5 h-3.5" /> {format}</>}
        </button>
        <button
          type="button"
          onClick={() => setShowCode((v) => !v)}
          title="Show embed code"
          className={`px-3 rounded-xl text-xs font-bold border transition-all inline-flex items-center justify-center ${
            showCode ? "bg-slate-800 text-white border-slate-700" : "border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-primary"
          }`}
        >
          <Code2 className="w-4 h-4" />
        </button>
      </div>

      {showCode && <CodeBox htmlCode={htmlCode} markdownCode={markdownCode} />}
    </div>
  );
}

function CategoryGallery({ assets, linkUrl, stageBg }: { assets: { key: string; name: string; src: string }[]; linkUrl: string; stageBg: StageBg }) {
  if (assets.length === 0) {
    return <p className="text-xs text-slate-400 py-8 text-center">No assets available for your current plan yet.</p>;
  }
  return (
    <div className="asset-cards grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
      {assets.map((a) => (
        <AssetCard key={a.key} src={a.src} name={a.name} linkUrl={linkUrl} stageBg={stageBg} />
      ))}
    </div>
  );
}

function BrandKitExtras() {
  const [copied, setCopied] = useState<string | null>(null);
  const copy = (text: string, key: string) => {
    void navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(null), 1800);
  };

  const colorPalette = [
    { name: "BOZ Blue", hex: "#0177cf", usage: "Primary brand color" },
    { name: "Royal Violet", hex: "#6341bd", usage: "Studio & CTA accent" },
    { name: "Deep Navy", hex: "#0d1f4a", usage: "Dark surfaces" },
    { name: "Midnight", hex: "#0f0a2b", usage: "Dark mode base" },
    { name: "Sky Glow", hex: "#38bdf8", usage: "Highlight / links" },
    { name: "Pure White", hex: "#ffffff", usage: "Text on dark surfaces" },
  ];

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200/80 dark:border-white/10 overflow-hidden bg-white/60 dark:bg-slate-900/40">
        <div className="px-5 py-4 border-b border-slate-200/70 dark:border-white/10">
          <p className="text-sm font-black text-slate-900 dark:text-white">Brand Color Tokens</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Click any hex code to copy it for posters, press kits, or embeds.</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 p-4">
          {colorPalette.map((c) => (
            <div key={c.hex} className="rounded-xl border border-slate-200/70 dark:border-white/10 bg-white/80 dark:bg-slate-950/60 p-3.5 flex gap-3 items-center">
              <div className="w-12 h-12 rounded-xl shrink-0 border border-black/10 shadow-inner" style={{ backgroundColor: c.hex }} />
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-slate-800 dark:text-white">{c.name}</p>
                <p className="text-[10.5px] text-slate-500 dark:text-slate-400">{c.usage}</p>
                <button
                  type="button"
                  onClick={() => copy(c.hex, c.hex)}
                  className="flex items-center gap-1 mt-1 text-[10.5px] font-mono text-accent hover:underline"
                >
                  {copied === c.hex ? <><Check className="w-3 h-3 text-emerald-500" /> Copied</> : <><Copy className="w-3 h-3" /> {c.hex}</>}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200/80 dark:border-white/10 p-5 space-y-4 bg-white/60 dark:bg-slate-900/40">
        <p className="text-sm font-black text-slate-900 dark:text-white">Logo Usage Guidelines</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="rounded-xl p-4 bg-emerald-500/8 border border-emerald-500/25">
            <p className="text-xs font-black text-emerald-700 dark:text-emerald-300 mb-2">✓ Do</p>
            <ul className="space-y-1 text-[11.5px] text-slate-600 dark:text-slate-300">
              <li>✓ Use the official logo files provided</li>
              <li>✓ Maintain clear space around the logo</li>
              <li>✓ Use on approved background contrast</li>
              <li>✓ Scale proportionally at any size</li>
            </ul>
          </div>
          <div className="rounded-xl p-4 bg-rose-500/8 border border-rose-500/25">
            <p className="text-xs font-black text-rose-700 dark:text-rose-300 mb-2">✗ Don&apos;t</p>
            <ul className="space-y-1 text-[11.5px] text-slate-600 dark:text-slate-300">
              <li>✗ Alter colors or proportions</li>
              <li>✗ Add unapproved shadows or outlines</li>
              <li>✗ Place on busy low-contrast backgrounds</li>
              <li>✗ Pair directly against competitor logos</li>
            </ul>
          </div>
        </div>
        <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
          &ldquo;BoxOfficeZone&rdquo; is spelled as one word with no spaces. Minimum clear space: 20% of logo height on all sides.
        </p>
      </div>
    </div>
  );
}

export interface LogoButtonsGalleryProps {
  membershipEndpoint: string;
  showSubmissionButtons?: boolean;
}

export default function LogoButtonsGallery({ membershipEndpoint, showSubmissionButtons = true }: LogoButtonsGalleryProps) {
  const [membership, setMembership] = useState<"Pro" | "Premium" | undefined>(undefined);
  const [stageBg, setStageBg] = useState<StageBg>("auto");

  useEffect(() => {
    fetch(membershipEndpoint)
      .then((r) => r.json())
      .then((json) => setMembership(json?.data?.membership))
      .catch(() => setMembership(undefined));
  }, [membershipEndpoint]);

  const brandKitAssets = getBrandKitAssets(membership);

  const CATEGORY_INFO: Record<Tab, { linkUrl: string; label: string; desc: string; assets: { key: string; name: string; src: string }[] }> = {
    submission: {
      linkUrl: `${SITE_ORIGIN}/festival/YOUR-FESTIVAL-ID`,
      label: "Submission Buttons",
      desc: "Ready-made buttons linking creators & submitters to your submission page.",
      assets: SUBMISSION_BUTTON_FILES.map((f) => ({ key: f, name: niceName(f), src: assetPath("Submission Buttons", f) })),
    },
    ticket: {
      linkUrl: `${SITE_ORIGIN}/festival/YOUR-FESTIVAL-ID/tickets`,
      label: "Ticket Buttons",
      desc: "Ready-made buttons & embeds for your festival ticket page.",
      assets: TICKET_BUTTON_FILES.map((f) => ({ key: f, name: niceName(f), src: assetPath("Ticket Buttons", f) })),
    },
    brandkit: {
      linkUrl: SITE_ORIGIN,
      label: "Brand Kit",
      desc: "Official BoxOfficeZone logos, icons, and member badges.",
      assets: brandKitAssets,
    },
  };

  const ALL_TABS: { id: Tab; label: string; desc: string; count: number; icon: typeof UploadCloud }[] = [
    { id: "submission", label: "Submission Buttons", desc: CATEGORY_INFO.submission.desc, count: CATEGORY_INFO.submission.assets.length, icon: UploadCloud },
    { id: "ticket", label: "Ticket Buttons", desc: CATEGORY_INFO.ticket.desc, count: CATEGORY_INFO.ticket.assets.length, icon: Ticket },
    { id: "brandkit", label: "Brand Kit", desc: CATEGORY_INFO.brandkit.desc, count: CATEGORY_INFO.brandkit.assets.length, icon: Palette },
  ];
  const TABS = showSubmissionButtons ? ALL_TABS : ALL_TABS.filter((t) => t.id !== "submission");
  const [tab, setTab] = useState<Tab>(TABS[0].id);
  const active = CATEGORY_INFO[tab];

  return (
    <div className="glass rounded-2xl p-4 sm:p-6 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200/70 dark:border-white/10 pb-5">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="font-serif text-2xl font-bold text-slate-900 dark:text-white">Use Logo &amp; Buttons</h2>
            <span className="inline-flex items-center gap-1 rounded-full border border-cyan-500/35 bg-cyan-500/12 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-cyan-700 dark:text-cyan-300">
              <Sparkles className="h-3 w-3" /> Brand &amp; Embed Kit
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Download official BoxOfficeZone {showSubmissionButtons ? "submission buttons, ticket buttons, " : "ticket buttons, "}and brand assets or copy HTML/Markdown embed code.
          </p>
        </div>

        {/* Preview Stage Backdrop Toggle */}
        <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-100/80 dark:bg-slate-900/60 p-1 text-[10px] font-bold">
          <span className="px-2 text-slate-500 dark:text-slate-400">Preview:</span>
          {([
            ["auto", "Auto"],
            ["dark", "Dark"],
            ["light", "White"],
            ["checker", "Alpha"],
          ] as const).map(([m, label]) => (
            <button
              key={m}
              type="button"
              onClick={() => setStageBg(m)}
              className={`rounded-lg px-2.5 py-1 transition-colors ${stageBg === m ? "bg-primary text-white" : "text-slate-600 dark:text-slate-300"}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Category Cards */}
      <div className={`grid grid-cols-1 ${TABS.length === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2"} gap-3`}>
        {TABS.map(({ id, label, desc, count, icon: Icon }) => {
          const isActive = tab === id;
          return (
            <button
              key={id}
              type="button"
              aria-pressed={isActive}
              onClick={() => setTab(id)}
              className={`rounded-2xl border p-4 text-left transition-all flex flex-col gap-2.5 ${
                isActive
                  ? "border-primary bg-primary/12 ring-1 ring-primary/40 shadow-md"
                  : "border-slate-200/80 dark:border-white/10 bg-slate-50/40 dark:bg-slate-900/35 hover:border-primary/45"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${isActive ? "bg-primary text-white" : "bg-primary/12 text-accent"}`}>
                  <Icon className="h-5 w-5" />
                </span>
                <span className="rounded-full bg-slate-200/70 dark:bg-white/10 px-2.5 py-0.5 text-[10px] font-extrabold text-slate-700 dark:text-slate-200">
                  {count} assets
                </span>
              </div>
              <div>
                <p className="text-sm font-extrabold text-slate-900 dark:text-white">{label}</p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">{desc}</p>
              </div>
            </button>
          );
        })}
      </div>

      <CategoryGallery assets={active.assets} linkUrl={active.linkUrl} stageBg={stageBg} />
      {tab === "brandkit" && <BrandKitExtras />}
    </div>
  );
}
