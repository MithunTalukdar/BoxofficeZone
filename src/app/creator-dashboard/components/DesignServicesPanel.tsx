"use client";

import { useEffect, useRef, useState } from "react";
import { formatMoney } from "@/lib/currency";
import { motion, AnimatePresence } from "framer-motion";
import * as Icons from "lucide-react";
import { DesignReferences } from "@/components/dashboard/DesignReferences";
import { useDialogSurface } from "@/hooks/useDialogSurface";

/* ── Icons ─────────────────────────────────────────────── */
function IconX() {
  return (
    <svg className="w-4.5 h-4.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
    </svg>
  );
}
function IconCheck() {
  return (
    <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}
function IconSpinner() {
  return (
    <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
    </svg>
  );
}

function DynamicIcon({ name, className }: { name: string; className?: string }) {
  const IconComponent = (Icons as unknown as Record<string, React.ComponentType<{ className?: string }>>)[name];
  if (!IconComponent) return <Icons.Sparkles className={className} />;
  return <IconComponent className={className} />;
}

/* ── Types (from /api/v1/design-services/catalog) ──────── */
interface DesignCategory {
  id: string;
  key: string;
  label: string;
  description: string;
  iconName: string;
  color: string;
  count: number;
}

interface DesignService {
  id: string;
  slug: string;
  categoryId: string;
  title: string;
  tagline: string;
  description: string;
  deliverables: string[];
  turnaround: string;
  priceFrom: number;
  color: string;
  imageUrl: string | null;
  recommended: boolean;
}

/* ── Inline service visual (falls back when no image uploaded) ── */
function ServiceVisual({ svc }: { svc: DesignService }) {
  if (svc.imageUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={svc.imageUrl} alt={svc.title} className="w-full h-full max-h-[110px] object-cover rounded-lg" />
    );
  }
  return (
    <div className="w-full flex flex-col items-center justify-center gap-1.5 py-4 text-slate-300 dark:text-slate-700">
      <svg className="w-8 h-8" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
      </svg>
      <span className="text-[9px] font-bold uppercase tracking-wide">No preview yet</span>
    </div>
  );
}

