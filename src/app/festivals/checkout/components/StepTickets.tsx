"use client";

import CatalogError from "@/components/CatalogError";
import { useState, useEffect } from "react";
import type { Festival } from "@/lib/data";
import type { SelectedTicket, CheckoutCurrency } from "./CheckoutClient";
import { groupDateGroupsByDate, type TicketColor, type TicketOption, type TicketDateGroup, type TicketConfig, type VenueOption, type ProgramFile } from "@/lib/ticket-mapper";
import { usePageDict } from "@/context/LanguageContext";
import { pageDictionaries } from "@/lib/i18n/pages/festivalCheckout";
import type { Dict } from "@/lib/i18n/pages/festivalCheckout/en";

/* ── Icons ── */
function IconClock() {
  return (
    <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" />
    </svg>
  );
}
function IconArrow() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path d="M5 12h14M12 5l7 7-7 7" />
    </svg>
  );
}

/* ── Color map for frosted-glass ticket pass tiers ── */
const COLOR_STYLES: Record<TicketColor, {
  defaultBorder: string;
  defaultBg: string;
  hoverBorder: string;
  hoverBg: string;
  activeBorder: string;
  activeBg: string;
  badgeBg: string;
  badgeText: string;
  perkDot: string;
  accentText: string;
  checkboxBg: string;
  glow: string;
  aura: string;
  rail: string;
}> = {
  gold: {
    defaultBorder: "border-amber-400/35 dark:border-amber-400/30",
    defaultBg: "bg-gradient-to-br from-amber-400/[0.08] via-white/55 to-amber-500/[0.08] dark:from-amber-500/[0.12] dark:via-slate-900/55 dark:to-amber-600/[0.05] backdrop-blur-xl",
    hoverBorder: "hover:border-amber-400/75 dark:hover:border-amber-400/70",
    hoverBg: "hover:from-amber-400/[0.13] hover:to-amber-500/[0.12]",
    activeBorder: "border-amber-500 dark:border-amber-400 ring-2 ring-amber-400/30",
    activeBg: "bg-gradient-to-br from-amber-400/[0.18] via-white/65 to-amber-500/[0.14] dark:from-amber-500/24 dark:via-slate-900/65 dark:to-amber-600/14 backdrop-blur-2xl",
    badgeBg: "bg-amber-500/15 backdrop-blur-md",
    badgeText: "text-amber-700 dark:text-amber-300 border border-amber-400/35",
    perkDot: "bg-amber-500",
    accentText: "text-amber-600 dark:text-amber-300",
    checkboxBg: "bg-amber-500 border-amber-400",
    glow: "shadow-[0_14px_40px_rgba(245,158,11,0.25)] dark:shadow-[0_16px_44px_rgba(245,158,11,0.22)]",
    aura: "bg-amber-400/25",
    rail: "from-amber-300 via-amber-500 to-orange-500",
  },
  blue: {
    defaultBorder: "border-sky-400/35 dark:border-sky-400/30",
    defaultBg: "bg-gradient-to-br from-sky-400/[0.08] via-white/55 to-indigo-500/[0.08] dark:from-sky-500/[0.12] dark:via-slate-900/55 dark:to-indigo-600/[0.05] backdrop-blur-xl",
    hoverBorder: "hover:border-sky-400/75 dark:hover:border-sky-400/70",
    hoverBg: "hover:from-sky-400/[0.13] hover:to-indigo-500/[0.12]",
    activeBorder: "border-sky-500 dark:border-sky-400 ring-2 ring-sky-400/30",
    activeBg: "bg-gradient-to-br from-sky-400/[0.18] via-white/65 to-indigo-500/[0.14] dark:from-sky-500/24 dark:via-slate-900/65 dark:to-indigo-600/14 backdrop-blur-2xl",
    badgeBg: "bg-sky-500/15 backdrop-blur-md",
    badgeText: "text-sky-700 dark:text-sky-300 border border-sky-400/35",
    perkDot: "bg-sky-500",
    accentText: "text-sky-600 dark:text-sky-300",
    checkboxBg: "bg-sky-500 border-sky-400",
    glow: "shadow-[0_14px_40px_rgba(56,189,248,0.25)] dark:shadow-[0_16px_44px_rgba(56,189,248,0.22)]",
    aura: "bg-sky-400/25",
    rail: "from-sky-300 via-blue-500 to-indigo-500",
  },
  emerald: {
    defaultBorder: "border-emerald-400/35 dark:border-emerald-400/30",
    defaultBg: "bg-gradient-to-br from-emerald-400/[0.08] via-white/55 to-teal-500/[0.08] dark:from-emerald-500/[0.12] dark:via-slate-900/55 dark:to-teal-600/[0.05] backdrop-blur-xl",
    hoverBorder: "hover:border-emerald-400/75 dark:hover:border-emerald-400/70",
    hoverBg: "hover:from-emerald-400/[0.13] hover:to-teal-500/[0.12]",
    activeBorder: "border-emerald-500 dark:border-emerald-400 ring-2 ring-emerald-400/30",
    activeBg: "bg-gradient-to-br from-emerald-400/[0.18] via-white/65 to-teal-500/[0.14] dark:from-emerald-500/24 dark:via-slate-900/65 dark:to-teal-600/14 backdrop-blur-2xl",
    badgeBg: "bg-emerald-500/15 backdrop-blur-md",
    badgeText: "text-emerald-700 dark:text-emerald-300 border border-emerald-400/35",
    perkDot: "bg-emerald-500",
    accentText: "text-emerald-600 dark:text-emerald-300",
    checkboxBg: "bg-emerald-500 border-emerald-400",
    glow: "shadow-[0_14px_40px_rgba(16,185,129,0.25)] dark:shadow-[0_16px_44px_rgba(16,185,129,0.22)]",
    aura: "bg-emerald-400/25",
    rail: "from-emerald-300 via-emerald-500 to-teal-500",
  },
  purple: {
    defaultBorder: "border-violet-400/35 dark:border-violet-400/30",
    defaultBg: "bg-gradient-to-br from-violet-400/[0.08] via-white/55 to-fuchsia-500/[0.08] dark:from-violet-500/[0.12] dark:via-slate-900/55 dark:to-fuchsia-600/[0.05] backdrop-blur-xl",
    hoverBorder: "hover:border-violet-400/75 dark:hover:border-violet-400/70",
    hoverBg: "hover:from-violet-400/[0.13] hover:to-fuchsia-500/[0.12]",
    activeBorder: "border-violet-500 dark:border-violet-400 ring-2 ring-violet-400/30",
    activeBg: "bg-gradient-to-br from-violet-400/[0.18] via-white/65 to-fuchsia-500/[0.14] dark:from-violet-500/24 dark:via-slate-900/65 dark:to-fuchsia-600/14 backdrop-blur-2xl",
    badgeBg: "bg-violet-500/15 backdrop-blur-md",
    badgeText: "text-violet-700 dark:text-violet-300 border border-violet-400/35",
    perkDot: "bg-violet-500",
    accentText: "text-violet-600 dark:text-violet-300",
    checkboxBg: "bg-violet-500 border-violet-400",
    glow: "shadow-[0_14px_40px_rgba(139,92,246,0.26)] dark:shadow-[0_16px_44px_rgba(139,92,246,0.24)]",
    aura: "bg-violet-400/25",
    rail: "from-violet-400 via-purple-500 to-fuchsia-500",
  },
};

