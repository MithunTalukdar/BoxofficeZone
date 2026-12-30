"use client";

import { useState, useEffect } from "react";
import { useDialogSurface } from "@/hooks/useDialogSurface";
import Artwork from "@/components/Artwork";
import Link from "next/link";
import { MembershipBadge } from "@/components/MembershipBadge";
import { type Festival } from "@/lib/data";
import { useCreatorPlanPricing, buildPlans, type PlanId } from "@/app/creator-dashboard/components/UpgradePanel";
import { useOrganizerPlanPricing, buildOrgPlans, type OrgPlanId } from "@/app/organizer-dashboard/components/OrgUpgradePanel";

type OffersAudience = "creator" | "organizer" | "guest";

interface OffersModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** Who is looking at the modal — controls which tabs are shown.
   * "creator": submission + ticket deals (default, back-compat).
   * "organizer": membership plan offers only.
   * "guest": everything — membership, submission and ticket offers. */
  audience?: OffersAudience;
}

function IconX() {
  return (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
    </svg>
  );
}

function IconCheck() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

function IconCopy() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
      <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1" />
    </svg>
  );
}

function IconTag() {
  return (
    <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
      <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
      <circle cx="7" cy="7" r="1.5" fill="white" />
    </svg>
  );
}

function IconPin() {
  return (
    <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" />
    </svg>
  );
}

function IconGift() {
  return (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z" />
    </svg>
  );
}

function IconTicket() {
  return (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z" />
    </svg>
  );
}

function IconFilm() {
  return (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M4 7h16M4 7a2 2 0 01-2-2V4a1 1 0 011-1h18a1 1 0 011 1v1a2 2 0 01-2 2M4 7v13a2 2 0 002 2h12a2 2 0 002-2V7M9 7v3m6-3v3M9 17v3m6-3v3" />
    </svg>
  );
}

type OfferKind = "ticket" | "submission";