/* ── Get a Quote Modal ─────────────────────────────────── */
function QuoteModal({ svc, onClose }: { svc: DesignService; onClose: () => void }) {
  const [designName, setDesignName] = useState("");
  const [description, setDescription] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const doneRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (submitted) doneRef.current?.focus({ preventScroll: true });
  }, [submitted]);

  const handleClose = () => { if (!submitting) onClose(); };
  const dialog = useDialogSurface(true, handleClose, "Design details");

  const fileToDataUrl = (file: File) =>
    new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });

  const handleSubmit = async () => {
    if (!description.trim()) return;
    dialog.ref.current?.focus({ preventScroll: true });
    setSubmitting(true);
    setSubmitError("");
    try {
      const referenceImages = await Promise.all(files.map(fileToDataUrl));
      const res = await fetch("/api/v1/design-services/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serviceId: svc.slug,
          serviceTitle: svc.title,
          designName: designName.trim() || undefined,
          description: description.trim(),
          referenceImages,
          requesterRole: "creator",
        }),
      });
      if (res.ok) {
        setSubmitted(true);
      } else {
        const json = await res.json().catch(() => null);
        setSubmitError(json?.error?.message ?? "Something went wrong. Please try again.");
      }
    } catch {
      setSubmitError("Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4" {...dialog}>
      <div className="absolute inset-0 bg-slate-950/70 backdrop-blur-sm" onClick={handleClose} />

      <div className="relative w-full max-w-md max-h-[90vh] flex flex-col bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden animate-[fadeSlide_0.25s_ease_forwards]">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-slate-100 dark:border-slate-800 shrink-0">
          <div className="min-w-0">
            <p className="text-[10px] font-black uppercase tracking-wide" style={{ color: svc.color }}>Request a Quote</p>
            <h2 className="text-base font-black text-slate-900 dark:text-white truncate">{svc.title}</h2>
          </div>
          <button aria-label="Close design request" onClick={handleClose} className="shrink-0 p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
            <IconX />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {submitted ? (
            <div className="text-center py-6 space-y-3">
              <div className="w-14 h-14 rounded-full bg-emerald-500/10 text-emerald-500 flex items-center justify-center mx-auto">
                <IconCheck />
              </div>
              <h3 className="text-lg font-black text-slate-900 dark:text-white">Request Sent!</h3>
              <p className="text-sm text-slate-500 dark:text-slate-400 max-w-xs mx-auto">We will contact you shortly, usually within 24–48 hours.</p>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">
                  Design Name <span className="font-normal text-slate-400">(Optional)</span>
                </label>
                <input
                  type="text"
                  value={designName}
                  onChange={(e) => setDesignName(e.target.value)}
                  placeholder="e.g. Opening Night Poster"
                  className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-400/30 transition-all"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">
                  Design details <span className="text-red-500">*</span>
                </label>
                <textarea
                  aria-label="Design details" maxLength={4000} rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Tell us what you need — style, size, deadline, anything that helps."
                  className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-slate-400/30 transition-all resize-none"
                />
              </div>

              <DesignReferences files={files} onChange={setFiles} disabled={submitting} />

              {submitError && <p className="text-xs text-red-500 text-center">{submitError}</p>}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 shrink-0">
          {submitted ? (
            <button ref={doneRef} onClick={handleClose} className="w-full px-6 py-3 rounded-xl text-sm font-black text-white transition-all" style={{ background: svc.color }}>
              Done
            </button>
          ) : (
            <button
              onClick={handleSubmit}
              disabled={!description.trim() || submitting}
              className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm font-black text-white shadow-md transition-all disabled:opacity-60 disabled:cursor-not-allowed"
              style={{ background: `linear-gradient(135deg, ${svc.color}, ${svc.color}cc)` }}
            >
              {submitting ? <><IconSpinner /> Sending...</> : "Submit Request"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/* ── Service Card ──────────────────────────────────────── */
function ServiceCard({ svc, index, currency, rate }: { svc: DesignService; index: number; currency: string; rate: number }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const number = String(index + 1).padStart(2, "0");

  return (
    <>
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: index * 0.07, ease: [0.22, 1, 0.36, 1] }}
      className={`glass rounded-2xl border overflow-hidden flex flex-col transition-shadow hover:shadow-lg ${
        svc.recommended
          ? "border-slate-300/60 dark:border-slate-600/60 shadow-md"
          : "border-slate-200/60 dark:border-slate-800/80"
      }`}
    >
      {/* Accent bar */}
      <div className="h-0.5 w-full" style={{ background: `linear-gradient(90deg, ${svc.color}, ${svc.color}44)` }} />

      {/* Recommended ribbon — always rendered (invisible when absent) so every card reserves identical height here */}
      <div className={`flex items-center gap-2 px-5 py-1.5 border-b ${
        svc.recommended
          ? "bg-slate-50/80 dark:bg-slate-900/50 border-slate-100 dark:border-slate-800/60"
          : "border-transparent"
      }`}>
        <svg className={`w-3 h-3 ${svc.recommended ? "" : "invisible"}`} fill={svc.color} viewBox="0 0 20 20">
          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
        </svg>
        <span className={`text-[10px] font-black uppercase tracking-widest ${svc.recommended ? "" : "invisible"}`} style={{ color: svc.color }}>Most Requested</span>
      </div>

      <div className="p-5 flex flex-col gap-4 flex-1">

        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="font-serif text-3xl font-bold leading-none" style={{ color: `${svc.color}40` }}>{number}</span>
            <h3 className="text-base font-black text-slate-900 dark:text-white leading-tight mt-0.5">{svc.title}</h3>
            <p className="text-[11px] font-bold mt-0.5" style={{ color: svc.color }}>{svc.tagline}</p>
          </div>
          <div className="text-right shrink-0">
            <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wide">From</p>
            <p className="text-2xl font-black text-slate-900 dark:text-white leading-none">{formatMoney(svc.priceFrom * rate, currency)}</p>
            <p className="text-[9px] text-slate-400 mt-0.5">{svc.turnaround}</p>
          </div>
        </div>

        {/* Visual preview */}
        <div className="rounded-xl bg-slate-50/60 dark:bg-slate-900/40 p-3.5 border border-slate-100 dark:border-slate-800/60 min-h-[110px] flex items-center">
          <ServiceVisual svc={svc} />
        </div>

        {/* Description */}
        <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">{svc.description}</p>

        {/* Deliverables toggle */}
        <div>
          <button onClick={() => setExpanded(v => !v)}
            className="flex items-center gap-1.5 text-[11px] font-bold transition-colors"
            style={{ color: svc.color }}>
            <svg className={`w-3 h-3 transition-transform ${expanded ? "rotate-90" : ""}`} fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
              <polyline points="9 18 15 12 9 6" />
            </svg>
            What&apos;s included ({svc.deliverables.length} items)
          </button>

          <AnimatePresence>
            {expanded && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                className="overflow-hidden"
              >
                <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 mt-2.5">
                  {svc.deliverables.map(d => (
                    <div key={d} className="flex items-start gap-1.5 text-[10px] text-slate-600 dark:text-slate-300">
                      <svg className="w-2.5 h-2.5 shrink-0 mt-0.5" fill="none" stroke={svc.color} strokeWidth="2.5" viewBox="0 0 24 24">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                      {d}
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* CTA */}
        <button onClick={() => setModalOpen(true)}
          className="mt-auto w-full py-2.5 rounded-xl text-xs font-black text-white transition-all flex items-center justify-center gap-2"
          style={{ background: `linear-gradient(135deg, ${svc.color}, ${svc.color}cc)` }}>
          Get a Quote <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" /></svg>
        </button>
      </div>
    </motion.div>
    {modalOpen && <QuoteModal svc={svc} onClose={() => setModalOpen(false)} />}
    </>
  );
}

/* ── Process Steps ─────────────────────────────────────── */
const PROCESS = [
  { n: "01", title: "Choose a Service", body: "Pick what you need — or tell us your vision and we'll advise the right package.", color: "#0177cf" },
  { n: "02", title: "Share Your Vision", body: "Send us your references, describe your aesthetic, and we'll take it from there.", color: "#1cac78" },
  { n: "03", title: "We Design", body: "Our team crafts your assets with deep film & festival industry understanding.", color: "#a855f7" },
  { n: "04", title: "Review & Refine", body: "You review, give feedback, we iterate until every detail is exactly right.", color: "#f59e0b" },
  { n: "05", title: "Ready to Launch", body: "Receive all final files in production-ready formats, fully yours.", color: "#e22635" },
];

const CUSTOM_SERVICE: DesignService = {
  id: "custom-brief", slug: "custom-brief", categoryId: "",
  title: "Custom Design Request",
  tagline: "Tell us your idea", description: "", deliverables: [], turnaround: "",
  priceFrom: 0, color: "#0177cf", imageUrl: null, recommended: false,
};

/* ── Loading skeleton ──────────────────────────────────── */
function CatalogSkeleton() {
  const bar = "rounded bg-slate-200 dark:bg-slate-800";
  return (
    <div className="space-y-7 animate-pulse">
      {/* category filter */}
      <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,220px),1fr))] gap-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="flex items-center gap-3 p-5 rounded-xl border border-slate-200/60 dark:border-slate-800/80">
            <div className="w-11 h-11 rounded-xl bg-slate-200 dark:bg-slate-800 shrink-0" />
            <div className="flex-1 space-y-2">
              <div className={`h-3 w-3/5 ${bar}`} />
              <div className={`h-2.5 w-4/5 ${bar}`} />
            </div>
          </div>
        ))}
      </div>
      {/* service cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="glass rounded-2xl border border-slate-200/60 dark:border-slate-800/80 overflow-hidden">
            <div className="h-0.5 w-full bg-slate-200 dark:bg-slate-800" />
            <div className="p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-2">
                  <div className={`h-6 w-9 ${bar}`} />
                  <div className={`h-4 w-32 ${bar}`} />
                  <div className={`h-2.5 w-24 ${bar}`} />
                </div>
                <div className="space-y-1.5 text-right">
                  <div className={`h-2 w-8 ml-auto ${bar}`} />
                  <div className={`h-6 w-14 ml-auto ${bar}`} />
                </div>
              </div>
              <div className="h-[110px] rounded-xl bg-slate-100 dark:bg-slate-900/40 border border-slate-100 dark:border-slate-800/60" />
              <div className="space-y-1.5">
                <div className={`h-2.5 w-full ${bar}`} />
                <div className={`h-2.5 w-11/12 ${bar}`} />
              </div>
              <div className={`h-9 w-full rounded-xl ${bar}`} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ── Main Panel ────────────────────────────────────────── */
function DesignServicesPanel() {
  const [categories, setCategories] = useState<DesignCategory[]>([]);
  const [services, setServices] = useState<DesignService[]>([]);
  const [currency, setCurrency] = useState("USD");
  const [rate, setRate] = useState(1);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState<string | "all">("all");
  const [customModalOpen, setCustomModalOpen] = useState(false);

  useEffect(() => {
    fetch("/api/v1/design-services/catalog?audience=creator")
      .then((r) => r.json())
      .then((json) => {
        setCategories(json.data?.categories ?? []);
        setServices(json.data?.services ?? []);
        const baseCurrency = json.data?.currency ?? "USD";
        fetch(`/api/v1/currency/context?currency=${encodeURIComponent(baseCurrency)}`)
          .then((r2) => r2.json())
          .then((ctxJson) => {
            setCurrency(ctxJson.data?.visitorCurrency ?? baseCurrency);
            setRate(ctxJson.data?.rate ?? 1);
          })
          .catch(() => {
            setCurrency(baseCurrency);
            setRate(1);
          });
      })
      .catch(() => {
        setCategories([]);
        setServices([]);
      })
      .finally(() => setLoading(false));
  }, []);

  const visible = activeCategory === "all"
    ? services
    : services.filter(s => s.categoryId === activeCategory);

  return (
    <div className="space-y-7">

      {/* ── Hero banner ── */}
      <div className="relative overflow-hidden rounded-2xl min-h-[200px]" style={{ background: "linear-gradient(135deg, #0f0a2b 0%, #0d1f4a 50%, #5522ad 100%)" }}>
        {/* dot grid */}
        <div className="absolute inset-0 opacity-[0.06]"
          style={{ backgroundImage: "radial-gradient(circle, #0177cf 1px, transparent 1px)", backgroundSize: "22px 22px" }} />
        {/* glow blob right */}
        <div className="absolute -right-20 -top-20 w-80 h-80 rounded-full opacity-20 pointer-events-none"
          style={{ background: "radial-gradient(circle, #0177cf, transparent 70%)" }} />

        <div className="relative z-10 p-4 sm:p-10">
          {/* Top row: label + stats */}
          <div className="flex flex-col sm:flex-row items-start justify-between gap-4 mb-6">
            <p className="text-[10px] font-black uppercase tracking-[0.25em]" style={{ color: "#1cac78" }}>Design Services</p>
            <div className="grid grid-cols-3 gap-1.5 sm:gap-2.5 w-full sm:w-auto">
              {[[`${services.length}+`, "Services"], ["48h", "First Draft"], ["100%", "Custom"]].map(([v, l]) => (
                <div key={l} className="rounded-xl px-1 sm:px-3 py-2 text-center" style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)" }}>
                  <p className="text-lg font-black text-white leading-none">{v}</p>
                  <p className="text-[9px] text-white/75 font-bold uppercase tracking-wide mt-1">{l}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Headline + description */}
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-white leading-tight mb-3">
            Your Film.<br />
            <span style={{ background: "linear-gradient(135deg, var(--brand), #1cac78)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text" }}>
              World-Class Design.
            </span>
          </h1>
          <p className="text-sm text-white/50 max-w-lg leading-relaxed">
            BoxOfficeZone builds visual identities for creators and submitters —
            from logos and brand kits to promotional videos and portfolio websites.
          </p>
        </div>
      </div>

      {loading ? (
        <CatalogSkeleton />
      ) : (
      <>
      {/* ── Category filter ── */}
      <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,220px),1fr))] gap-3">
        {/* All tab */}
        <button aria-pressed={activeCategory === "all"} onClick={() => setActiveCategory("all")}
          className={`flex flex-row items-center gap-3 p-5 rounded-xl border font-bold transition-all ${
            activeCategory === "all"
              ? "hub-service-selected"
              : "glass border-slate-200 dark:border-slate-700 hover:border-slate-400"
          }`}>
          <div className={`w-11 h-11 rounded-xl flex items-center justify-center [&_svg]:w-6 [&_svg]:h-6 ${activeCategory === "all" ? "bg-white/20 text-white dark:bg-black/10 dark:text-slate-900" : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"}`}>
            <svg fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </div>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <p className={`text-sm font-black ${activeCategory === "all" ? "text-white dark:text-slate-900" : "text-slate-700 dark:text-slate-200"}`}>All Services</p>
              <span className={`text-[10px] font-black px-1.5 py-0.5 rounded-full ${activeCategory === "all" ? "bg-white/20 text-white dark:bg-black/10 dark:text-slate-900" : "bg-slate-200 dark:bg-slate-700 text-slate-400"}`}>{services.length}</span>
            </div>
            <p className={`text-[11px] leading-snug ${activeCategory === "all" ? "text-white/60 dark:text-slate-600" : "text-slate-400"}`}>Browse everything we offer</p>
          </div>
        </button>

        {categories.map(cat => {
          const isActive = activeCategory === cat.id;
          return (
            <button key={cat.id} aria-pressed={isActive} onClick={() => setActiveCategory(cat.id)}
              className={`group relative flex flex-row items-center gap-3 p-5 rounded-xl border text-left transition-all duration-200 ${
                isActive ? "shadow-md" : "hover:shadow-sm hover:scale-[1.01]"
              }`}
              style={{
                background: isActive
                  ? `linear-gradient(135deg, ${cat.color}33, ${cat.color}1a)`
                  : `linear-gradient(135deg, ${cat.color}1a, ${cat.color}0d)`,
                borderColor: isActive ? `${cat.color}80` : `${cat.color}33`,
              }}>
              <div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 transition-all [&_svg]:w-6 [&_svg]:h-6"
                style={isActive ? { background: cat.color, color: "#fff" } : { background: `${cat.color}1a`, color: cat.color }}>
                <DynamicIcon name={cat.iconName} />
              </div>
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <p className={`text-sm font-black ${isActive ? "text-slate-900 dark:text-white" : "text-slate-700 dark:text-slate-200"}`}>{cat.label}</p>
                  <span className={`text-[10px] font-black px-1.5 py-0.5 rounded-full ${
                    isActive ? "bg-white/30 text-slate-800 dark:text-white" : "bg-slate-200/80 dark:bg-slate-700/80 text-slate-400"
                  }`}>{cat.count}</span>
                </div>
                <p className={`text-[11px] leading-snug ${isActive ? "text-slate-500 dark:text-slate-400" : "text-slate-400"}`}>{cat.description}</p>
              </div>
              {isActive && <div className="absolute top-4 right-4 w-2 h-2 rounded-full bg-current opacity-50" />}
            </button>
          );
        })}
      </div>

      {/* ── Service cards grid ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <AnimatePresence mode="popLayout">
          {visible.map((svc, i) => (
            <ServiceCard key={svc.id} svc={svc} index={i} currency={currency} rate={rate} />
          ))}
        </AnimatePresence>
      </div>
      </>
      )}

      {/* ── Process timeline ── */}
      <div className="glass rounded-2xl border border-slate-200/60 dark:border-slate-800/80 overflow-hidden">
        <div className="px-6 py-5 border-b border-slate-100 dark:border-slate-800/60 flex items-center gap-3">
          <div className="w-1 h-6 rounded-full" style={{ background: "linear-gradient(180deg, var(--brand), #1cac78)" }} />
          <div>
            <p className="text-sm font-black text-slate-900 dark:text-white">How It Works</p>
            <p className="text-[11px] text-slate-400">From request to delivery in 5 simple steps</p>
          </div>
        </div>
        <div className="p-6">
          <div className="flex flex-col sm:flex-row gap-0 relative">
            {/* connecting line — desktop */}
            <div className="hidden sm:block absolute top-5 left-[calc(10%+20px)] right-[calc(10%+20px)] h-px"
              style={{ background: "linear-gradient(90deg, var(--brand), #1cac78, #a855f7, #f59e0b, #e22635)" }} />

            {PROCESS.map((step, i) => (
              <div key={step.n} className="flex-1 flex flex-col items-center text-center relative">
                {/* mobile connecting line */}
                {i < PROCESS.length - 1 && (
                  <div className="sm:hidden absolute left-5 top-10 w-px h-full" style={{ background: step.color, opacity: 0.3 }} />
                )}
                <div className="w-10 h-10 rounded-full border-2 flex items-center justify-center z-10 mb-3 bg-white dark:bg-slate-900"
                  style={{ borderColor: step.color }}>
                  <span className="text-[10px] font-black" style={{ color: step.color }}>{step.n}</span>
                </div>
                <p className="text-xs font-black text-slate-800 dark:text-white mb-1">{step.title}</p>
                <p className="text-[10px] text-slate-400 leading-relaxed max-w-[120px]">{step.body}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* ── Custom quote CTA ── */}
      <div className="relative overflow-hidden rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/8 to-transparent p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-5">
        <div className="absolute right-0 top-0 bottom-0 w-40 opacity-[0.04] pointer-events-none"
          style={{ background: "radial-gradient(ellipse at right, #0177cf, transparent)" }} />
        <div>
          <p className="text-xs font-black text-accent uppercase tracking-widest mb-1.5">Need something custom?</p>
          <h3 className="text-lg font-black text-slate-900 dark:text-white mb-1">Don&apos;t see exactly what you need?</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md">Tell us your idea — we handle bespoke requests including title sequences, credit rolls, merchandise, and full personal brand overhauls.</p>
        </div>
        <button onClick={() => setCustomModalOpen(true)}
          className="shrink-0 flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-black text-white transition-all hover:opacity-90 shadow-lg"
          style={{ background: "linear-gradient(135deg, var(--brand), #5522ad)" }}>
          Request a Custom Brief
          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
            <line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" />
          </svg>
        </button>
      </div>

      {customModalOpen && <QuoteModal svc={CUSTOM_SERVICE} onClose={() => setCustomModalOpen(false)} />}

    </div>
  );
}

export default DesignServicesPanel;