/* ── Venue selector card ── */
function VenueCard({
  venue,
  isSelected,
  onClick,
}: {
  venue: VenueOption;
  isSelected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`group relative overflow-hidden flex flex-col items-start gap-1 px-5 py-4 rounded-2xl border backdrop-blur-xl transition-all duration-300 text-left cursor-pointer ${isSelected
        ? "border-primary/70 dark:border-violet-400/70 bg-gradient-to-br from-primary/15 via-white/75 to-purple-500/10 dark:from-violet-500/22 dark:via-slate-900/70 dark:to-fuchsia-500/10 shadow-[0_10px_28px_rgba(113,53,230,0.18),inset_0_1px_0_rgba(255,255,255,0.4)]"
        : "border-slate-200/75 dark:border-white/12 bg-white/60 dark:bg-slate-900/45 hover:border-primary/40 dark:hover:border-violet-400/40 hover:bg-white/80 dark:hover:bg-slate-900/65 shadow-sm"
        }`}
    >
      <span className={`text-sm font-extrabold leading-tight tracking-tight ${isSelected ? "text-slate-900 dark:text-white" : "text-slate-700 dark:text-slate-200"
        }`}>
        {venue.name}
      </span>
      {venue.address && (
        <span className={`text-[11px] font-medium ${isSelected ? "text-primary/90 dark:text-violet-300" : "text-slate-500 dark:text-slate-400"
          }`}>
          {venue.address}
        </span>
      )}
    </button>
  );
}