function OfferRow({
  fest,
  kind,
  copiedCode,
  onCopy,
  onClose,
}: {
  fest: Festival;
  kind: OfferKind;
  copiedCode: string | null;
  onCopy: (code: string) => void;
  onClose: () => void;
}) {
  const code = kind === "ticket" ? fest.buyerCouponCode : fest.creatorCouponCode;
  const discount = kind === "ticket" ? fest.buyerCouponDiscount : fest.creatorCouponDiscount;
  const isCopied = code ? copiedCode === code : false;

  if (!code || !discount) return null;

  return (
    <div className={`group relative flex flex-col sm:flex-row items-center border border-slate-200/60 dark:border-slate-800/60 rounded-lg overflow-hidden bg-white/40 dark:bg-slate-900/40 hover:bg-white/70 dark:hover:bg-slate-900/60 transition-all duration-200 shadow-sm hover:shadow-md ${kind === "ticket" ? "hover:border-emerald-500/20" : "hover:border-primary/20"}`}>
      {/* Thumbnail */}
      <div className="relative w-full sm:w-36 h-28 sm:h-auto self-stretch shrink-0 border-b sm:border-b-0 sm:border-r border-slate-200/50 dark:border-slate-800/50 overflow-hidden bg-slate-200 dark:bg-slate-800">
        <Artwork
          src={fest.logo || fest.image}
          fallback={fest.image}
          alt={fest.name}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <span className="absolute top-2 left-2 px-2 py-0.5 rounded text-[9px] font-bold bg-slate-950/80 text-white backdrop-blur-xs">
          {fest.category}
        </span>
      </div>

      {/* Details */}
      <div className="flex-1 p-4 flex flex-col gap-1.5 w-full min-w-0">
        <div className="flex flex-wrap items-start justify-between gap-x-2 gap-y-1">
          <div className="min-w-0">
            <h4 className="text-base font-extrabold text-slate-900 dark:text-white truncate">{fest.name}</h4>
            <div className="flex items-center gap-1.5 mt-0.5 text-xs text-slate-500">
              <span className="flex items-center gap-1"><IconPin />{fest.location}</span>
              <span>•</span>
              <span className={`font-semibold ${kind === "ticket" ? "text-emerald-600 dark:text-emerald-400" : "text-accent"}`}>
                {fest.category}
              </span>
            </div>
          </div>
          <div className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-black shrink-0 border ${
            kind === "ticket"
              ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
              : "bg-primary/10 text-accent border-primary/20"
          }`}>
            <IconTag />
            <span>{discount}% OFF</span>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1 mt-1">
          {fest.tags.slice(0, 3).map((tag) => (
            <span key={tag} className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200/50 dark:border-slate-800/50">
              {tag}
            </span>
          ))}
        </div>
      </div>

      {/* Coupon & Action */}
      <div className="p-4 shrink-0 w-full sm:w-52 border-t sm:border-t-0 sm:border-l border-slate-200/50 dark:border-slate-800/50 flex flex-col justify-center items-stretch gap-2.5 bg-slate-50/50 dark:bg-slate-950/20">
        <button
          onClick={() => onCopy(code)}
          className={`group/copy select-text relative w-full flex items-center justify-between px-3.5 py-2 rounded-lg border-2 border-dashed font-mono text-sm font-bold uppercase transition-all duration-200 cursor-pointer ${
            isCopied
              ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/50"
              : kind === "ticket"
                ? "bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:border-emerald-500 hover:text-emerald-500"
                : "bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:border-primary hover:text-accent"
          }`}
          title="Click to copy coupon code"
        >
          <span className="tracking-wider">{code}</span>
          <span className="shrink-0 transition-transform duration-200 group-hover/copy:scale-110">
            {isCopied ? <IconCheck /> : <IconCopy />}
          </span>
        </button>

        <Link
          href={`/festivals/${fest.slug}`}
          onClick={onClose}
          className={`w-full py-2 px-4 rounded-lg text-xs font-bold transition-all duration-200 text-center text-white shadow-sm hover:scale-[1.02] ${
            kind === "ticket" ? "bg-emerald-600 hover:bg-emerald-700" : "bg-primary hover:bg-[#015fa6]"
          }`}
        >
          {kind === "ticket" ? "Redeem Now" : "Redeem & Submit"}
        </Link>
      </div>
    </div>
  );
}

function IconCrown() {
  return (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
    </svg>
  );
}

function IconSparkle() {
  return (
    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M13 3l1.9 4.9L20 10l-5.1 2.1L13 17l-1.9-4.9L6 10l5.1-2.1L13 3z" />
    </svg>
  );
}

type MembershipRole = "creator" | "organizer";

type MembershipCouponOffer = { code: string; discountPercent: number; expiresAt: string | null };

// Admin-created, generally-available membership coupons (see the admin
// Membership Coupons panel) — GET /api/v1/public/membership-coupons only
// returns ones that are active, not expired, not exhausted, and not
// restricted to a specific user.
function useMembershipCoupons(role: MembershipRole) {
  const [coupons, setCoupons] = useState<MembershipCouponOffer[]>([]);
  useEffect(() => {
    let cancelled = false;
    fetch(`/api/v1/public/membership-coupons?role=${role}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => { if (!cancelled) setCoupons(json?.data ?? []); })
      .catch(() => { if (!cancelled) setCoupons([]); });
    return () => { cancelled = true; };
  }, [role]);
  return coupons;
}

