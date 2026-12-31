"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import * as Icons from "lucide-react";
import AvailabilityCalendar from "./AvailabilityCalendar";
import PayPalPayButton from "@/components/PayPalPayButton";
import RazorpayPayButton, { type RazorpayApproval } from "@/components/RazorpayPayButton";
import ExtraGatewayButtons from "@/components/payments/ExtraGatewayButtons";
import {
  MARKETING_ASSET_MAX_FILES, MARKETING_ASSET_MAX_MB, MARKETING_ASSET_MAX_BYTES, MARKETING_ASSET_ACCEPT,
} from "@/lib/marketing-assets";
import { formatMoney } from "@/lib/currency";

/* ── Types ──────────────────────────────────────────────── */
type Category = string;
type Unit = "day" | "week" | "month";
type Tier = { key: string; label: string; prices: Partial<Record<Unit, number>> };

type CategoryRow = {
  id: string;
  key: string;
  label: string;
  description: string;
  iconName: string;
  logoUrl: string | null;
  color: string;
};

type ServiceRow = {
  id: string;
  category: Category;
  title: string;
  tagline: string;
  description: string;
  iconName: string | null;
  logoUrl: string | null;
  highlights: string[];
  images: string[];
  units: Unit[];
  tiers: Tier[];
  deliveryNotes: Partial<Record<Unit, string>>;
  reachNote: string | null;
  slotsPerUnit: number;
  recommended: boolean;
};

function DynamicIcon({ name, className }: { name: string; className?: string }) {
  const IconComponent = (Icons as unknown as Record<string, React.ComponentType<{ className?: string }>>)[name];
  if (!IconComponent) return <Icons.Megaphone className={className} />;
  return <IconComponent className={className} />;
}

/** Badge shown before a service title: service logo → service icon → category logo → category icon. */
function ServiceBadge({ svc, category, className }: { svc: ServiceRow; category?: CategoryRow; className?: string }) {
  const src = svc.logoUrl || (!svc.iconName ? category?.logoUrl : null);
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={svc.title} className={`${className ?? ""} object-cover rounded-md`} />;
  }
  return <DynamicIcon name={svc.iconName || category?.iconName || "Megaphone"} className={className} />;
}

/** Category badge: uploaded logo → lucide icon. */
function CategoryBadge({ category, className }: { category: CategoryRow; className?: string }) {
  if (category.logoUrl) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={category.logoUrl} alt={category.label} className={`${className ?? ""} object-cover`} />;
  }
  return <DynamicIcon name={category.iconName} className={className} />;
}

