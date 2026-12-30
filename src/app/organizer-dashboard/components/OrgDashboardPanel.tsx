"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { OrgNavSection } from "./types";
import type { FestivalOverviewResponse } from "@/app/api/v1/organizer/festivals/overview/route";
import { BLANK_AVATAR, BLANK_LOGO } from "@/lib/avatar";
import { useOrganizerFestivalIdentity } from "@/lib/useOrganizerFestivalIdentity";
import { MembershipBadge } from "@/components/MembershipBadge";
import OrgPublishVerificationModal, { type OrgVerificationState } from "./OrgPublishVerificationModal";
import { useOrganizerTransactions, parseAmount, getMonthKey, COMMISSION_RATE } from "./orgTransactionsShared";
import { parseCurrencyCode, getCurrencySymbol } from "@/lib/currency";

const MONTHLY_SUBMISSIONS = [
  { month: "Jan", value: 42 },
  { month: "Feb", value: 68 },
  { month: "Mar", value: 95 },
  { month: "Apr", value: 78 },
  { month: "May", value: 124 },
  { month: "Jun", value: 156 },
];

// Helper to generate a smooth Catmull-Rom Bezier Spline SVG path
const getCurvePath = (points: { x: number; y: number }[]) => {
  if (points.length === 0) return "";
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const curr = points[i];
    const next = points[i + 1];
    const prev = points[i - 1] || curr;
    const nextNext = points[i + 2] || next;

    const cp1x = curr.x + (next.x - prev.x) * 0.2;
    const cp1y = curr.y + (next.y - prev.y) * 0.2;
    const cp2x = next.x - (nextNext.x - curr.x) * 0.2;
    const cp2y = next.y - (nextNext.y - curr.y) * 0.2;

    d += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${next.x} ${next.y}`;
  }
  return d;
};

// Helper to generate a closed area under the spline
const getAreaPath = (points: { x: number; y: number }[], baselineY = 145) => {
  if (points.length === 0) return "";
  const curve = getCurvePath(points);
  return `${curve} L ${points[points.length - 1].x} ${baselineY} L ${points[0].x} ${baselineY} Z`;
};

// Help position tooltip on the horizontal axis to prevent overflowing container edges
const getTooltipPositionStyle = (idx: number, pointsCount: number) => {
  if (idx === 0) {
    return {
      translate: "-15%, -100%",
      arrowClass: "left-[15%]",
    };
  }
  if (idx === pointsCount - 1) {
    return {
      translate: "-85%, -100%",
      arrowClass: "left-[85%]",
    };
  }
  return {
    translate: "-50%, -100%",
    arrowClass: "left-1/2 -translate-x-1/2",
  };
};

export default function OrgDashboardPanel({
  user,
  onNavigate,
  memberSince,
  membership,
  onUpgradeToPlan,
  canUsePersonalTools = true,
  canOpenSection,
}: {
  user: { name: string; image: string } | null;
  onNavigate: (section: OrgNavSection) => void;
  memberSince?: string;
  membership?: "Pro" | "Premium";
  onUpgradeToPlan?: (planId: "pro" | "premium") => void;
  canUsePersonalTools?: boolean;
  canOpenSection?: (section: OrgNavSection) => boolean;
}) {
  const [selectedStat, setSelectedStat] = useState<string>("Total Submissions");
  const [overview, setOverview] = useState<NonNullable<FestivalOverviewResponse> | null>(null);
  const [overviewLoading, setOverviewLoading] = useState(true);
  const [isVerified, setIsVerified] = useState(false);
  // Welcome header shows the festival (name + logo), not the person. Logo
  // stays blank until one is added in Manage Festival; accounts with no
  // festival of their own fall back to the person's name/photo.
  const { identity: festivalIdentity, loaded: festivalIdentityLoaded } = useOrganizerFestivalIdentity(true);
  const showAsFestival = !festivalIdentityLoaded || !!festivalIdentity;
  const headerImage = showAsFestival
    ? festivalIdentity?.logo || BLANK_LOGO
    : user?.image && !user.image.includes("default-avatar.png") ? user.image : BLANK_AVATAR;
  const headerName = showAsFestival
    ? festivalIdentity?.name || (festivalIdentityLoaded ? user?.name?.split(" ")[0] ?? "Organizer" : "")
    : user?.name?.split(" ")[0] ?? "Organizer";
  const [verification, setVerification] = useState<OrgVerificationState>({ status: "unverified", submittedAt: null, reviewNote: null });
  const [showVerificationModal, setShowVerificationModal] = useState(false);
  // Submitted and awaiting admin review — the quick card shows an orange
  // "Verification Pending" state between red (not verified) and green.
  const verificationPending = !isVerified && verification.status === "pending";

  const loadVerification = () => {
    if (!canUsePersonalTools) return;
    fetch("/api/v1/organizer/verification")
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (!json?.data) return;
        setIsVerified(!!json.data.isVerified);
        setVerification({ status: json.data.status, submittedAt: json.data.submittedAt, reviewNote: json.data.reviewNote });
      })
      .catch(() => {});
  };

  useEffect(() => {
    if (!canUsePersonalTools) return;
    loadVerification();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canUsePersonalTools]);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/v1/organizer/festivals/overview")
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => { if (!cancelled) setOverview(json?.data ?? null); })
      .catch(() => { if (!cancelled) setOverview(null); })
      .finally(() => { if (!cancelled) setOverviewLoading(false); });
    return () => { cancelled = true; };
  }, []);
  const [featuredProjects, setFeaturedProjects] = useState<{ id: string; name: string; slug: string; poster: string | null }[]>([]);
  useEffect(() => {
    fetch("/api/v1/featured/projects")
      .then((res) => res.json())
      .then((json) => setFeaturedProjects(json?.data ?? []))
      .catch(() => setFeaturedProjects([]));
  }, []);
  const [copiedProfileUrl, setCopiedProfileUrl] = useState(false);
  const [hoveredRevIndex, setHoveredRevIndex] = useState<number | null>(null);
  const [salesPeriodOpen, setSalesPeriodOpen] = useState(false);

  // Display currency. The overview API already returns its sums in the
  // festival's own currency; the transaction ledger behind the Finance Report
  // is USD, so it is converted with the USD -> festival-currency rate. If that
  // rate is unavailable we keep showing the ledger in USD ($) rather than
  // putting the wrong symbol on a USD number.
  const festSym = getCurrencySymbol(parseCurrencyCode(overview?.festival?.currency));
  const ledgerRate = overview?.festival?.usdToFestivalRate ?? null;
  const ledgerSym = ledgerRate != null ? festSym : "$";
  const ledgerFx = ledgerRate ?? 1;

  // Real Finance Report data — the organizer's transaction ledger + the
  // payment-processing rate, scoped to a rolling six-month window.
  // Full history: revenue already paid out still counts toward its period.
  const { transactions: financeTxns } = useOrganizerTransactions({ fullHistory: true });
  const [processingCfg, setProcessingCfg] = useState({ enabled: true, pct: 3, flat: 0.3 });
  // Commission % is admin-set (plan-tier fee, or a per-organizer override) —
  // never hard-coded. null until the pricing API responds.
  const [feePcts, setFeePcts] = useState<{ ticket: number | null; submission: number | null }>({ ticket: null, submission: null });
  useEffect(() => {
    fetch("/api/v1/organizer/pricing")
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (j?.data?.paymentProcessing) setProcessingCfg(j.data.paymentProcessing);
        if (j?.data) {
          const t = Number(j.data.effectiveTicketFeePct);
          const sb = Number(j.data.effectiveSubmissionFeePct);
          setFeePcts({ ticket: Number.isFinite(t) ? t : null, submission: Number.isFinite(sb) ? sb : null });
        }
      })
      .catch(() => {});
  }, []);

  // Trailing half-year windows (Jan–Jun / Jul–Dec), newest first — only as
  // many as there's real activity for. Always includes the current period
  // (even with zero transactions yet), then stops once it reaches the
  // period containing the organizer's earliest transaction, instead of
  // fabricating years of empty history before the account even existed.
  const SALES_PERIODS = useMemo(() => {
    const mon = (m: number) => new Date(2000, m, 1).toLocaleDateString("en-US", { month: "short" });
    const now = new Date();
    let year = now.getFullYear();
    let firstHalf = now.getMonth() < 6;

    const earliestTxnDate = financeTxns.reduce<Date | null>((min, t) => {
      const d = new Date(`${t.date}T00:00:00`);
      return !min || d < min ? d : min;
    }, null) ?? now;

    const out: { label: string; from: Date; to: Date }[] = [];
    for (let i = 0; i < 40; i++) {
      const from = new Date(year, firstHalf ? 0 : 6, 1);
      const to = new Date(year, firstHalf ? 6 : 12, 0, 23, 59, 59, 999);
      out.push({ label: `${mon(from.getMonth())} ${year} to ${mon(firstHalf ? 5 : 11)} ${year}`, from, to });
      if (from <= earliestTxnDate) break;
      if (firstHalf) { firstHalf = false; year -= 1; } else { firstHalf = true; }
    }
    return out;
  }, [financeTxns]);
  const [salesPeriod, setSalesPeriod] = useState(() => SALES_PERIODS[0].label);
  const [financeTab, setFinanceTab] = useState<"submission" | "ticket">("submission");
  const activePeriod = SALES_PERIODS.find((p) => p.label === salesPeriod) ?? SALES_PERIODS[0];
  const fmtPct = (n: number) => `${parseFloat(n.toFixed(2))}%`;

  const financeReport = useMemo(() => {
    const REVENUE_TYPES = new Set(["Submission Fees", "Ticket Sales"]);
    const inRange = financeTxns.filter((t) => {
      if (!REVENUE_TYPES.has(t.type) || t.status === "Refunded") return false;
      const d = new Date(`${t.date}T00:00:00`);
      return d >= activePeriod.from && d <= activePeriod.to;
    });
    const bozOf = (t: (typeof inRange)[number]) => {
      const amt = parseAmount(t.amount);
      return (t.type === "Ticket Sales" || t.type === "Submission Fees") && t.platformFee != null
        ? t.platformFee
        : amt * (
            t.type === "Ticket Sales" && feePcts.ticket != null ? feePcts.ticket / 100
            : t.type === "Submission Fees" && feePcts.submission != null ? feePcts.submission / 100
            : COMMISSION_RATE
          );
    };
    // Monthly buckets across the six months of the window.
    const months: { key: string; label: string; sub: number; tkt: number }[] = [];
    for (let i = 0; i < 6; i++) {
      const d = new Date(activePeriod.from.getFullYear(), activePeriod.from.getMonth() + i, 1);
      months.push({ key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`, label: d.toLocaleDateString("en-US", { month: "short" }), sub: 0, tkt: 0 });
    }
    const byKey = new Map(months.map((m) => [m.key, m]));
    const procEnabled = processingCfg.enabled;
    // Separate Submission / Ticket Sales reports for the Finance Report tabs.
    const sources = {
      submission: { gross: 0, boz: 0, count: 0 },
      ticket: { gross: 0, boz: 0, count: 0 },
    };
    for (const t of inRange) {
      // Partially refunded ticket orders count only their unrefunded part —
      // `amount` is always the original sale; `activeAmount` is what's left.
      // The commission is prorated the same way.
      const fullAmt = parseAmount(t.amount);
      const amt = t.activeAmount != null ? t.activeAmount : fullAmt;
      const boz = fullAmt > 0 ? bozOf(t) * (amt / fullAmt) : 0;
      const src = t.type === "Submission Fees" ? sources.submission : t.type === "Ticket Sales" ? sources.ticket : null;
      if (src) {
        src.gross += amt;
        src.boz += boz;
        src.count += 1;
      }
      const m = byKey.get(getMonthKey(t.date));
      if (m) {
        if (t.type === "Ticket Sales") m.tkt += amt;
        else if (t.type === "Submission Fees") m.sub += amt;
      }
    }
    const fx = ledgerFx;
    const r2 = (n: number) => Math.round(n * fx * 100) / 100;
    const sourceReport = (src: { gross: number; boz: number; count: number }) => {
      const gross = Math.round(src.gross * 100) / 100;
      const boz = Math.round(src.boz * 100) / 100;
      const processing = procEnabled
        ? Math.round((gross * (processingCfg.pct / 100) + src.count * processingCfg.flat) * 100) / 100
        : 0;
      return {
        grossRevenue: r2(gross),
        boxOfficeZone: r2(boz),
        paymentProcessing: r2(processing),
        netPayout: r2(gross - boz - processing),
        txnCount: src.count,
      };
    };
    return {
      bySource: { submission: sourceReport(sources.submission), ticket: sourceReport(sources.ticket) },
      months: months.map((m) => ({ ...m, sub: m.sub * fx, tkt: m.tkt * fx })),
    };
  }, [financeTxns, activePeriod, processingCfg, feePcts, ledgerFx]);

  // Six-month Revenue Overview curve — submissions / tickets by month, on the
  // same fixed 40..440 x-grid the SVG below is drawn for.
  const revChart = useMemo(() => {
    const m = financeReport.months;
    const maxVal = Math.max(1, ...m.flatMap((x) => [x.sub, x.tkt]));
    const toPts = (get: (x: (typeof m)[number]) => number) =>
      m.map((x, i) => {
        const val = Math.max(0, get(x));
        return { x: 40 + i * 80, y: 145 - (val / maxVal) * 130, val: Math.round(val), month: x.label };
      });
    const money = (n: number) => (n >= 1000 ? `${ledgerSym}${(n / 1000).toFixed(1)}K` : `${ledgerSym}${Math.round(n)}`);
    return {
      sub: toPts((x) => x.sub),
      tkt: toPts((x) => x.tkt),
      labels: m.map((x) => x.label),
      yTicks: [4, 3, 2, 1, 0].map((f) => money((maxVal * f) / 4)),
    };
  }, [financeReport, ledgerSym]);

  // Festival History filter. Day / Week scope the CURRENT edition's daily
  // activity (lifetime.currentTimeline); Season / Year scope completed editions
  // (FestivalArchive) plus the current one.
  const HISTORY_GRANULARITIES = ["Day", "Week", "Season", "Year"] as const;
  type HistoryGranularity = typeof HISTORY_GRANULARITIES[number];
  const [historyGranularity, setHistoryGranularity] = useState<HistoryGranularity>("Season");
  const [historyRange, setHistoryRange] = useState("All seasons");
  const [historyFilterOpen, setHistoryFilterOpen] = useState(false);
  const [historyNow] = useState(() => Date.now());
  // The filter menu renders in a portal with position:fixed so it never grows
  // the page (which was toggling the scrollbar and shifting the layout) and is
  // never clipped by the card's backdrop-blur containing block.
  const historyFilterBtnRef = useRef<HTMLButtonElement>(null);
  const historyMenuRef = useRef<HTMLDivElement>(null);
  const [historyMenuPos, setHistoryMenuPos] = useState<{ top: number; right: number } | null>(null);
  const toggleHistoryFilter = () => {
    if (historyFilterOpen) { setHistoryFilterOpen(false); return; }
    const r = historyFilterBtnRef.current?.getBoundingClientRect();
    if (r) setHistoryMenuPos({ top: r.bottom + 8, right: Math.max(8, window.innerWidth - r.right) });
    setHistoryFilterOpen(true);
  };
  useEffect(() => {
    if (!historyFilterOpen) return;
    const close = () => setHistoryFilterOpen(false);
    const onScroll = (e: Event) => { if (!historyMenuRef.current?.contains(e.target as Node)) close(); };
    window.addEventListener("resize", close);
    window.addEventListener("scroll", onScroll, true);
    return () => { window.removeEventListener("resize", close); window.removeEventListener("scroll", onScroll, true); };
  }, [historyFilterOpen]);

  const lifetimeSeasons = useMemo(() => overview?.lifetime?.seasons ?? [], [overview]);
  const lifetimeCurrent = overview?.lifetime?.current;
  const lifetimeTimeline = useMemo(() => overview?.lifetime?.currentTimeline ?? [], [overview]);
  const seasonYearOf = (s: { endedAt: string | null; archivedAt: string }) =>
    new Date(s.endedAt ?? s.archivedAt).getFullYear().toString();
  const currentYearOf = (c: { endedAt: string | null; startedAt: string | null } | undefined) => {
    const d = c?.endedAt ?? c?.startedAt;
    return d ? new Date(d).getFullYear().toString() : null;
  };

  const historyYears = useMemo(() => {
    const ys = new Set(lifetimeSeasons.map(seasonYearOf));
    const cy = currentYearOf(lifetimeCurrent);
    if (cy) ys.add(cy);
    return Array.from(ys).sort((a, b) => b.localeCompare(a));
  }, [lifetimeSeasons, lifetimeCurrent]);

  const HISTORY_RANGE_OPTIONS: Record<HistoryGranularity, string[]> = {
    Day: ["All time", "Today", "Yesterday", "Last 7 days", "Last 30 days", "Last 90 days"],
    Week: ["All time", "This week", "Last week", "Last 4 weeks", "Last 12 weeks"],
    Season: ["All seasons", "Last 3 seasons", "Last season", "Current season"],
    Year: ["All years", ...historyYears],
  };

  // The unit each row represents, for labels ("/ Season" vs "/ Day").
  const historyUnit =
    historyGranularity === "Day" ? "Day" : historyGranularity === "Week" ? "Week" : "Season";

  // Resolve the active filter to a concrete set of rows (label + core metrics).
  const historyRows = useMemo(() => {
    type Row = { label: string; submissions: number | null; grossRevenue: number | null; netRevenue: number | null };
    const asRow = (s: { label: string; submissions: number | null; grossRevenue: number | null; netRevenue: number | null }): Row => ({
      label: s.label, submissions: s.submissions, grossRevenue: s.grossRevenue, netRevenue: s.netRevenue,
    });
    const currentRow = lifetimeCurrent ? asRow(lifetimeCurrent) : null;
    const DAY_MS = 86400000;
    const startOfDay = (ms: number) => { const d = new Date(ms); d.setHours(0, 0, 0, 0); return d.getTime(); };
    const today = startOfDay(historyNow);

    // ── Day: one row per calendar day within the window ──
    if (historyGranularity === "Day") {
      const spanDays =
        historyRange === "Today" || historyRange === "Yesterday" ? 1
          : historyRange === "Last 7 days" ? 7
            : historyRange === "Last 30 days" ? 30 : 90;
      const allTime = historyRange === "All time";
      const to = historyRange === "Yesterday" ? today - DAY_MS : today;
      const from = historyRange === "Today" ? today : to - (spanDays - 1) * DAY_MS;
      const fmtDay = (ds: string) => new Date(`${ds}T00:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" });
      return lifetimeTimeline
        .filter((d) => { if (allTime) return true; const t = new Date(`${d.date}T00:00:00`).getTime(); return t >= from && t <= to; })
        .map((d) => ({ label: fmtDay(d.date), submissions: d.submissions, grossRevenue: d.grossRevenue, netRevenue: d.netRevenue }));
    }

    // ── Week: bucket timeline days into weeks (Mon start) ──
    if (historyGranularity === "Week") {
      const monday = (ms: number) => { const d = new Date(startOfDay(ms)); const wd = (d.getDay() + 6) % 7; return d.getTime() - wd * DAY_MS; };
      const thisWeekStart = monday(historyNow);
      const allTime = historyRange === "All time";
      let from = 0, to = historyNow;
      if (historyRange === "This week") { from = thisWeekStart; to = historyNow; }
      else if (historyRange === "Last week") { from = thisWeekStart - 7 * DAY_MS; to = thisWeekStart - 1; }
      else if (!allTime) { const weeks = historyRange === "Last 4 weeks" ? 4 : 12; from = thisWeekStart - (weeks - 1) * 7 * DAY_MS; to = historyNow; }
      const bucket = new Map<number, { submissions: number | null; grossRevenue: number | null; netRevenue: number | null }>();
      for (const d of lifetimeTimeline) {
        const t = new Date(`${d.date}T00:00:00`).getTime();
        if (!allTime && (t < from || t > to)) continue;
        const wk = monday(t);
        const cur = bucket.get(wk) ?? { submissions: null, grossRevenue: null, netRevenue: null };
        if (d.submissions != null) cur.submissions = (cur.submissions ?? 0) + d.submissions;
        if (d.grossRevenue != null) cur.grossRevenue = (cur.grossRevenue ?? 0) + d.grossRevenue;
        if (d.netRevenue != null) cur.netRevenue = (cur.netRevenue ?? 0) + d.netRevenue;
        bucket.set(wk, cur);
      }
      return Array.from(bucket.entries())
        .sort((a, b) => a[0] - b[0])
        .map(([wk, v]) => ({
          label: `Wk of ${new Date(wk).toLocaleDateString("en-US", { month: "short", day: "numeric" })}`,
          submissions: v.submissions,
          grossRevenue: v.grossRevenue != null ? Math.round(v.grossRevenue * 100) / 100 : null,
          netRevenue: v.netRevenue != null ? Math.round(v.netRevenue * 100) / 100 : null,
        }));
    }

    if (historyGranularity === "Year") {
      if (historyRange === "All years") {
        return [...lifetimeSeasons.map(asRow), ...(currentRow ? [currentRow] : [])];
      }
      const rows = lifetimeSeasons.filter((s) => seasonYearOf(s) === historyRange).map(asRow);
      if (currentRow && currentYearOf(lifetimeCurrent) === historyRange) rows.push(currentRow);
      return rows;
    }

    // Season granularity — seasons come newest-first from the API.
    if (historyRange === "Current season") return currentRow ? [currentRow] : [];
    if (historyRange === "Last season") return lifetimeSeasons.slice(0, 1).map(asRow);
    if (historyRange === "Last 3 seasons") return lifetimeSeasons.slice(0, 3).map(asRow);
    return lifetimeSeasons.map(asRow); // All seasons
  }, [historyGranularity, historyRange, lifetimeSeasons, lifetimeCurrent, lifetimeTimeline, historyNow]);

  const historyMoney = (n: number | null) =>
    n == null ? "—" : `${festSym}${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  const historyStats = useMemo(() => {
    const n = historyRows.length;
    const hasFinance = historyRows.some((r) => r.grossRevenue != null);
    const hasSubs = historyRows.some((r) => r.submissions != null);
    const totalGross = historyRows.reduce((a, r) => a + (r.grossRevenue ?? 0), 0);
    const totalNet = historyRows.reduce((a, r) => a + (r.netRevenue ?? 0), 0);
    const totalSubmissions = historyRows.reduce((a, r) => a + (r.submissions ?? 0), 0);
    const peakSubs = historyRows.reduce((m, r) => Math.max(m, r.submissions ?? 0), 0);
    const peakGross = historyRows.reduce((m, r) => Math.max(m, r.grossRevenue ?? 0), 0);
    return {
      n,
      hasFinance,
      hasSubs,
      totalGross: hasFinance ? totalGross : null,
      totalNet: hasFinance ? totalNet : null,
      totalSubmissions: hasSubs ? totalSubmissions : null,
      retainedPct: hasFinance && totalGross > 0 ? Math.round((totalNet / totalGross) * 100) : 0,
      avgSubs: hasSubs && n ? Math.round(totalSubmissions / n) : null,
      peakSubs: hasSubs ? peakSubs : null,
      avgGross: hasFinance && n ? totalGross / n : null,
      peakGross: hasFinance ? peakGross : null,
      subsPct: hasSubs && peakSubs > 0 ? Math.round(((n ? totalSubmissions / n : 0) / peakSubs) * 100) : 0,
      grossPct: hasFinance && peakGross > 0 ? Math.round(((n ? totalGross / n : 0) / peakGross) * 100) : 0,
    };
  }, [historyRows]);

  // Submission Geography Map
  const [selectedCountry, setSelectedCountry] = useState<string>("All");
  const [hoveredCountry, setHoveredCountry] = useState<string | null>(null);
  const [rawMapSvg, setRawMapSvg] = useState<string>("");
  const [isMapDropdownOpen, setIsMapDropdownOpen] = useState(false);
  const mapRef = useRef<HTMLDivElement>(null);

  const geoSubmissions = useMemo(() => overview?.geography?.submissions ?? [], [overview]);
  // Only countries that actually have submissions, most-submitted first; the
  // top two get their own chip, the rest go in the "More" dropdown.
  const geoCountries = useMemo(() => {
    const frequency = new Map<string, number>();
    for (const s of geoSubmissions) frequency.set(s.country, (frequency.get(s.country) ?? 0) + 1);
    return Array.from(frequency.keys()).sort((a, b) => frequency.get(b)! - frequency.get(a)!);
  }, [geoSubmissions]);
  const primaryGeoCountries = geoCountries.slice(0, 2);
  const dropdownGeoCountries = geoCountries.filter(c => !primaryGeoCountries.includes(c));
  const isDropdownGeoActive = dropdownGeoCountries.includes(selectedCountry);
  const filteredGeoSubmissions = selectedCountry === "All"
    ? geoSubmissions
    : geoSubmissions.filter(s => s.country === selectedCountry);

  useEffect(() => {
    fetch("/world.svg")
      .then(res => res.text())
      .then(text => setRawMapSvg(text))
      .catch(err => console.error("Error fetching map SVG:", err));
  }, []);

  const mapSvg = useMemo(() => {
    if (!rawMapSvg) return "";
    const parser = new DOMParser();
    const doc = parser.parseFromString(rawMapSvg, "image/svg+xml");
    const svgElement = doc.querySelector("svg");
    if (!svgElement) return "";
    svgElement.setAttribute("width", "100%");
    svgElement.setAttribute("height", "100%");
    svgElement.setAttribute("viewBox", "0 0 1009 666");
    svgElement.classList.add("w-full", "h-full");
    const paths = svgElement.querySelectorAll("path");
    paths.forEach(path => {
      const title = path.getAttribute("title") || "";
      path.removeAttribute("style");
      path.removeAttribute("fill");
      path.classList.add("map-country-path");
      const isSubmitted = geoSubmissions.some(
        s => s.country.toLowerCase() === title.toLowerCase()
      );
      if (isSubmitted) path.classList.add("has-submissions");
    });
    return svgElement.outerHTML;
  }, [rawMapSvg, geoSubmissions]);

  useEffect(() => {
    if (mapRef.current) {
      const paths = mapRef.current.querySelectorAll("path");
      paths.forEach(path => {
        const title = path.getAttribute("title") || "";
        if (selectedCountry === "All") {
          path.classList.remove("selected-country");
        } else if (title.toLowerCase() === selectedCountry.toLowerCase()) {
          path.classList.add("selected-country");
        } else {
          path.classList.remove("selected-country");
        }
      });
    }
  }, [selectedCountry, mapSvg]);

  const handleMapClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as SVGElement;
    if (target && target.tagName === "path") {
      const title = target.getAttribute("title") || "";
      if (title) {
        const hasSub = geoSubmissions.some(s => s.country.toLowerCase() === title.toLowerCase());
        if (hasSub) {
          const match = geoSubmissions.find(s => s.country.toLowerCase() === title.toLowerCase());
          if (match) { setSelectedCountry(match.country); return; }
        }
        setSelectedCountry("All");
      }
    }
  };

  const handleMapMouseOver = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as SVGElement;
    if (target && target.tagName === "path") {
      const title = target.getAttribute("title") || "";
      if (title) {
        const hasSub = geoSubmissions.some(s => s.country.toLowerCase() === title.toLowerCase());
        if (hasSub) {
          const count = geoSubmissions.filter(s => s.country.toLowerCase() === title.toLowerCase()).length;
          setHoveredCountry(`${title} (${count} Submission${count > 1 ? "s" : ""})`);
          return;
        }
      }
    }
    setHoveredCountry(null);
  };

  const handleMapMouseOut = () => setHoveredCountry(null);

  const handleRevMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const percentX = mouseX / rect.width;
    const svgX = percentX * 480;

    let nearestIdx = 0;
    let minDiff = Infinity;
    revChart.sub.forEach((pt, idx) => {
      const diff = Math.abs(pt.x - svgX);
      if (diff < minDiff) {
        minDiff = diff;
        nearestIdx = idx;
      }
    });
    setHoveredRevIndex(nearestIdx);
  };

  // Announcements — scheduled/running platform announcements first, then personal alerts
  const [announcements, setAnnouncements] = useState<{ id: string; from: string; text: string }[]>([]);
  useEffect(() => {
    (async () => {
      const [activeRes, notifRes] = await Promise.all([
        fetch("/api/v1/announcements/active"),
        fetch("/api/v1/notifications?audience=organizer"),
      ]);
      const activeJson = await activeRes.json().catch(() => ({ data: [] }));
      const notifJson = await notifRes.json().catch(() => ({ data: [] }));
      // "Festival" notifications are addressed to this account's creator side
      // (e.g. an invite from someone else's festival) — irrelevant, and
      // confusing, while looking at this account's own organizer dashboard.
      const orgFacingNotifs = (notifJson.data ?? []).filter((n: { from: string }) => n.from !== "Festival");
      setAnnouncements([...(activeJson.data ?? []), ...orgFacingNotifs].slice(0, 5));
    })();
  }, []);
  const [announcementIdx, setAnnouncementIdx] = useState(0);
  useEffect(() => {
    if (announcements.length === 0) return;
    const timer = setInterval(() => setAnnouncementIdx(prev => (prev + 1) % announcements.length), 5000);
    return () => clearInterval(timer);
  }, [announcements.length]);

  // Promo carousel — admin-managed via Admin > Dashboard Features >
  // Organizer Dashboard > Promo Banner (src/app/api/v1/dashboard-banners),
  // separate from the /projects page's "Sponsor" ribbon slot this used to
  // reuse.
  const PROMO_GRADIENTS = [
    "from-amber-500 via-orange-600 to-red-600",
    "from-blue-600 via-indigo-700 to-purple-800",
    "from-red-600 via-rose-700 to-pink-800",
  ];
  type PromoBanner = {
    id: string;
    badgeText: string;
    title: string;
    subtitle: string | null;
    metaText: string | null;
    metaHighlight: string | null;
    /** null = admin left the button text blank, so no button is shown. */
    ctaText: string | null;
    url: string;
    external: boolean;
    image: string | null;
  };
  const [promoProjects, setPromoProjects] = useState<PromoBanner[]>([]);
  useEffect(() => {
    fetch("/api/v1/dashboard-banners?dashboard=organizer")
      .then((res) => res.json())
      .then((json) => setPromoProjects(json.data ?? []))
      .catch(() => {});
  }, []);
  const [promoIdx, setPromoIdx] = useState(0);
  useEffect(() => {
    if (promoProjects.length === 0) return;
    const timer = setInterval(() => setPromoIdx(prev => (prev + 1) % promoProjects.length), 7000);
    return () => clearInterval(timer);
  }, [promoProjects.length]);

  // Service Banner Slides (Promote Festival / Design Services) — auto-cycling, fades in place
  const serviceSlides = [
    {
      badge: "Featured Service",
      icon: (
        <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" strokeWidth="2.25" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M11 5.882V19.24a1.76 1.76 0 01-3.417.592l-2.147-6.15M18 13a3 3 0 100-6M5.436 13.683A4.001 4.001 0 017 6h1.832c4.1 0 7.625-1.234 9.168-3v14c-1.543-1.766-5.067-3-9.168-3H7a3.988 3.988 0 01-1.564-.317z" />
        </svg>
      ),
      title: "Promote Your Festival",
      desc: "Reach 50K+ creators, submitters and industry pros with our marketing campaigns.",
      cta: "Launch Campaign",
      action: () => onNavigate("marketing"),
      bg: "from-primary/90 via-[#4f46e5]/80 to-[#0f172a]",
      glow1: "bg-[#38bdf8]",
      glow2: "bg-[#c084fc]",
      border: "border-primary/30 hover:border-primary/50 hover:shadow-primary/20",
    },
    {
      badge: "New Service",
      icon: (
        <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" strokeWidth="2.25" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M9.53 16.122a3 3 0 00-5.78 1.128 2.25 2.25 0 01-2.4 2.245 4.5 4.5 0 008.4-2.245c0-.399-.078-.78-.22-1.128zm0 0a15.998 15.998 0 003.388-1.62m-5.043-.025a15.994 15.994 0 011.622-3.395m3.42 3.42a6.547 6.547 0 015.043-.025m-5.043.025a6.547 6.547 0 001.622-3.395m3.42 3.42c1.24-.5 2.442-1.114 3.584-1.836a8.968 8.968 0 003.298-3.634c.517-1.056.844-2.207.844-3.44 0-.516-.083-1.023-.25-1.5C19.97 3.5 18.5 3 17 3c-1.233 0-2.384.328-3.44.844a8.968 8.968 0 00-3.634 3.298 15.994 15.994 0 00-1.836 3.584" />
        </svg>
      ),
      title: "Create Your Design",
      desc: "Posters, laurels, and branding assets designed for your festival by our design team.",
      cta: "Explore Design Services",
      action: () => onNavigate("design-services"),
      bg: "from-[#a855f7]/90 via-[#d946ef]/70 to-[#1e1033]",
      glow1: "bg-[#f0abfc]",
      glow2: "bg-[#facc15]",
      border: "border-[#a855f7]/30 hover:border-[#a855f7]/50 hover:shadow-[#a855f7]/20",
    },
  ];
  const [serviceIdx, setServiceIdx] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setServiceIdx(prev => (prev + 1) % serviceSlides.length), 6000);
    return () => clearInterval(timer);
  }, [serviceSlides.length]);

  const [stickyNote, setStickyNote] = useState("");
  const stickyNoteSaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (!canUsePersonalTools) return;
    fetch("/api/v1/organizer/sticky-note")
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => { if (json?.data?.note) setStickyNote(json.data.note); })
      .catch(() => {});
    return () => {
      if (stickyNoteSaveTimer.current) clearTimeout(stickyNoteSaveTimer.current);
    };
  }, [canUsePersonalTools]);
  // Debounced autosave: only persists once the user has paused typing for a
  // bit, instead of writing to the DB on every keystroke.
  const handleStickyNoteChange = (val: string) => {
    if (!canUsePersonalTools) return;
    setStickyNote(val);
    if (stickyNoteSaveTimer.current) clearTimeout(stickyNoteSaveTimer.current);
    stickyNoteSaveTimer.current = setTimeout(() => {
      fetch("/api/v1/organizer/sticky-note", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ note: val }),
      }).catch(() => {});
    }, 1500);
  };

  const fmtMoney = (n: number) => n >= 1000 ? `${festSym}${(n / 1000).toFixed(1)}K` : `${festSym}${n.toFixed(2)}`;
  const quickStats = overview?.overviewStats.quickStats;
  const pendingJudgeInvites = (overview?.judgeList ?? []).filter((j) => !j.accepted).length;

  const ticketTypeBreakdown = overview?.ticketTypeBreakdown ?? [];
  const totalTicketsSold = ticketTypeBreakdown.reduce((sum, t) => sum + t.sold, 0);
  const totalTicketCapacity = ticketTypeBreakdown.reduce((sum, t) => sum + t.total, 0);
  const ticketsAvailable = Math.max(0, totalTicketCapacity - totalTicketsSold);
  const ticketRevenue = overview?.ticketSnapshot?.revenue ?? null;
  const percentTicketsSold = overview?.ticketSnapshot?.occupancy ?? 0;
  const ticketBarWidth = percentTicketsSold > 0 && percentTicketsSold < 1 ? 1 : percentTicketsSold;
  const ticketSoldLabel = percentTicketsSold > 0 && percentTicketsSold < 1 ? "<1" : String(Math.round(percentTicketsSold));
  const stats = [
    {
      label: "Total Submissions",
      value: overviewLoading ? "—" : quickStats?.totalSubmissions != null ? String(quickStats.totalSubmissions) : "—",
      delta: overviewLoading ? "" : overview?.submissionSnapshot ? `${overview.submissionSnapshot.newToday} new today` : "",
      color: "text-accent", border: "border-primary", dot: "bg-primary",
    },
    {
      label: "Payout Reports",
      value: overviewLoading ? "—" : overview?.financials ? fmtMoney(overview.financials.availableBalance) : "—",
      delta: overviewLoading ? "" : overview?.financials ? `${fmtMoney(overview.financials.pendingPayout)} pending` : "",
      color: "text-[#1cac78]", border: "border-[#1cac78]", dot: "bg-[#1cac78]",
    },
    {
      label: "Ticket Sales",
      value: overviewLoading ? "—" : quickStats?.ticketsSold != null ? quickStats.ticketsSold.toLocaleString() : "—",
      delta: overviewLoading ? "" : overview?.ticketSnapshot?.revenue != null ? `${fmtMoney(overview.ticketSnapshot.revenue)} revenue` : "",
      color: "text-amber-500", border: "border-amber-500", dot: "bg-amber-500",
    },
    {
      label: "Active Judges",
      value: overviewLoading ? "—" : quickStats?.judges != null ? String(quickStats.judges) : "—",
      delta: overviewLoading ? "" : overview?.access.canJudges ? `${pendingJudgeInvites} pending invite${pendingJudgeInvites === 1 ? "" : "s"}` : "",
      color: "text-[#e22635]", border: "border-[#e22635]", dot: "bg-[#e22635]",
    },
  ];

  const maxSubmission = Math.max(...MONTHLY_SUBMISSIONS.map(d => d.value));

  return (
    <>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-10 items-start">
        {/* Left Column */}
        <div className="lg:col-span-8 space-y-5">
          {/* Announcement Ticker */}
          {announcements.length > 0 && (
          <div className="glass bg-primary/5 dark:bg-primary/10 border border-primary/15 dark:border-primary/30 rounded-lg p-3.5 flex items-center justify-between gap-3 overflow-hidden shadow-sm">
            <div className="flex items-center gap-3 overflow-hidden flex-1">
              <span className="shrink-0 inline-flex items-center gap-1 bg-primary text-white text-[9px] font-black px-2 py-1 rounded uppercase tracking-widest shadow-sm">
                <span className="animate-pulse">&#9679;</span> Alert
              </span>
              <div className="flex-1 min-w-0 relative h-5">
                <AnimatePresence mode="wait">
                  <motion.p
                    key={announcements[announcementIdx]?.id ?? announcementIdx}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -12 }}
                    transition={{ duration: 0.35, ease: "easeOut" }}
                    className="absolute text-xs font-bold text-slate-800 dark:text-slate-200 truncate w-full"
                  >
                    <span className="text-accent dark:text-[#38bdf8] uppercase text-[10px] font-black mr-1.5">[{announcements[announcementIdx].from}]:</span>
                    {announcements[announcementIdx].text}
                  </motion.p>
                </AnimatePresence>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button onClick={() => setAnnouncementIdx(prev => (prev - 1 + announcements.length) % announcements.length)} className="p-1 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition-colors">
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path d="M15 19l-7-7 7-7" /></svg>
              </button>
              <button onClick={() => setAnnouncementIdx(prev => (prev + 1) % announcements.length)} className="p-1 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 transition-colors">
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" /></svg>
              </button>
            </div>
          </div>
          )}

          {/* Welcome Header */}
          <div className="glass rounded-lg overflow-hidden flex flex-col sm:flex-row items-stretch justify-between gap-0">
            <div className="flex flex-col sm:flex-row items-stretch gap-0 flex-1">
              <div className={`relative w-full sm:w-32 md:w-36 h-32 sm:h-auto shrink-0 ${showAsFestival ? "bg-white dark:bg-slate-900" : "bg-slate-900/10"}`}>
                <img
                  src={headerImage}
                  alt={headerName || "Festival"}
                  className={`absolute inset-0 w-full h-full ${showAsFestival && festivalIdentity?.logo ? "object-contain p-3" : "object-cover object-top"}`}
                  onError={(e) => { (e.target as HTMLImageElement).src = showAsFestival ? BLANK_LOGO : BLANK_AVATAR; }}
                />
              </div>
              <div className="p-6 flex flex-col justify-center min-w-0">
                <p className="text-xs font-bold text-accent uppercase tracking-widest mb-1 flex items-center gap-2 flex-wrap">
                  <span>Festival Zone</span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border border-emerald-500/30 normal-case tracking-normal">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                    Live
                  </span>
                  <span className="text-slate-400 dark:text-slate-500 font-semibold normal-case">
                    · Member Since {memberSince || new Date().getFullYear()}
                  </span>
                </p>
                <h1 className="font-serif text-2xl font-bold text-slate-900 dark:text-white flex flex-wrap items-center gap-2 min-w-0">
                  <span title={headerName} className="truncate max-w-full">Welcome back, {headerName}</span>
                  {isVerified ? (
                    <span className="inline-flex items-center gap-1 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-bold px-2.5 py-0.5 rounded-full border border-emerald-500/20 shrink-0">
                      <svg className="w-3 h-3 shrink-0" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                      Verified
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setShowVerificationModal(true)}
                      className="inline-flex items-center gap-1 bg-primary/10 hover:bg-primary/20 text-accent text-xs font-bold px-2.5 py-0.5 rounded-full border border-primary/20 shrink-0 transition-colors"
                    >
                      <svg className="w-3 h-3 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                      </svg>
                      Get Verified
                    </button>
                  )}
                </h1>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                  Here is an overview of your festival activity and organizer insights.
                </p>
                {overview?.festival?.slug && (
                  <div className="mt-3 flex items-center gap-2 flex-wrap">
                    <div className="flex items-center gap-2 max-w-xs bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 rounded-lg p-1 pr-1.5 pl-3 flex-1 min-w-0">
                      <span className="text-[10px] text-slate-400 dark:text-slate-400 font-bold select-all truncate flex-1">
                        boxofficezone.com/festivals/{overview.festival.slug}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const profileUrl = `${window.location.origin}/festivals/${overview.festival.slug}`;
                          navigator.clipboard.writeText(profileUrl);
                          setCopiedProfileUrl(true);
                          setTimeout(() => setCopiedProfileUrl(false), 2000);
                        }}
                        className="shrink-0 flex items-center gap-1 px-3 py-1.5 bg-primary hover:bg-primary/90 text-white rounded-md text-[10px] font-black uppercase tracking-wider transition-all"
                      >
                        {copiedProfileUrl ? (
                          <>
                            <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                            Copied
                          </>
                        ) : (
                          <>
                            <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3" /></svg>
                            Copy
                          </>
                        )}
                      </button>
                    </div>
                    <a
                      href={`/festivals/${overview.festival.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3.5 py-2 bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg text-xs font-bold transition-all border border-slate-200 dark:border-slate-800/80 flex items-center gap-1.5"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                      </svg>
                      View Festival
                    </a>
                  </div>
                )}
              </div>
            </div>
            {membership && (
              <div className="p-4 flex items-start justify-start sm:justify-end shrink-0">
                <MembershipBadge membership={membership} size="xl" />
              </div>
            )}
          </div>

          {/* Promotional Carousel */}
          {promoProjects.length > 0 && (
          <div className="relative rounded-lg overflow-hidden h-[180px] md:h-[200px] shadow-lg group">
            <AnimatePresence mode="wait">
              <motion.div
                key={promoProjects[promoIdx].id}
                initial={{ opacity: 0, x: 50 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -50 }}
                transition={{ duration: 0.45, ease: "easeOut" }}
                className={`absolute inset-0 p-6 sm:p-8 flex flex-col justify-between text-white bg-cover bg-center ${promoProjects[promoIdx].image ? "" : `bg-gradient-to-r ${PROMO_GRADIENTS[promoIdx % PROMO_GRADIENTS.length]}`}`}
                style={promoProjects[promoIdx].image ? { backgroundImage: `url(${promoProjects[promoIdx].image})` } : undefined}
              >
                {promoProjects[promoIdx].image ? (
                  <div className="absolute inset-0 bg-black/45" />
                ) : (
                  <div className="absolute right-0 bottom-0 opacity-10 text-[160px] font-black select-none pointer-events-none translate-x-8 translate-y-16">
                    <svg className="w-40 h-40" fill="currentColor" viewBox="0 0 24 24"><path d="M7 4v16M17 4v16M3 8h4m10 0h4M3 12h18M3 16h4m10 0h4M4 20h16a1 1 0 001-1V5a1 1 0 00-1-1H4a1 1 0 00-1 1v14a1 1 0 001 1z" /></svg>
                  </div>
                )}
                <div className="space-y-2 relative z-10 max-w-lg">
                  <span className="inline-block bg-white/20 text-white text-[10px] font-black px-2.5 py-1 rounded-full uppercase tracking-wider backdrop-blur-sm">
                    {promoProjects[promoIdx].badgeText}
                  </span>
                  <h2 className="font-serif text-xl sm:text-2xl font-bold leading-tight">{promoProjects[promoIdx].title}</h2>
                  {promoProjects[promoIdx].subtitle && (
                    <p className="text-xs sm:text-sm text-white/90">{promoProjects[promoIdx].subtitle}</p>
                  )}
                </div>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 relative z-10 border-t border-white/20">
                  <div className="text-[11px] font-medium text-white/80">
                    {promoProjects[promoIdx].metaText && <span>{promoProjects[promoIdx].metaText}</span>}
                    {promoProjects[promoIdx].metaText && promoProjects[promoIdx].metaHighlight && (
                      <span className="mx-2 hidden sm:inline">&middot;</span>
                    )}
                    {promoProjects[promoIdx].metaHighlight && (
                      <span className="block sm:inline text-amber-300 font-bold">{promoProjects[promoIdx].metaHighlight}</span>
                    )}
                  </div>
                  {promoProjects[promoIdx].ctaText && (
                    <a
                      href={promoProjects[promoIdx].url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="self-start sm:self-center bg-white text-slate-900 hover:bg-slate-100 transition-all font-bold text-xs px-4 py-2 rounded-lg shadow-md hover:scale-105 active:scale-95 shrink-0"
                    >
                      {promoProjects[promoIdx].ctaText}
                    </a>
                  )}
                </div>
              </motion.div>
            </AnimatePresence>
            <div className="absolute bottom-4 left-6 flex gap-1.5 z-20">
              {promoProjects.map((_, i) => (
                <button key={i} onClick={() => setPromoIdx(i)} className={`w-2 h-2 rounded-full transition-all ${promoIdx === i ? "bg-white w-5" : "bg-white/40"}`} />
              ))}
            </div>
            <button onClick={() => setPromoIdx(prev => (prev - 1 + promoProjects.length) % promoProjects.length)} className="absolute right-12 top-4 w-7 h-7 bg-black/20 hover:bg-black/40 text-white rounded-full flex items-center justify-center backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity z-20">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path d="M15 19l-7-7 7-7" /></svg>
            </button>
            <button onClick={() => setPromoIdx(prev => (prev + 1) % promoProjects.length)} className="absolute right-4 top-4 w-7 h-7 bg-black/20 hover:bg-black/40 text-white rounded-full flex items-center justify-center backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity z-20">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" /></svg>
            </button>
          </div>
          )}

          {/* Stats Grid */}
          <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
            {stats.map((s, idx) => {
              const isSelected = selectedStat === s.label;
              return (
                <button
                  key={s.label}
                  onClick={() => setSelectedStat(s.label)}
                  className={`text-left rounded-2xl p-5 transition-all duration-300 relative overflow-hidden cursor-pointer ${isSelected
                    ? `bg-white/95 dark:bg-[#141936]/95 border-2 ${s.border} shadow-[0_14px_34px_rgba(124,58,237,0.2)]`
                    : 'glass border border-slate-200/75 dark:border-white/12 hover:border-violet-400/45 card-hover'
                    }`}
                >
                  {isSelected && <div className={`absolute right-3.5 top-3.5 w-2 h-2 rounded-full ${s.dot} animate-pulse shadow-sm`} />}
                  <p className="text-xs font-bold text-slate-500 dark:text-slate-300 uppercase tracking-wider mb-2 pr-4">{s.label}</p>
                  <p className={`text-3xl font-black tabular-nums ${s.color} mb-1`}>{s.value}</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-3">{s.delta}</p>
                  <div className="h-1.5 w-full rounded-full bg-slate-200/70 dark:bg-white/[0.08] overflow-hidden">
                    <div
                      className={`h-full rounded-full ${s.dot} transition-all duration-500`}
                      style={{ width: `${55 + ((idx * 15) % 40)}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>

          {/* Stat Detail Panels */}
          {selectedStat === "Total Submissions" && (
            <div className="glass rounded-lg p-6">
              <div className="flex items-center justify-between mb-5">
                <div>
                  <h3 className="font-serif text-base font-bold text-slate-900 dark:text-white">Submissions Summary</h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">Latest entries received by your festival</p>
                </div>
                <button onClick={() => onNavigate("submissions")} className="btn-ghost text-[10px] px-3 py-1.5 flex items-center gap-1">
                  View All <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /></svg>
                </button>
              </div>
              <div className="w-full overflow-x-auto">
                {overviewLoading ? (
                  <p className="text-xs text-slate-400 py-4">Loading submissions…</p>
                ) : !overview?.recentSubmissions.length ? (
                  <p className="text-xs text-slate-400 py-4">No submissions yet.</p>
                ) : (
                  <table className="w-full text-left border-collapse">
                    <tbody>
                      {overview.recentSubmissions.map((e) => (
                        <tr key={e.id} className="group hover:bg-slate-50/40 dark:hover:bg-slate-800/10 transition-colors">
                          <td className="py-3 pr-4">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="w-9 h-9 rounded-lg overflow-hidden shrink-0 bg-slate-200 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                                {e.poster ? (
                                  <img src={e.poster} alt={e.project} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                                ) : (
                                  <span className="w-full h-full flex items-center justify-center">
                                    <svg className="w-4 h-4 text-accent" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M7 4v16M17 4v16M3 8h4m10 0h4M3 12h18M3 16h4m10 0h4" /></svg>
                                  </span>
                                )}
                              </div>
                              <span className="text-xs font-bold text-slate-800 dark:text-white group-hover:text-accent transition-colors whitespace-nowrap">{e.project}</span>
                            </div>
                          </td>
                          <td className="py-3 pr-4 text-xs text-slate-500 whitespace-nowrap">{e.creator}</td>
                          <td className="py-3 pr-4 text-xs text-slate-400 whitespace-nowrap">{e.category}</td>
                          <td className="py-3 pr-4 text-xs text-slate-400 whitespace-nowrap">{e.date}</td>
                          <td className="py-3 pr-4 text-xs font-bold text-slate-600 dark:text-slate-300 whitespace-nowrap">{e.fee != null ? `${festSym}${e.fee.toFixed(2)}` : "—"}</td>
                          <td className="py-3">
                            <span className={`text-[10px] font-bold px-2.5 py-1 rounded-lg whitespace-nowrap border ${e.status === "Selected" ? "bg-[#1cac78]/10 text-[#1cac78] border-[#1cac78]/25" : e.status === "Not Selected" ? "bg-slate-400/10 text-slate-400 border-slate-300 dark:border-slate-700" : "bg-primary/10 text-accent border-primary/25"}`}>{e.status}</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}

          {selectedStat === "Payout Reports" && (
            <div className="glass rounded-lg p-6">
              <div className="flex items-center justify-between mb-5">
                <div>
                  <h3 className="font-serif text-base font-bold text-slate-900 dark:text-white">Payout Summary</h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">Recent financial activity and payouts</p>
                </div>
                <button onClick={() => onNavigate("accounts-setup")} className="btn-ghost text-[10px] px-3 py-1.5 flex items-center gap-1">
                  View All <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /></svg>
                </button>
              </div>
              <div className="space-y-2">
                {overviewLoading ? (
                  <p className="text-xs text-slate-400 py-4">Loading transactions…</p>
                ) : !overview?.recentTransactions.length ? (
                  <p className="text-xs text-slate-400 py-4">No transactions yet.</p>
                ) : overview.recentTransactions.map((t, i) => (
                  <div key={i} className="flex items-center justify-between py-2.5 border-b border-slate-100 dark:border-slate-800/50 last:border-0">
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${t.type === "Income" ? "bg-[#1cac78]/10" : t.type === "Payout" ? "bg-primary/10" : "bg-amber-500/10"}`}>
                        {t.type === "Income" ? <svg className="w-3.5 h-3.5 text-[#1cac78]" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m0-16l-4 4m4-4l4 4" /></svg>
                          : t.type === "Payout" ? <svg className="w-3.5 h-3.5 text-accent" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 20V4m0 16l4-4m-4 4l-4-4" /></svg>
                            : <svg className="w-3.5 h-3.5 text-amber-500" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>}
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-800 dark:text-white">{t.description}</p>
                        <p className="text-[10px] text-slate-400 flex items-center gap-1.5">{t.date} <span className="text-slate-600 dark:text-slate-500">·</span> <span className="text-accent font-semibold">{t.method}</span></p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className={`text-sm font-extrabold ${t.amount.startsWith("+") ? "text-[#1cac78]" : "text-slate-700 dark:text-slate-300"}`}>{t.amount}</p>
                      <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${t.status === "Completed" ? "bg-[#1cac78]/10 text-[#1cac78]" : t.status === "Pending" ? "bg-blue-500/10 text-blue-400" : "bg-amber-500/10 text-amber-500"}`}>{t.status}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {selectedStat === "Ticket Sales" && (
            <div className="glass rounded-lg p-6">
              <div className="flex items-center justify-between mb-5">
                <div>
                  <h3 className="font-serif text-base font-bold text-slate-900 dark:text-white">Ticket Summary</h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">Sales by ticket type for your festival</p>
                </div>
                <button onClick={() => onNavigate("my-tickets")} className="btn-ghost text-[10px] px-3 py-1.5 flex items-center gap-1">
                  Manage <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /></svg>
                </button>
              </div>
              <div className="space-y-3 mb-4">
                {overviewLoading ? (
                  <p className="text-xs text-slate-400 py-4">Loading ticket types…</p>
                ) : !overview?.ticketTypeBreakdown.length ? (
                  <p className="text-xs text-slate-400 py-4">No ticket types set up yet.</p>
                ) : overview.ticketTypeBreakdown.map((t, idx) => {
                  const palette = [
                    { color: "bg-primary", textColor: "text-accent", borderColor: "border-primary/20" },
                    { color: "bg-amber-500", textColor: "text-amber-500", borderColor: "border-amber-500/20" },
                    { color: "bg-[#e22635]", textColor: "text-[#e22635]", borderColor: "border-[#e22635]/20" },
                    { color: "bg-[#1cac78]", textColor: "text-[#1cac78]", borderColor: "border-[#1cac78]/20" },
                  ];
                  const c = palette[idx % palette.length];
                  return (
                  <div key={t.id} className={`px-4 py-3 rounded-lg bg-slate-50/50 dark:bg-slate-800/25 border ${c.borderColor}`}>
                    {/* Mobile layout — stacked so nothing overflows the card */}
                    <div className="sm:hidden">
                      <div className="flex items-center justify-between gap-3 mb-2">
                        <div className="min-w-0">
                          <p className={`text-xs font-black uppercase tracking-wide truncate ${c.textColor}`}>{t.label}</p>
                          <p className="text-[10px] text-slate-400 mt-0.5">{t.price != null ? `${festSym}${t.price.toFixed(2)} / ticket` : "Ticket tier"}</p>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <div className="text-right">
                            <p className={`text-sm font-extrabold ${c.textColor}`}>{t.sold.toLocaleString()}<span className="text-slate-400 font-normal text-[10px]">/{t.total.toLocaleString()}</span></p>
                            <p className="text-[10px] text-slate-400">sold</p>
                          </div>
                          {t.revenue != null && (
                            <div className="text-right border-l border-slate-200 dark:border-slate-700 pl-3">
                              <p className="text-sm font-extrabold text-slate-700 dark:text-slate-200">{festSym}{t.revenue.toLocaleString()}</p>
                              <p className="text-[10px] text-slate-400">revenue</p>
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="w-full h-2 bg-slate-100 dark:bg-slate-800/60 rounded-full overflow-hidden">
                        <div className={`h-full ${c.color} rounded-full transition-all duration-500`} style={{ width: `${t.total ? (t.sold / t.total) * 100 : 0}%` }} />
                      </div>
                    </div>

                    {/* sm+ layout — single row */}
                    <div className="hidden sm:flex items-center gap-4">
                      {/* Label */}
                      <div className="w-36 shrink-0">
                        <p className={`text-xs font-black uppercase tracking-wide ${c.textColor}`}>{t.label}</p>
                        <p className="text-[10px] text-slate-400 mt-0.5">{t.price != null ? `${festSym}${t.price.toFixed(2)} / ticket` : "Ticket tier"}</p>
                      </div>
                      {/* Progress bar */}
                      <div className="flex-1 min-w-0">
                        <div className="w-full h-2 bg-slate-100 dark:bg-slate-800/60 rounded-full overflow-hidden">
                          <div className={`h-full ${c.color} rounded-full transition-all duration-500`} style={{ width: `${t.total ? (t.sold / t.total) * 100 : 0}%` }} />
                        </div>
                      </div>
                      {/* Sold count */}
                      <div className="text-right shrink-0 w-24">
                        <p className={`text-sm font-extrabold ${c.textColor}`}>{t.sold.toLocaleString()} <span className="text-slate-400 font-normal text-[10px]">/ {t.total.toLocaleString()}</span></p>
                        <p className="text-[10px] text-slate-400">sold</p>
                      </div>
                      {/* Revenue */}
                      {t.revenue != null && (
                        <div className="text-right shrink-0 w-20 border-l border-slate-200 dark:border-slate-700 pl-3">
                          <p className="text-sm font-extrabold text-slate-700 dark:text-slate-200">{festSym}{t.revenue.toLocaleString()}</p>
                          <p className="text-[10px] text-slate-400">revenue</p>
                        </div>
                      )}
                    </div>
                  </div>
                  );
                })}
              </div>
              <div className="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800/60">
                <div className="flex-1 h-3 bg-slate-100 dark:bg-slate-800/60 rounded-full overflow-hidden flex">
                  {overview?.ticketTypeBreakdown.map((t, idx, arr) => {
                    const capacity = arr.reduce((s, x) => s + x.total, 0) || 1;
                    const colors = ["bg-primary", "bg-amber-500", "bg-[#e22635]", "bg-[#1cac78]"];
                    return (
                      <div
                        key={t.id}
                        className={`h-full ${colors[idx % colors.length]} ${idx === 0 ? "rounded-l-full" : ""} ${idx === arr.length - 1 ? "rounded-r-full" : ""}`}
                        style={{ width: `${(t.sold / capacity) * 100}%` }}
                      />
                    );
                  })}
                </div>
                <span className="text-[10px] font-bold text-slate-400 shrink-0">
                  {(overview?.ticketTypeBreakdown ?? []).reduce((s, t) => s + t.sold, 0).toLocaleString()} / {(overview?.ticketTypeBreakdown ?? []).reduce((s, t) => s + t.total, 0).toLocaleString()} total
                </span>
              </div>
            </div>
          )}

          {selectedStat === "Active Judges" && (
            <div className="space-y-5">
              {/* Judging Progress — commented out for now
            <div className="glass rounded-lg p-6">
              <div className="flex items-center justify-between mb-5">
                <div>
                  <h3 className="font-serif text-base font-bold text-slate-900 dark:text-white">Judging Progress</h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">Evaluation assignments and completion status</p>
                </div>
                <button onClick={() => onNavigate("manage-judges")} className="btn-ghost text-[10px] px-3 py-1.5 flex items-center gap-1">
                  Manage <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /></svg>
                </button>
              </div>
              <div className="space-y-3 mb-4">
                {[{ name: "Dr. Alice Wong", category: "Feature Drama", assigned: 32, completed: 28, color: "bg-primary" }, { name: "Marcus Bell", category: "Documentary", assigned: 24, completed: 24, color: "bg-[#1cac78]" }, { name: "Fatima Al-Rashid", category: "Short Film", assigned: 18, completed: 11, color: "bg-amber-500" }, { name: "Jordan Park", category: "Sci-Fi / Genre", assigned: 28, completed: 15, color: "bg-[#e22635]" }].map((j, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <div className="w-7 h-7 rounded-full bg-slate-200 dark:bg-slate-700 flex items-center justify-center shrink-0 text-[10px] font-black text-slate-600 dark:text-slate-300">{j.name.split(" ").map(n => n[0]).join("")}</div>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between text-[11px] mb-1">
                        <span className="font-bold text-slate-700 dark:text-slate-300 truncate">{j.name}</span>
                        <span className="font-bold text-slate-500 shrink-0 ml-2">{j.completed}/{j.assigned}</span>
                      </div>
                      <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800/60 rounded-full overflow-hidden">
                        <div className={`h-full ${j.color} rounded-full transition-all duration-500`} style={{ width: `${(j.completed / j.assigned) * 100}%` }} />
                      </div>
                    </div>
                    <span className="text-[9px] text-slate-400 shrink-0">{j.category}</span>
                  </div>
                ))}
              </div>
              <button onClick={() => onNavigate("manage-judges")} className="w-full py-2 text-[11px] font-bold text-accent border border-primary/20 rounded-lg hover:bg-primary/5 transition-colors flex items-center justify-center gap-1.5">
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" /></svg>
                Invite Another Judge
              </button>
            </div>
            */}

              {/* Judging Insights */}
              <div className="glass rounded-lg p-6">
                <h3 className="font-serif text-base font-bold text-slate-900 dark:text-white mb-5">Judging Insights</h3>

                {/* Top summary stats */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
                  {(() => {
                    const judged = overview?.judgeSummary?.completedReviews ?? 0;
                    const notJudged = overview?.judgeSummary?.pendingReviews ?? 0;
                    const total = judged + notJudged;
                    const pctJudged = total ? Math.round((judged / total) * 100) : 0;
                    return [
                      { value: String(judged), label: "Submissions Judged", color: "text-[#1cac78]" },
                      { value: String(notJudged), label: "Submissions Not Judged", color: "text-[#e22635]" },
                      { value: `${pctJudged}%`, label: "Percentage Judged", color: "text-accent" },
                    ];
                  })().map((s) => (
                    <div key={s.label} className="text-center">
                      <p className={`text-2xl font-extrabold ${s.color}`}>{s.value}</p>
                      <p className="text-[10px] text-slate-400 mt-1 leading-tight">{s.label}</p>
                    </div>
                  ))}
                </div>

                {/* 2×2 breakdown grid */}
                <div className="grid grid-cols-2 gap-3">
                  {(() => {
                    const list = overview?.judgeList ?? [];
                    const rates = list.map((j) => (j.assigned ? j.completed / j.assigned : 0));
                    const full = rates.filter((r) => r >= 1).length;
                    const overHalf = rates.filter((r) => r >= 0.5 && r < 1).length;
                    const zero = rates.filter((r) => r === 0).length;
                    const underHalf = rates.filter((r) => r > 0 && r < 0.5).length;
                    return [
                      { judges: String(full), desc: "100% Submissions Judged", accent: "border-[#1cac78]/25" },
                      { judges: String(overHalf), desc: "More Than 50% Submissions Judged", accent: "border-primary/25" },
                      { judges: String(zero), desc: "0% Submissions Judged", accent: "border-[#e22635]/25" },
                      { judges: String(underHalf), desc: "Less Than 50% Submissions Judged", accent: "border-amber-500/25" },
                    ];
                  })().map((b, i) => (
                    <div key={i} className={`rounded-xl border ${b.accent} bg-slate-50/30 dark:bg-slate-900/20 px-4 py-3.5 text-center`}>
                      <p className="text-sm font-extrabold text-accent">{b.judges} {b.judges === "1" ? "Judge" : "Judges"}</p>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1 leading-tight">{b.desc}</p>
                    </div>
                  ))}
                </div>

                {/* Footer */}
                <div className="flex items-center justify-between mt-5 pt-4 border-t border-slate-100 dark:border-slate-800/60">
                  <button onClick={() => onNavigate("manage-judges")} className="text-[11px] font-bold text-accent hover:underline">View All Insights</button>
                  <span className="text-[11px] font-semibold text-slate-400">Delayed Reviews: <span className="font-extrabold text-slate-600 dark:text-slate-300">{overview?.judgeSummary?.delayedReviews ?? 0}</span></span>
                </div>
              </div>
            </div>
          )}


          {/* Notification Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {[
              { title: membership === "Premium" ? "Premium Member" : membership === "Pro" ? "Upgrade to Premium" : "Upgrade to Pro", desc: membership === "Premium" ? "You have full access. Manage your plan." : membership === "Pro" ? "Receive 15% more submissions and enhanced visibility." : "Unlock Pro tools and enhanced visibility for your festival.", icon: <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" /></svg>, color: "text-amber-500", bg: "bg-amber-500/10 border-amber-500/20", action: () => (membership === "Premium" || !onUpgradeToPlan ? onNavigate("upgrade") : onUpgradeToPlan(membership === "Pro" ? "premium" : "pro")) },
              { title: "Design Services", desc: "Posters, laurels and branding designed for your festival.", icon: <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>, color: "text-accent", bg: "bg-primary/10 border-primary/20", action: () => onNavigate("design-services") },
              { title: "Marketing Campaign", desc: "30% off marketing services for Pro members.", icon: <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M11 5.882V19.24a1.76 1.76 0 01-3.417.592l-2.147-6.15M18 13a3 3 0 100-6M5.436 13.683A4.001 4.001 0 017 6h1.832c4.1 0 7.625-1.234 9.168-3v14c-1.543-1.766-5.067-3-9.168-3H7a3.988 3.988 0 01-1.564-.317z" /></svg>, color: "text-purple-500", bg: "bg-purple-500/10 border-purple-500/20", action: () => onNavigate("marketing") },
              { title: isVerified ? "Verified" : verificationPending ? "Verification Pending" : "Verify Your Festival", desc: isVerified ? "Your festival has the official verified badge." : verificationPending ? "Your verification request is under review." : "Complete verification to get the official badge.", icon: <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>, color: isVerified ? "text-[#1cac78]" : verificationPending ? "text-orange-500" : "text-[#e22635]", bg: isVerified ? "bg-[#1cac78]/20 border-[#1cac78]/40" : verificationPending ? "bg-orange-500/10 border-orange-500/30" : "bg-[#e22635]/10 border-[#e22635]/20", action: () => setShowVerificationModal(true) },
            ].map((n, i) => (
              <button key={i} type="button" onClick={n.action} className={`text-left p-4 rounded-lg border ${n.bg} cursor-pointer hover:scale-102 hover:shadow-lg hover:brightness-110 active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 transition-all duration-200 group`}>
                <div className="flex items-start justify-between mb-3">
                  <div className={`w-9 h-9 rounded-lg ${n.bg} flex items-center justify-center ${n.color}`}>{n.icon}</div>
                  {/* Arrow makes it obvious the card is a link */}
                  <svg className={`w-4 h-4 ${n.color} opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200`} fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /></svg>
                </div>
                <p className="text-xs font-bold text-slate-800 dark:text-white mb-0.5 group-hover:text-accent transition-colors">{n.title}</p>
                <p className="text-[10px] text-slate-500 leading-snug">{n.desc}</p>
              </button>
            ))}
          </div>

          {/* Submission Geography Map */}
          <div className="glass rounded-lg p-6">
            <style>{`
            .map-country-path {
              fill: #f1f5f9;
              stroke: #cbd5e1;
              stroke-width: 0.5;
              transition: all 0.2s ease;
            }
            .dark .map-country-path {
              fill: #0f172a;
              stroke: #1e293b;
            }
            .map-country-path:hover { fill: #e2e8f0; }
            .dark .map-country-path:hover { fill: #1e293b; }
            .map-country-path.has-submissions {
              fill: #93c5fd;
              stroke: #2563eb;
              stroke-width: 0.75;
            }
            .dark .map-country-path.has-submissions {
              fill: #1e3a8a;
              stroke: #3b82f6;
              stroke-width: 0.75;
            }
            .map-country-path.has-submissions:hover { fill: #60a5fa; }
            .dark .map-country-path.has-submissions:hover { fill: #2563eb; }
            .map-country-path.selected-country {
              fill: #0177cf !important;
              stroke: #38bdf8 !important;
              stroke-width: 1.25 !important;
            }
            .dark .map-country-path.selected-country {
              fill: #0284c7 !important;
              stroke: #38bdf8 !important;
              stroke-width: 1.25 !important;
            }
          `}</style>

            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
              <div>
                <h3 className="font-serif text-base font-bold text-slate-900 dark:text-white">Submission Geography</h3>
                <p className="text-[11px] text-slate-400 mt-0.5">Where your festival receives submissions from</p>
              </div>

              {/* Country Filters */}
              <div className="flex flex-wrap items-center gap-1.5 relative">
                {["All", ...primaryGeoCountries].map((country) => (
                  <button
                    key={country}
                    onClick={() => { setSelectedCountry(country); setIsMapDropdownOpen(false); }}
                    className={`text-xs px-3 py-1.5 rounded-lg transition-all border ${selectedCountry === country
                      ? "bg-primary/10 text-accent border-primary/30 font-bold shadow-xs"
                      : "bg-slate-50/55 dark:bg-slate-900/40 text-slate-600 dark:text-slate-400 border-slate-100 dark:border-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-800/80"
                      }`}
                  >
                    {country}
                  </button>
                ))}

                {dropdownGeoCountries.length > 0 && (
                  <div className="relative">
                    <button
                      onClick={() => setIsMapDropdownOpen(!isMapDropdownOpen)}
                      className={`text-xs px-3 py-1.5 rounded-lg transition-all border flex items-center gap-1.5 ${isDropdownGeoActive
                        ? "bg-primary/10 text-accent border-primary/30 font-bold shadow-xs"
                        : "bg-slate-50/55 dark:bg-slate-900/40 text-slate-600 dark:text-slate-400 border-slate-100 dark:border-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-800/80"
                        }`}
                    >
                      <span>{isDropdownGeoActive ? selectedCountry : "More"}</span>
                      <svg className={`w-3 h-3 transition-transform duration-200 ${isMapDropdownOpen ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>
                    {isMapDropdownOpen && (
                      <>
                        <div className="fixed inset-0 z-30" onClick={() => setIsMapDropdownOpen(false)} />
                        <div className="absolute right-0 mt-1.5 w-36 rounded-lg bg-white dark:bg-slate-950 border border-slate-100 dark:border-slate-800 shadow-lg p-1 z-40">
                          {dropdownGeoCountries.map((country) => (
                            <button
                              key={country}
                              onClick={() => { setSelectedCountry(country); setIsMapDropdownOpen(false); }}
                              className={`w-full text-left text-xs px-3 py-2 rounded-md transition-colors ${selectedCountry === country
                                ? "bg-primary/10 text-accent font-bold"
                                : "text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50 hover:text-slate-900 dark:hover:text-white"
                                }`}
                            >
                              {country}
                            </button>
                          ))}
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              {/* SVG Map */}
              <div className="lg:col-span-8 bg-slate-50/20 dark:bg-slate-900/10 rounded-xl p-4 border border-slate-100 dark:border-slate-800/40 relative overflow-hidden flex flex-col items-center justify-center min-h-[300px]">
                <div className="absolute inset-0 bg-[radial-gradient(#e2e8f0_1px,transparent_1px)] dark:bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:16px_16px] opacity-40 pointer-events-none" />
                {mapSvg ? (
                  <div
                    ref={mapRef}
                    onClick={handleMapClick}
                    onMouseOver={handleMapMouseOver}
                    onMouseOut={handleMapMouseOut}
                    className="w-full h-full z-10 select-none"
                    dangerouslySetInnerHTML={{ __html: mapSvg }}
                  />
                ) : (
                  <div className="animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800 w-full h-64" />
                )}
                <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-4 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md px-3 py-1.5 rounded-lg border border-slate-100 dark:border-slate-800/80 text-[10px] text-slate-500 dark:text-slate-400 shadow-sm z-20">
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded bg-blue-500/30 dark:bg-blue-900/50 border border-blue-500 inline-block" />
                      <span>Submission Origins</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded bg-primary inline-block" />
                      <span>Selected Country</span>
                    </div>
                  </div>
                  {hoveredCountry && (
                    <span className="font-bold text-accent dark:text-[#38bdf8] truncate max-w-[200px]">{hoveredCountry}</span>
                  )}
                </div>
              </div>

              {/* Submissions from selected country */}
              <div className="lg:col-span-4 h-full flex flex-col justify-start self-stretch">
                <div className="space-y-3 flex-1 overflow-y-auto max-h-[300px] pr-1 scrollbar-thin">
                  {filteredGeoSubmissions.length > 0 ? (
                    filteredGeoSubmissions.map((sub, i) => {
                      const poster = sub.poster;
                      return (
                        <div key={i} className="p-3 rounded-xl border border-slate-100 dark:border-slate-800/80 bg-slate-50/30 dark:bg-slate-900/10 hover:border-primary/20 transition-all flex items-start gap-2.5 group">
                          <div className="w-14 h-16 rounded-lg overflow-hidden shrink-0 bg-slate-200 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                            {poster ? (
                              <img src={poster} alt={sub.project} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                            ) : (
                              <span className="w-full h-full flex items-center justify-center text-slate-400">
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M7 4v16M17 4v16M3 8h4m10 0h4M3 12h18M3 16h4m10 0h4" /></svg>
                              </span>
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-slate-800 dark:text-white truncate group-hover:text-accent transition-colors">{sub.project}</p>
                            <p className="text-[10px] text-slate-400 mt-0.5">{sub.creator} · {sub.city}, {sub.country}</p>
                            <div className="flex items-center justify-between mt-2 pt-1 border-t border-dashed border-slate-100 dark:border-slate-800/50">
                              <span className="text-[9px] font-semibold text-slate-400">{sub.date}</span>
                              <span className={`text-[9px] font-bold ${sub.status === "Selected" ? "text-[#1cac78]" : sub.status === "Not Selected" ? "text-slate-400" : "text-accent"}`}>{sub.status}</span>
                            </div>
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div className="h-full flex flex-col items-center justify-center text-center p-6 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
                      <p className="text-xs text-slate-400 font-bold">No submissions found</p>
                      <p className="text-[10px] text-slate-500 mt-1">Try selecting another country filter.</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Judging & Ticket Status Row */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Judging Status */}
            <div className="glass rounded-lg p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-serif text-base font-bold text-slate-900 dark:text-white">Judging Status</h3>
                <button onClick={() => onNavigate("manage-judges")} className="btn-ghost text-[10px] px-2.5 py-1 flex items-center gap-1">
                  View All <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /></svg>
                </button>
              </div>
              <div className="space-y-3">
                {overviewLoading ? (
                  <p className="text-xs text-slate-400 font-bold py-4 text-center">Loading…</p>
                ) : !overview?.judgeSummary ? (
                  <p className="text-xs text-slate-400 font-bold py-4 text-center">Judging summary unavailable for your role.</p>
                ) : overview.judgeSummary.totalSubmissions === 0 ? (
                  <p className="text-xs text-slate-400 font-bold py-4 text-center">No submissions to judge yet.</p>
                ) : (() => {
                  const js = overview.judgeSummary;
                  return [
                    { label: "Assigned to a judge", value: js.assignedSubmissions, total: js.totalSubmissions, color: "bg-primary" },
                    { label: "Scored", value: js.scoredSubmissions, total: js.assignedSubmissions, color: "bg-[#1cac78]" },
                    { label: "Awaiting score", value: js.awaitingScore, total: js.assignedSubmissions, color: "bg-amber-500" },
                  ].map(j => (
                    <div key={j.label}>
                      <div className="flex justify-between text-[11px] mb-1.5">
                        <span className="font-bold text-slate-700 dark:text-slate-300">{j.label}</span>
                        <span className="font-bold text-slate-500">{j.value}/{j.total}</span>
                      </div>
                      <div className="w-full h-2 bg-slate-100 dark:bg-slate-800/60 rounded-full overflow-hidden">
                        <div className={`h-full ${j.color} rounded-full transition-all duration-500`} style={{ width: `${j.total ? (j.value / j.total) * 100 : 0}%` }} />
                      </div>
                    </div>
                  ));
                })()}
              </div>
            </div>

            {/* Ticket Status */}
            <div className="glass rounded-lg p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-serif text-base font-bold text-slate-900 dark:text-white">Ticket Status</h3>
                <button onClick={() => onNavigate("my-tickets")} className="btn-ghost text-[10px] px-2.5 py-1 flex items-center gap-1">
                  View All <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /></svg>
                </button>
              </div>
              <div className="grid grid-cols-3 gap-3 mb-4">
                {[
                  { label: "Sold", value: overviewLoading ? "—" : totalTicketsSold.toLocaleString(), color: "text-[#1cac78]" },
                  { label: "Available", value: overviewLoading ? "—" : ticketsAvailable.toLocaleString(), color: "text-accent" },
                  { label: "Revenue", value: overviewLoading ? "—" : ticketRevenue != null ? fmtMoney(ticketRevenue) : "—", color: "text-amber-500" },
                ].map(t => (
                  <div key={t.label} className="text-center p-3 rounded-lg bg-slate-50/50 dark:bg-slate-800/25 border border-slate-100 dark:border-slate-800/60">
                    <p className={`text-lg font-extrabold ${t.color}`}>{t.value}</p>
                    <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">{t.label}</p>
                  </div>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <div className="flex-1 h-3 bg-slate-100 dark:bg-slate-800/60 rounded-full overflow-hidden flex">
                  <div className="h-full bg-[#1cac78] rounded-l-full" style={{ width: `${ticketBarWidth}%` }} />
                  <div className="h-full bg-primary" style={{ width: `${totalTicketCapacity > 0 ? Math.max(0, 100 - ticketBarWidth) : 0}%` }} />
                </div>
                <span className="text-[10px] font-bold text-slate-400">{overviewLoading ? "—" : ticketSoldLabel}% Sold</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column */}
        <div className="lg:col-span-4 space-y-5">
          {/* Service Banner (Promote Festival / Create Design) — auto-cycling, fades in place */}
          {(() => {
            const slide = serviceSlides[serviceIdx];
            return (
              <button
                type="button"
                onClick={slide.action}
                className={`w-full text-left relative overflow-hidden rounded-lg text-white shadow-xl transition-colors duration-300 border ${slide.border} group block min-h-[168px]`}
              >
                <AnimatePresence mode="sync">
                  <motion.div
                    key={serviceIdx}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.7, ease: "easeInOut" }}
                    className={`absolute inset-0 p-5 bg-gradient-to-br ${slide.bg}`}
                  >
                    {/* Ambient glowing circles */}
                    <div className={`absolute -right-6 -bottom-6 w-32 h-32 rounded-full ${slide.glow1} opacity-30 blur-2xl group-hover:scale-125 transition-transform duration-500`} />
                    <div className={`absolute left-10 -top-10 w-24 h-24 rounded-full ${slide.glow2} opacity-20 blur-2xl group-hover:scale-110 transition-transform duration-500`} />

                    {/* Grid pattern overlay */}
                    <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff05_1px,transparent_1px),linear-gradient(to_bottom,#ffffff05_1px,transparent_1px)] bg-[size:14px_24px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] pointer-events-none" />

                    <div className="flex items-start gap-4 relative z-10">
                      <div className="w-10 h-10 rounded-lg bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center shrink-0 shadow-inner group-hover:rotate-6 transition-transform">
                        {slide.icon}
                      </div>

                      <div className="flex-1 min-w-0">
                        <span className="inline-flex items-center gap-1.5 text-[8px] font-black tracking-widest text-slate-900 bg-white px-2 py-0.5 rounded uppercase mb-2 shadow-sm">
                          <span className="relative flex h-1.5 w-1.5">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#1cac78] opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-[#1cac78]"></span>
                          </span>
                          {slide.badge}
                        </span>
                        <h3 className="font-serif text-base font-extrabold leading-tight text-white mb-1 group-hover:text-amber-200 transition-colors drop-shadow-sm">{slide.title}</h3>
                        <p className="text-xs text-white/90 leading-snug drop-shadow-sm">
                          {slide.desc}
                        </p>
                        <div className="mt-4 text-[10px] font-bold text-white/95 flex items-center gap-1.5 group-hover:translate-x-1 transition-transform">
                          {slide.cta} <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3" /></svg>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </button>
            );
          })()}

          {/* Finance Report Mini */}
          <div className="glass rounded-lg p-5">
            <div className="flex items-center justify-between gap-2 mb-3">
              {/* Submission / Ticket Sales tabs take the title's place — each is its own finance report */}
              <div role="tablist" aria-label="Finance report" className="flex-1 min-w-0 grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800/70">
                {([
                  { id: "submission", label: "Submissions" },
                  { id: "ticket", label: "Ticket Sales" },
                ] as const).map((tab) => (
                  <button
                    key={tab.id}
                    role="tab"
                    aria-selected={financeTab === tab.id}
                    onClick={() => setFinanceTab(tab.id)}
                    className={`text-[10px] font-black uppercase tracking-wider py-1.5 rounded-md truncate transition-all ${financeTab === tab.id ? "bg-white dark:bg-slate-950 text-accent shadow-sm" : "text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"}`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              <button onClick={() => onNavigate("reports")} className="btn-ghost text-[10px] px-2 py-1 flex items-center gap-1 shrink-0">
                View <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /></svg>
              </button>
            </div>
            {/* Date range filter */}
            <div className="relative mb-3">
              <button
                onClick={() => setSalesPeriodOpen(!salesPeriodOpen)}
                className="flex items-center gap-1.5 text-[10px] font-bold text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 hover:border-primary/40 hover:text-accent hover:bg-primary/5 transition-all"
              >
                <span>{salesPeriod}</span>
                <svg className={`w-3 h-3 transition-transform duration-200 ${salesPeriodOpen ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>
              </button>
              {salesPeriodOpen && (
                <>
                  <div className="fixed inset-0 z-30" onClick={() => setSalesPeriodOpen(false)} />
                  <div className="absolute left-0 mt-1.5 w-52 rounded-xl bg-white dark:bg-slate-950 border border-slate-100 dark:border-slate-800 shadow-xl p-1 z-40 overflow-hidden">
                    {SALES_PERIODS.map((p) => (
                      <button
                        key={p.label}
                        onClick={() => { setSalesPeriod(p.label); setSalesPeriodOpen(false); }}
                        className={`w-full text-left text-xs px-3 py-2.5 rounded-lg transition-colors font-bold ${salesPeriod === p.label ? "bg-primary text-white" : "text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60"}`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
            {(() => {
              const report = financeReport.bySource[financeTab];
              const tabPct = financeTab === "submission" ? feePcts.submission : feePcts.ticket;
              return (
            <div className="space-y-1" role="tabpanel">
              <div className="flex items-center justify-between py-2">
                <span className="text-xs text-slate-500">Total Gross Revenue</span>
                <span className="text-sm font-extrabold text-[#1cac78]">{ledgerSym}{report.grossRevenue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>
              <div className="flex items-center justify-between py-2">
                <span className="text-xs text-slate-500">{tabPct == null ? "BoxOfficeZone" : `BoxOfficeZone (${fmtPct(tabPct)})`}</span>
                <span className="text-sm font-extrabold text-[#e22635]">-{ledgerSym}{report.boxOfficeZone.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>

              {/* Payment Processing row with tooltip */}
              <div className="flex items-center justify-between py-2">
                <span className="flex items-center gap-1.5 text-xs text-slate-500">
                  Payment Processing
                  <span className="relative group/tip inline-flex">
                    <span className="w-3.5 h-3.5 rounded-full bg-primary/15 border border-primary/30 text-accent flex items-center justify-center text-[8px] font-black cursor-help select-none hover:bg-primary/25 transition-colors">?</span>
                    <span className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-56 z-50 opacity-0 group-hover/tip:opacity-100 transition-opacity duration-200">
                      <span className="block bg-slate-950/95 dark:bg-white/95 backdrop-blur-md text-white dark:text-slate-900 border border-slate-800 dark:border-slate-200 rounded-xl px-3 py-2.5 shadow-xl text-[10px] leading-snug font-medium">
                        {processingCfg.enabled
                          ? <>Payment-processor cost of <strong>{processingCfg.pct}% + {ledgerSym}{(processingCfg.flat * ledgerFx).toFixed(2)}</strong> per transaction, passed through on {report.txnCount} {financeTab === "submission" ? "submission" : "ticket"} transaction{report.txnCount === 1 ? "" : "s"} this period.</>
                          : <>Payment processing is currently free — no processing fee is charged on your transactions.</>}
                        <span className="block absolute top-full left-1/2 -translate-x-1/2 -mt-[1px] border-4 border-transparent border-t-slate-950/95 dark:border-t-white/95" />
                      </span>
                    </span>
                  </span>
                </span>
                {processingCfg.enabled ? (
                  <span className="text-sm font-extrabold text-[#e22635]">-{ledgerSym}{report.paymentProcessing.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                ) : (
                  <span className="text-sm font-extrabold text-slate-400">Free</span>
                )}
              </div>

              <div className="flex justify-center py-1">
                <div className="h-px w-4/2 bg-slate-200 dark:bg-slate-700" />
              </div>
              <div className="flex items-center justify-between py-2">
                <span className="text-xs text-slate-500">Net Payout</span>
                <span className="text-sm font-extrabold text-accent">{ledgerSym}{report.netPayout.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>
            </div>
              );
            })()}
          </div>

          {/* Revenue Overview Chart */}
          <div className="glass rounded-2xl p-5 border border-violet-400/20">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Revenue Overview</h4>
                <p className="text-[10px] text-slate-400 mt-0.5">Submissions · Tickets</p>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="flex items-center gap-1 text-[10px] font-bold text-slate-400"><span className="w-2 h-2 rounded-full bg-violet-500 shadow-[0_0_8px_#a855f7]" />Sub</span>
                <span className="flex items-center gap-1 text-[10px] font-bold text-slate-400"><span className="w-2 h-2 rounded-full bg-pink-500 shadow-[0_0_8px_#ec4899]" />Tkt</span>
              </div>
            </div>
            <div className="flex gap-2 h-36 items-stretch">
              <div className="flex flex-col justify-between text-[9px] text-slate-400 font-mono select-none h-28 pb-5 pr-1 text-right w-9 shrink-0">
                {revChart.yTicks.map((tick, i) => <span key={i}>{tick}</span>)}
              </div>
              <div className="flex-1 flex flex-col justify-between h-full relative">
                <div className="h-28 w-full relative cursor-crosshair select-none" onMouseMove={handleRevMouseMove} onMouseLeave={() => setHoveredRevIndex(null)}>
                  <svg className="absolute inset-0 w-full h-full" viewBox="0 0 280 120" preserveAspectRatio="none">
                    <defs>
                      <linearGradient id="rc-sub-grad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#a855f7" stopOpacity="0.34" /><stop offset="100%" stopColor="#a855f7" stopOpacity="0" /></linearGradient>
                      <linearGradient id="rc-tkt-grad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#ec4899" stopOpacity="0.3" /><stop offset="100%" stopColor="#ec4899" stopOpacity="0" /></linearGradient>
                    </defs>
                    {[10, 37, 64, 91, 108].map(y => <line key={y} x1="0" y1={y} x2="280" y2={y} stroke="currentColor" strokeOpacity="0.07" strokeWidth="1" />)}
                    {hoveredRevIndex !== null && <line x1={revChart.sub[hoveredRevIndex].x * 0.583} y1="10" x2={revChart.sub[hoveredRevIndex].x * 0.583} y2="108" stroke="#a855f7" strokeOpacity="0.4" strokeWidth="1" strokeDasharray="3 3" />}
                    <path d={getAreaPath(revChart.sub.map(p => ({ ...p, x: p.x * 0.583, y: p.y * 0.8 })), 112)} fill="url(#rc-sub-grad)" />
                    <path d={getCurvePath(revChart.sub.map(p => ({ ...p, x: p.x * 0.583, y: p.y * 0.8 })))} fill="none" stroke="#a855f7" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                    <path d={getAreaPath(revChart.tkt.map(p => ({ ...p, x: p.x * 0.583, y: p.y * 0.8 })), 112)} fill="url(#rc-tkt-grad)" />
                    <path d={getCurvePath(revChart.tkt.map(p => ({ ...p, x: p.x * 0.583, y: p.y * 0.8 })))} fill="none" stroke="#ec4899" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                    {revChart.sub.map((pt, idx) => <circle key={idx} cx={pt.x * 0.583} cy={pt.y * 0.8} r={hoveredRevIndex === idx ? 4.5 : 3} fill={hoveredRevIndex === idx ? "#c084fc" : "#a855f7"} stroke={hoveredRevIndex === idx ? "#fff" : "transparent"} strokeWidth="1.5" className="transition-all duration-150" />)}
                    {revChart.tkt.map((pt, idx) => <circle key={idx} cx={pt.x * 0.583} cy={pt.y * 0.8} r={hoveredRevIndex === idx ? 4.5 : 3} fill={hoveredRevIndex === idx ? "#f472b6" : "#ec4899"} stroke={hoveredRevIndex === idx ? "#fff" : "transparent"} strokeWidth="1.5" className="transition-all duration-150" />)}
                  </svg>
                  {hoveredRevIndex !== null && (() => {
                    const s = revChart.sub[hoveredRevIndex];
                    const t = revChart.tkt[hoveredRevIndex];
                    const tp = getTooltipPositionStyle(hoveredRevIndex, revChart.sub.length);
                    return (
                      <div className="absolute pointer-events-none z-30" style={{ left: `${(s.x * 0.583 / 280) * 100}%`, top: `${(Math.min(s.y, t.y) * 0.8 / 120) * 100}%`, transform: `translate(${tp.translate})`, marginTop: "-10px" }}>
                        <div className="bg-slate-950/95 dark:bg-[#0d1022]/95 text-white border border-violet-400/35 rounded-xl p-2.5 shadow-xl w-36 text-left relative backdrop-blur-md">
                          <p className="text-[9px] font-black text-violet-300 uppercase tracking-widest mb-1">{s.month} {activePeriod.from.getFullYear()}</p>
                          <div className="space-y-1 text-[10px]">
                            <div className="flex justify-between"><span className="flex items-center gap-1 text-slate-300"><span className="w-1.5 h-1.5 rounded-full bg-violet-400" />Sub</span><span className="font-extrabold">{ledgerSym}{s.val.toLocaleString()}</span></div>
                            <div className="flex justify-between"><span className="flex items-center gap-1 text-slate-300"><span className="w-1.5 h-1.5 rounded-full bg-pink-400" />Tkt</span><span className="font-extrabold">{ledgerSym}{t.val.toLocaleString()}</span></div>
                          </div>
                          <div className={`absolute top-full -mt-[1px] border-4 border-transparent border-t-slate-950/95 dark:border-t-[#0d1022]/95 ${tp.arrowClass}`} />
                        </div>
                      </div>
                    );
                  })()}
                </div>
                <div className="flex">
                  {revChart.labels.map((label, i) => <div key={i} className="flex-1 text-center"><span className="text-[9px] font-black text-slate-500 uppercase tracking-wider">{label}</span></div>)}
                </div>
              </div>
            </div>
          </div>

          {/* Featured Project */}
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between px-1 pt-1">
              <span className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">Featured Project</span>
              <span className="w-1.5 h-1.5 rounded-full bg-slate-300 dark:bg-slate-700"></span>
            </div>

            {/* Grid of Posters */}
            {featuredProjects.length === 0 ? (
              <p className="text-[11px] text-slate-400 px-1">No projects are being featured right now.</p>
            ) : (
              <div className="grid grid-cols-3 gap-3">
                {featuredProjects.map((proj) => (
                  <Link
                    key={proj.id}
                    href={`/projects/${proj.slug}`}
                    className="group relative aspect-[3/4] bg-white dark:bg-slate-900 rounded-lg overflow-hidden border border-slate-100 dark:border-slate-800/80 cursor-pointer block hover:border-primary/30 hover:scale-102 transition-all shadow-sm"
                  >
                    {proj.poster ? (
                      <img
                        src={proj.poster}
                        alt={proj.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full bg-slate-100 dark:bg-slate-800" />
                    )}
                    <div className="absolute inset-0 bg-black/85 dark:bg-black/90 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col items-center justify-center p-1.5 text-center">
                      <span className="text-white font-bold text-[8px] uppercase tracking-wider mb-1.5 line-clamp-2 leading-tight">{proj.name}</span>
                      <span className="text-white font-bold text-[7px] uppercase tracking-wider border border-white/50 hover:border-white hover:bg-white/10 transition-colors px-1.5 py-0.5 rounded">
                        View Project
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Quick Actions */}
          {(() => {
            const allActions: { label: string; section: OrgNavSection; icon: React.ReactNode }[] = [
              { label: "Manage Festival", section: "manage-festivals", icon: <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg> },
              { label: "Create Ticket", section: "my-tickets", icon: <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg> },
              { label: "Invite Judge", section: "manage-judges", icon: <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" /></svg> },
              { label: "View Reports", section: "reports", icon: <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg> },
            ];
            const actions = allActions.filter((a) => !canOpenSection || canOpenSection(a.section));
            if (actions.length === 0) return null;
            return (
              <div className="glass rounded-lg p-5">
                <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Quick Actions</h4>
                <div className="grid grid-cols-2 gap-2">
                  {actions.map((a) => (
                    <button key={a.label} onClick={() => onNavigate(a.section)} className="flex items-center gap-2 p-3 rounded-lg border border-slate-100 dark:border-slate-800/60 text-xs font-bold text-slate-600 dark:text-slate-400 hover:border-primary/30 hover:text-accent hover:bg-primary/5 transition-all">
                      {a.icon} {a.label}
                    </button>
                  ))}
                </div>
              </div>
            );
          })()}

          {/* Sticky Note (personal owner note — hidden for team members) */}
          {canUsePersonalTools && (
          <div className="w-full rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800/80 shadow-sm transition-all">
            <div className="bg-slate-100/75 dark:bg-slate-900/80 border-b border-slate-200 dark:border-slate-800/50 px-4 py-2.5 flex items-center justify-between">
              <span className="text-[10px] font-black text-slate-700 dark:text-slate-200 uppercase tracking-widest">Sticky Note</span>
              <svg className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" fill="currentColor" viewBox="0 0 24 24"><path d="M16.828 2.086a2 2 0 012.828 0l2.286 2.286a2 2 0 010 2.828l-1.414 1.414-5.1-5.1 1.414-1.414zM13.9 5.1L3 16v5h5L18.9 10.1l-5-5z" /></svg>
            </div>
            <div className="bg-slate-50/40 dark:bg-slate-950/60">
              <textarea
                value={stickyNote}
                onChange={(e) => handleStickyNoteChange(e.target.value)}
                placeholder="Type your notes, ideas, or to-do list here..."
                className="w-full h-36 p-4 bg-transparent text-xs text-slate-800 dark:text-slate-200 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none resize-y border-none"
              />
            </div>
          </div>
          )}
        </div>
      </div>

      {/* All-Time History */}
      <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-10 items-start">
        <div className="lg:col-span-8 glass rounded-2xl p-6 sm:p-8 relative">
          {/* Ambient gradient glow — clipped by its own wrapper so the filter
              popover above isn't cut off by an overflow-hidden on the card. */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl">
            <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-primary/8 blur-3xl" />
            <div className="absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-[#1cac78]/8 blur-3xl" />
          </div>

          {/* Header + Filter */}
          <div className="relative flex items-center justify-between mb-7">
            <div>
              <h3 className="font-serif text-lg font-bold text-slate-900 dark:text-white leading-tight">Festival Lifetime History</h3>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {historyUnit === "Season"
                  ? "Cumulative performance across all festival seasons"
                  : `Your current festival — ${historyRange.toLowerCase()}`}
              </p>
            </div>
            {/* Advanced granularity + range filter */}
            <div className="relative">
              <button
                ref={historyFilterBtnRef}
                onClick={toggleHistoryFilter}
                className="flex items-center gap-2 text-[11px] font-bold text-slate-600 dark:text-slate-300 bg-white/70 dark:bg-slate-900/70 backdrop-blur border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1.5 hover:border-primary/50 hover:text-accent transition-all"
              >
                <svg className="w-3.5 h-3.5 text-accent" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2a1 1 0 01-.293.707L14 13.414V19a1 1 0 01-.553.894l-4 2A1 1 0 018 21v-7.586L3.293 6.707A1 1 0 013 6V4z" /></svg>
                <span className="text-slate-400 font-semibold">{historyGranularity}</span>
                <span className="text-slate-300 dark:text-slate-600">·</span>
                <span>{historyRange}</span>
                <svg className={`w-3 h-3 transition-transform duration-200 ${historyFilterOpen ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></svg>
              </button>
              {historyFilterOpen && historyMenuPos && typeof document !== "undefined" && createPortal(
                <>
                  <div className="fixed inset-0 z-[60]" onClick={() => setHistoryFilterOpen(false)} />
                  <div
                    ref={historyMenuRef}
                    style={{ top: historyMenuPos.top, right: historyMenuPos.right }}
                    className="fixed w-64 rounded-xl bg-white dark:bg-slate-950 border border-slate-100 dark:border-slate-800 shadow-2xl p-3 z-[61] flex flex-col max-h-[min(28rem,70vh)]"
                  >
                    {/* Granularity segmented control */}
                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1.5 px-1 shrink-0">View by</p>
                    <div className="grid grid-cols-4 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 mb-3 shrink-0">
                      {HISTORY_GRANULARITIES.map((g) => (
                        <button
                          key={g}
                          onClick={() => { setHistoryGranularity(g); setHistoryRange(HISTORY_RANGE_OPTIONS[g][0]); }}
                          className={`text-[10px] font-bold py-1.5 rounded-md transition-all ${historyGranularity === g ? "bg-primary text-white shadow" : "text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"}`}
                        >
                          {g}
                        </button>
                      ))}
                    </div>
                    {/* Range options for selected granularity */}
                    <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1.5 px-1 shrink-0">Range</p>
                    <div className="space-y-0.5 overflow-y-auto overscroll-contain flex-1 min-h-0 -mr-1 pr-1">
                      {HISTORY_RANGE_OPTIONS[historyGranularity].map((r) => (
                        <button
                          key={r}
                          onClick={() => { setHistoryRange(r); setHistoryFilterOpen(false); }}
                          className={`w-full flex items-center justify-between text-left text-xs px-3 py-2 rounded-lg transition-colors font-bold ${historyRange === r ? "bg-primary/10 text-accent" : "text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/60"}`}
                        >
                          {r}
                          {historyRange === r && <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>}
                        </button>
                      ))}
                    </div>
                  </div>
                </>,
                document.body,
              )}
            </div>
          </div>

          <div className="relative flex flex-col gap-5">
            {overviewLoading ? (
              <div className="rounded-2xl p-6 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 animate-pulse h-28" />
            ) : historyStats.n === 0 ? (
              <div className="rounded-2xl p-8 bg-white dark:bg-slate-900 border border-dashed border-slate-200 dark:border-slate-800 text-center">
                <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
                  {historyUnit === "Season" ? "No festival seasons yet" : "No activity in this period"}
                </p>
                <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                  {historyUnit !== "Season"
                    ? "Nothing was submitted, sold, or donated in your current festival during this window."
                    : historyRange === "Current season"
                      ? "Your current festival hasn't recorded any activity yet."
                      : "Once you archive a completed edition with “Start New Festival”, its totals show up here."}
                </p>
              </div>
            ) : (
            <>
            {/* Hero money panel — full width, horizontal */}
            <div className="rounded-2xl p-6 bg-white dark:bg-gradient-to-br dark:from-slate-900 dark:to-black border border-slate-200 dark:border-slate-800 shadow-sm relative overflow-hidden">
              <div className="pointer-events-none absolute -top-16 -right-16 w-48 h-48 rounded-full bg-[#1cac78]/10 dark:bg-[#1cac78]/15 blur-2xl" />
              <div className="relative grid grid-cols-2 xl:grid-cols-4 gap-x-5 gap-y-6 divide-slate-200 dark:divide-slate-700/60">
                {/* Total Gross */}
                <div className="xl:border-r border-slate-200 dark:border-slate-700/60 xl:pr-5 min-w-0">
                  <p className="h-4 text-[10px] font-black text-[#1cac78] uppercase tracking-widest flex items-center gap-1.5 whitespace-nowrap">
                    <svg className="w-3 h-3 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M3 17l6-6 4 4 8-8m0 0h-5m5 0v5" /></svg>
                    Total Gross
                  </p>
                  <p className="mt-2 text-lg xl:text-xl font-extrabold text-slate-900 dark:text-white tracking-tight whitespace-nowrap leading-none">{historyMoney(historyStats.totalGross)}</p>
                  <div className="h-5 mt-1.5" />
                </div>
                {/* Total Net */}
                <div className="xl:border-r border-slate-200 dark:border-slate-700/60 xl:pr-5 xl:pl-5 min-w-0">
                  <p className="h-4 text-[10px] font-black text-slate-400 uppercase tracking-widest whitespace-nowrap">Total Net</p>
                  <p className="mt-2 text-lg xl:text-xl font-extrabold text-slate-900 dark:text-white tracking-tight whitespace-nowrap leading-none">{historyMoney(historyStats.totalNet)}</p>
                  <div className="h-5 mt-1.5">
                    {historyStats.totalGross != null && historyStats.totalGross > 0 && (
                      <span className="text-[9px] font-bold text-[#1cac78] bg-[#1cac78]/10 border border-[#1cac78]/30 rounded-full px-2 py-0.5 whitespace-nowrap">{historyStats.retainedPct}% retained</span>
                    )}
                  </div>
                </div>
                {/* Seasons / Days / Weeks */}
                <div className="xl:border-r border-slate-200 dark:border-slate-700/60 xl:pr-5 xl:pl-5 min-w-0">
                  <p className="h-4 text-[10px] font-black text-slate-400 uppercase tracking-widest whitespace-nowrap">{historyUnit === "Season" ? "Total Seasons" : historyUnit === "Week" ? "Active Weeks" : "Active Days"}</p>
                  <p className="mt-2 text-lg xl:text-xl font-extrabold text-slate-900 dark:text-white tracking-tight leading-none">{historyStats.n}</p>
                  <div className="h-5 mt-1.5" />
                </div>
                {/* Submissions */}
                <div className="xl:pl-5 min-w-0">
                  <p className="h-4 text-[10px] font-black text-slate-400 uppercase tracking-widest whitespace-nowrap">Total Submissions</p>
                  <p className="mt-2 text-lg xl:text-xl font-extrabold text-slate-900 dark:text-white tracking-tight leading-none">{historyStats.totalSubmissions != null ? historyStats.totalSubmissions.toLocaleString() : "—"}</p>
                  <div className="h-5 mt-1.5" />
                </div>
              </div>
            </div>

            {/* Comparison cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {[
                {
                  title: "Submissions", color: "#0177cf",
                  icon: <path strokeLinecap="round" strokeLinejoin="round" d="M7 4v16M17 4v16M3 8h4m10 0h4M3 12h18M3 16h4m10 0h4" />,
                  avg: historyStats.avgSubs != null ? historyStats.avgSubs.toLocaleString() : "—", high: historyStats.peakSubs != null ? historyStats.peakSubs.toLocaleString() : "—", pct: historyStats.subsPct,
                },
                {
                  title: "Gross Revenue", color: "#1cac78",
                  icon: <path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8V6m0 12v-2" />,
                  avg: historyMoney(historyStats.avgGross), high: historyMoney(historyStats.peakGross), pct: historyStats.grossPct,
                },
              ].map((c) => (
                <div key={c.title} className="rounded-2xl border border-slate-100 dark:border-slate-800/80 bg-slate-50/30 dark:bg-slate-900/20 p-5 flex flex-col">
                  <div className="flex items-center gap-2 mb-5">
                    <span className="w-8 h-8 rounded-lg flex items-center justify-center" style={{ background: `${c.color}18`, color: c.color }}>
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">{c.icon}</svg>
                    </span>
                    <h4 className="text-xs font-black text-slate-500 dark:text-slate-300 uppercase tracking-widest">{c.title} / {historyUnit}</h4>
                  </div>

                  <div className="flex items-end justify-between mb-3">
                    <div>
                      <p className="text-3xl font-extrabold text-slate-900 dark:text-white leading-none">{c.avg}</p>
                      <p className="text-[10px] text-slate-400 uppercase tracking-wider mt-1.5">Average</p>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-extrabold text-slate-400">{c.high}</p>
                      <p className="text-[10px] text-slate-400 uppercase tracking-wider mt-0.5">Peak {historyUnit}</p>
                    </div>
                  </div>

                  {/* Average vs peak fill bar */}
                  <div className="mt-auto">
                    <div className="h-2 w-full rounded-full bg-slate-200/70 dark:bg-slate-800 overflow-hidden">
                      <div className="h-full rounded-full transition-all duration-700" style={{ width: `${c.pct}%`, background: c.color }} />
                    </div>
                    <p className="text-[10px] text-slate-400 mt-2">Average is <span className="font-bold" style={{ color: c.color }}>{c.pct}%</span> of best {historyUnit.toLowerCase()}</p>
                  </div>
                </div>
              ))}
            </div>
            </>
            )}
          </div>
        </div>
      </div>

      {showVerificationModal && (
        <OrgPublishVerificationModal
          state={verification}
          onClose={() => setShowVerificationModal(false)}
          onSubmitted={loadVerification}
        />
      )}
    </>
  );
}