function MembershipOffersSection({
  role,
  allowRoleToggle,
  onRoleChange,
  onClose,
}: {
  role: MembershipRole;
  allowRoleToggle: boolean;
  onRoleChange?: (role: MembershipRole) => void;
  onClose: () => void;
}) {
  const creatorPricing = useCreatorPlanPricing();
  const organizerPricing = useOrganizerPlanPricing();
  const coupons = useMembershipCoupons(role);
  const [billing, setBilling] = useState<"monthly" | "annual">("annual");
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const [copyFailed, setCopyFailed] = useState(false);
  const handleCopy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      setCopiedCode(null);
      setCopyFailed(true);
      return;
    }
    setCopyFailed(false);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const pricing = role === "creator" ? creatorPricing : organizerPricing;
  const plans = role === "creator" ? buildPlans(pricing) : buildOrgPlans(pricing);
  const paidPlanIds = (role === "creator" ? ["pro", "premium"] : ["pro", "premium"]) as (PlanId | OrgPlanId)[];
  const dashboardHref = role === "creator" ? "/creator-dashboard?section=upgrade" : "/organizer-dashboard?section=upgrade";

  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-amber-400/15 flex items-center justify-center text-amber-500 shrink-0">
            <IconCrown />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Membership Offers</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {role === "creator" ? "Unlock Pro & Premium creator perks." : "Unlock Pro & Premium organizer perks."}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {allowRoleToggle && (
            <div className="inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-700 p-0.5 bg-slate-100 dark:bg-slate-800">
              {(["creator", "organizer"] as MembershipRole[]).map((r) => (
                <button
                  key={r}
                  onClick={() => onRoleChange?.(r)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-bold capitalize transition-colors ${
                    role === r ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm" : "text-slate-500 dark:text-slate-400"
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          )}
          <div className="inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-700 p-0.5 bg-slate-100 dark:bg-slate-800">
            {(["monthly", "annual"] as const).map((b) => (
              <button
                key={b}
                onClick={() => setBilling(b)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-bold capitalize transition-colors ${
                  billing === b ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm" : "text-slate-500 dark:text-slate-400"
                }`}
              >
                {b}
              </button>
            ))}
          </div>
        </div>
      </div>

      {copyFailed && <p role="alert" className="mb-3 text-sm">Select the code to copy it manually.</p>}
      {coupons.length > 0 && (
        <div className="mb-5 space-y-3">
          {coupons.map((c) => {
            const isCopied = copiedCode === c.code;
            return (
              <div
                key={c.code}
                className="group relative flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border-2 border-dashed border-amber-400/60 bg-amber-400/5 dark:bg-amber-400/10 p-4"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-lg bg-amber-400/15 flex items-center justify-center text-amber-500 shrink-0">
                    <IconCrown />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-black text-slate-900 dark:text-white">
                      {c.discountPercent}% off any {role === "creator" ? "creator" : "organizer"} membership plan
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {c.expiresAt ? `Valid until ${new Date(c.expiresAt).toLocaleDateString()}` : "No expiry — apply it anytime at checkout."}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto">
                  <button
                    onClick={() => handleCopy(c.code)}
                    className={`flex-1 sm:flex-none flex items-center justify-between gap-3 px-3.5 py-2 rounded-lg border-2 border-dashed font-mono text-sm font-bold uppercase transition-all duration-200 cursor-pointer ${
                      isCopied
                        ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/50"
                        : "bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:border-amber-500 hover:text-amber-500"
                    }`}
                    title="Click to copy coupon code"
                  >
                    <span className="tracking-wider">{c.code}</span>
                    {isCopied ? <IconCheck /> : <IconCopy />}
                  </button>
                  <Link
                    href={dashboardHref}
                    onClick={onClose}
                    className="py-2 px-4 rounded-lg text-xs font-bold transition-all duration-200 text-center text-white shadow-sm hover:scale-[1.02] bg-gradient-to-r from-amber-500 to-orange-500 whitespace-nowrap"
                  >
                    Redeem
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {coupons.length === 0 && (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {paidPlanIds.map((id) => {
          const plan = plans[id as keyof typeof plans];
          const monthlyPrice = plan.price.monthly;
          const currentPrice = plan.price[billing];
          const savingsPct = monthlyPrice > 0 ? Math.round((1 - plan.price.annual / monthlyPrice) * 100) : 0;
          const isPremium = id === "premium";
          return (
            <div
              key={id}
              className={`relative flex flex-col rounded-xl border-2 p-5 bg-white/40 dark:bg-slate-900/40 hover:bg-white/70 dark:hover:bg-slate-900/60 transition-all ${
                isPremium ? "border-amber-400/60" : "border-primary/40"
              }`}
            >
              {billing === "annual" && savingsPct > 0 && (
                <span className="absolute -top-3 left-5 text-[10px] font-black px-2.5 py-1 rounded-full shadow-md uppercase tracking-wider bg-emerald-500 text-white">
                  Save {savingsPct}% Annually
                </span>
              )}
              <div className="flex items-center gap-2 mb-3 mt-1.5">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${isPremium ? "bg-amber-400/15 text-amber-500" : "bg-primary/10 text-accent"}`}>
                  <IconSparkle />
                </div>
                <div>
                  <MembershipBadge membership={isPremium ? "Premium" : "Pro"} size="md" />
                  <p className="text-[10px] text-slate-400 mt-0.5">{plan.tagline}</p>
                </div>
              </div>

              <div className="flex items-baseline gap-1 mb-3">
                <span className="text-2xl font-black text-slate-900 dark:text-white">${currentPrice}</span>
                <span className="text-[11px] text-slate-400">/ month{billing === "annual" ? ", billed yearly" : ""}</span>
              </div>

              <ul className="space-y-1.5 mb-4 flex-1">
                {plan.features.slice(0, 4).map((f: string) => (
                  <li key={f} className="flex items-start gap-2 text-[11px] text-slate-600 dark:text-slate-300">
                    <svg className={`w-3 h-3 mt-0.5 shrink-0 ${isPremium ? "text-amber-500" : "text-accent"}`} fill="none" stroke="currentColor" strokeWidth="3" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                    {f}
                  </li>
                ))}
              </ul>

              <Link
                href={dashboardHref}
                onClick={onClose}
                className={`w-full py-2 px-4 rounded-lg text-xs font-bold transition-all duration-200 text-center text-white shadow-sm hover:scale-[1.02] ${
                  isPremium ? "bg-gradient-to-r from-amber-500 to-orange-500" : "bg-primary hover:bg-[#015fa6]"
                }`}
              >
                Claim This Offer
              </Link>
            </div>
          );
        })}
      </div>
      )}
    </section>
  );
}