/** Preview carousel — arrow nav on desktop (hover), swipe on touch devices. */
function ServiceImageCarousel({ images, alt }: { images: string[]; alt: string }) {
  const [idx, setIdx] = useState(0);
  const touchStartX = useRef<number | null>(null);
  const touchDeltaX = useRef(0);
  const multiple = images.length > 1;

  const go = (delta: number) => setIdx((p) => (p + delta + images.length) % images.length);

  const onTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
    touchDeltaX.current = 0;
  };
  const onTouchMove = (e: React.TouchEvent) => {
    if (touchStartX.current !== null) touchDeltaX.current = e.touches[0].clientX - touchStartX.current;
  };
  const onTouchEnd = () => {
    if (touchStartX.current === null) return;
    if (touchDeltaX.current <= -50) go(1);
    else if (touchDeltaX.current >= 50) go(-1);
    touchStartX.current = null;
    touchDeltaX.current = 0;
  };

  return (
    <div
      className="relative w-full h-full group bg-slate-100 dark:bg-slate-800/60 overflow-hidden select-none touch-pan-y"
      onTouchStart={multiple ? onTouchStart : undefined}
      onTouchMove={multiple ? onTouchMove : undefined}
      onTouchEnd={multiple ? onTouchEnd : undefined}
    >
      <div className="flex h-full transition-transform duration-300 ease-out" style={{ transform: `translateX(-${idx * 100}%)` }}>
        {images.map((src, n) => (
          <div key={n} className="w-full h-full shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={src} alt={n === 0 ? alt : ""} draggable={false} className="w-full h-full object-contain pointer-events-none" />
          </div>
        ))}
      </div>

      {multiple && (
        <>
          <button type="button" aria-label="Previous image" onClick={() => go(-1)}
            className="absolute left-1.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-slate-950/50 text-white flex items-center justify-center opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" /></svg>
          </button>
          <button type="button" aria-label="Next image" onClick={() => go(1)}
            className="absolute right-1.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-slate-950/50 text-white flex items-center justify-center opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /></svg>
          </button>
          <div className="absolute bottom-1.5 left-1/2 -translate-x-1/2 flex gap-1.5">
            {images.map((_, n) => (
              <button key={n} type="button" aria-label={`Image ${n + 1}`} onClick={() => setIdx(n)}
                className={`h-1.5 rounded-full transition-all ${n === idx ? "w-4 bg-white" : "w-1.5 bg-white/40"}`} />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

type BookingRow = {
  id: string;
  tierLabel: string;
  unit: Unit;
  startDate: string;
  endDate: string;
  price: string | number;
  currency: string;
  requiresUpgrade: boolean;
  upgradeAddOn: string | number | null;
  status: "pending" | "approved" | "rejected" | "cancelled";
  reviewNote: string | null;
  createdAt: string;
  assetCount?: number;
  service: { title: string; category: Category };
};

type Project = { id: string; title: string };
type UpgradeQuote = { requiresUpgrade: boolean; fromTier: string; toTier: string | null; addOn: number };
type CreativeAsset = { url: string; name: string; size: number };

function fileToDataUrl(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

/** 8-digit hex helpers so a category's admin-picked accent color drives the UI. */
const softBg = (hex: string) => ({ backgroundColor: `${hex}1a`, color: hex });

const UNIT_LABEL: Record<Unit, string> = { day: "Day", week: "Week", month: "Month" };
const TIER_STYLE: Record<string, { color: string; bg: string }> = {
  standard: { color: "text-slate-500", bg: "bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-600" },
  pro: { color: "text-accent", bg: "bg-primary/10 border-primary/30" },
  premium: { color: "text-amber-500", bg: "bg-amber-500/10 border-amber-500/30" },
  student: { color: "text-violet-500", bg: "bg-violet-500/10 border-violet-500/30" },
};
const DEFAULT_TIER_STYLE = { color: "text-emerald-500", bg: "bg-emerald-500/10 border-emerald-500/30" };

const STATUS_STYLE: Record<BookingRow["status"], string> = {
  pending: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  approved: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  rejected: "bg-red-500/10 text-red-500",
  cancelled: "bg-slate-200 dark:bg-slate-700 text-slate-500",
};

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}
function todayInput() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/* ── Service card (original layout: inline period toggle, availability badge, Reserve CTA) ── */
function ServiceCard({
  svc, category, activeTierKey, currency, rate, onReserve,
}: {
  svc: ServiceRow; category?: CategoryRow; activeTierKey: string; currency: string; rate: number; onReserve: (svc: ServiceRow, tier: Tier, unit: Unit) => void;
}) {
  const [unit, setUnit] = useState<Unit>(svc.units[0]);
  const accent = category?.color ?? "#0177cf";

  const tier = svc.tiers.find((t) => t.key === activeTierKey) ?? svc.tiers[0];
  const price = tier?.prices[unit];
  const style = TIER_STYLE[tier?.key ?? ""] ?? DEFAULT_TIER_STYLE;

  return (
    <div className={`glass rounded-lg border overflow-hidden transition-all ${svc.recommended ? "border-primary/40 ring-1 ring-primary/10" : "border-slate-200/60 dark:border-slate-800/80"}`}>
      {svc.recommended && (
        <div className="bg-gradient-to-r from-primary to-primary-dark px-5 py-1.5 flex items-center gap-2">
          <svg className="w-3 h-3 text-white/80" fill="currentColor" viewBox="0 0 20 20"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" /></svg>
          <span className="text-[10px] font-black text-white uppercase tracking-wider">Most Popular</span>
        </div>
      )}

      <div className="flex flex-col sm:flex-row">
        <div className="flex-1 p-4 flex flex-col gap-2.5 sm:border-r border-slate-100 dark:border-slate-800/60">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0 overflow-hidden" style={softBg(accent)}>
                <ServiceBadge svc={svc} category={category} className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-black text-slate-900 dark:text-white leading-tight">{svc.title}</h3>
                <p className="text-[10px] font-bold" style={{ color: accent }}>{svc.tagline}</p>
              </div>
            </div>
          </div>

          <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">{svc.description}</p>

          {/* Compact price toggles */}
          <div className="flex gap-1.5 mt-0.5">
            {svc.units.map((u) => {
              const isActive = unit === u;
              const pr = tier?.prices[u];
              return (
                <button key={u} onClick={() => setUnit(u)}
                  className={`relative flex-1 flex flex-col items-center py-1.5 px-1 rounded-lg border transition-all text-center ${isActive
                    ? "border-primary bg-primary/8 dark:bg-primary/12"
                    : "border-slate-200 dark:border-slate-700 hover:border-primary/40 bg-white/60 dark:bg-slate-900/20"}`}>
                  {u === "month" && <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 text-[7px] font-black bg-emerald-500 text-white px-1 py-px rounded-full whitespace-nowrap">Best</span>}
                  <span className={`text-[8px] font-black uppercase ${isActive ? "text-accent" : "text-slate-400"}`}>{UNIT_LABEL[u]}</span>
                  <span className={`text-sm font-black leading-tight ${isActive ? "text-slate-900 dark:text-white" : "text-slate-600 dark:text-slate-300"}`}>{pr != null ? formatMoney(pr * rate, currency) : "—"}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap gap-x-3 gap-y-0.5">
            {svc.deliveryNotes[unit] && (
              <div className="flex items-center gap-1 text-[10px] text-slate-500 dark:text-slate-400">
                <svg className="w-3 h-3 text-slate-400 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                {svc.deliveryNotes[unit]}
              </div>
            )}
            {svc.reachNote && (
              <div className="flex items-center gap-1 text-[10px] text-slate-500 dark:text-slate-400">
                <svg className="w-3 h-3 text-slate-400 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /><path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" /></svg>
                {svc.reachNote}
              </div>
            )}
            {tier && <span className={`text-[8px] font-black px-1.5 py-0.5 rounded-full ${style.bg} ${style.color}`}>{tier.label} tier</span>}
          </div>

          <div className="border-t border-slate-100 dark:border-slate-800/60" />

          <div className="flex items-start gap-4">
            <div className="flex-1 grid grid-cols-2 gap-x-4 gap-y-1">
              {svc.highlights.map((h) => (
                <div key={h} className="flex items-start gap-1.5 text-[10px] text-slate-600 dark:text-slate-300">
                  <svg className="w-2.5 h-2.5 text-emerald-500 shrink-0 mt-0.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                  {h}
                </div>
              ))}
            </div>
            <div className="shrink-0 flex flex-col items-end gap-1.5">
              <div className="flex items-baseline gap-1.5">
                <span className="text-[10px] text-slate-400">per {unit}</span>
                <span className="text-xl font-black text-slate-900 dark:text-white">{price != null ? formatMoney(price * rate, currency) : "—"}</span>
              </div>
              <button disabled={price == null} onClick={() => tier && price != null && onReserve(svc, tier, unit)}
                className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 disabled:opacity-40 ${svc.recommended ? "bg-primary hover:bg-[#015fa8] text-white" : "btn-ghost"}`}>
                Reserve
              </button>
            </div>
          </div>
        </div>

        <div className="sm:w-[280px] shrink-0 h-[220px] sm:h-auto sm:min-h-[240px] flex items-center justify-center border-t sm:border-t-0 sm:border-l border-slate-100 dark:border-slate-800/60 bg-slate-100/60 dark:bg-slate-800/40 relative overflow-hidden">
          {svc.images.length > 0 ? (
            <div className="absolute inset-0">
              <ServiceImageCarousel images={svc.images} alt={svc.title} />
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2 text-center px-4">
              <div className="w-12 h-12 rounded-lg flex items-center justify-center overflow-hidden" style={softBg(accent)}>
                <ServiceBadge svc={svc} category={category} className="w-6 h-6" />
              </div>
              <p className="text-[10px] font-bold text-slate-400 dark:text-slate-500">Preview Image</p>
              <p className="text-[9px] text-slate-300 dark:text-slate-600">Your creative will appear here</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ── Loading skeleton (tier bar + category tabs + service cards) ── */
function MarketingSkeleton() {
  const bar = "rounded bg-slate-200 dark:bg-slate-800";
  return (
    <div className="space-y-6 animate-pulse">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-lg border border-slate-200/60 dark:border-slate-800/80">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-lg bg-slate-200 dark:bg-slate-800 shrink-0" />
          <div className="space-y-2">
            <div className={`h-3.5 w-40 ${bar}`} />
            <div className={`h-2.5 w-64 max-w-full ${bar}`} />
          </div>
        </div>
        <div className="flex gap-1.5">
          {Array.from({ length: 4 }).map((_, i) => <div key={i} className={`h-6 w-14 ${bar}`} />)}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="flex items-center gap-3 p-5 rounded-lg border border-slate-200/60 dark:border-slate-800/80">
            <div className="w-11 h-11 rounded-xl bg-slate-200 dark:bg-slate-800 shrink-0" />
            <div className="flex-1 space-y-2">
              <div className={`h-3 w-2/5 ${bar}`} />
              <div className={`h-2.5 w-4/5 ${bar}`} />
            </div>
          </div>
        ))}
      </div>

      <div className="space-y-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="glass rounded-lg border border-slate-200/60 dark:border-slate-800/80 overflow-hidden flex flex-col sm:flex-row">
            <div className="flex-1 p-4 space-y-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-slate-200 dark:bg-slate-800 shrink-0" />
                <div className="space-y-1.5">
                  <div className={`h-3.5 w-40 ${bar}`} />
                  <div className={`h-2.5 w-28 ${bar}`} />
                </div>
              </div>
              <div className={`h-2.5 w-full ${bar}`} />
              <div className={`h-2.5 w-11/12 ${bar}`} />
              <div className="flex gap-1.5 pt-1">
                {Array.from({ length: 3 }).map((_, j) => <div key={j} className={`h-10 flex-1 ${bar}`} />)}
              </div>
              <div className="flex items-end justify-between pt-2 gap-4">
                <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 flex-1 max-w-[240px]">
                  {Array.from({ length: 4 }).map((_, j) => <div key={j} className={`h-2.5 ${bar}`} />)}
                </div>
                <div className={`h-8 w-20 ${bar}`} />
              </div>
            </div>
            <div className="sm:w-[280px] shrink-0 h-[150px] sm:h-auto bg-slate-100 dark:bg-slate-800/60 border-t sm:border-t-0 sm:border-l border-slate-100 dark:border-slate-800/60" />
          </div>
        ))}
      </div>
    </div>
  );
}

/* ── Checkout view (replaces the catalog when a service has been reserved) ── */
function CheckoutView({
  role, service, tier, unit, projects, currency: regionCurrency, rate: regionRate, usdRate: regionUsdRate, onBack, onBooked,
}: {
  role: "creator" | "organizer";
  service: ServiceRow;
  tier: Tier;
  unit: Unit;
  projects: Project[];
  // The buyer's own region currency, and the rates to convert into it — the
  // catalog's tier prices at `rate`, the (always-USD) membership upgrade
  // add-on at `usdRate` — same split as SubmissionCheckoutClient's bundled
  // USD upgrade fee. See computeMarketingTotal for the server-side mirror.
  currency: string;
  rate: number;
  usdRate: number;
  onBack: () => void;
  onBooked: () => void;
}) {
  const [date, setDate] = useState(todayInput());
  const [projectId, setProjectId] = useState(projects[0]?.id ?? "");
  const [checking, setChecking] = useState(false);
  const [availability, setAvailability] = useState<{ available: boolean; remaining: number; endDate: string } | null>(null);
  const [upgrade, setUpgrade] = useState<UpgradeQuote | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [walletCredit, setWalletCredit] = useState(0);
  const [selectedGateway, setSelectedGateway] = useState<"razorpay" | "paypal">("razorpay");
  // Razorpay charges in the buyer's region currency; PayPal always charges in USD (see
  // src/lib/payment-currency.ts). Catalog -> USD is the region rate divided by the USD -> region rate.
  const paypalUsd = selectedGateway === "paypal" && regionCurrency !== "USD" && regionUsdRate !== 1;
  const currency = paypalUsd ? "USD" : regionCurrency;
  const rate = paypalUsd ? regionRate / regionUsdRate : regionRate;
  const usdRate = paypalUsd ? 1 : regionUsdRate;
  const [assets, setAssets] = useState<CreativeAsset[]>([]);
  const [assetError, setAssetError] = useState("");

  const handleAssetSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(e.target.files ?? []);
    e.target.value = "";
    setAssetError("");
    const next: CreativeAsset[] = [];
    for (const f of picked) {
      if (assets.length + next.length >= MARKETING_ASSET_MAX_FILES) {
        setAssetError(`You can upload up to ${MARKETING_ASSET_MAX_FILES} files.`);
        break;
      }
      if (!MARKETING_ASSET_ACCEPT.split(",").includes(f.type)) {
        setAssetError("Only image files are accepted.");
        continue;
      }
      if (f.size > MARKETING_ASSET_MAX_BYTES) {
        setAssetError(`"${f.name}" is larger than the ${MARKETING_ASSET_MAX_MB} MB limit.`);
        continue;
      }
      next.push({ url: await fileToDataUrl(f), name: f.name, size: f.size });
    }
    if (next.length) setAssets((p) => [...p, ...next].slice(0, MARKETING_ASSET_MAX_FILES));
  };
  const removeAsset = (i: number) => setAssets((p) => p.filter((_, idx) => idx !== i));

  useEffect(() => {
    fetch(`/api/v1/marketing/upgrade-quote?role=${role}&tierKey=${tier.key}`)
      .then((r) => r.json())
      .then((json) => setUpgrade(json.data ?? null))
      .catch(() => setUpgrade(null));
  }, [role, tier.key]);

  // Existing wallet credit only — never a reason to open new debt, unlike a
  // membership "Pay Later" purchase. Creators have a real earnings-backed
  // wallet (see /api/v1/creator/wallet — credited from awarded festival
  // prizes); organizers only ever have the membership walletDebt ledger.
  useEffect(() => {
    if (role === "creator") {
      fetch("/api/v1/creator/wallet")
        .then((res) => (res.ok ? res.json() : null))
        .then((json) => setWalletCredit(Number(json?.data?.balance ?? 0)))
        .catch(() => setWalletCredit(0));
    } else {
      fetch("/api/v1/organizer/membership")
        .then((res) => (res.ok ? res.json() : null))
        .then((json) => {
          const debt = Number(json?.data?.walletDebt ?? 0);
          setWalletCredit(debt < 0 ? Math.abs(debt) : 0);
        })
        .catch(() => setWalletCredit(0));
    }
  }, [role]);

  useEffect(() => {
    if (!date) return;
    let cancelled = false;
    const t = setTimeout(() => {
      if (cancelled) return;
      setAvailability(null);
      setChecking(true);
      fetch(`/api/v1/marketing/services/${service.id}/availability?unit=${unit}&date=${date}`)
        .then((r) => r.json())
        .then((json) => { if (!cancelled) setAvailability(json.data ?? null); })
        .catch(() => { if (!cancelled) setAvailability(null); })
        .finally(() => { if (!cancelled) setChecking(false); });
    }, 250);
    return () => { cancelled = true; clearTimeout(t); };
  }, [date, unit, service.id]);

  const basePrice = Math.round((tier.prices[unit] ?? 0) * rate * 100) / 100;
  const addOn = upgrade?.requiresUpgrade ? Math.round(upgrade.addOn * usdRate * 100) / 100 : 0;
  const total = Math.round((basePrice + addOn) * 100) / 100;
  // Wallet credit is a USD balance — only usable when charging in USD (see
  // computeMarketingTotal's matching server-side gate).
  const walletUsable = currency === "USD";
  const walletApplied = walletUsable ? Math.round(Math.min(walletCredit, total) * 100) / 100 : 0;
  const remaining = Math.round((total - walletApplied) * 100) / 100;
  const fullyCoveredByWallet = remaining <= 0.001;
  const canBook = availability?.available && !busy && (role === "organizer" || !!projectId);
  const svcHighlights = service.highlights;

  const submit = async (paid?: { paypalOrderId: string } | RazorpayApproval) => {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/v1/marketing/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serviceId: service.id, role, tierKey: tier.key, unit, date, currency,
          ...(role === "creator" ? { projectId } : {}),
          ...(assets.length ? { assets: assets.map((a) => ({ url: a.url, filename: a.name, sizeBytes: a.size })) } : {}),
          paidVia: paid ? ("paypalOrderId" in paid ? "paypal" : "razorpay") : "wallet",
          ...(paid && "paypalOrderId" in paid ? { paypalOrderId: paid.paypalOrderId } : {}),
          ...(paid && "razorpayPaymentId" in paid
            ? {
                razorpayOrderId: paid.razorpayOrderId,
                razorpayPaymentId: paid.razorpayPaymentId,
                razorpaySignature: paid.razorpaySignature,
              }
            : {}),
        }),
      });
      if (res.ok) {
        setDone(true);
        onBooked();
      } else {
        const json = await res.json().catch(() => null);
        setError(json?.error?.message ?? "Failed to book. Please try again.");
      }
    } catch {
      setError("Failed to book. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const createRazorpayMarketingOrder = async () => {
    const res = await fetch("/api/v1/marketing/razorpay/create-order", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ serviceId: service.id, role, tierKey: tier.key, unit, currency }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error?.message ?? "Couldn't start Razorpay checkout.");
    return json.data as { orderId: string; amount: number; currency: string; keyId: string };
  };

  const handleRazorpayApprove = async (approval: RazorpayApproval) => {
    await submit(approval);
  };

  const createPayPalMarketingOrder = async () => {
    const res = await fetch("/api/v1/marketing/paypal/create-order", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ serviceId: service.id, role, tierKey: tier.key, unit, currency }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error?.message ?? "Couldn't start PayPal checkout.");
    return json.data.orderId as string;
  };

  const handlePayPalApprove = async (orderId: string) => {
    await submit({ paypalOrderId: orderId });
  };

  if (done) {
    return (
      <div className="max-w-lg mx-auto text-center space-y-4 py-10">
        <div className="w-14 h-14 rounded-full bg-[#1cac78]/10 flex items-center justify-center mx-auto">
          <svg className="w-7 h-7 text-[#1cac78]" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
        </div>
        <h2 className="font-serif text-xl font-bold text-slate-900 dark:text-white">Booking Received</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">We&apos;ve emailed you a confirmation with the invoice attached. Our team reviews every booking before it goes live, and you&apos;ll get another email the moment it&apos;s approved.</p>
        <button onClick={onBack} className="btn-red text-sm px-6 py-2.5">Back to Marketing</button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <button onClick={onBack} className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-800 dark:hover:text-white mb-3">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 12H5M12 19l-7-7 7-7" /></svg> Back
        </button>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">Checkout — {service.title}</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{tier.label} tier · billed per {unit}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left: date + project */}
        <div className="lg:col-span-2 space-y-6">
          {role === "creator" && (
            <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl overflow-hidden">
              <div className="px-5 py-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
                <h3 className="text-xs font-bold uppercase tracking-widest text-slate-500">Project to Promote</h3>
              </div>
              <div className="p-5">
                {projects.length === 0 ? (
                  <p className="text-xs text-slate-400">You don&apos;t have any projects yet.</p>
                ) : (
                  <select value={projectId} onChange={(e) => setProjectId(e.target.value)} className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3.5 py-2.5 text-sm text-slate-800 dark:text-white focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20">
                    {projects.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
                  </select>
                )}
              </div>
            </div>
          )}

          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl overflow-hidden">
            <div className="px-5 py-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-widest text-slate-500">Select Start Date</h3>
              <span className="text-[10px] font-bold text-slate-400 uppercase">/{unit}</span>
            </div>
            <div className="p-5 flex flex-col md:flex-row gap-6">
              <AvailabilityCalendar serviceId={service.id} unit={unit} slotsPerUnit={service.slotsPerUnit} value={date} onChange={setDate} />

              <div className="flex-1 min-w-0 md:border-l border-slate-100 dark:border-slate-800 md:pl-6 flex flex-col justify-center gap-4">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400 mb-1">Selected Start Date</p>
                  <p className="text-xl font-black text-slate-900 dark:text-white">{fmtDate(date)}</p>
                </div>

                <div>
                  {checking ? (
                    <p className="text-xs text-slate-400">Checking availability…</p>
                  ) : availability ? (
                    availability.available ? (
                      <div className="flex items-start gap-2 p-3 rounded-lg bg-emerald-500/5 border border-emerald-500/20">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1 shrink-0" />
                        <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400">Available — runs {fmtDate(date)} through {fmtDate(availability.endDate)}</p>
                      </div>
                    ) : (
                      <div className="flex items-start gap-2 p-3 rounded-lg bg-red-500/5 border border-red-500/20">
                        <span className="w-1.5 h-1.5 rounded-full bg-red-500 mt-1 shrink-0" />
                        <p className="text-xs font-bold text-red-500">Not available for this date — pick another date on the calendar.</p>
                      </div>
                    )
                  ) : null}
                </div>

                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Pick a start date on the calendar — dates already booked out for other {unit} placements show in red and can&apos;t be selected.
                </p>
              </div>
            </div>
          </div>

          {/* Promo creative upload */}
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl overflow-hidden">
            <div className="px-5 py-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-widest text-slate-500">Your Creative <span className="text-slate-400 font-medium normal-case">(optional)</span></h3>
              <span className="text-[10px] font-bold text-slate-400">{assets.length}/{MARKETING_ASSET_MAX_FILES}</span>
            </div>
            <div className="p-5 space-y-3">
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Upload the banners or promo images you want us to run for this placement. Images only, up to {MARKETING_ASSET_MAX_MB} MB each — {MARKETING_ASSET_MAX_FILES} files max. You can also send these to our team after booking.
              </p>

              {assets.length > 0 && (
                <div className="flex flex-wrap gap-2.5">
                  {assets.map((a, i) => (
                    <div key={i} className="relative w-24 h-24 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={a.url} alt={a.name} className="w-full h-full object-contain" />
                      <button
                        type="button"
                        onClick={() => removeAsset(i)}
                        className="absolute top-1 right-1 w-5 h-5 rounded-full bg-slate-950/70 text-white flex items-center justify-center hover:bg-slate-950"
                        aria-label={`Remove ${a.name}`}
                      >
                        <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                      </button>
                      <span className="absolute inset-x-0 bottom-0 px-1 py-0.5 bg-slate-950/60 text-[9px] text-white truncate">{(a.size / (1024 * 1024)).toFixed(1)} MB</span>
                    </div>
                  ))}
                </div>
              )}

              {assets.length < MARKETING_ASSET_MAX_FILES && (
                <label className="flex flex-col items-center justify-center gap-1.5 border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-lg py-6 cursor-pointer hover:border-primary/40 transition-colors">
                  <svg className="w-6 h-6 text-slate-400" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>
                  <span className="text-xs font-bold text-slate-500 dark:text-slate-400">Click to upload banners / images</span>
                  <span className="text-[10px] text-slate-400">PNG, JPG, WebP — up to {MARKETING_ASSET_MAX_MB} MB each</span>
                  <input type="file" accept={MARKETING_ASSET_ACCEPT} multiple className="hidden" onChange={handleAssetSelect} />
                </label>
              )}

              {assetError && <p className="text-[11px] font-semibold text-red-500">{assetError}</p>}
            </div>
          </div>

          {upgrade?.requiresUpgrade && (
            <div className="flex items-start gap-3 p-4 rounded-2xl border border-amber-500/30 bg-amber-500/5">
              <svg className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m0 3.75h.008v.008H12v-.008zM21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
              <div>
                <p className="text-xs font-bold text-amber-600 dark:text-amber-400">
                  You&apos;re on the {upgrade.fromTier[0].toUpperCase()}{upgrade.fromTier.slice(1)} plan
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                  {tier.label} pricing is unlocked by the {upgrade.toTier![0].toUpperCase()}{upgrade.toTier!.slice(1)} membership. The upgrade cost is added to this order below — your membership upgrades once the booking is approved.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Right: Order Summary (sticky) */}
        <div className="lg:sticky lg:top-24 space-y-6">
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl overflow-hidden">
            <div className="px-5 py-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
              <h3 className="text-xs font-bold uppercase tracking-widest text-slate-500">Order Summary</h3>
            </div>
            <div className="p-5 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-black text-slate-800 dark:text-white truncate">{service.title}</p>
                  <p className="text-xs text-slate-400">{tier.label} · per {unit}</p>
                </div>
                <p className="text-lg font-black text-slate-900 dark:text-white shrink-0">{formatMoney(basePrice, currency)}</p>
              </div>

              {svcHighlights.length > 0 && (
                <ul className="space-y-1.5 pt-3 border-t border-slate-100 dark:border-slate-800">
                  {svcHighlights.map((h) => (
                    <li key={h} className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                      <svg className="w-3.5 h-3.5 shrink-0 text-[#1cac78]" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                      {h}
                    </li>
                  ))}
                </ul>
              )}

              {upgrade?.requiresUpgrade && (
                <div className="flex items-center justify-between text-xs font-semibold text-amber-600 dark:text-amber-400 pt-3 border-t border-slate-100 dark:border-slate-800">
                  <span>Membership Upgrade ({upgrade.fromTier} → {upgrade.toTier})</span>
                  <span>+{formatMoney(addOn, currency)}</span>
                </div>
              )}

              <div className="flex items-center justify-between font-black text-base text-slate-900 dark:text-white border-t border-slate-100 dark:border-slate-800 pt-3">
                <span>Total</span>
                <span className="text-accent">{formatMoney(total, currency)}</span>
              </div>

              {walletApplied > 0 && (
                <div className="flex items-center justify-between text-xs font-semibold text-[#1cac78] pt-3 border-t border-slate-100 dark:border-slate-800">
                  <span>Wallet Credit Applied</span>
                  <span>-{formatMoney(walletApplied, currency)}</span>
                </div>
              )}

              <div className="flex items-center justify-between font-black text-base text-slate-900 dark:text-white">
                <span>{fullyCoveredByWallet ? "Now Payable" : "Remaining to Pay"}</span>
                <span className={fullyCoveredByWallet ? "text-[#1cac78]" : ""}>{formatMoney(remaining, currency)}</span>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl overflow-hidden">
            <div className="px-5 py-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
              <h3 className="text-xs font-bold uppercase tracking-widest text-slate-500">Payment Method</h3>
            </div>
            <div className="p-4 space-y-2.5">
              {/* Wallet — always shown (when usable), even at $0, so it's
                  clear whether a credit balance exists and how much of it is
                  being used. Hidden entirely for a non-USD checkout — the
                  wallet ledger is USD-only, see walletUsable above. */}
              {walletUsable && (
                <div
                  className={`w-full text-left rounded-lg border-2 px-3.5 py-3 flex items-center gap-3 transition-all ${walletApplied > 0
                    ? "border-[#1cac78]/50 bg-[#1cac78]/5"
                    : "border-slate-200 dark:border-slate-700 opacity-60"
                    }`}
                >
                  <div className="w-8 h-8 rounded-lg bg-[#1cac78]/10 text-[#1cac78] flex items-center justify-center shrink-0">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M3 10h18M7 15h1m4 0h6m-9 4h9a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" /></svg>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-slate-800 dark:text-slate-200">Wallet Balance</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {walletCredit > 0
                        ? (walletApplied > 0
                          ? `${formatMoney(walletApplied, currency)} of ${formatMoney(walletCredit, currency)} applied`
                          : `${formatMoney(walletCredit, currency)} available`)
                        : "No wallet balance available"}
                    </p>
                  </div>
                  {walletApplied > 0 && (
                    <svg className="w-4 h-4 text-[#1cac78] shrink-0" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                  )}
                </div>
              )}

              {!fullyCoveredByWallet && (
                <>
                  <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400 pt-1">Pay Remaining {formatMoney(remaining, currency)} With</p>
                  {(["razorpay", "paypal"] as const).map((gw) => (
                    <button
                      key={gw}
                      type="button"
                      onClick={() => setSelectedGateway(gw)}
                      className={`w-full text-left rounded-lg border-2 px-3.5 py-3 flex items-center gap-3 transition-all ${selectedGateway === gw ? "border-primary bg-primary/5" : "border-slate-200 dark:border-slate-700 hover:border-primary/40"}`}
                    >
                      <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 ${selectedGateway === gw ? "border-primary bg-primary" : "border-slate-300 dark:border-slate-600"}`}>
                        {selectedGateway === gw && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                      </div>
                      <span className="text-sm font-bold text-slate-800 dark:text-slate-200 capitalize">{gw}</span>
                    </button>
                  ))}
                </>
              )}
            </div>
          </div>

          {error && <p className="text-xs text-red-500 text-center">{error}</p>}

          {fullyCoveredByWallet ? (
            <button
              onClick={() => submit()}
              disabled={!canBook}
              className="w-full py-3.5 rounded-xl text-sm font-black text-white bg-gradient-to-r from-primary to-primary-dark hover:opacity-90 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {busy ? (
                <>
                  <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" /><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" /></svg>
                  Booking…
                </>
              ) : (
                `Confirm Booking — Now Payable ${formatMoney(0, currency)}`
              )}
            </button>
          ) : selectedGateway === "paypal" ? (
            <PayPalPayButton
              createOrder={createPayPalMarketingOrder}
              onApprove={handlePayPalApprove}
              onError={(msg) => msg && setError(msg)}
              disabled={!canBook}
            />
          ) : (
            <RazorpayPayButton
              amountLabel={formatMoney(remaining, currency)}
              description={`BoxOfficeZone marketing — ${service.title}`}
              createOrder={createRazorpayMarketingOrder}
              onApprove={handleRazorpayApprove}
              onError={(msg) => msg && setError(msg)}
              disabled={!canBook}
            />
          )}
          {remaining > 0 && (
            <ExtraGatewayButtons
              flow="marketing"
              amountLabel={formatMoney(remaining, currency)}
              returnPath={role === "creator" ? "/creator-dashboard?section=marketing" : "/organizer-dashboard?section=marketing"}
              disabled={!canBook}
              onError={(msg) => setError(msg)}
              payload={{
                serviceId: service.id,
                role,
                tierKey: tier.key,
                unit,
                date,
                currency,
                ...(role === "creator" && projectId ? { projectId } : {}),
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
}

/* ── Panel ──────────────────────────────────────────────── */
export default function MarketingServicesPanel({ role }: { role: "creator" | "organizer" }) {
  const [services, setServices] = useState<ServiceRow[] | null>(null);
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  // The catalog is priced by the admin in one reference currency; `currency`/
  // `rate` here are the buyer's own region's currency and the conversion
  // rate into it, auto-detected from their IP the same way ticket/donation/
  // submission checkout does (see /api/v1/currency/context). `rate` of 1
  // means no conversion is happening (visitor already in that currency, or
  // detection failed — safe fallback).
  const [currency, setCurrency] = useState("USD");
  const [rate, setRate] = useState(1);
  const [usdRate, setUsdRate] = useState(1);
  const [bookings, setBookings] = useState<BookingRow[] | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [actionNotice, setActionNotice] = useState("");
  const [activeCategory, setActiveCategory] = useState<Category>("");
  const [activeTierKey, setActiveTierKey] = useState<string>("standard");
  const [userPickedTier, setUserPickedTier] = useState(false);
  const [checkout, setCheckout] = useState<{ service: ServiceRow; tier: Tier; unit: Unit } | null>(null);

  const handleTierClick = (key: string) => {
    setUserPickedTier(true);
    setActiveTierKey(key);
  };

  const loadBookings = () => {
    fetch(`/api/v1/marketing/bookings?role=${role}`)
      .then(async (r) => {
        const json = await r.json().catch(() => null);
        if (!r.ok) throw new Error(json?.error?.message ?? "Couldn't load your bookings.");
        setBookings(json?.data ?? []);
      })
      .catch((err) => {
        setBookings([]);
        setActionError(err instanceof Error && err.message ? err.message : "Couldn't load your bookings.");
      });
  };

  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const cancelBooking = async (id: string) => {
    if (!window.confirm("Request cancellation of this booking? It's sent to admin for review.")) return;
    setCancellingId(id);
    setActionError("");
    setActionNotice("");
    try {
      const res = await fetch(`/api/v1/marketing/bookings/${id}/cancel`, { method: "PATCH" });
      if (res.ok) {
        setActionNotice("Cancellation request sent — pending admin review.");
        loadBookings();
      } else {
        const json = await res.json().catch(() => null);
        setActionError(json?.error?.message ?? "Something went wrong.");
      }
    } catch {
      setActionError("Couldn't reach the server. Please try again.");
    } finally {
      setCancellingId(null);
    }
  };

  const loadCatalog = () => {
    setLoadError("");
    fetch(`/api/v1/marketing/services?role=${role}`)
      .then(async (r) => {
        const json = await r.json().catch(() => null);
        if (!r.ok) throw new Error(json?.error?.message ?? "Couldn't load marketing services.");
        const svc: ServiceRow[] = json?.data?.services ?? [];
        const cats: CategoryRow[] = json?.data?.categories ?? [];
        // Only surface categories that actually have a service for this role.
        const withServices = cats.filter((c) => svc.some((s) => s.category === c.key));
        setServices(svc);
        setCategories(withServices);
        setActiveCategory((prev) => (prev && withServices.some((c) => c.key === prev) ? prev : withServices[0]?.key ?? ""));

        const baseCurrency = json?.data?.currency ?? "USD";
        fetch(`/api/v1/currency/context?currency=${encodeURIComponent(baseCurrency)}`)
          .then((cr) => cr.json())
          .then((ctxJson) => {
            setCurrency(ctxJson.data?.visitorCurrency ?? baseCurrency);
            setRate(ctxJson.data?.rate ?? 1);
            setUsdRate(ctxJson.data?.usdRate ?? 1);
          })
          .catch(() => {
            setCurrency(baseCurrency);
            setRate(1);
            setUsdRate(1);
          });
      })
      .catch((err) => {
        setServices([]);
        setCategories([]);
        setLoadError(err instanceof Error && err.message ? err.message : "Couldn't load marketing services. Please try again.");
      });
    loadBookings();
    if (role === "creator") {
      fetch("/api/v1/projects/me")
        .then(async (r) => {
          const json = await r.json().catch(() => null);
          if (!r.ok) return;
          setProjects((json?.data ?? []).map((p: { id: string; title: string }) => ({ id: p.id, title: p.title })));
        })
        .catch(() => setProjects([]));
    }
  };

  useEffect(() => {
    const t = setTimeout(loadCatalog, 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [role]);

  // Defaults the tier selector to whatever plan the user is actually on —
  // Pro/Premium members see their own pricing without having to pick it
  // manually — but only until they actively choose a different tier
  // themselves (e.g. to preview/buy a higher tier, which triggers the
  // membership-upgrade add-on at checkout below).
  useEffect(() => {
    if (userPickedTier) return;
    fetch(`/api/v1/${role}/membership`)
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        const planId = json?.data?.planId;
        if (planId === "pro" || planId === "premium") setActiveTierKey(planId);
      })
      .catch(() => {});
  }, [role, userPickedTier]);

  // Master tier list — union of tier keys/labels seen across the catalog,
  // in the conventional Standard → Pro → Premium → Student order, plus any
  // custom tiers an admin added, appended after.
  const availableTiers = useMemo(() => {
    const order = ["standard", "pro", "premium", "student"];
    const byKey = new Map<string, string>();
    for (const s of services ?? []) for (const t of s.tiers) if (!byKey.has(t.key)) byKey.set(t.key, t.label);
    const keys = [...byKey.keys()].sort((a, b) => {
      const ai = order.indexOf(a), bi = order.indexOf(b);
      if (ai === -1 && bi === -1) return a.localeCompare(b);
      if (ai === -1) return 1;
      if (bi === -1) return -1;
      return ai - bi;
    });
    return keys.map((k) => ({ key: k, label: byKey.get(k)! }));
  }, [services]);

  // Falls back to the first available tier whenever the chosen key isn't in
  // the catalog yet (initial "standard" before data loads, or an admin
  // removed that tier) — derived instead of synced via effect/setState.
  const resolvedTierKey = availableTiers.some((t) => t.key === activeTierKey) ? activeTierKey : (availableTiers[0]?.key ?? activeTierKey);

  const visibleServices = useMemo(() => (services ?? []).filter((s) => s.category === activeCategory), [services, activeCategory]);
  const categoryByKey = useMemo(() => new Map(categories.map((c) => [c.key, c])), [categories]);
  const activeTierStyle = TIER_STYLE[resolvedTierKey] ?? DEFAULT_TIER_STYLE;
  const activeTierLabel = availableTiers.find((t) => t.key === resolvedTierKey)?.label ?? "Standard";

  const heroCopy = role === "organizer"
    ? { eyebrow: "Festival Marketing", title: "Promote Your Festival", body: "Increase submissions with BoxOfficeZone's targeted marketing tools. Connect with creators and submitters worldwide, track your spend, and give your event the visibility it deserves." }
    : { eyebrow: "Project Marketing", title: "Promote Your Project", body: "Increase visibility with BoxOfficeZone's targeted marketing tools. Connect with festival organizers worldwide, track your spend, and give your project the exposure it deserves." };

  if (checkout) {
    return (
      <div className="space-y-6">
        <CheckoutView
          role={role}
          service={checkout.service}
          tier={checkout.tier}
          unit={checkout.unit}
          projects={projects}
          currency={currency}
          rate={rate}
          usdRate={usdRate}
          onBack={() => { setCheckout(null); loadBookings(); }}
          onBooked={loadBookings}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-lg bg-gradient-to-br from-[#0f0a2b] via-[#0d1f4a] to-primary-dark p-6 sm:p-8">
        <div className="absolute inset-0 opacity-[0.04]" style={{ backgroundImage: "repeating-linear-gradient(-45deg,#fff 0,#fff 1px,transparent 0,transparent 50%)", backgroundSize: "18px 18px" }} />
        <div className="relative z-10">
          <p className="text-[10px] font-black text-accent uppercase tracking-widest mb-2">{heroCopy.eyebrow}</p>
          <h1 className="text-2xl sm:text-3xl font-black text-white mb-2 leading-tight">{heroCopy.title}</h1>
          <p className="text-sm text-white/60 max-w-xl mb-6">{heroCopy.body}</p>

        </div>
      </div>

      {loadError && (
        <div role="alert" className="flex items-center justify-between gap-3 rounded-xl border border-red-200 dark:border-red-900/40 bg-red-50/70 dark:bg-red-950/30 px-4 py-3 text-xs text-red-700 dark:text-red-300">
          <span className="font-semibold">{loadError}</span>
          <button type="button" onClick={loadCatalog} className="px-3 py-1 rounded-lg border border-red-200 dark:border-red-800 font-bold hover:bg-red-100/60 dark:hover:bg-red-900/30 shrink-0">Retry</button>
        </div>
      )}
      {actionError && (
        <div role="alert" className="flex items-center justify-between gap-3 rounded-xl border border-red-200 dark:border-red-900/40 bg-red-50/70 dark:bg-red-950/30 px-4 py-3 text-xs text-red-700 dark:text-red-300">
          <span>{actionError}</span>
          <button type="button" onClick={() => setActionError("")} className="font-bold hover:underline shrink-0">Dismiss</button>
        </div>
      )}
      {actionNotice && (
        <div role="status" className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 dark:border-emerald-900/40 bg-emerald-50/70 dark:bg-emerald-950/30 px-4 py-3 text-xs text-emerald-700 dark:text-emerald-300">
          <span>{actionNotice}</span>
          <button type="button" onClick={() => setActionNotice("")} className="font-bold hover:underline shrink-0">Dismiss</button>
        </div>
      )}

      {services === null ? <MarketingSkeleton /> : (
      <>
      {/* Tier selector */}
      {availableTiers.length > 0 && (
        <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-lg border ${activeTierStyle.bg}`}>
          <div className="flex items-start gap-3">
            <div className={`w-9 h-9 rounded-lg ${activeTierStyle.bg} flex items-center justify-center shrink-0`}>
              <svg className={`w-5 h-5 ${activeTierStyle.color}`} fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M5 2a2 2 0 00-2 2v14l3.5-2 3.5 2 3.5-2 3.5 2V4a2 2 0 00-2-2H5zm2.5 3a1.5 1.5 0 100 3 1.5 1.5 0 000-3zm6.207.293a1 1 0 00-1.414 0l-6 6a1 1 0 101.414 1.414l6-6a1 1 0 000-1.414zM12.5 10a1.5 1.5 0 100 3 1.5 1.5 0 000-3z" clipRule="evenodd" /></svg>
            </div>
            <div>
              <p className={`text-sm font-black ${activeTierStyle.color}`}>Viewing {activeTierLabel} pricing</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Prices below reflect the {activeTierLabel} tier. If this is above your current plan, the upgrade cost is added automatically at checkout.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 bg-white/60 dark:bg-slate-800/60 rounded-lg p-1 shrink-0 flex-wrap">
            {availableTiers.map((t) => {
              const style = TIER_STYLE[t.key] ?? DEFAULT_TIER_STYLE;
              return (
                <button key={t.key} onClick={() => handleTierClick(t.key)}
                  className={`px-3 py-1.5 rounded-md text-[10px] font-black whitespace-nowrap transition-colors border ${resolvedTierKey === t.key ? `${style.bg} ${style.color} shadow-sm` : "border-transparent text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"}`}>
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Category tabs */}
      {categories.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {categories.map((cat) => {
            const isActive = activeCategory === cat.key;
            const count = (services ?? []).filter((s) => s.category === cat.key).length;
            return (
              <button key={cat.id} onClick={() => setActiveCategory(cat.key)}
                className={`group relative flex flex-row items-center gap-3 p-5 rounded-lg border text-left transition-all duration-200 w-full ${isActive ? "shadow-md" : "hover:shadow-sm hover:scale-[1.01]"}`}
                style={{ borderColor: isActive ? cat.color : `${cat.color}33`, backgroundColor: isActive ? `${cat.color}1f` : `${cat.color}0d` }}>
                <div className="w-11 h-11 rounded-xl flex items-center justify-center transition-all shrink-0 overflow-hidden"
                  style={isActive ? { backgroundColor: cat.color, color: "#fff" } : softBg(cat.color)}>
                  <CategoryBadge category={cat} className="w-6 h-6" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <p className={`text-sm font-black transition-colors ${isActive ? "text-slate-900 dark:text-white" : "text-slate-700 dark:text-slate-300"}`}>{cat.label}</p>
                    <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${isActive ? "bg-white/30 text-slate-800 dark:text-white" : "bg-slate-200/80 dark:bg-slate-700/80 text-slate-500 dark:text-slate-400"}`}>{count} service{count !== 1 ? "s" : ""}</span>
                  </div>
                  <p className={`text-[11px] leading-relaxed ${isActive ? "text-slate-600 dark:text-slate-300" : "text-slate-400"}`}>{cat.description}</p>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Service cards */}
      <div className="space-y-4">
        {visibleServices.length === 0 ? (
          <div className="glass rounded-lg p-8 text-center text-sm text-slate-400">No services in this category yet.</div>
        ) : (
          visibleServices.map((svc) => (
            <ServiceCard key={svc.id} svc={svc} category={categoryByKey.get(svc.category)} activeTierKey={resolvedTierKey} currency={currency} rate={rate} onReserve={(service, tier, unit) => setCheckout({ service, tier, unit })} />
          ))
        )}
      </div>
      </>
      )}

      {/* My Bookings */}
      <div className="glass rounded-lg border border-slate-200/60 dark:border-slate-800/80 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800/60 bg-slate-50/50 dark:bg-slate-900/20">
          <p className="text-sm font-black text-slate-800 dark:text-white">My Bookings</p>
          <p className="text-[11px] text-slate-400 mt-0.5">Requests you&apos;ve submitted and their review status.</p>
        </div>
        <div className="divide-y divide-slate-100 dark:divide-slate-800/60">
          {!bookings || bookings.length === 0 ? (
            <p className="px-5 py-6 text-sm text-slate-400 text-center">No bookings yet.</p>
          ) : (
            bookings.map((b) => {
              const total = Number(b.price) + (b.requiresUpgrade ? Number(b.upgradeAddOn ?? 0) : 0);
              return (
                <div key={b.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="text-xs font-bold text-slate-800 dark:text-white truncate">{b.service.title}</p>
                      <span className="text-[9px] font-black px-1.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-700 text-slate-500 capitalize shrink-0">{b.tierLabel} · /{b.unit}</span>
                    </div>
                    <p className="text-[10px] text-slate-400 mt-0.5">
                      {fmtDate(b.startDate)} – {fmtDate(b.endDate)}{b.requiresUpgrade ? " · incl. membership upgrade" : ""}
                      {b.assetCount ? ` · ${b.assetCount} creative file${b.assetCount === 1 ? "" : "s"} uploaded` : ""}
                    </p>
                    {b.reviewNote && <p className="text-[10px] text-slate-400 mt-0.5">Note: {b.reviewNote}</p>}
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-sm font-black text-slate-800 dark:text-white">{formatMoney(total, b.currency)}</span>
                    <span className={`text-[10px] font-black uppercase px-2 py-1 rounded-full ${STATUS_STYLE[b.status]}`}>{b.status}</span>
                    {(b.status === "pending" || b.status === "approved") && (
                      <button
                        onClick={() => cancelBooking(b.id)}
                        disabled={cancellingId === b.id}
                        className="text-[10px] font-bold text-[#e22635] hover:underline disabled:opacity-50"
                      >
                        {cancellingId === b.id ? "Cancelling…" : "Cancel"}
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
