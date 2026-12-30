"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { Festival, FestivalCategory } from "@/lib/data";
import { parseDate } from "@/lib/data";
import { useCart } from "@/context/CartContext";
import { higherTier, tierRank, type MembershipTier } from "@/lib/membership-pricing";
import { useCreatorUpgradePrices, type CreatorUpgradePrices } from "@/lib/useCreatorUpgradePrices";
import { usePageDict } from "@/context/LanguageContext";
import { pageDictionaries } from "@/lib/i18n/pages/festivalDetail";
import { getCurrencySymbol, formatMoney } from "@/lib/currency";
import { CURRENCY_CHANGED_EVENT } from "@/lib/display-currency";
import { missingRequiredSubmissionAnswers, type SubmissionCustomQuestion, type SubmissionFormAnswers } from "@/lib/submission-form-config";
import SubmissionFormFields from "@/components/submissions/SubmissionFormFields";
import { checkRuntimeEligibility, runtimeIneligibleMessage } from "@/lib/runtime-eligibility";

type CurCtx = { visitorCurrency: string; visitorSymbol: string; rate: number; usdRate: number; converted: boolean };

/* ── Icons ── */
function IconX() {
  return (
    <svg className="w-4.5 h-4.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
    </svg>
  );
}
function IconXSmall() {
  return (
    <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
    </svg>
  );
}
function IconArrowLeft() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M19 12H5M12 19l-7-7 7-7" />
    </svg>
  );
}
function IconArrowRight() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14M12 5l7 7-7 7" />
    </svg>
  );
}
function IconCheck() {
  return (
    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}
function IconSparkle() {
  return (
    <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
      <circle cx="12" cy="12" r="3" />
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
function IconCart() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <circle cx="9" cy="21" r="1" /><circle cx="20" cy="21" r="1" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M1 1h4l2.68 13.39a2 2 0 002 1.61h9.72a2 2 0 002-1.61L23 6H6" />
    </svg>
  );
}

type ProjectLite = { id: string; title: string; posterUrl?: string; coverImage?: string; runtime?: string };

type DeadlineOption = {
  index: number;
  id?: string;
  label: string;
  date: string;
  isPast: boolean;
  standard: number;
  pro: number;
  premium: number;
  /** Student rate, or null when students can't submit at a student rate for this deadline. */
  student: number | null;
};

type CategorySelection = { deadlineIndex: number; tier: MembershipTier; student?: boolean; password?: string };

function parseFee(fee?: string): number {
  if (!fee) return 0;
  const n = parseFloat(fee.replace(/[^0-9.]/g, ""));
  return isNaN(n) ? 0 : n;
}

function getCategoryDeadlines(cat: FestivalCategory): DeadlineOption[] {
  const deadlines = cat.deadlines ?? [];
  const now = new Date();
  return deadlines.map((d, index) => {
    const dt = parseDate(d.date);
    const standard = parseFee(d.fee);
    const proRaw = d.subPrices?.find((s) => s.label.toLowerCase() === "pro")?.fee;
    const premiumRaw = d.subPrices?.find((s) => s.label.toLowerCase() === "premium")?.fee;
    const studentRaw = d.subPrices?.find((s) => s.label.toLowerCase() === "student")?.fee;
    return {
      index,
      id: d.id,
      label: d.label,
      date: d.date,
      isPast: !!dt && dt < now,
      standard,
      pro: proRaw ? parseFee(proRaw) : standard,
      premium: premiumRaw ? parseFee(premiumRaw) : standard,
      student: studentRaw !== undefined ? parseFee(studentRaw) : null,
    };
  });
}

function defaultDeadlineIndex(deadlines: DeadlineOption[]): number {
  const active = deadlines.find((d) => !d.isPast);
  return active ? active.index : (deadlines[deadlines.length - 1]?.index ?? 0);
}

/** The price for a creator's pick — the Student rate when they chose it, else the tier's rate. */
function priceForSelection(d: DeadlineOption, sel: { tier: MembershipTier; student?: boolean }): number {
  if (sel.student && d.student !== null) return d.student;
  return priceForTier(d, sel.tier);
}

function priceForTier(d: DeadlineOption, tier: MembershipTier): number {
  if (tier === "Premium") return d.premium;
  if (tier === "Pro") return d.pro;
  return d.standard;
}

/** A single deadline's full price breakdown — Standard / Pro / Premium rows,
 * each individually clickable. Clicking a row picks that exact deadline +
 * tier combo in one action, and picking Pro/Premium above the creator's
 * actual membership bundles a one-time upgrade fee with the order. */
function DeadlineCard({
  deadline,
  actualMembership,
  upgradePrices,
  isSelected,
  selectedTier,
  selectedStudent,
  studentOnly,
  fmt,
  fmtUsd,
  onPick,
  onUnpick,
}: {
  deadline: DeadlineOption;
  actualMembership: MembershipTier;
  upgradePrices: CreatorUpgradePrices;
  isSelected: boolean;
  selectedTier: MembershipTier | null;
  selectedStudent: boolean;
  studentOnly: boolean;
  fmt: (n: number) => string;
  fmtUsd: (n: number) => string;
  onPick: (tier: MembershipTier, student?: boolean) => void;
  onUnpick: () => void;
}) {
  const t = usePageDict(pageDictionaries).submitModal;
  const tierRows: { tier: MembershipTier; price: number; dot: string; text: string; student?: boolean }[] = [
    { tier: "Standard", price: deadline.standard, dot: "bg-slate-400", text: "text-slate-700 dark:text-slate-300" },
    { tier: "Pro", price: deadline.pro, dot: "bg-blue-500", text: "text-blue-600 dark:text-blue-400" },
    { tier: "Premium", price: deadline.premium, dot: "bg-emerald-500", text: "text-emerald-600 dark:text-emerald-400" },
  ];
  // Student Project Only categories take the Student rate alone; others add it as an extra option.
  const studentRow = deadline.student !== null
    ? [{ tier: "Standard" as MembershipTier, price: deadline.student, dot: "bg-violet-500", text: "text-violet-600 dark:text-violet-400", student: true }]
    : [];
  const rows = studentOnly ? studentRow : [...tierRows, ...studentRow];

  return (
    <div
      className={`rounded-lg border p-3 transition-all ${deadline.isPast
        ? "border-slate-200/60 dark:border-slate-800/60 opacity-50"
        : isSelected
          ? "border-primary/50 dark:border-blue-500/50 bg-primary/5 dark:bg-blue-500/10"
          : "border-slate-200 dark:border-slate-800"
        }`}
    >
      <div className="flex items-center justify-between gap-3 mb-1.5">
        <div>
          <p className={`text-xs font-bold ${deadline.isPast ? "text-slate-400 dark:text-slate-600 line-through" : "text-slate-800 dark:text-slate-200"}`}>
            {deadline.label}
          </p>
          <p className={`text-[10px] ${deadline.isPast ? "text-slate-400 dark:text-slate-600 line-through" : "text-slate-400 dark:text-slate-500"}`}>
            {deadline.date}
          </p>
        </div>
      </div>
      <div className="space-y-1">
        {rows.map((row) => {
          const rowSelected = isSelected && (row.student ? selectedStudent : !selectedStudent && selectedTier === row.tier);
          const needsUpgrade = !row.student && tierRank(row.tier) > tierRank(actualMembership);
          return (
            <button
              key={row.student ? "student" : row.tier}
              type="button"
              disabled={deadline.isPast}
              onClick={(e) => { e.stopPropagation(); onPick(row.tier, row.student); }}
              className={`w-full flex items-center justify-between gap-3 px-2.5 py-1.5 rounded-md text-left transition-all duration-150 ${deadline.isPast
                ? "cursor-not-allowed"
                : rowSelected
                  ? "bg-white dark:bg-slate-900 shadow-sm ring-1 ring-primary/40 dark:ring-blue-500/40"
                  : "hover:bg-slate-50 dark:hover:bg-slate-800/40"
                }`}
            >
              <span className="flex items-center gap-2 text-xs font-semibold">
                <span
                  role="checkbox"
                  aria-checked={rowSelected}
                  onClick={(e) => { e.stopPropagation(); if (!deadline.isPast) { if (rowSelected) onUnpick(); else onPick(row.tier, row.student); } }}
                  className={`w-4 h-4 rounded border shrink-0 flex items-center justify-center transition-all ${rowSelected ? `${row.dot} border-transparent text-white` : "border-slate-300 dark:border-slate-600"
                    }`}
                >
                  {rowSelected && <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" strokeWidth="3.5" viewBox="0 0 24 24"><polyline points="20 6 9 17 4 12" /></svg>}
                </span>
                <span className={deadline.isPast ? "text-slate-400 dark:text-slate-600" : row.text}>{row.student ? "Student" : row.tier}</span>
                {row.student && !deadline.isPast && (
                  <span className="text-[9px] font-bold uppercase tracking-wide text-violet-600 dark:text-violet-400">Institute ID required</span>
                )}
                {!row.student && row.tier === actualMembership && !deadline.isPast && (
                  <span className="text-[9px] font-bold uppercase tracking-wide text-slate-400 dark:text-slate-500">{t.current}</span>
                )}
                {needsUpgrade && !deadline.isPast && (
                  <span className="text-[9px] font-bold uppercase tracking-wide text-amber-600 dark:text-amber-400">
                    +{fmtUsd(upgradePrices[row.tier as "Pro" | "Premium"])} {t.upgradeSuffix}
                  </span>
                )}
              </span>
              <span className={`text-xs font-black shrink-0 ${deadline.isPast ? "text-slate-400 dark:text-slate-600 line-through" : rowSelected ? "text-primary dark:text-blue-400" : "text-slate-800 dark:text-slate-200"}`}>
                {fmt(row.price)}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function SubmitToFestivalModal(props: Parameters<typeof OpenDialog>[0]) {
  return props.open ? <OpenDialog key={props.fest.id} {...props} /> : null;
}

function OpenDialog({
  open,
  onClose,
  fest,
  presetCategoryKey,
  presetProjectId,
}: {
  open: boolean;
  onClose: () => void;
  fest: Festival;
  presetCategoryKey?: string;
  presetProjectId?: string;
}) {
  const t = usePageDict(pageDictionaries).submitModal;
  const router = useRouter();
  const { addItem } = useCart();

  const [step, setStep] = useState<"project" | "categories" | "form">("project");
  const [projects, setProjects] = useState<ProjectLite[]>([]);
  const [loadingProjects, setLoadingProjects] = useState(true);
  const [membership, setMembership] = useState<MembershipTier>("Standard");
  const [loadingMembership, setLoadingMembership] = useState(true);
  const upgradePrices = useCreatorUpgradePrices();
  const [selectedProjectId, setSelectedProjectId] = useState("");
  const [selections, setSelections] = useState<Map<string, CategorySelection>>(new Map());
  const [expandedKeys, setExpandedKeys] = useState<Set<string>>(new Set());
  const [adding, setAdding] = useState(false);
  // The organizer's own extra questions for this festival (separate from
  // judging) — see src/lib/submission-form-config.ts. Fetched once per
  // festival, filled in as a third step only when there's actually
  // something to ask.
  const [submissionQuestions, setSubmissionQuestions] = useState<SubmissionCustomQuestion[]>([]);
  const [formAnswers, setFormAnswers] = useState<SubmissionFormAnswers>({});
  // Single-use, project-specific invitation discount — auto-detected once a
  // project is selected, applied to only the first category chosen below.
  const [invitation, setInvitation] = useState<{ projectId: string; percent: number | null } | null>(null);

  // Region-aware currency — the festival prices in its own currency (fest.currency);
  // show/charge in the visitor's regional currency, same as the ticket checkout.
  const [curCtx, setCurCtx] = useState<CurCtx>(() => {
    const code = fest.currency ?? "USD";
    return { visitorCurrency: code, visitorSymbol: getCurrencySymbol(code), rate: 1, usdRate: 1, converted: false };
  });
  // `n` is a festival-currency amount; returns a converted, symbolised string.
  const fmt = (n: number) => formatMoney(n * curCtx.rate, curCtx.visitorCurrency);
  // `n` is a USD amount (platform charges like the membership upgrade).
  const fmtUsd = (n: number) => formatMoney(n * curCtx.usdRate, curCtx.visitorCurrency);

  const categories = useMemo(() => fest.categories ?? [], [fest.categories]);
  const categoryKey = (cat: FestivalCategory) => cat.id ?? cat.name;
  const categoryDeadlines = useMemo(() => {
    const map = new Map<string, DeadlineOption[]>();
    categories.forEach((c) => map.set(categoryKey(c), getCategoryDeadlines(c)));
    return map;
  }, [categories]);

  useEffect(() => {
    if (!open) return;

    fetch("/api/v1/projects/me")
      .then((res) => res.json())
      .then((json) => {
        const available: ProjectLite[] = json.data ?? [];
        setProjects(available);
        if (presetProjectId && available.some(p => p.id === presetProjectId)) {
          setSelectedProjectId(presetProjectId);
          setStep("categories");
        }
      })
      .catch(() => setProjects([]))
      .finally(() => setLoadingProjects(false));

    if (fest.slug) {
      fetch(`/api/v1/festivals/${encodeURIComponent(fest.slug)}/submission-form`)
        .then((res) => (res.ok ? res.json() : null))
        .then((json) => setSubmissionQuestions(json?.data?.customQuestions ?? []))
        .catch(() => setSubmissionQuestions([]));
    }

    fetch("/api/v1/creator/profile")
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => setMembership(json?.data?.membership ?? "Standard"))
      .catch(() => setMembership("Standard"))
      .finally(() => setLoadingMembership(false));

    const loadCurrency = () => {
      fetch(`/api/v1/currency/context?currency=${encodeURIComponent(fest.currency ?? "USD")}`, { cache: "no-store" })
        .then((res) => (res.ok ? res.json() : null))
        .then((json) => { if (json?.data) setCurCtx(json.data); })
        .catch(() => {});
    };
    loadCurrency();
    window.addEventListener(CURRENCY_CHANGED_EVENT, loadCurrency);
    return () => window.removeEventListener(CURRENCY_CHANGED_EVENT, loadCurrency);
  }, [open, fest.currency, fest.slug, presetProjectId]);

  // Only seed once, after membership has resolved. An explicit deselection must stick.
  const [seeded, setSeeded] = useState<string>();
  if (presetCategoryKey && !loadingMembership && seeded !== presetCategoryKey) {
    const deadlines = categoryDeadlines.get(presetCategoryKey);
    if (deadlines?.length) {
      setSeeded(presetCategoryKey);
      const preset = categories.find(c => categoryKey(c) === presetCategoryKey);
      const deadlineIndex = defaultDeadlineIndex(deadlines);
      setSelections(prev => prev.has(presetCategoryKey) ? prev : new Map(prev).set(presetCategoryKey,
        preset?.studentOnly ? { deadlineIndex, tier: "Standard", student: true } : { deadlineIndex, tier: membership }));
      setExpandedKeys(prev => new Set(prev).add(presetCategoryKey));
    }
  }

  const invitationDiscountPercent = invitation?.projectId === selectedProjectId ? invitation.percent : null;
  useEffect(() => {
    if (!selectedProjectId) return;
    const controller = new AbortController();
    const params = new URLSearchParams({ festivalId: String(fest.id), projectId: selectedProjectId });
    fetch("/api/v1/submissions/check-invitation?" + params, { signal: controller.signal })
      .then(res => res.ok ? res.json() : null)
      .then(json => {
        if (!controller.signal.aborted) setInvitation({ projectId: selectedProjectId,
          percent: typeof json?.data?.discountPercent === "number" ? json.data.discountPercent : null });
      })
      .catch(() => { if (!controller.signal.aborted) setInvitation(null); });
    return () => controller.abort();
  }, [selectedProjectId, fest.id]);

  if (!open) return null;

  const selectedProject = projects.find((p) => p.id === selectedProjectId);

  // Categories can require a runtime (under / over / between). Once a project is
  // chosen, categories it doesn't fit are disabled with the reason; the server
  // re-checks on submit.
  const runtimeBlockFor = (cat: FestivalCategory): string | null => {
    if (!selectedProject) return null;
    const check = checkRuntimeEligibility(cat.eligibility, selectedProject.runtime);
    return check.ok ? null : runtimeIneligibleMessage(check, selectedProject.runtime);
  };

  const toggleExpand = (key: string, force?: boolean) => {
    setExpandedKeys((prev) => {
      const next = new Set(prev);
      const shouldOpen = force ?? !next.has(key);
      if (shouldOpen) next.add(key);
      else next.delete(key);
      return next;
    });
  };

  const pickCategoryOption = (key: string, deadlineIndex: number, tier: MembershipTier, student?: boolean) => {
    setSelections((prev) => {
      const next = new Map(prev);
      // Keep whatever password the creator already typed for this category
      // — picking a different deadline/tier row shouldn't clear it.
      next.set(key, { deadlineIndex, tier, student: student || undefined, password: prev.get(key)?.password });
      return next;
    });
  };

  // A Student Project Only category can only be taken at the Student rate, so that is its default pick.
  const defaultPickFor = (key: string): { tier: MembershipTier; student?: boolean } => {
    const cat = categories.find((c) => categoryKey(c) === key);
    return cat?.studentOnly ? { tier: "Standard", student: true } : { tier: membership };
  };

  const setCategoryPassword = (key: string, password: string) => {
    setSelections((prev) => {
      const current = prev.get(key);
      if (!current) return prev;
      const next = new Map(prev);
      next.set(key, { ...current, password });
      return next;
    });
  };

  const clearCategory = (key: string) => {
    setSelections((prev) => {
      const next = new Map(prev);
      next.delete(key);
      return next;
    });
  };

  // Checking the box (or clicking the row for the first time) selects the
  // category at the creator's current membership rate on its active deadline
  // and opens the price breakdown right away; unchecking removes it.
  const toggleCategorySelection = (key: string, deadlines: DeadlineOption[]) => {
    if (selections.has(key)) {
      clearCategory(key);
    } else if (deadlines.length > 0) {
      const pick = defaultPickFor(key);
      pickCategoryOption(key, defaultDeadlineIndex(deadlines), pick.tier, pick.student);
      toggleExpand(key, true);
    }
  };

  const handleCategoryRowClick = (key: string, deadlines: DeadlineOption[]) => {
    if (!selections.has(key) && deadlines.length > 0) {
      const pick = defaultPickFor(key);
      pickCategoryOption(key, defaultDeadlineIndex(deadlines), pick.tier, pick.student);
      toggleExpand(key, true);
    } else {
      toggleExpand(key);
    }
  };

  const selectedEntries = categories
    .map((cat) => ({ cat, key: categoryKey(cat), selection: selections.get(categoryKey(cat)) }))
    .filter((e): e is { cat: FestivalCategory; key: string; selection: CategorySelection } => !!e.selection && !runtimeBlockFor(e.cat));

  const missingPassword = selectedEntries.some((e) => e.cat.hasPassword && !e.selection.password?.trim());
  const missingRequiredForm = missingRequiredSubmissionAnswers(submissionQuestions, formAnswers);

  const total = selectedEntries.reduce((sum, e) => {
    const deadlines = categoryDeadlines.get(e.key) ?? [];
    const d = deadlines[e.selection.deadlineIndex];
    return sum + (d ? priceForSelection(d, e.selection) : 0);
  }, 0);

  const requestedTier = selectedEntries.reduce<MembershipTier>((acc, e) => higherTier(acc, e.selection.tier), "Standard");
  const needsUpgrade = tierRank(requestedTier) > tierRank(membership);
  const upgradeFee = needsUpgrade ? upgradePrices[requestedTier as "Pro" | "Premium"] : 0;

  // Single-use — applies only to the first selected category (matching the
  // order categories are added to the cart), never every category.
  const firstEntry = selectedEntries[0];
  const invitationDiscount = (() => {
    if (!invitationDiscountPercent || !firstEntry) return 0;
    const deadlines = categoryDeadlines.get(firstEntry.key) ?? [];
    const d = deadlines[firstEntry.selection.deadlineIndex];
    const price = d ? priceForSelection(d, firstEntry.selection) : 0;
    return (price * invitationDiscountPercent) / 100;
  })();

  const grandTotal = total + upgradeFee - invitationDiscount;
  // Same total, but each part converted into the visitor's currency (festival
  // fees & the invitation discount at `rate`, the USD upgrade fee at `usdRate`).
  const grandTotalVisitor = total * curCtx.rate + upgradeFee * curCtx.usdRate - invitationDiscount * curCtx.rate;

  const handleClose = () => {
    onClose();
  };

  const addSelectionsToCart = () => {
    if (!selectedProject || selectedEntries.length === 0) return false;

    const cartCategories = selectedEntries.map(({ cat, key, selection }) => {
      const deadlines = categoryDeadlines.get(key) ?? [];
      const d = deadlines[selection.deadlineIndex];
      const standard = d?.standard ?? 0;
      const pro = d?.pro ?? standard;
      const premium = d?.premium ?? standard;
      return {
        id: key,
        name: cat.name,
        deadlineId: d?.id,
        deadlineLabel: d?.label ?? "",
        deadlineDate: d?.date ?? "",
        tier: selection.tier,
        price: d ? priceForSelection(d, selection) : 0,
        asStudent: selection.student && d?.student != null ? true : undefined,
        standardPrice: standard,
        proPrice: pro,
        premiumPrice: premium,
        password: cat.hasPassword ? selection.password?.trim() : undefined,
      };
    });

    addItem({
      festivalId: fest.id,
      festivalSlug: fest.slug,
      festivalName: fest.name,
      festivalLogo: fest.logo,
      festivalCurrency: fest.currency ?? "USD",
      projectId: selectedProject.id,
      projectTitle: selectedProject.title,
      projectCover: selectedProject.posterUrl || selectedProject.coverImage,
      categories: cartCategories,
      customFormAnswers: submissionQuestions.length > 0 ? formAnswers : undefined,
    });

    return true;
  };

  // Adds to cart and takes the creator straight to their cart — no
  // intermediate "added to your cart" confirmation step.
  const handleAddToCart = () => {
    setAdding(true);
    if (addSelectionsToCart()) {
      handleClose();
      router.push("/cart");
    } else {
      setAdding(false);
    }
  };

  // Adds to cart and skips straight to checkout.
  const handleCheckoutNow = () => {
    setAdding(true);
    if (addSelectionsToCart()) {
      handleClose();
      router.push("/festivals/submission-checkout");
    } else {
      setAdding(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-slate-950/70 backdrop-blur-sm" onClick={handleClose} />

      <div className="relative w-full max-w-2xl max-h-[88vh] flex flex-col bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden animate-[fadeSlide_0.25s_ease_forwards]">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-slate-100 dark:border-slate-800 shrink-0">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400 dark:text-slate-500">
              {step === "project" && t.step1of2}
              {step === "categories" && t.step2of2}
              {step === "form" && "Submission Form"}
            </p>
            <h2 className="text-base font-black text-slate-900 dark:text-white truncate">
              {t.titlePrefix} {fest.name}
            </h2>
          </div>
          <button
            onClick={handleClose}
            className="shrink-0 p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <IconX />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {step === "project" && (
            <div className="space-y-4">
              <p className="text-sm text-slate-500 dark:text-slate-400">{t.chooseProject}</p>

              {loadingProjects ? (
                <div className="space-y-2.5">
                  {[0, 1, 2].map((i) => (
                    <div key={i} className="h-16 rounded-lg bg-slate-100 dark:bg-slate-800 animate-pulse" />
                  ))}
                </div>
              ) : projects.length === 0 ? (
                <div className="text-center py-10 space-y-3">
                  <p className="text-sm text-slate-500 dark:text-slate-400">{t.noProjectsYet}</p>
                  <a
                    href="/creator-dashboard?section=create-project"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-bold text-white btn-red shadow-md transition-all"
                  >
                    {t.createProject}
                  </a>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {projects.map((p) => {
                    const isSelected = selectedProjectId === p.id;
                    const cover = p.posterUrl || p.coverImage;
                    return (
                      <button
                        key={p.id}
                        onClick={() => setSelectedProjectId(p.id)}
                        className={`w-full flex items-center gap-3.5 p-3 rounded-lg border text-left transition-all duration-200 ${isSelected
                          ? "border-primary dark:border-blue-500 bg-primary/5 dark:bg-blue-500/10 shadow-sm"
                          : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/40"
                          }`}
                      >
                        <div className="w-10 h-10 rounded-md overflow-hidden bg-slate-100 dark:bg-slate-800 shrink-0 border border-slate-200 dark:border-slate-700">
                          {cover ? (
                            <img src={cover} alt={p.title} className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-slate-400 text-[10px] font-bold">
                              N/A
                            </div>
                          )}
                        </div>
                        <span className="flex-1 min-w-0">
                          <span className="block text-sm font-bold text-slate-800 dark:text-slate-200 truncate">{p.title}</span>
                          {p.runtime && <span className="block text-[11px] text-slate-400 dark:text-slate-500">{parseInt(p.runtime, 10) || p.runtime} mins</span>}
                        </span>
                        <div
                          className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-all ${isSelected ? "border-primary bg-primary" : "border-slate-300 dark:border-slate-600"
                            }`}
                        >
                          {isSelected && <span className="w-2 h-2 rounded-full bg-white" />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {step === "categories" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  {t.selectCategoriesFor} <span className="font-bold text-slate-700 dark:text-slate-300">{selectedProject?.title}</span>.
                </p>
                {!loadingMembership && (
                  <span
                    className={`shrink-0 px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wide ${membership === "Premium"
                      ? "bg-purple-500/10 text-purple-600 dark:text-purple-400"
                      : membership === "Pro"
                        ? "bg-blue-500/10 text-blue-600 dark:text-blue-400"
                        : "bg-slate-200/70 dark:bg-slate-700/60 text-slate-600 dark:text-slate-300"
                      }`}
                  >
                    {membership} {t.memberSuffix}
                  </span>
                )}
              </div>

              <p className="text-[11px] text-slate-400 dark:text-slate-500 -mt-2">
                {t.tapRateHint}
              </p>

              {loadingMembership ? (
                <div className="space-y-2.5">
                  {[0, 1, 2].map((i) => (
                    <div key={i} className="h-16 rounded-lg bg-slate-100 dark:bg-slate-800 animate-pulse" />
                  ))}
                </div>
              ) : categories.length === 0 ? (
                <div className="text-center py-10 text-sm text-slate-400">{t.noOpenCategories}</div>
              ) : (
                <div className="space-y-2.5">
                  {categories.map((cat) => {
                    const key = categoryKey(cat);
                    const deadlines = categoryDeadlines.get(key) ?? [];
                    const selection = selections.get(key);
                    const runtimeBlock = runtimeBlockFor(cat);
                    const isSelected = !!selection && !runtimeBlock;
                    const isExpanded = expandedKeys.has(key);
                    const disabled = deadlines.length === 0 || !!runtimeBlock;
                    const activeDeadline = selection ? deadlines[selection.deadlineIndex] : undefined;

                    return (
                      <div
                        key={key}
                        className={`rounded-lg border transition-all duration-200 overflow-hidden ${disabled
                          ? "border-slate-200 dark:border-slate-800 opacity-50"
                          : isSelected
                            ? "border-primary dark:border-blue-500 shadow-sm"
                            : "border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"
                          }`}
                      >
                        <button
                          type="button"
                          disabled={disabled}
                          onClick={() => handleCategoryRowClick(key, deadlines)}
                          className={`w-full text-left p-4 flex items-start gap-3 transition-colors ${isSelected ? "bg-primary/5 dark:bg-blue-500/10" : "hover:bg-slate-50 dark:hover:bg-slate-800/40"
                            }`}
                        >
                          <span
                            role="checkbox"
                            aria-checked={isSelected}
                            onClick={(e) => { e.stopPropagation(); if (!disabled) toggleCategorySelection(key, deadlines); }}
                            className={`mt-0.5 w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 transition-all ${isSelected ? "bg-primary border-primary text-white" : "border-slate-300 dark:border-slate-600"
                              }`}
                          >
                            {isSelected && <IconCheck />}
                          </span>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                              {cat.name}
                              {cat.hasPassword && (
                                <svg className="w-3 h-3 text-slate-400 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-label="Password required">
                                  <rect x="5" y="11" width="14" height="9" rx="2" />
                                  <path strokeLinecap="round" strokeLinejoin="round" d="M8 11V7a4 4 0 018 0v4" />
                                </svg>
                              )}
                            </p>
                            {cat.description && (
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">{cat.description}</p>
                            )}
                            {runtimeBlock ? (
                              <p className="text-[11px] font-semibold text-amber-600 dark:text-amber-400 mt-0.5">{runtimeBlock}</p>
                            ) : disabled ? (
                              <p className="text-[11px] text-slate-400 mt-0.5">{t.noOpenDeadlines}</p>
                            ) : (
                              <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-0.5">
                                {(isSelected && activeDeadline ? activeDeadline : deadlines[0])?.label}
                                {" · "}
                                {isSelected && activeDeadline ? `${selection!.student ? "Student" : selection!.tier} ${t.rateSuffix}` : deadlines[0]?.date}
                              </p>
                            )}
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            {isSelected && activeDeadline && (
                              <span className="text-sm font-black text-slate-900 dark:text-white">
                                {fmt(priceForSelection(activeDeadline, selection!))}
                              </span>
                            )}
                            {isSelected && (
                              <span
                                role="button"
                                onClick={(e) => { e.stopPropagation(); clearCategory(key); }}
                                className="p-1 rounded text-slate-350 hover:text-red hover:bg-red/5 transition-colors"
                                title={t.removeCategory}
                              >
                                <IconXSmall />
                              </span>
                            )}
                          </div>
                        </button>

                        {isExpanded && !disabled && (
                          <div className="px-4 pb-4 space-y-2.5 border-t border-slate-100 dark:border-slate-800/80 pt-3.5">
                            {deadlines.map((d) => (
                              <DeadlineCard
                                key={d.index}
                                deadline={d}
                                actualMembership={membership}
                                isSelected={isSelected && selection!.deadlineIndex === d.index}
                                upgradePrices={upgradePrices}
                                selectedTier={isSelected && selection!.deadlineIndex === d.index ? selection!.tier : null}
                                selectedStudent={isSelected && selection!.deadlineIndex === d.index && !!selection!.student}
                                studentOnly={!!cat.studentOnly}
                                fmt={fmt}
                                fmtUsd={fmtUsd}
                                onPick={(tier, student) => pickCategoryOption(key, d.index, tier, student)}
                                onUnpick={() => clearCategory(key)}
                              />
                            ))}
                            {isSelected && cat.hasPassword && (
                              <div>
                                <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 mb-1">
                                  {t.categoryPasswordLabel}
                                </label>
                                <input
                                  type="password"
                                  value={selection?.password ?? ""}
                                  onChange={(e) => setCategoryPassword(key, e.target.value)}
                                  onClick={(e) => e.stopPropagation()}
                                  placeholder={t.categoryPasswordPlaceholder}
                                  className="w-full bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all"
                                />
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {!loadingMembership && membership !== "Premium" && (
                <a
                  href="/creator-dashboard?section=upgrade"
                  className="flex items-center gap-2.5 p-3.5 rounded-lg border border-amber-400/30 bg-amber-500/5 hover:bg-amber-500/10 transition-colors"
                >
                  <IconSparkle />
                  <span className="text-xs font-semibold text-amber-700 dark:text-amber-400 flex-1">
                    {membership === "Pro"
                      ? t.upgradeToPremiumHint
                      : t.upgradeToProPremiumHint}
                  </span>
                  <IconArrowRight />
                </a>
              )}
            </div>
          )}

          {step === "form" && (
            <div className="space-y-4">
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {fest.name} asks a few extra questions before your submission can be added to your cart.
              </p>
              <SubmissionFormFields questions={submissionQuestions} values={formAnswers} onChange={setFormAnswers} enforceRequired />
            </div>
          )}

        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-t border-slate-100 dark:border-slate-800 shrink-0">
          {step === "categories" || step === "form" ? (
            <button
              onClick={() => setStep(step === "form" ? "categories" : "project")}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all"
            >
              <IconArrowLeft /> {t.back}
            </button>
          ) : (
            <span />
          )}

          {step === "project" && (
            <button
              onClick={() => setStep("categories")}
              disabled={!selectedProjectId}
              className={`inline-flex items-center gap-2 px-6 py-2.5 rounded-lg text-sm font-bold transition-all duration-200 ${selectedProjectId
                ? "btn-red text-white shadow-md"
                : "bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-600 cursor-not-allowed"
                }`}
            >
              {t.continueBtn} <IconArrowRight />
            </button>
          )}

          {step === "categories" && (
            <div className="flex items-center gap-3">
              {selectedEntries.length > 0 && (
                <div className="text-right">
                  {invitationDiscount > 0 && (
                    <p className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                      {t.invitationDiscount} ({invitationDiscountPercent}%): -{fmt(invitationDiscount)}
                    </p>
                  )}
                  <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                    {t.total}{needsUpgrade && ` (${fmtUsd(upgradeFee)} ${t.upgradeSuffix})`}
                  </p>
                  <p className="text-base font-black text-slate-900 dark:text-white">{formatMoney(grandTotalVisitor, curCtx.visitorCurrency)}</p>
                  {curCtx.converted && (
                    <p className="text-[9px] font-normal text-slate-400 normal-case mt-0.5 max-w-[190px]">
                      Shown in {curCtx.visitorCurrency}, converted from {fest.currency ?? "USD"} (the festival&apos;s set currency).
                    </p>
                  )}
                </div>
              )}
              {submissionQuestions.length > 0 ? (
                <button
                  onClick={() => setStep("form")}
                  disabled={selectedEntries.length === 0 || missingPassword}
                  title={missingPassword ? t.categoryPasswordLabel : undefined}
                  className={`inline-flex items-center gap-2 px-6 py-2.5 rounded-lg text-sm font-bold transition-all duration-200 ${selectedEntries.length > 0 && !missingPassword
                    ? "btn-red text-white shadow-md"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-600 cursor-not-allowed"
                    }`}
                >
                  {t.continueBtn} <IconArrowRight />
                </button>
              ) : (
                <>
                  <button
                    onClick={handleAddToCart}
                    disabled={selectedEntries.length === 0 || missingPassword || adding}
                    title={missingPassword ? t.categoryPasswordLabel : undefined}
                    className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-bold transition-all duration-200 ${selectedEntries.length > 0 && !missingPassword
                      ? "text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-600 cursor-not-allowed"
                      }`}
                  >
                    {adding ? (<><IconSpinner /> {t.adding}</>) : (<><IconCart /> {t.addToCart}</>)}
                  </button>
                  <button
                    onClick={handleCheckoutNow}
                    disabled={selectedEntries.length === 0 || missingPassword || adding}
                    title={missingPassword ? t.categoryPasswordLabel : undefined}
                    className={`inline-flex items-center gap-2 px-6 py-2.5 rounded-lg text-sm font-bold transition-all duration-200 ${selectedEntries.length > 0 && !missingPassword
                      ? "btn-red text-white shadow-md"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-600 cursor-not-allowed"
                      }`}
                  >
                    {t.checkoutNow}
                  </button>
                </>
              )}
            </div>
          )}

          {step === "form" && (
            <div className="flex items-center gap-3">
              <button
                onClick={handleAddToCart}
                disabled={missingRequiredForm || adding}
                title={missingRequiredForm ? "Answer the required questions above first." : undefined}
                className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-bold transition-all duration-200 ${!missingRequiredForm
                  ? "text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-600 cursor-not-allowed"
                  }`}
              >
                {adding ? (<><IconSpinner /> {t.adding}</>) : (<><IconCart /> {t.addToCart}</>)}
              </button>
              <button
                onClick={handleCheckoutNow}
                disabled={missingRequiredForm || adding}
                title={missingRequiredForm ? "Answer the required questions above first." : undefined}
                className={`inline-flex items-center gap-2 px-6 py-2.5 rounded-lg text-sm font-bold transition-all duration-200 ${!missingRequiredForm
                  ? "btn-red text-white shadow-md"
                  : "bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-600 cursor-not-allowed"
                  }`}
              >
                {t.checkoutNow}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