type OffersTab = "membership" | "submission" | "ticket";

export default function OffersModal({ isOpen, onClose, audience = "creator" }: OffersModalProps) {
  const [copyFailed, setCopyFailed] = useState(false);
  const dialog = useDialogSurface(isOpen, onClose, "Offers");
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [selectedTab, setActiveTab] = useState<OffersTab>("submission");
  // Organizers only ever see the membership tab, so pin it regardless of
  // whatever tab was last selected while this modal instance stayed mounted.
  const activeTab: OffersTab = audience === "organizer" ? "membership" : selectedTab;
  const [membershipRole, setMembershipRole] = useState<MembershipRole>("creator");
  const [allFestivals, setAllFestivals] = useState<Festival[]>([]);

  useEffect(() => {
    if (!isOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previous; };
  }, [isOpen]);

  // Real, organizer-set coupon codes on live festivals — the same data
  // source the /festivals and /tickets deals popups already use, so
  // this shows whatever's actually redeemable right now, not a static list.
  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    fetch("/api/v1/festivals")
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => { if (!cancelled) setAllFestivals(json?.data ?? []); })
      .catch(() => { if (!cancelled) setAllFestivals([]); });
    return () => { cancelled = true; };
  }, [isOpen]);

  if (!isOpen) return null;

  const ticketOffers = allFestivals.filter((f) => f.buyerCouponCode && f.buyerCouponDiscount);
  const submissionOffers = allFestivals.filter((f) => f.creatorCouponCode && f.creatorCouponDiscount);

  const handleCopy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      setCopiedCode(null);
      setCopyFailed(true);
      return;
    }
    setCopyFailed(false);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2000);
  };

  return (
    <div {...dialog} className="fixed inset-0 z-250 flex items-center justify-center p-4 overflow-y-auto">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-md transition-opacity duration-300"
        onClick={onClose}
      />

      {/* Modal Container */}
      <div className="relative w-full max-w-4xl max-h-[85vh] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden transform transition-all duration-300 my-auto flex flex-col">

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 shrink-0 bg-slate-50/50 dark:bg-slate-900/50">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-red/10 flex items-center justify-center shrink-0">
              <IconGift />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white leading-tight">
                {audience === "organizer" ? "Membership Offers" : audience === "guest" ? "Platform Offers" : "Exclusive Creator Deals"}
              </h2>
              <p className="text-slate-500 dark:text-slate-400 text-[11px] mt-0.5">
                {audience === "organizer"
                  ? "Save on Pro & Premium organizer plans."
                  : audience === "guest"
                    ? "Everything on offer right now — memberships, tickets and submissions."
                    : "Membership plan offers, plus codes to redeem on tickets or submission fees."}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 dark:hover:text-white transition-colors p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
            aria-label="Close"
          >
            <IconX />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-1 px-3 pt-2 shrink-0 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
          <button
            onClick={() => setActiveTab("membership")}
            className={`flex items-center gap-2 px-4 py-2.5 text-sm font-bold rounded-t-lg border-b-2 transition-colors ${
              activeTab === "membership"
                ? "border-amber-400 text-amber-500"
                : "border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300"
            }`}
          >
            <IconCrown />
            Membership Offers
          </button>
          {audience !== "organizer" && (
            <button
              onClick={() => setActiveTab("submission")}
              className={`flex items-center gap-2 px-4 py-2.5 text-sm font-bold rounded-t-lg border-b-2 transition-colors ${
                activeTab === "submission"
                  ? "border-primary text-accent"
                  : "border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300"
              }`}
            >
              <IconFilm />
              Submission Offers
            </button>
          )}
          {audience !== "organizer" && (
            <button
              onClick={() => setActiveTab("ticket")}
              className={`flex items-center gap-2 px-4 py-2.5 text-sm font-bold rounded-t-lg border-b-2 transition-colors ${
                activeTab === "ticket"
                  ? "border-emerald-500 text-emerald-600 dark:text-emerald-400"
                  : "border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300"
              }`}
            >
              <IconTicket />
              Ticket Offers
            </button>
          )}
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6 no-scrollbar">
          {copyFailed && activeTab !== "membership" && <p role="alert" className="mb-3 text-sm">Select the code to copy it manually.</p>}

          {/* ── Membership Offers ── */}
          {activeTab === "membership" && (
            <MembershipOffersSection
              role={audience === "organizer" ? "organizer" : membershipRole}
              allowRoleToggle={audience === "guest"}
              onRoleChange={setMembershipRole}
              onClose={onClose}
            />
          )}

          {/* ── Submission Offers ── */}
          {activeTab === "submission" && (
            <section>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center text-accent shrink-0">
                  <IconFilm />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">Submission Offers</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Discounts on festival entry and submission fees.</p>
                </div>
              </div>
              <div className="space-y-3">
                {submissionOffers.length > 0 ? (
                  submissionOffers.map((fest) => (
                    <OfferRow key={`submission-${fest.id}`} fest={fest} kind="submission" copiedCode={copiedCode} onCopy={handleCopy} onClose={onClose} />
                  ))
                ) : (
                  <p className="text-center py-6 text-sm text-slate-400">No submission offers currently active.</p>
                )}
              </div>
            </section>
          )}

          {/* ── Ticket Offers ── */}
          {activeTab === "ticket" && (
            <section>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-9 h-9 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
                  <IconTicket />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">Ticket Offers</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">Discounts on festival tickets and delegate passes.</p>
                </div>
              </div>
              <div className="space-y-3">
                {ticketOffers.length > 0 ? (
                  ticketOffers.map((fest) => (
                    <OfferRow key={`ticket-${fest.id}`} fest={fest} kind="ticket" copiedCode={copiedCode} onCopy={handleCopy} onClose={onClose} />
                  ))
                ) : (
                  <p className="text-center py-6 text-sm text-slate-400">No ticket offers currently active.</p>
                )}
              </div>
            </section>
          )}

        </div>
      </div>
    </div>
  );
}
