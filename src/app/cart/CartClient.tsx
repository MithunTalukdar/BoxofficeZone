"use client";

import Link from "next/link";
import Artwork from "@/components/Artwork";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useCart, type CartItem } from "@/context/CartContext";
import { tierRank, type MembershipTier } from "@/lib/membership-pricing";
import { useCreatorUpgradePrices } from "@/lib/useCreatorUpgradePrices";
import { useBuyTicketGuard, BuyTicketGateModal, useSubmitProjectGuard, SubmitProjectGateModal } from "@/components/BuyTicketGateModal";
import { useLanguage, usePageDict } from "@/context/LanguageContext";
import { pageDictionaries } from "@/lib/i18n/pages/cart";
import { formatMoney } from "@/lib/currency";
import { CURRENCY_CHANGED_EVENT } from "@/lib/display-currency";

type CurCtx = { festivalCurrency: string; visitorCurrency: string; rate: number; usdRate: number; converted: boolean };

function IconTrash() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
    </svg>
  );
}
function IconX() {
  return (
    <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
    </svg>
  );
}
function IconCart() {
  return (
    <svg className="w-14 h-14 text-slate-300 dark:text-slate-700" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
      <circle cx="9" cy="21" r="1" /><circle cx="20" cy="21" r="1" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M1 1h4l2.68 13.39a2 2 0 002 1.61h9.72a2 2 0 002-1.61L23 6H6" />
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
function IconSparkle() {
  return (
    <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}
function IconSend() {
  return (
    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" />
    </svg>
  );
}

type SuggestedFestival = {
  id: string;
  name: string;
  slug: string;
  coverImage: string | null;
  logo: string | null;
  eventStartDate: string | null;
  eventEndDate: string | null;
  hasTickets: boolean;
  categories: { id: string; name: string }[];
};

export default function CartClient() {
  const router = useRouter();
  const t = usePageDict(pageDictionaries);
  const { t: translate, locale } = useLanguage();
  const { gateOpen, setGateOpen, guardBuyClick } = useBuyTicketGuard();
  const dateLabel = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" });
  const eventDates = (festival: SuggestedFestival) => {
    const dates = [festival.eventStartDate, festival.eventEndDate].flatMap(value =>
      value && Number.isFinite(Date.parse(value)) ? [dateLabel.format(new Date(value))] : []);
    return [...new Set(dates)].join(" – ");
  };
  const { items, removeItem, updateItem, clearCart, applyMembershipUpgrade, removeMembershipUpgrade, subtotal, requestedTier, hydrated } = useCart();
  const [membership, setMembership] = useState<MembershipTier>("Standard");
  const [loadingMembership, setLoadingMembership] = useState(true);
  const upgradePrices = useCreatorUpgradePrices();
  const [suggested, setSuggested] = useState<SuggestedFestival[]>([]);
  // How many suggestions to show — set by the admin (Admin → Cart Suggestions).
  const [suggestedLimit, setSuggestedLimit] = useState(4);
  const [loadingSuggested, setLoadingSuggested] = useState(true);
  const { gateOpen: submitGateOpen, setGateOpen: setSubmitGateOpen, guardSubmitClick } = useSubmitProjectGuard();

  // Project-specific invitation discounts — auto-detected per (project,
  // festival) pair in the cart, single-use and applied to only the first
  // category of that item. Keyed by `${projectId}:${festivalId}`.
  const [invitationDiscounts, setInvitationDiscounts] = useState<Map<string, number>>(new Map());

  // Region-aware currency — prices are in the festival's own currency; show in
  // the visitor's regional currency (same as the ticket checkout & checkout).
  const [curCtx, setCurCtx] = useState<CurCtx>({ festivalCurrency: "USD", visitorCurrency: "USD", rate: 1, usdRate: 1, converted: false });
  const fmt = (n: number) => formatMoney(n * curCtx.rate, curCtx.visitorCurrency);
  const fmtUsd = (n: number) => formatMoney(n * curCtx.usdRate, curCtx.visitorCurrency);
  const festRef = items[0]?.festivalSlug ?? (items[0] ? String(items[0].festivalId) : "");

  useEffect(() => {
    if (!hydrated || !festRef) return;
    const param = items[0]?.festivalSlug ? `festival=${encodeURIComponent(festRef)}` : `festivalId=${encodeURIComponent(festRef)}`;
    const loadCurrency = () => {
      fetch(`/api/v1/currency/context?${param}`, { cache: "no-store" })
        .then((res) => (res.ok ? res.json() : null))
        .then((json) => { if (json?.data) setCurCtx(json.data); })
        .catch(() => {});
    };
    loadCurrency();
    window.addEventListener(CURRENCY_CHANGED_EVENT, loadCurrency);
    return () => window.removeEventListener(CURRENCY_CHANGED_EVENT, loadCurrency);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, festRef]);

  useEffect(() => {
    fetch("/api/v1/creator/profile")
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => setMembership(json?.data?.membership ?? "Standard"))
      .catch(() => setMembership("Standard"))
      .finally(() => setLoadingMembership(false));

    fetch("/api/v1/festivals/cart-suggestions")
      .then((res) => res.json())
      .then((json) => {
        setSuggested(json.data?.festivals ?? []);
        if (typeof json.data?.limit === "number") setSuggestedLimit(json.data.limit);
      })
      .catch(() => setSuggested([]))
      .finally(() => setLoadingSuggested(false));
  }, []);

  useEffect(() => {
    if (!hydrated || items.length === 0) return;
    const uniquePairs = [...new Map(items.map((i) => [`${i.projectId}:${i.festivalId}`, i])).values()];
    Promise.all(
      uniquePairs.map(async (item) => {
        try {
          const res = await fetch(
            `/api/v1/submissions/check-invitation?festivalId=${encodeURIComponent(String(item.festivalId))}&projectId=${encodeURIComponent(String(item.projectId))}`,
          );
          const json = await res.json();
          const discountPercent = json?.data?.discountPercent;
          return typeof discountPercent === "number" ? ([`${item.projectId}:${item.festivalId}` as string, discountPercent] as [string, number]) : null;
        } catch {
          return null;
        }
      }),
    ).then((results) => {
      const entries = results.filter((r): r is [string, number] => r !== null);
      setInvitationDiscounts(new Map(entries));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, items.length]);

  const invitationDiscountFor = (item: CartItem) => {
    const pct = invitationDiscounts.get(`${item.projectId}:${item.festivalId}`);
    if (!pct || item.categories.length === 0) return { pct: 0, amount: 0 };
    return { pct, amount: (item.categories[0].price * pct) / 100 };
  };
  // Single-use — the discount only ever applies to one category (the first
  // one in the item), never the whole item subtotal.
  const totalInvitationDiscount = items.reduce((sum, item) => sum + invitationDiscountFor(item).amount, 0);

  // Guard on loadingMembership — until the real tier loads, `membership`
  // holds a "Standard" placeholder, which would falsely flag an upgrade for
  // any Pro/Premium creator whose selected categories match their own tier.
  const needsUpgrade = !loadingMembership && tierRank(requestedTier) > tierRank(membership);
  const upgradeFee = needsUpgrade ? upgradePrices[requestedTier as "Pro" | "Premium"] : 0;
  const totalVisitor = Math.round(((subtotal - totalInvitationDiscount) * curCtx.rate + upgradeFee * curCtx.usdRate) * 100) / 100;

  // Per-tier subtotal across every category in the cart, regardless of which
  // tier each item's price was actually locked in at — used to show "pay $X
  // instead of $Y" upgrade framing tailored to the creator's current tier.
  // Compared against the fixed Standard-tier subtotal, not the live `subtotal`
  // — once a bundle is applied, `subtotal` already reflects the discounted
  // price, so comparing against it would make the discount look "used up"
  // and hide the card (with its only remove button) right after adding it.
  const standardSubtotal = items.reduce((s, i) => s + i.categories.reduce((a, c) => a + c.standardPrice, 0), 0);
  const proTotal = items.reduce((s, i) => s + i.categories.reduce((a, c) => a + c.proPrice, 0), 0);
  const premiumTotal = items.reduce((s, i) => s + i.categories.reduce((a, c) => a + c.premiumPrice, 0), 0);

  const upgradeOptions: { tier: "Pro" | "Premium"; from: number; to: number }[] = [];
  if (!loadingMembership && membership === "Standard") {
    if (proTotal < standardSubtotal) upgradeOptions.push({ tier: "Pro", from: standardSubtotal, to: proTotal });
    if (premiumTotal < standardSubtotal) upgradeOptions.push({ tier: "Premium", from: standardSubtotal, to: premiumTotal });
  } else if (!loadingMembership && membership === "Pro") {
    if (premiumTotal < standardSubtotal) upgradeOptions.push({ tier: "Premium", from: standardSubtotal, to: premiumTotal });
  }

  const suggestedFestivals = suggested
    .filter((f) => !items.some((i) => String(i.festivalId) === String(f.id)))
    .slice(0, suggestedLimit);

  const removeCategory = (itemId: string, categoryId: string) => {
    const item = items.find((i) => i.id === itemId);
    if (!item) return;
    const nextCategories = item.categories.filter((c) => c.id !== categoryId);
    if (nextCategories.length === 0) {
      removeItem(itemId);
    } else {
      updateItem(itemId, { categories: nextCategories });
    }
  };

  return (
    <>
    <div className="min-h-screen bg-white dark:bg-black">
      <Navbar />
      <main className="order-page max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-28 pb-16">
        <div className="mb-8">
          <h1 className="font-serif text-3xl font-bold text-slate-900 dark:text-white">{t.header.title}</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {t.header.subtitle}
          </p>
        </div>

        {!hydrated ? (
          <div className="space-y-3">
            {[0, 1].map((i) => (
              <div key={i} className="h-32 rounded-lg bg-slate-100 dark:bg-slate-900 animate-pulse" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="glass rounded-lg py-20 text-center flex flex-col items-center gap-4">
            <IconCart />
            <div>
              <p className="font-bold text-slate-700 dark:text-slate-300">{t.empty.title}</p>
              <p className="text-sm text-slate-400 mt-1">{t.empty.subtitle}</p>
            </div>
            <Link prefetch={false} href="/festivals" className="inline-flex items-center gap-2 px-6 py-3 rounded-lg text-sm font-bold text-white btn-red shadow-md transition-all">
              {t.empty.browseFestivals} <IconArrowRight />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
            {/* Items */}
            <div className="lg:col-span-2 space-y-4">
              {items.map((item) => {
                const itemTotal = item.categories.reduce((s, c) => s + c.price, 0);
                const itemInvitation = invitationDiscountFor(item);
                return (
                  <div key={item.id} className="glass rounded-lg overflow-hidden">
                    <div className="flex items-center justify-between gap-3 px-5 py-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
                      <a
                        href={item.festivalSlug ? `/festivals/${item.festivalSlug}` : "#"}
                        className="flex items-center gap-2.5 min-w-0 hover:opacity-80 transition-opacity"
                      >
                        {item.festivalLogo && (
                          <img src={item.festivalLogo} alt={item.festivalName} className="w-8 h-8 rounded object-cover border border-slate-200 dark:border-slate-700 shrink-0" />
                        )}
                        <span className="text-sm font-bold text-slate-800 dark:text-slate-200 truncate">{item.festivalName}</span>
                      </a>
                      <button
                        onClick={() => removeItem(item.id)}
                        className="shrink-0 p-1.5 rounded-lg text-slate-400 hover:text-red hover:bg-red/5 transition-colors"
                        title={t.item.removeSubmission}
                      >
                        <IconTrash />
                      </button>
                    </div>

                    <div className="p-5 flex gap-4">
                      <div className="w-14 h-20 rounded-md overflow-hidden bg-slate-100 dark:bg-slate-800 shrink-0 border border-slate-200 dark:border-slate-700">
                        {item.projectCover ? (
                          <img src={item.projectCover} alt={item.projectTitle} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-slate-400 text-[9px] font-bold">{t.item.naPlaceholder}</div>
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold text-slate-800 dark:text-slate-200">{item.projectTitle}</p>
                        <div className="mt-2.5 space-y-1.5">
                          {item.categories.map((cat) => (
                            <div key={cat.id} className="flex items-center justify-between gap-3 text-xs">
                              <div className="min-w-0">
                                <span className="text-slate-600 dark:text-slate-400">{cat.name}</span>
                                <div className="flex items-center gap-1.5 mt-0.5">
                                  {cat.deadlineLabel && (
                                    <span className="text-[10px] text-slate-400">{cat.deadlineLabel}</span>
                                  )}
                                  {cat.tier !== "Standard" && (
                                    <span className={`text-[9px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded ${cat.tier === "Premium" ? "bg-purple-500/10 text-purple-600 dark:text-purple-400" : "bg-blue-500/10 text-blue-600 dark:text-blue-400"}`}>
                                      {cat.tier} {t.item.rateSuffix}
                                    </span>
                                  )}
                                </div>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <span className="font-bold text-slate-800 dark:text-slate-200">{fmt(cat.price)}</span>
                                <button
                                  onClick={() => removeCategory(item.id, cat.id)}
                                  className="p-1 rounded text-slate-350 hover:text-red hover:bg-red/5 transition-colors"
                                  title={t.item.removeCategory}
                                >
                                  <IconX />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                        {itemInvitation.amount > 0 && (
                          <div className="flex items-center justify-between mt-2.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                            <span className="flex items-center gap-1.5"><IconSparkle /> {t.item.invitationDiscount} ({itemInvitation.pct}%)</span>
                            <span>-{fmt(itemInvitation.amount)}</span>
                          </div>
                        )}
                        <div className="flex items-center justify-between mt-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                          <span className="text-[11px] font-bold uppercase tracking-wide text-slate-400">{t.item.subtotal}</span>
                          <span className="text-sm font-black text-slate-900 dark:text-white">{fmt(itemTotal - itemInvitation.amount)}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}

              <div className="flex items-center justify-between gap-3">
                <button
                  onClick={clearCart}
                  className="text-xs font-semibold text-slate-400 hover:text-red transition-colors"
                >
                  {t.actions.clearCart}
                </button>
                <Link prefetch={false}
                  href="/festivals"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary dark:text-blue-400 hover:underline"
                >
                  {t.actions.browseFestivals} <IconArrowRight />
                </Link>
              </div>
            </div>

            {/* Order summary */}
            <div className="lg:sticky lg:top-24 space-y-4">
              {upgradeOptions.length > 0 && (
                <div className="rounded-lg border border-amber-400/30 bg-amber-500/5 overflow-hidden">
                  <div className="px-5 py-3 border-b border-amber-400/20 flex items-center gap-2">
                    <IconSparkle />
                    <h3 className="text-xs font-bold uppercase tracking-widest text-amber-700 dark:text-amber-400">
                      {membership === "Standard" ? t.upgrade.upgradeAndSave : t.upgrade.upgradeToPremium}
                    </h3>
                  </div>
                  <div className="px-5 py-4 space-y-3">
                    {upgradeOptions.map((opt) => {
                      const isApplied = requestedTier === opt.tier;
                      return (
                        <div key={opt.tier} className="flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <p className={`text-xs font-black uppercase tracking-wide ${opt.tier === "Premium" ? "text-purple-600 dark:text-purple-400" : "text-blue-600 dark:text-blue-400"}`}>
                              {opt.tier}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400">
                              <span className="line-through opacity-70">{fmt(opt.from)}</span>{" "}
                              <span className="font-bold text-slate-700 dark:text-slate-300">{fmt(opt.to)}</span> {t.upgrade.onThisOrder}
                              <span className="block text-emerald-600 dark:text-emerald-400 font-bold">{t.upgrade.save} {fmt(opt.from - opt.to)}</span>
                            </p>
                          </div>
                          <button
                            onClick={() => (isApplied ? removeMembershipUpgrade() : applyMembershipUpgrade(opt.tier))}
                            className={`shrink-0 px-3.5 py-2 rounded-lg text-xs font-bold transition-all ${isApplied
                              ? "bg-emerald-500 text-white hover:bg-emerald-600"
                              : "bg-amber-500 text-white hover:bg-amber-600"
                              }`}
                          >
                            {isApplied ? `${t.upgrade.added} ✓` : t.upgrade.addToCart}
                          </button>
                        </div>
                      );
                    })}
                    <a
                      href="/creator-dashboard?section=upgrade"
                      className="flex items-center justify-center gap-1.5 w-full pt-1 text-[11px] font-semibold text-amber-700 dark:text-amber-400 hover:underline"
                    >
                      {t.upgrade.manageMembershipPlans} <IconArrowRight />
                    </a>
                  </div>
                </div>
              )}

              <div className="glass rounded-lg overflow-hidden">
                <div className="px-5 py-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
                  <h3 className="text-xs font-bold uppercase tracking-widest text-slate-500">{t.summary.title}</h3>
                </div>
                <div className="px-5 py-4 space-y-2.5 text-sm">
                  <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                    <span>{items.length} {items.length !== 1 ? t.summary.submissionPlural : t.summary.submissionSingular}</span>
                    <span>{fmt(subtotal)}</span>
                  </div>
                  {needsUpgrade && (
                    <div className="flex items-center justify-between text-amber-600 dark:text-amber-400 font-semibold">
                      <span>{requestedTier} {t.summary.membershipUpgrade}</span>
                      <span>+{fmtUsd(upgradeFee)}</span>
                    </div>
                  )}
                  {totalInvitationDiscount > 0 && (
                    <div className="flex items-center justify-between text-emerald-700 dark:text-emerald-400 font-semibold">
                      <span className="flex items-center gap-1.5"><IconSparkle /> {t.summary.invitationDiscount}</span>
                      <span>-{fmt(totalInvitationDiscount)}</span>
                    </div>
                  )}
                  <p className="text-[11px] text-slate-400 pt-1">
                    {t.summary.refundNote}
                  </p>
                  <div className="flex items-center justify-between font-black text-base text-slate-900 dark:text-white border-t border-slate-100 dark:border-slate-800 pt-3 mt-1.5">
                    <span>{t.summary.total}</span>
                    <span className="text-primary dark:text-blue-400">{formatMoney(totalVisitor, curCtx.visitorCurrency)}</span>
                  </div>
                  {curCtx.converted && (
                    <p className="text-[10px] text-slate-400">
                      Shown in {curCtx.visitorCurrency}, converted from {curCtx.festivalCurrency}.
                    </p>
                  )}
                  <button
                    onClick={() => router.push("/festivals/submission-checkout")}
                    className="w-full inline-flex items-center justify-center gap-2 mt-2 px-6 py-3 rounded-lg text-sm font-bold text-white btn-red shadow-md transition-all"
                  >
                    {t.summary.checkout} <IconArrowRight />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Festivals You May Like */}
        {hydrated && (loadingSuggested || suggestedFestivals.length > 0) && (
          <div className="mt-12">
            <div className="flex items-center gap-2 mb-4">
              <IconSparkle />
              <h2 className="font-serif text-xl font-bold text-slate-900 dark:text-white">{t.suggested.heading}</h2>
            </div>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-5 -mt-2">
              {t.suggested.subtitle}
            </p>
            {loadingSuggested ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="h-48 rounded-lg bg-slate-100 dark:bg-slate-900 animate-pulse" />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {suggestedFestivals.map((f) => (
                  <article key={f.id} className="glass rounded-xl overflow-hidden group flex flex-col">
                    <Link prefetch={false} href={`/festivals/${f.slug}`} className="block relative aspect-[4/3] bg-slate-100 dark:bg-slate-800">
                      <Artwork src={f.coverImage} fallback={f.logo ?? undefined} alt={f.name} className="absolute inset-0 w-full h-full object-cover transition-transform motion-safe:group-hover:scale-105" />
                      {f.logo && <Artwork src={f.logo} alt="" className="absolute bottom-3 left-3 size-12 rounded-lg border border-white/60 object-contain bg-white p-1 shadow-md" />}
                    </Link>
                    <div className="p-3.5 flex flex-col gap-3 flex-1">
                      <div>
                        <Link prefetch={false} href={`/festivals/${f.slug}`} className="text-sm font-bold text-slate-800 dark:text-slate-200 hover:text-red transition-colors line-clamp-1">
                          {f.name}
                        </Link>
                        <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mt-1">{eventDates(f)}</p>
                        {f.categories.length > 0 && (
                          <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 line-clamp-1">
                            {f.categories.map((c) => c.name).join(", ")}
                          </p>
                        )}
                      </div>
                      <div className="mt-auto grid gap-2">
                        <Link prefetch={false} href={"/festivals/" + f.slug + "?submit=1"}
                          className="flex min-h-11 items-center justify-center gap-2 rounded-lg px-3 py-2 text-center text-sm font-bold text-white bg-emerald-700 hover:bg-emerald-800"
                          onClick={guardSubmitClick}>
                          <IconSend /> {t.suggested.submitNow}
                        </Link>
                        <Link prefetch={false}
                          href={f.hasTickets ? "/festivals/checkout?slug=" + encodeURIComponent(f.slug) : "/festivals/" + f.slug}
                          className={(f.hasTickets ? "btn-red" : "btn-ghost") + " flex items-center justify-center min-h-11 px-3 py-2 text-center text-sm font-bold rounded-lg"}
                          onClick={f.hasTickets ? guardBuyClick : undefined}>
                          {translate(f.hasTickets ? "home.showcase.buyTickets" : "home.showcase.viewFestival")}
                        </Link>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}
      </main>
      <Footer />
    </div>
    <BuyTicketGateModal open={gateOpen} onClose={() => setGateOpen(false)} />
    <SubmitProjectGateModal open={submitGateOpen} onClose={() => setSubmitGateOpen(false)} />
    </>
  );
}