/* ── Date selector card ── */
function DateCard({
  label,
  title,
  isSelected,
  onClick,
}: {
  label: string;
  title?: string | null;
  isSelected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`shrink-0 flex flex-col items-center gap-1 px-6 py-4 rounded-2xl border backdrop-blur-xl transition-all duration-300 min-w-[128px] text-center cursor-pointer ${isSelected
        ? "border-primary/70 dark:border-violet-400/70 bg-gradient-to-br from-primary/16 via-white/75 to-purple-500/12 dark:from-violet-500/24 dark:via-slate-900/70 dark:to-fuchsia-500/12 shadow-[0_10px_28px_rgba(113,53,230,0.2),inset_0_1px_0_rgba(255,255,255,0.4)] scale-[1.02]"
        : "border-slate-200/75 dark:border-white/12 bg-white/60 dark:bg-slate-900/45 hover:border-primary/40 dark:hover:border-violet-400/40 hover:bg-white/80 dark:hover:bg-slate-900/65 shadow-sm"
        }`}
    >
      {title && (
        <span className={`text-[10px] font-black uppercase tracking-wider ${isSelected ? "text-primary dark:text-violet-300" : "text-slate-400 dark:text-slate-400"}`}>
          {title}
        </span>
      )}
      <span className={`text-base font-extrabold leading-tight tracking-tight ${isSelected ? "text-slate-900 dark:text-white" : "text-slate-700 dark:text-slate-200"
        }`}>
        {label}
      </span>
    </button>
  );
}

/* ── Time selector card ── */
function TimeCard({
  label,
  isSelected,
  onClick,
}: {
  label: string;
  isSelected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`shrink-0 flex items-center gap-1.5 px-5 py-3 rounded-2xl border backdrop-blur-xl transition-all duration-300 min-w-[120px] justify-center cursor-pointer ${isSelected
        ? "border-primary/70 dark:border-violet-400/70 bg-gradient-to-br from-primary/16 via-white/75 to-purple-500/12 dark:from-violet-500/24 dark:via-slate-900/70 dark:to-fuchsia-500/12 shadow-[0_10px_28px_rgba(113,53,230,0.2),inset_0_1px_0_rgba(255,255,255,0.4)] scale-[1.02]"
        : "border-slate-200/75 dark:border-white/12 bg-white/60 dark:bg-slate-900/45 hover:border-primary/40 dark:hover:border-violet-400/40 hover:bg-white/80 dark:hover:bg-slate-900/65 shadow-sm"
        }`}
    >
      <IconClock />
      <span className={`text-sm font-extrabold leading-tight tracking-tight ${isSelected ? "text-slate-900 dark:text-white" : "text-slate-700 dark:text-slate-200"
        }`}>
        {label}
      </span>
    </button>
  );
}

/* ── Ticket type row (Frosted Glass Pass Card) ── */
function TicketRow({
  option,
  quantity,
  onQuantityChange,
  t,
  symbol,
}: {
  option: TicketOption;
  quantity: number;
  onQuantityChange: (qty: number) => void;
  t: Dict;
  symbol: string;
}) {
  const c = COLOR_STYLES[option.color];
  const isSoldOut = option.availability === "sold-out";
  const isLimited = option.availability === "limited";

  return (
    <div
      data-selected={quantity > 0}
      className={`group relative ticket-choice w-full text-left rounded-2xl border transition-all duration-300 overflow-hidden outline-none focus-visible:ring-2 focus-visible:ring-primary/50 focus-visible:border-primary ${isSoldOut
        ? "border-slate-200/60 dark:border-slate-800/70 bg-slate-100/50 dark:bg-slate-900/35 backdrop-blur-md cursor-not-allowed opacity-75"
        : quantity > 0
          ? `${c.activeBorder} ${c.activeBg} ${c.glow} scale-[1.01]`
          : `${c.defaultBorder} ${c.defaultBg} ${c.hoverBorder} ${c.hoverBg} hover:-translate-y-0.5`
        }`}
    >
      {/* Left holographic accent rail */}
      {!isSoldOut && (
        <div className={`pointer-events-none absolute inset-y-0 left-0 w-1 bg-linear-to-b ${c.rail} opacity-80`} />
      )}
      {/* Specular ambient glass highlight */}
      {!isSoldOut && (
        <div className={`pointer-events-none absolute -right-10 -top-10 w-36 h-36 rounded-full blur-2xl transition-opacity duration-300 ${c.aura} ${quantity > 0 ? "opacity-90" : "opacity-35 group-hover:opacity-75"}`} />
      )}

      <button
        type="button"
        className="absolute inset-0 z-10 rounded-[inherit]"
        aria-label={`${option.name}, ${symbol}${option.price}`}
        aria-pressed={quantity > 0}
        disabled={isSoldOut}
        onClick={() => onQuantityChange(quantity > 0 ? 0 : 1)}
      />
      <div className="relative flex flex-col sm:flex-row sm:items-center gap-4 p-5 sm:p-6">
        <div className="flex items-start gap-4 flex-1 min-w-0">
          {/* Checkbox indicator */}
          <div className={`mt-1 w-5.5 h-5.5 rounded-lg border-2 flex items-center justify-center shrink-0 transition-all backdrop-blur-md ${quantity > 0 && !isSoldOut
            ? `${c.checkboxBg} text-white shadow-md scale-105`
            : "border-slate-300/80 dark:border-white/25 bg-white/70 dark:bg-slate-900/60"
            }`}>
            {quantity > 0 && !isSoldOut && (
              <svg className="w-3.5 h-3.5 text-white stroke-[3.5]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            )}
          </div>

          {/* Content */}
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <h3 className={`text-base sm:text-lg font-black tracking-tight transition-colors duration-200 ${isSoldOut
                ? "text-slate-500 dark:text-slate-400"
                : quantity > 0
                  ? `${c.accentText}`
                  : "text-slate-900 dark:text-white"}`}>
                {option.name}
              </h3>
              {isLimited && !isSoldOut && (
                <span className={`inline-flex items-center gap-1 text-[9px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full ${c.badgeText} ${c.badgeBg}`}>
                  <span className={`w-1.5 h-1.5 rounded-full animate-pulse ${c.perkDot}`} />
                  {t.tickets.limited}
                </span>
              )}
              {isSoldOut && (
                <span className="text-[9px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-slate-200/80 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300">
                  {t.tickets.soldOut}
                </span>
              )}
            </div>

            {option.description && (
              <p className="text-xs text-slate-600 dark:text-slate-300/90 leading-relaxed mb-3.5 max-w-xl">{option.description}</p>
            )}

            <div className="flex flex-wrap gap-2">
              {option.perks.map((p) => (
                <span
                  key={p}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-white/55 dark:bg-white/[0.06] border border-slate-200/70 dark:border-white/10 backdrop-blur-md text-slate-700 dark:text-slate-200"
                >
                  <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${c.perkDot}`} />
                  {p}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Perforated ticket-stub divider with circular notches & mini QR motif on desktop */}
        <div className="hidden sm:flex flex-col items-center justify-center ticket-stub-divider self-stretch w-px border-l border-dashed border-slate-300/80 dark:border-white/20 mx-2 pl-4 pr-1">
          <svg
            aria-hidden
            className="w-6 h-6 text-slate-400/55 dark:text-violet-300/40 shrink-0"
            viewBox="0 0 24 24"
            fill="currentColor"
          >
            <path d="M3 3h7v7H3V3zm2 2v3h3V5H5zm9-2h7v7h-7V3zm2 2v3h3V5h-3zM3 14h7v7H3v-7zm2 2v3h3v-3H5zm9-2h2v2h-2v-2zm4 0h3v2h-3v-2zm-4 4h2v3h-2v-3zm4 1h3v2h-3v-2zm-2-2h2v2h-2v-2z" />
          </svg>
        </div>

        {/* Price & Quantity Selector */}
        <div className="flex sm:flex-col items-center sm:items-end justify-between gap-4 shrink-0 sm:min-w-[118px] pt-2 sm:pt-0 border-t sm:border-t-0 border-dashed border-slate-300/60 dark:border-white/10">
          <div className="sm:text-right">
            <span className={`text-2xl sm:text-3xl font-black tracking-tight ${isSoldOut
              ? "text-slate-500 dark:text-slate-400"
              : quantity > 0
                ? `${c.accentText}`
                : "text-slate-900 dark:text-white"}`}>
              {symbol}{option.price}
            </span>
            <div className="text-[10px] text-slate-500 dark:text-slate-400 font-semibold uppercase tracking-wider">{t.tickets.perTicket}</div>
          </div>

          {!isSoldOut && (
            <div className={`relative z-20 flex items-center gap-1.5 p-1 rounded-full border backdrop-blur-xl shadow-sm transition-all duration-300 ${quantity > 0
              ? "border-white/50 dark:border-white/20 bg-white/80 dark:bg-slate-900/80 shadow-md"
              : "bg-white/60 dark:bg-slate-800/65 border-slate-200/80 dark:border-white/12"}`}>
              <button
                type="button"
                onClick={() => onQuantityChange(Math.max(0, quantity - 1))}
                aria-label={`Decrease ${option.name} quantity`}
                disabled={quantity === 0}
                className={`w-7 h-7 rounded-full flex items-center justify-center border shadow-xs transition-colors text-xs font-bold cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed ${quantity > 0
                  ? "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700"
                  : "bg-white/80 dark:bg-slate-750 border-slate-200 dark:border-slate-700 text-slate-400 dark:text-slate-400"}`}
              >
                –
              </button>
              <span aria-live="polite" className={`w-5.5 text-center text-xs font-black transition-all ${quantity > 0 ? `${c.accentText} scale-110` : "text-slate-500 dark:text-slate-300"}`}>
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => onQuantityChange(Math.min(10, option.remaining, quantity + 1))}
                aria-label={`Increase ${option.name} quantity`}
                disabled={quantity >= Math.min(10, option.remaining)}
                className={`w-7 h-7 rounded-full flex items-center justify-center border shadow-xs transition-colors text-xs font-bold cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed ${quantity > 0
                  ? `${c.checkboxBg} border-transparent text-white hover:brightness-110`
                  : "bg-white dark:bg-slate-700 border-slate-200 dark:border-slate-600 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-650"}`}
              >
                +
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ── Main component ── */
export default function StepTickets({
  fest,
  selectedTickets,
  onSelect,
  onContinue,
  currencyCtx,
}: {
  fest: Festival;
  selectedTickets: SelectedTicket[];
  onSelect: (tickets: SelectedTicket[]) => void;
  onContinue: () => void;
  currencyCtx: CheckoutCurrency;
}) {
  const { rate, visitorSymbol: symbol } = currencyCtx;
  const convert = (n: number) => Math.round(n * rate * 100) / 100;
  const t = usePageDict(pageDictionaries);
  const [requestFailed, setRequestFailed] = useState(false);
  const [request, retry] = useState(0);
  const [config, setConfig] = useState<TicketConfig | null>(null);
  const [venues, setVenues] = useState<VenueOption[]>([]);
  const [programs, setPrograms] = useState<ProgramFile[]>([]);
  const [loading, setLoading] = useState(Boolean(fest.slug));
  const [selectedVenueId, setSelectedVenueId] = useState<string | null>(null);
  const [selectedDateIdx, setSelectedDateIdx] = useState(0);
  const [selectedTimeIdx, setSelectedTimeIdx] = useState(0);
  const [quantities, setQuantities] = useState<Record<string, number>>(() => {
    const initial: Record<string, number> = {};
    selectedTickets.forEach((t) => {
      initial[t.id] = t.quantity;
    });
    return initial;
  });

  useEffect(() => {
    if (!fest.slug) return;
    const controller = new AbortController();
    fetch(`/api/v1/festivals/${fest.slug}/tickets`, { signal: controller.signal })
      .then(res => {
        if (!res.ok) throw new Error("Could not load tickets");
        return res.json();
      })
      .then((json) => {
        setConfig(json.data ?? { dateGroups: [] });
        setVenues(json.data?.venues ?? []);
        setPrograms(json.data?.programs ?? []);
      })
      .catch(() => { if (!controller.signal.aborted) setRequestFailed(true); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [fest.slug, request]);

  const selectedVenue = venues.find((v) => v.id === selectedVenueId) ?? null;
  const requiresVenueSelection = venues.length > 0;

  const visibleDateGroups = (config?.dateGroups ?? []).filter((dg) => {
    if (!requiresVenueSelection) return true;
    if (!selectedVenue) return false;
    return dg.venueId === null || dg.venueId === selectedVenue.id;
  });

  const dateOptions = groupDateGroupsByDate(visibleDateGroups);
  const selectedDateOption = dateOptions[selectedDateIdx];
  const timesForDate = selectedDateOption?.times ?? [];
  // No organizer-set time on any slot for this date — there's nothing real
  // to pick, so the "Select Time" section below is hidden rather than
  // forcing a "TBD" click. The first (only) slot is still auto-selected
  // via selectedTimeIdx's default of 0.
  const hasRealTimes = timesForDate.some((ts) => ts.time);
  const selectedTimeSlot = timesForDate[selectedTimeIdx];
  const selectedGroup = visibleDateGroups.find((dg) => dg.key === selectedTimeSlot?.key);

  const handleVenueChange = (venueId: string) => {
    setSelectedVenueId(venueId);
    setSelectedDateIdx(0);
    setSelectedTimeIdx(0);
    setQuantities({});
  };

  const handleDateChange = (idx: number) => {
    setSelectedDateIdx(idx);
    setSelectedTimeIdx(0);
    setQuantities({});
  };

  const handleTimeChange = (idx: number) => {
    setSelectedTimeIdx(idx);
    setQuantities({});
  };

  const handleQuantityChange = (typeId: string, qty: number) => {
    setQuantities((prev) => ({
      ...prev,
      [typeId]: qty,
    }));
  };

  const totalQty = Object.values(quantities).reduce((a, b) => a + b, 0);
  const canContinue = totalQty > 0 && (!requiresVenueSelection || !!selectedVenue);

  const handleContinue = () => {
    if (!canContinue || !selectedGroup) return;

    const ticketsToSelect: SelectedTicket[] = [];
    selectedGroup.options.forEach((option) => {
      const qty = quantities[option.id] ?? 0;
      if (qty > 0) {
        ticketsToSelect.push({
          id: option.id,
          name: option.name,
          price: option.price,
          description: option.description,
          perks: option.perks,
          accent: option.color as SelectedTicket["accent"],
          formConfig: option.formConfig,
          absorbFees: option.absorbFees,
          feePct: option.feePct,
          quantity: qty,
          selectedDate: selectedGroup.date,
          selectedFromTime: selectedGroup.time || undefined,
          selectedVenueId: selectedGroup.venueId,
          selectedVenueName: selectedVenue?.name ?? null,
          selectedRawDate: selectedGroup.rawDate,
          selectedRawTime: selectedGroup.rawTime,
        });
      }
    });

    onSelect(ticketsToSelect);
    onContinue();
  };

  const subtotal = (selectedGroup?.options ?? []).reduce(
    (acc, o) => acc + (quantities[o.id] ?? 0) * convert(o.price),
    0
  );

  if (requestFailed) {
    return <CatalogError retry={() => { setRequestFailed(false); setLoading(true); retry(n => n + 1); }} />;
  }

  if (loading) {
    return <div className="py-16 text-center text-sm text-slate-400">{t.tickets.loading}</div>;
  }

  if (!config || config.dateGroups.length === 0) {
    return (
      <div className="py-16 text-center space-y-2">
        <p className="font-bold text-slate-700 dark:text-slate-300">{t.tickets.noTicketsTitle}</p>
        <p className="text-sm text-slate-400">{t.tickets.noTicketsBody}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-[fadeSlide_0.4s_ease_forwards]">

      {/* ── Page header ── */}
      <div>
        <h2 className="font-serif text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-1">
          {t.tickets.pageTitle}
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          {t.tickets.pageSubtitle}
        </p>
        {currencyCtx.converted && (
          <p className="text-xs text-slate-400 dark:text-slate-500 mt-1.5">
            Prices shown in {currencyCtx.visitorCurrency} — converted from {currencyCtx.festivalCurrency}, the festival&apos;s set currency.
          </p>
        )}
        {currencyCtx.displayCurrency && currencyCtx.displayCurrency !== currencyCtx.visitorCurrency && typeof currencyCtx.displayRate === "number" && (
          <p className="text-xs text-violet-600 dark:text-violet-300 mt-1">
            Selected display currency: {currencyCtx.displayCurrency} ({currencyCtx.displaySymbol?.trim()} ≈ {(currencyCtx.displayRate / (currencyCtx.rate || 1)).toFixed(2)} per {currencyCtx.visitorCurrency}). Checkout settles in {currencyCtx.visitorCurrency}.
          </p>
        )}
      </div>

      {/* ── Two-Column Ticket Selection + Sticky Summary ── */}
      <div className="grid lg:grid-cols-[1fr_360px] gap-6 items-start">
        <div className="space-y-6 min-w-0">

          {/* ── Event Details ── */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">{t.tickets.eventInfoTitle}</h3>
            </div>
            <div className="glass rounded-2xl border border-white/30 dark:border-white/12 overflow-hidden border-t-4 border-t-primary">
              <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-200 dark:divide-slate-800">
                <div className="p-4.5 flex items-start gap-3.5">
                  <div className="w-9 h-9 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                    <svg className="w-4.5 h-4.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                      <rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" />
                    </svg>
                  </div>
                  <div className="min-w-0">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-0.5">{t.tickets.dateTimeLabel}</div>
                    <div className="text-xs font-black text-slate-900 dark:text-white leading-snug">{fest.eventDate}</div>
                    {fest.name && (
                      <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mt-1 truncate">{fest.name}</div>
                    )}
                  </div>
                </div>
                <div className="p-4.5 flex items-start gap-3.5">
                  <div className="w-9 h-9 rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-300 flex items-center justify-center shrink-0">
                    <svg className="w-4.5 h-4.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                      <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" />
                    </svg>
                  </div>
                  <div className="min-w-0">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-0.5">{t.tickets.venueLocationLabel}</div>
                    <div className="text-xs font-black text-slate-900 dark:text-white leading-snug truncate">
                      {selectedVenue?.name ?? fest.venueName ?? fest.location}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 space-y-0.5">
                      {(selectedVenue?.address ?? fest.venueAddress) && (
                        <div className="truncate">{selectedVenue?.address ?? fest.venueAddress}</div>
                      )}
                      {(selectedVenue?.name || fest.venueName) && <div className="text-[10px] text-slate-400 dark:text-slate-500 truncate">{fest.location}</div>}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* ── Program Files ── */}
          {programs.length > 0 && (
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-3">{t.tickets.programFilesTitle}</h3>
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white/60 dark:bg-slate-950/40 divide-y divide-slate-200 dark:divide-slate-800 overflow-hidden">
                {programs.map((p) => (
                  <a
                    key={p.id}
                    href={p.fileUrl}
                    download={p.fileName || p.name}
                    className="flex items-center gap-3 px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-900/60 transition-colors"
                  >
                    <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4 3l-4-4-4 4m4-4V3" />
                      </svg>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-bold text-slate-900 dark:text-white truncate">{p.name || p.fileName}</div>
                      {p.fileName && p.name && p.fileName !== p.name && (
                        <div className="text-[11px] text-slate-400 truncate">{p.fileName}</div>
                      )}
                    </div>
                    <svg className="w-4 h-4 text-slate-400 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v12m0 0l4-4m-4 4l-4-4M4 20h16" />
                    </svg>
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* ── Venue selector ── */}
          {requiresVenueSelection && (
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">{t.tickets.selectVenueTitle}</h3>
                <span className="text-xs text-slate-400 dark:text-slate-500">
                  {t.tickets.venuesAvailable(venues.length)}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {venues.map((v) => (
                  <VenueCard
                    key={v.id}
                    venue={v}
                    isSelected={v.id === selectedVenueId}
                    onClick={() => handleVenueChange(v.id)}
                  />
                ))}
              </div>
            </div>
          )}

          {/* ── Date & Time Strip ── */}
          {(!requiresVenueSelection || selectedVenue) && (
            <div className="space-y-5">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">{t.tickets.selectDateTitle}</h3>
                  <span className="text-xs text-slate-400 dark:text-slate-500">
                    {t.tickets.datesAvailable(dateOptions.length)}
                  </span>
                </div>
                {dateOptions.length === 0 ? (
                  <p className="text-sm text-slate-400 py-4">{t.tickets.noDatesForVenue}</p>
                ) : (
                  <div className="overflow-x-auto py-2.5 -my-2.5" style={{ scrollbarWidth: "none" }}>
                    <div className="flex gap-2.5 min-w-max px-1 py-1">
                      {dateOptions.map((d, i) => (
                        <DateCard
                          key={d.rawDate ?? d.date}
                          label={d.date}
                          title={d.title}
                          isSelected={i === selectedDateIdx}
                          onClick={() => handleDateChange(i)}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {selectedDateOption && hasRealTimes && (
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">{t.tickets.selectTimeTitle}</h3>
                    <span className="text-xs text-slate-400 dark:text-slate-500">
                      {t.tickets.timesAvailable(timesForDate.length)}
                    </span>
                  </div>
                  {timesForDate.length === 0 ? (
                    <p className="text-sm text-slate-400 py-4">{t.tickets.noTimesForDate}</p>
                  ) : (
                    <div className="overflow-x-auto py-2.5 -my-2.5" style={{ scrollbarWidth: "none" }}>
                      <div className="flex gap-2.5 min-w-max px-1 py-1">
                        {timesForDate.map((ts, i) => (
                          <TimeCard
                            key={ts.key}
                            label={ts.time || t.tickets.timeTbd}
                            isSelected={i === selectedTimeIdx}
                            onClick={() => handleTimeChange(i)}
                          />
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ── Ticket types (Perforated Ticket Stubs) ── */}
          {selectedGroup && (!requiresVenueSelection || selectedVenue) && (
            <div>
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">{t.tickets.selectTicketTypesTitle}</h3>
              </div>
              <div className="space-y-3.5">
                {selectedGroup.options.map((option) => (
                  <TicketRow
                    key={option.id}
                    option={{ ...option, price: convert(option.price) }}
                    quantity={quantities[option.id] ?? 0}
                    onQuantityChange={(qty) => handleQuantityChange(option.id, qty)}
                    t={t}
                    symbol={symbol}
                  />
                ))}
              </div>
            </div>
          )}
        </div>

        {/* ── Right Sticky Order Summary Panel ── */}
        <aside className="lg:sticky lg:top-40 glass rounded-3xl border border-violet-400/25 overflow-hidden shadow-2xl">
          <div className="px-5 py-4 bg-linear-to-r from-violet-500/12 via-fuchsia-500/8 to-transparent border-b border-slate-200/70 dark:border-white/10 flex items-center justify-between gap-2">
            <span className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider">{t.tickets.selectedTicketsTitle}</span>
            <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-violet-500/15 text-accent font-bold border border-violet-400/30">
              {t.tickets.ticketsCount(totalQty)}
            </span>
          </div>

          <div className="p-5 space-y-4">
            {totalQty > 0 && selectedGroup ? (
              <div className="divide-y divide-slate-200/60 dark:divide-white/10">
                {selectedGroup.options.map((option) => {
                  const qty = quantities[option.id] ?? 0;
                  if (qty === 0) return null;
                  return (
                    <div key={option.id} className="py-3 first:pt-0 flex items-start justify-between gap-3 text-sm">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <div className="mt-0.5 w-6 h-6 rounded-lg bg-emerald-500/20 border border-emerald-500/35 flex items-center justify-center text-emerald-700 dark:text-emerald-300 text-xs font-black shrink-0">
                          {qty}×
                        </div>
                        <div className="min-w-0">
                          <div className="font-bold text-slate-900 dark:text-white truncate">{option.name}</div>
                          <div className="text-slate-500 dark:text-slate-400 text-[11px] truncate">
                            {selectedGroup.title ? `${selectedGroup.title} · ` : ""}{selectedGroup.date}{selectedGroup.time ? ` · ${selectedGroup.time}` : ""}
                          </div>
                        </div>
                      </div>
                      <span className="font-black text-slate-900 dark:text-white shrink-0">
                        {symbol}{(convert(option.price) * qty).toFixed(2)}
                      </span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-3 text-center">
                {t.tickets.pageSubtitle}
              </p>
            )}

            <div className="pt-3 border-t border-slate-200/70 dark:border-white/10 flex justify-between items-center">
              <span className="text-sm font-bold text-slate-700 dark:text-slate-300">{t.tickets.subtotal}</span>
              <span className="text-2xl font-black text-gradient">
                {symbol}{subtotal.toFixed(2)}
              </span>
            </div>

            <button
              onClick={handleContinue}
              disabled={!canContinue}
              id="btn-ticket-continue"
              className={`w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full text-sm font-bold transition-all duration-200 ${canContinue
                ? "btn-red text-white shadow-lg shadow-violet-500/25"
                : "bg-slate-100 dark:bg-white/[0.05] text-slate-400 dark:text-slate-500 border border-slate-200 dark:border-white/10 cursor-not-allowed"
                }`}
            >
              {t.tickets.continueToDetails}
              <IconArrow />
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}
