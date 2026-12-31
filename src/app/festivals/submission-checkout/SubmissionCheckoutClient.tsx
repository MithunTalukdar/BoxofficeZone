"use client";

import { usePanelRequest } from "@/hooks/usePanelRequest";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ListingSkeleton, PanelSkeleton } from "@/components/Skeletons";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { useCart, type CartItem } from "@/context/CartContext";
import { tierRank, type MembershipTier } from "@/lib/membership-pricing";
import { useCreatorUpgradePrices } from "@/lib/useCreatorUpgradePrices";
import RazorpayPayButton, { type RazorpayApproval } from "@/components/RazorpayPayButton";
import PayPalPayButton from "@/components/PayPalPayButton";
import ExtraGatewayButtons from "@/components/payments/ExtraGatewayButtons";
import { formatMoney } from "@/lib/currency";
import { CURRENCY_CHANGED_EVENT } from "@/lib/display-currency";
import { checkStudentIdImage } from "@/lib/student-fee";

type CurCtx = { festivalCurrency: string; visitorCurrency: string; visitorSymbol: string; rate: number; usdRate: number; converted: boolean };

/* ── Icons ── */
function IconArrowLeft() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M19 12H5M12 19l-7-7 7-7" />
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
function IconCheck() {
  return (
    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}
function IconShield() {
  return (
    <svg className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
    </svg>
  );
}
function IconPercent() {
  return (
    <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <line x1="19" y1="5" x2="5" y2="19" /><circle cx="6.5" cy="6.5" r="2.5" /><circle cx="17.5" cy="17.5" r="2.5" />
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
function IconLock() {
  return (
    <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  );
}

type Step = "payment" | "receipt";

type AppliedCoupon = { festivalId: string | number; code: string; type: "percentage" | "fixed"; value: number };

function itemSubtotal(item: CartItem) {
  return item.categories.reduce((s, c) => s + c.price, 0);
}

export default function SubmissionCheckoutClient() {
  const router = useRouter();
  const { items, updateItem, removeItem, clearCart, applyMembershipUpgrade, removeMembershipUpgrade, subtotal, requestedTier, hydrated } = useCart();

  const [step, setStep] = useState<Step>("payment");
  const [membership, setMembership] = useState<MembershipTier>("Standard");
  const [loadingMembership, setLoadingMembership] = useState(true);
  const upgradePrices = useCreatorUpgradePrices();
  const [protection, setProtection] = useState(false);
  // Admin-configured: which plans include Submission Protection for free.
  const [freeForPro, setFreeForPro] = useState(false);
  const [freeForPremium, setFreeForPremium] = useState(true);
  // Admin-configured Submission Protection rate (Finance → Protection Fees).
  // Defaults to the platform's built-in fallback until the fetch resolves;
  // the server always recomputes the real charge at purchase time.
  const [protectionPct, setProtectionPct] = useState(5);
  const [coverLetterOpenIds, setCoverLetterOpenIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    fetch("/api/v1/public/protection-fee")
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (typeof json?.data?.submissionProtectionPct === "number") setProtectionPct(json.data.submissionProtectionPct);
        if (typeof json?.data?.submissionProtectionFreeForPro === "boolean") setFreeForPro(json.data.submissionProtectionFreeForPro);
        if (typeof json?.data?.submissionProtectionFreeForPremium === "boolean") setFreeForPremium(json.data.submissionProtectionFreeForPremium);
      })
      .catch(() => {});
  }, []);

  const toggleCoverLetter = (id: string) => {
    setCoverLetterOpenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const [couponInput, setCouponInput] = useState("");
  const [couponError, setCouponError] = useState("");
  const [applyingCoupon, setApplyingCoupon] = useState(false);
  const [appliedCoupons, setAppliedCoupons] = useState<AppliedCoupon[]>([]);

  // Project-specific invitation discounts — auto-detected per (project,
  // festival) pair in the cart, never manually entered. Keyed by
  // `${projectId}:${festivalId}`.
  const [invitationDiscounts, setInvitationDiscounts] = useState<Map<string, number>>(new Map());

  // Cart categories that turn out to already have a Submission row for this
  // (project, festival, category) — checked here, at checkout-page load, so
  // it blocks payment instead of only surfacing after the gateway has
  // already charged the creator (the real create in POST /api/v1/submissions
  // runs the same lookup, but that's too late to stop a charge). Keyed the
  // same way submitSubmissions() keys its own duplicate guard.
  const [duplicateKeys, setDuplicateKeys] = useState<Set<string>>(new Set());

  const [selectedGateway, setSelectedGateway] = useState<"razorpay" | "paypal">("razorpay");
  const [processing, setProcessing] = useState(false);
  const [purchaseError, setPurchaseError] = useState("");
  const [bookingRef, setBookingRef] = useState("");

  // Snapshot of items taken at the moment of purchase, so the receipt can
  // still render the order after clearCart() empties the live cart.
  const [purchasedItems, setPurchasedItems] = useState<CartItem[]>([]);
  const [purchasedProtection, setPurchasedProtection] = useState(false);
  const [purchasedUpgrade, setPurchasedUpgrade] = useState<{ tier: MembershipTier; price: number } | null>(null);

  // Region-aware currency. The festival prices in its own currency; show/charge
  // in the visitor's regional currency (same as the ticket checkout). The
  // festival currency is resolved server-side from the first cart item's
  // festival, not a (possibly stale) cart field. A cart spanning festivals with
  // different currencies is a pre-existing edge case — first festival wins, flagged.
  const festRef = items[0]?.festivalSlug ?? (items[0] ? String(items[0].festivalId) : "");
  const distinctFests = useMemo(
    () => new Set(items.map((i) => String(i.festivalSlug ?? i.festivalId))),
    [items],
  );
  const mixedCurrencies = distinctFests.size > 1;
  const [regionCtx, setCurCtx] = useState<CurCtx>(() => ({
    festivalCurrency: "USD", visitorCurrency: "USD", visitorSymbol: "$", rate: 1, usdRate: 1, converted: false,
  }));
  // Razorpay charges in the visitor's region currency; PayPal always charges in USD (see
  // src/lib/payment-currency.ts). Festival -> USD is the festival -> region rate divided by USD -> region.
  const curCtx: CurCtx =
    selectedGateway === "paypal" && regionCtx.visitorCurrency !== "USD" && regionCtx.usdRate !== 1
      ? { ...regionCtx, visitorCurrency: "USD", visitorSymbol: "$", rate: regionCtx.rate / regionCtx.usdRate, usdRate: 1, converted: regionCtx.festivalCurrency !== "USD" }
      : regionCtx;
  const fmt = (n: number) => formatMoney(n * curCtx.rate, curCtx.visitorCurrency);
  const fmtUsd = (n: number) => formatMoney(n * curCtx.usdRate, curCtx.visitorCurrency);

  useEffect(() => {
    if (!hydrated || !festRef) return;
    const param = items[0]?.festivalSlug ? `festival=${encodeURIComponent(festRef)}` : `festivalId=${encodeURIComponent(festRef)}`;
    const loadCurrency = () => {
      if (step === "receipt") return;
      fetch(`/api/v1/currency/context?${param}`, { cache: "no-store" })
        .then((res) => (res.ok ? res.json() : null))
        .then((json) => { if (json?.data) setCurCtx(json.data); })
        .catch(() => {});
    };
    loadCurrency();
    window.addEventListener(CURRENCY_CHANGED_EVENT, loadCurrency);
    return () => window.removeEventListener(CURRENCY_CHANGED_EVENT, loadCurrency);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, festRef, step]);

  useEffect(() => {
    fetch("/api/v1/creator/profile")
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => setMembership(json?.data?.membership ?? "Standard"))
      .catch(() => setMembership("Standard"))
      .finally(() => setLoadingMembership(false));
  }, []);

  useEffect(() => {
    if (hydrated && items.length === 0 && step !== "receipt") {
      router.replace("/cart");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, items.length, step]);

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

  const checkItems = items.flatMap(item => item.categories.map(cat => ({
    projectId: item.projectId, festivalId: String(item.festivalId), categoryId: cat.id,
  })));
  const { loading: duplicatePending, failed: duplicateFailed, reload: retryDuplicateCheck } = usePanelRequest(
    JSON.stringify([hydrated, checkItems]),
    async signal => {
      const duplicates = new Set<string>();
      // Server validates at most fifty items per request.
      for (let offset = 0; offset < checkItems.length; offset += 50) {
        const result = await fetch("/api/v1/submissions/check-duplicates", {
          method: "POST", signal, headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ items: checkItems.slice(offset, offset + 50) }),
        });
        if (!result.ok) throw new Error("Could not check prior submissions");
        const keys: unknown = (await result.json()).data?.duplicates;
        if (!Array.isArray(keys)) throw new Error("Invalid submission list");
        for (const key of keys) if (typeof key === "string") duplicates.add(key);
      }
      if (!signal.aborted) setDuplicateKeys(duplicates);
    },
  );
  const checkingDuplicates = duplicatePending || duplicateFailed;

  const removeDuplicateCategory = (item: CartItem, categoryId: string) => {
    const remaining = item.categories.filter((c) => c.id !== categoryId);
    if (remaining.length === 0) removeItem(item.id);
    else updateItem(item.id, { categories: remaining });
  };

  // Single-use — the discount only ever applies to one category (the first
  // one selected for that project/festival), never the whole item subtotal.
  const invitationDiscount = useMemo(() => {
    return items.reduce((sum, item) => {
      const pct = invitationDiscounts.get(`${item.projectId}:${item.festivalId}`);
      if (!pct || item.categories.length === 0) return sum;
      return sum + (item.categories[0].price * pct) / 100;
    }, 0);
  }, [items, invitationDiscounts]);

  const couponDiscount = useMemo(() => {
    return items.reduce((sum, item) => {
      const coupon = appliedCoupons.find((c) => String(c.festivalId) === String(item.festivalId));
      if (!coupon) return sum;
      const base = itemSubtotal(item);
      const amount = coupon.type === "percentage" ? (base * coupon.value) / 100 : Math.min(coupon.value, base);
      return sum + amount;
    }, 0);
  }, [items, appliedCoupons]);
  const discount = couponDiscount + invitationDiscount;

  // Only label the invitation-discount line with a percentage when every
  // invited item in the cart shares the same rate — otherwise it's still
  // shown, just without a single number that would be misleading.
  const invitedPercents = new Set(
    items
      .map((item) => invitationDiscounts.get(`${item.projectId}:${item.festivalId}`))
      .filter((p): p is number => typeof p === "number"),
  );
  const invitationDiscountLabel = invitedPercents.size === 1 ? `Invitation discount (${[...invitedPercents][0]}%)` : "Invitation discount";

  const protectionFee = Math.round(subtotal * (protectionPct / 100) * 100) / 100;
  // Guard on loadingMembership — until the real tier loads, `membership`
  // holds a "Standard" placeholder, which would falsely flag an upgrade for
  // any Pro/Premium creator whose selected categories match their own tier.
  const needsUpgrade = !loadingMembership && tierRank(requestedTier) > tierRank(membership);
  const upgradeFee = needsUpgrade ? upgradePrices[requestedTier as "Pro" | "Premium"] : 0;
  // A plan that includes Submission Protection for free (admin setting) — mirrors
  // resolveSubmissionProtection on the server.
  const effectivePlan = needsUpgrade ? requestedTier : membership;
  const protectionFree = !loadingMembership && ((effectivePlan === "Premium" && freeForPremium) || (effectivePlan === "Pro" && freeForPro));
  const protectionOn = protectionFree || protection;
  const total = subtotal - discount + upgradeFee + (protection && !protectionFree ? protectionFee : 0);
  // Same total in the visitor's currency — festival-currency parts at `rate`,
  // the USD platform upgrade fee at `usdRate`. This is what the gateway charges.
  const totalVisitor = Math.round(((total - upgradeFee) * curCtx.rate + upgradeFee * curCtx.usdRate) * 100) / 100;

  // Per-tier subtotal across every category in the cart — lets us offer an
  // "Add to Cart" style membership upgrade right here at checkout, same as
  // on the Cart page. Compared against the fixed Standard-tier subtotal, not
  // the live `subtotal` — once a bundle is applied, `subtotal` already
  // reflects the discounted price, so comparing against it would make the
  // discount look "used up" and hide the card (with its only remove button)
  // right after adding it.
  const standardSubtotal = items.reduce((s, i) => s + i.categories.reduce((a, c) => a + c.standardPrice, 0), 0);
  const proTotal = items.reduce((s, i) => s + i.categories.reduce((a, c) => a + c.proPrice, 0), 0);
  const premiumTotal = items.reduce((s, i) => s + i.categories.reduce((a, c) => a + c.premiumPrice, 0), 0);
  const checkoutUpgradeOptions: { tier: "Pro" | "Premium"; from: number; to: number }[] = [];
  if (!loadingMembership && membership === "Standard") {
    if (proTotal < standardSubtotal) checkoutUpgradeOptions.push({ tier: "Pro", from: standardSubtotal, to: proTotal });
    if (premiumTotal < standardSubtotal) checkoutUpgradeOptions.push({ tier: "Premium", from: standardSubtotal, to: premiumTotal });
  } else if (!loadingMembership && membership === "Pro") {
    if (premiumTotal < standardSubtotal) checkoutUpgradeOptions.push({ tier: "Premium", from: standardSubtotal, to: premiumTotal });
  }

  const handleApplyCoupon = async () => {
    const code = couponInput.trim().toUpperCase();
    if (!code) return;
    setCouponError("");
    setApplyingCoupon(true);
    try {
      const uniqueFestivalIds = [...new Set(items.map((i) => i.festivalId))];
      const results = await Promise.all(
        uniqueFestivalIds.map(async (festivalId) => {
          try {
            const res = await fetch("/api/v1/submissions/validate-coupon", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ festivalId: String(festivalId), code }),
            });
            const json = await res.json();
            if (res.ok) {
              return {
                festivalId,
                code: json.data.code as string,
                type: json.data.type as "percentage" | "fixed",
                value: json.data.value as number,
              };
            }
          } catch {
            /* ignore, treated as no match below */
          }
          return null;
        }),
      );
      const valid = results.filter((r): r is AppliedCoupon => r !== null);
      if (valid.length === 0) {
        setCouponError("This code doesn't apply to any festival in your cart.");
      } else {
        setAppliedCoupons(valid);
        setCouponInput("");
      }
    } finally {
      setApplyingCoupon(false);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupons([]);
    setCouponError("");
  };

  // Student submissions: the institute ID card picture for each cart line submitted at the Student rate.
  // Kept in memory only (never the cart/localStorage) and sent with the submission itself.
  const [studentIds, setStudentIds] = useState<Record<string, { image: string; filename: string }>>({});
  const [studentIdErrors, setStudentIdErrors] = useState<Record<string, string>>({});
  const studentKey = (item: { projectId: string; festivalId: string | number }, cat: { id: string }) => `${item.projectId}:${item.festivalId}:${cat.id}`;
  const missingStudentId = items.some((item) => item.categories.some((c) => c.asStudent && !studentIds[studentKey(item, c)]));
  const attachStudentId = (key: string, file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const image = String(reader.result ?? "");
      const problem = checkStudentIdImage(image);
      if (problem) {
        setStudentIdErrors((prev) => ({ ...prev, [key]: problem }));
        return;
      }
      setStudentIdErrors((prev) => ({ ...prev, [key]: "" }));
      setStudentIds((prev) => ({ ...prev, [key]: { image, filename: file.name } }));
    };
    reader.onerror = () => setStudentIdErrors((prev) => ({ ...prev, [key]: "Couldn't read that file. Please try another image." }));
    reader.readAsDataURL(file);
  };

  // Flattens the cart into one entry per (project, festival, category) —
  // shared by the create-order calls (which price the gateway order from
  // this exact list server-side) and submitSubmissions below (which fires
  // the actual per-category POSTs), so the two can never drift apart. These
  // all go out in parallel from submitSubmissions, so a repeated (project,
  // festival, category) would race itself past the API's duplicate check and
  // land twice — the cart merges duplicates on add now, but stale carts
  // already in localStorage predate that, so repeats are dropped here too.
  const buildCartRequestItems = () => {
    const seen = new Set<string>();
    return items.flatMap((item) => {
      const coupon = appliedCoupons.find((c) => String(c.festivalId) === String(item.festivalId));
      const hasInvitation = invitationDiscounts.has(`${item.projectId}:${item.festivalId}`);
      return item.categories.flatMap((cat, catIndex) => {
        const key = `${item.projectId}:${item.festivalId}:${cat.id}`;
        if (seen.has(key)) return [];
        seen.add(key);
        return [{
          projectId: item.projectId,
          festivalId: String(item.festivalId),
          categoryId: cat.id,
          deadlineId: cat.deadlineId,
          tier: cat.tier,
          asStudent: cat.asStudent || undefined,
          categoryPassword: cat.password,
          studentIdImage: cat.asStudent ? studentIds[key]?.image : undefined,
          studentIdFilename: cat.asStudent ? studentIds[key]?.filename : undefined,
          coverLetter: item.coverLetter,
          customFormAnswers: item.customFormAnswers,
          discountCode: coupon?.code,
          // Single-use invitation discount — only the first category for
          // this project/festival ever carries the flag, so only that one
          // category can consume it (see route.ts for the atomic guard).
          applyInvitationDiscount: hasInvitation && catIndex === 0,
        }];
      });
    });
  };

  const submitSubmissions = async (
    paymentRef?: { razorpayOrderId: string; razorpayPaymentId: string; razorpaySignature: string } | { paypalOrderId: string; paypalCaptureId: string },
  ) => {
    setProcessing(true);
    setPurchaseError("");
    try {
      let membershipUpgradeSent = false;
      const requests = buildCartRequestItems().map((reqItem) => {
        // The bundled upgrade is a single one-time fee for the whole order,
        // not per category — attach it to only the first request.
        const includeMembershipUpgrade = needsUpgrade && !membershipUpgradeSent;
        if (includeMembershipUpgrade) membershipUpgradeSent = true;
        return fetch("/api/v1/submissions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...reqItem,
            membershipUpgrade: includeMembershipUpgrade
              ? { tier: requestedTier as "Pro" | "Premium", paidVia: selectedGateway }
              : undefined,
            razorpayOrderId: paymentRef && "razorpayOrderId" in paymentRef ? paymentRef.razorpayOrderId : undefined,
            razorpayPaymentId: paymentRef && "razorpayPaymentId" in paymentRef ? paymentRef.razorpayPaymentId : undefined,
            razorpaySignature: paymentRef && "razorpaySignature" in paymentRef ? paymentRef.razorpaySignature : undefined,
            paypalOrderId: paymentRef && "paypalOrderId" in paymentRef ? paymentRef.paypalOrderId : undefined,
            paypalCaptureId: paymentRef && "paypalCaptureId" in paymentRef ? paymentRef.paypalCaptureId : undefined,
          }),
        });
      });

      const responses = await Promise.all(requests);
      const failed = responses.find((res) => !res.ok);
      if (failed) {
        const json = await failed.json().catch(() => null);
        throw new Error(json?.error?.message ?? "Payment failed. Please try again.");
      }

      setPurchasedItems(items);
      setPurchasedProtection(protectionOn);
      setPurchasedUpgrade(needsUpgrade ? { tier: requestedTier, price: upgradeFee } : null);
      setBookingRef(`SUB-${Date.now().toString(36).toUpperCase()}`);
      clearCart();
      setStep("receipt");
    } catch (err) {
      setPurchaseError(err instanceof Error ? err.message : "Payment failed. Please try again.");
    } finally {
      setProcessing(false);
    }
  };

  const createPayPalSubmissionOrder = async () => {
    const res = await fetch("/api/v1/submissions/paypal/create-order", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        items: buildCartRequestItems(),
        currency: curCtx.visitorCurrency,
        membershipUpgrade: needsUpgrade ? { tier: requestedTier as "Pro" | "Premium" } : undefined,
        protection: protection && !protectionFree,
      }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error?.message ?? "Couldn't start PayPal checkout.");
    return json.data.orderId as string;
  };

  const handlePayPalApprove = async (orderId: string) => {
    setProcessing(true);
    setPurchaseError("");
    let captureId: string;
    try {
      const res = await fetch("/api/v1/submissions/paypal/capture", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId }),
      });
      const json = await res.json();
      if (!res.ok) {
        setPurchaseError(json.error?.message ?? "Payment could not be captured.");
        setProcessing(false);
        return;
      }
      captureId = json.data.captureId as string;
    } catch {
      setPurchaseError("Payment could not be captured.");
      setProcessing(false);
      return;
    }
    await submitSubmissions({ paypalOrderId: orderId, paypalCaptureId: captureId });
  };

  const createRazorpaySubmissionOrder = async () => {
    const res = await fetch("/api/v1/submissions/razorpay/create-order", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        items: buildCartRequestItems(),
        currency: curCtx.visitorCurrency,
        membershipUpgrade: needsUpgrade ? { tier: requestedTier as "Pro" | "Premium" } : undefined,
        protection: protection && !protectionFree,
      }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error?.message ?? "Couldn't start Razorpay checkout.");
    return json.data as { orderId: string; amount: number; currency: string; keyId: string };
  };

  const handleRazorpayApprove = async (approval: RazorpayApproval) => {
    setProcessing(true);
    setPurchaseError("");
    try {
      const res = await fetch("/api/v1/submissions/razorpay/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(approval),
      });
      const json = await res.json();
      if (!res.ok) {
        setPurchaseError(json.error?.message ?? "Payment could not be verified.");
        setProcessing(false);
        return;
      }
    } catch {
      setPurchaseError("Payment could not be verified.");
      setProcessing(false);
      return;
    }
    await submitSubmissions({ razorpayOrderId: approval.razorpayOrderId, razorpayPaymentId: approval.razorpayPaymentId, razorpaySignature: approval.razorpaySignature });
  };

  if (!hydrated) {
    return (
      <div className="min-h-screen bg-white dark:bg-black">
        <Navbar />
        <div className="pt-32 pb-16 px-4"><PanelSkeleton label="Loading your cart" /></div>
      </div>
    );
  }

  return (
    <div className="has-dark-hero">
      <Navbar />
      <div className="min-h-screen bg-white dark:bg-black relative">
        <div className="absolute top-1/4 left-0 w-96 h-96 bg-primary/10 rounded-full blur-3xl pointer-events-none -z-10" />
        <div className="absolute bottom-1/4 right-0 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl pointer-events-none -z-10" />

        <main className="order-page max-w-3xl mx-auto px-4 sm:px-6 pt-24 pb-16">
          {step === "payment" && (
            <div className="space-y-5 animate-[fadeSlide_0.4s_ease_forwards]">
              <div className="text-center">
                <h2 className="font-serif text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-2">Complete Payment</h2>
                <p className="text-slate-500 dark:text-slate-400 text-sm">Review your order and select a payment method</p>
              </div>

              {/* Order Summary */}
              <div className="glass rounded-lg overflow-hidden">
                <div className="px-5 py-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
                  <h3 className="text-xs font-bold uppercase tracking-widest text-slate-500">Order Summary</h3>
                </div>
                <div className="px-5 py-4 space-y-2.5 text-sm">
                  <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                    {items.map((item) => {
                      const coverLetterOpen = coverLetterOpenIds.has(item.id) || !!item.coverLetter;
                      const duplicateCategories = item.categories.filter((c) => duplicateKeys.has(`${item.projectId}:${item.festivalId}:${c.id}`));
                      return (
                        <div key={item.id} className="py-2.5 first:pt-0 last:pb-0 space-y-2.5">
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <p className="font-semibold text-slate-800 dark:text-slate-200">{item.projectTitle}</p>
                              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{item.festivalName} — {item.categories.map((c) => c.name).join(", ")}</p>
                            </div>
                            <span className="font-bold text-slate-800 dark:text-slate-200 shrink-0 ml-4">{fmt(itemSubtotal(item))}</span>
                          </div>
                          {duplicateCategories.length > 0 && (
                            <div className="p-3 rounded-lg border border-amber-400/30 bg-amber-500/5 space-y-1.5">
                              {duplicateCategories.map((cat) => (
                                <div key={cat.id} className="flex items-center justify-between gap-3">
                                  <p className="text-xs text-amber-700 dark:text-amber-400">
                                    <strong>{item.projectTitle}</strong> has already been submitted to <strong>{cat.name}</strong>.
                                  </p>
                                  <button
                                    type="button"
                                    onClick={() => removeDuplicateCategory(item, cat.id)}
                                    className="shrink-0 text-xs font-bold text-amber-700 dark:text-amber-400 hover:underline"
                                  >
                                    Remove
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}
                          {item.categories.filter((c) => c.asStudent).map((cat) => {
                            const key = studentKey(item, cat);
                            const attached = studentIds[key];
                            return (
                              <div key={`student-${cat.id}`} className="p-3 rounded-lg border border-violet-400/30 bg-violet-500/5 space-y-2">
                                <p className="text-xs font-bold text-violet-700 dark:text-violet-300">Student submission — {cat.name}</p>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                  Attach a clear picture of your institute ID card. It is sent to {item.festivalName}&apos;s organizer, who can reject the submission if it can&apos;t be verified.
                                </p>
                                <div className="flex items-center gap-3 flex-wrap">
                                  {attached && (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img src={attached.image} alt="Institute ID preview" className="h-14 w-20 object-cover rounded border border-slate-200 dark:border-slate-700" />
                                  )}
                                  <label className="inline-flex cursor-pointer items-center px-3 py-1.5 rounded-lg border border-violet-400/40 text-xs font-bold text-violet-700 dark:text-violet-300 hover:bg-violet-500/10">
                                    {attached ? "Replace ID image" : "Upload institute ID"}
                                    <input
                                      type="file"
                                      accept="image/png,image/jpeg,image/webp"
                                      className="hidden"
                                      onChange={(e) => {
                                        const file = e.target.files?.[0];
                                        if (file) attachStudentId(key, file);
                                        e.target.value = "";
                                      }}
                                    />
                                  </label>
                                  {attached && <span className="text-[11px] text-slate-500 truncate max-w-[200px]">{attached.filename}</span>}
                                </div>
                                {studentIdErrors[key] && <p className="text-[11px] font-semibold text-red-500">{studentIdErrors[key]}</p>}
                              </div>
                            );
                          })}
                          {coverLetterOpen ? (
                            <div>
                              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wide block mb-1.5">
                                Cover Letter <span className="font-normal normal-case text-slate-400">(optional)</span>
                              </label>
                              <textarea
                                value={item.coverLetter ?? ""}
                                onChange={(e) => updateItem(item.id, { coverLetter: e.target.value })}
                                placeholder={`Tell ${item.festivalName}'s programmers a little about ${item.projectTitle}…`}
                                rows={3}
                                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-sm text-slate-800 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all resize-none"
                              />
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => toggleCoverLetter(item.id)}
                              className="text-xs font-semibold text-primary dark:text-blue-400 hover:underline"
                            >
                              + Add Cover Letter
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Submission Protection */}
                  <div className="pt-4 border-t border-slate-100 dark:border-slate-800/80">
                    <div className={`p-4 rounded-lg border transition-all duration-300 ${protectionOn
                      ? "border-emerald-500/30 bg-emerald-500/5 dark:bg-emerald-500/10 shadow-sm"
                      : "border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50"
                      }`}>
                      <div className="flex items-center justify-between gap-3 mb-2.5">
                        <div className="flex items-center gap-2">
                          <IconShield />
                          <span className="text-sm font-bold text-slate-900 dark:text-white">Submission Protection</span>
                        </div>
                        <span className="text-sm font-extrabold text-slate-900 dark:text-white">{protectionFree ? "Free with your plan" : `+${fmt(protectionFee)}`}</span>
                      </div>
                      <div className="text-[11px] text-slate-650 dark:text-slate-400 space-y-2 leading-relaxed">
                        <p>Submit with confidence. With Submission Protection you will receive a 100% refund of entry fees if:</p>
                        <ul className="list-disc pl-4 space-y-1 text-slate-500 dark:text-slate-450">
                          <li>You withdraw your submission within 48 hours of ordering</li>
                          <li>The festival cancels the category or the event entirely</li>
                          <li>You&apos;re unable to complete your project due to unforeseen circumstances</li>
                        </ul>
                      </div>
                      <div className="mt-4 flex justify-end">
                        <button
                          type="button"
                          onClick={() => { if (!protectionFree) setProtection(!protection); }}
                          disabled={protectionFree}
                          className={`px-4 py-2 rounded-lg text-xs font-bold transition-all duration-200 flex items-center gap-1.5 ${protectionOn
                            ? "bg-emerald-500 text-white shadow-md shadow-emerald-500/20 hover:bg-emerald-600"
                            : "bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
                            }`}
                        >
                          {protectionFree ? (<><IconCheck /> Included with your plan</>) : protection ? (<><IconCheck /> Added Protection</>) : "Add Protection"}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Membership Upgrade */}
                  {checkoutUpgradeOptions.length > 0 && (
                    <div className="pt-4 border-t border-slate-100 dark:border-slate-800/80">
                      <div className="p-4 rounded-lg border border-amber-400/30 bg-amber-500/5 space-y-3">
                        <div className="flex items-center gap-2">
                          <IconSparkle />
                          <span className="text-sm font-bold text-slate-900 dark:text-white">
                            {membership === "Standard" ? "Upgrade & Save" : "Upgrade to Premium"}
                          </span>
                        </div>
                        {checkoutUpgradeOptions.map((opt) => {
                          const isApplied = requestedTier === opt.tier;
                          return (
                            <div key={opt.tier} className="flex items-center justify-between gap-3">
                              <div className="min-w-0">
                                <p className={`text-xs font-black uppercase tracking-wide ${opt.tier === "Premium" ? "text-purple-600 dark:text-purple-400" : "text-blue-600 dark:text-blue-400"}`}>
                                  {opt.tier}
                                </p>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                  <span className="line-through opacity-70">{fmt(opt.from)}</span>{" "}
                                  <span className="font-bold text-slate-700 dark:text-slate-300">{fmt(opt.to)}</span> on this order
                                  <span className="block text-emerald-600 dark:text-emerald-400 font-bold">Save {fmt(opt.from - opt.to)}</span>
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => (isApplied ? removeMembershipUpgrade() : applyMembershipUpgrade(opt.tier))}
                                className={`shrink-0 px-3.5 py-2 rounded-lg text-xs font-bold transition-all ${isApplied
                                  ? "bg-emerald-500 text-white hover:bg-emerald-600"
                                  : "bg-amber-500 text-white hover:bg-amber-600"
                                  }`}
                              >
                                {isApplied ? "Added ✓" : "Add to Cart"}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {needsUpgrade && (
                    <div className="flex items-center justify-between text-amber-600 dark:text-amber-400 text-xs font-semibold pt-2.5">
                      <span className="flex items-center gap-1.5"><IconSparkle /> {requestedTier} membership upgrade (bundled)</span>
                      <span>+{fmtUsd(upgradeFee)}</span>
                    </div>
                  )}
                  {invitationDiscount > 0 && (
                    <div className="flex items-center justify-between text-emerald-700 dark:text-emerald-400 text-xs font-semibold pt-2.5">
                      <span className="flex items-center gap-1.5"><IconSparkle /> {invitationDiscountLabel}</span>
                      <span>-{fmt(invitationDiscount)}</span>
                    </div>
                  )}
                  {couponDiscount > 0 && (
                    <div className="flex items-center justify-between text-emerald-700 dark:text-emerald-400 text-xs font-semibold pt-2.5">
                      <span className="flex items-center gap-1.5"><IconPercent /> Coupon discount</span>
                      <span>-{fmt(couponDiscount)}</span>
                    </div>
                  )}
                  {protectionOn && (
                    <div className="flex items-center justify-between text-slate-500 dark:text-slate-450 text-xs font-semibold pt-2">
                      <span className="flex items-center gap-1.5"><IconShield /> Submission Protection</span>
                      <span>{protectionFree ? "Free" : `+${fmt(protectionFee)}`}</span>
                    </div>
                  )}
                  <div className="flex items-center justify-between font-black text-base text-slate-900 dark:text-white border-t border-slate-100 dark:border-slate-800 pt-3 mt-1.5">
                    <span>Total</span>
                    <span className="text-primary dark:text-blue-400">{formatMoney(totalVisitor, curCtx.visitorCurrency)}</span>
                  </div>
                  {curCtx.converted && (
                    <p className="text-[10px] text-slate-400 pt-1">
                      Charged in {curCtx.visitorCurrency} — converted from {curCtx.festivalCurrency}, the festival&apos;s set currency.
                      {mixedCurrencies && " Your cart spans festivals with different currencies; the total is an estimate."}
                    </p>
                  )}
                </div>
              </div>

              {needsUpgrade && (
                <div className="flex items-center gap-2.5 p-3.5 rounded-lg border border-amber-400/30 bg-amber-500/5">
                  <IconSparkle />
                  <span className="text-xs font-semibold text-amber-700 dark:text-amber-400 flex-1">
                    This order includes a one-time upgrade to {requestedTier} membership ({fmtUsd(upgradeFee)}) — your account will reflect the new tier after payment.
                  </span>
                </div>
              )}

              {/* Coupon Code */}
              <div className="glass rounded-lg overflow-hidden">
                <div className="px-5 py-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
                  <h3 className="text-xs font-bold uppercase tracking-widest text-slate-500">Coupon Code</h3>
                </div>
                <div className="px-5 py-4 space-y-3">
                  {appliedCoupons.length > 0 ? (
                    <div className="flex items-center justify-between px-4 py-3 bg-emerald-500/10 border border-emerald-500/20 rounded-lg">
                      <div>
                        <p className="text-sm font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                          <IconCheck /> {appliedCoupons[0].code}
                        </p>
                        <p className="text-xs text-emerald-600/80 dark:text-emerald-400/80 mt-0.5">
                          Applied to {appliedCoupons.length} festival{appliedCoupons.length !== 1 ? "s" : ""} in your cart — saving {fmt(discount)}
                        </p>
                      </div>
                      <button onClick={handleRemoveCoupon} className="text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 underline ml-4 shrink-0">
                        Remove
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          placeholder="Enter coupon code"
                          value={couponInput}
                          onChange={(e) => { setCouponInput(e.target.value.toUpperCase()); setCouponError(""); }}
                          onKeyDown={(e) => e.key === "Enter" && handleApplyCoupon()}
                          className="flex-1 px-4 py-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-600 text-sm font-mono uppercase tracking-widest focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all"
                        />
                        <button
                          onClick={handleApplyCoupon}
                          disabled={applyingCoupon}
                          className="px-5 py-2.5 rounded-lg text-sm font-bold btn-red text-white shrink-0 disabled:opacity-60"
                        >
                          {applyingCoupon ? "Checking…" : "Enter"}
                        </button>
                      </div>
                      {couponError && <p className="text-xs text-red-500">{couponError}</p>}
                    </>
                  )}
                </div>
              </div>

              {/* Payment Method — skipped entirely for a $0 order (e.g. every
                  category forced to free pricing on the organizer's plan):
                  no gateway can process a zero-amount charge, so there's
                  nothing to select a method for. */}
              {total > 0 && (
                <div className="glass rounded-lg overflow-hidden">
                  <div className="px-5 py-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
                    <h3 className="text-xs font-bold uppercase tracking-widest text-slate-500">Payment Method</h3>
                  </div>
                  <div className="p-4 space-y-3">
                    {([
                      { id: "razorpay" as const, name: "Razorpay", tagline: "UPI, Cards, Net Banking, Wallets, EMI" },
                      { id: "paypal" as const, name: "PayPal", tagline: "PayPal balance, Credit & Debit Cards, Bank Transfer" },
                    ]).map((gw) => {
                      const isSelected = selectedGateway === gw.id;
                      return (
                        <button
                          key={gw.id}
                          onClick={() => setSelectedGateway(gw.id)}
                          className={`w-full text-left rounded-lg border transition-all duration-200 p-4 flex items-center gap-4 ${isSelected
                            ? "border-primary dark:border-blue-500 bg-primary/5 dark:bg-blue-500/10"
                            : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50"
                            }`}
                        >
                          <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center shrink-0 transition-all ${isSelected ? "border-primary bg-primary" : "border-slate-300 dark:border-slate-600"}`}>
                            {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
                          </div>
                          <div className="flex-1 min-w-0">
                            <span className="text-sm font-bold text-slate-800 dark:text-slate-200">{gw.name}</span>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{gw.tagline}</p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  <div className="px-5 pb-4 flex items-center gap-1.5 text-xs text-slate-400 dark:text-slate-600">
                    <IconLock />
                    <span>256-bit SSL encrypted. You will be securely redirected to complete payment.</span>
                  </div>
                </div>
              )}

              {duplicateFailed && (
                <div role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-900 dark:bg-red-950 dark:text-red-100">
                  Could not check previous submissions. Check your sign-in and try again before paying.{" "}
                  <button type="button" className="font-bold underline" onClick={retryDuplicateCheck}>Retry</button>
                </div>
              )}
              {duplicateKeys.size > 0 && (
                <div className="p-3 bg-amber-500/10 border border-amber-400/30 text-amber-700 dark:text-amber-400 rounded-lg text-xs font-medium">
                  Remove the already-submitted {duplicateKeys.size === 1 ? "category" : "categories"} flagged above before paying.
                </div>
              )}

              {purchaseError && (
                <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 rounded-lg text-xs font-medium">{purchaseError}</div>
              )}

              {missingStudentId && (
                <div className="p-3 bg-violet-500/10 border border-violet-400/30 text-violet-700 dark:text-violet-300 rounded-lg text-xs font-medium">
                  Attach your institute ID card for each student submission above to continue.
                </div>
              )}

              <div className="flex items-center justify-between gap-4 pt-2">
                <button
                  onClick={() => router.push("/cart")}
                  disabled={processing}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg text-sm font-semibold text-slate-600 dark:text-slate-400 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 transition-all duration-200 disabled:opacity-50"
                >
                  <IconArrowLeft /> Back to Cart
                </button>
                {total <= 0 ? (
                  <button
                    onClick={() => submitSubmissions()}
                    disabled={processing || checkingDuplicates || duplicateKeys.size > 0 || missingStudentId}
                    className="w-56 max-w-full btn-red text-sm font-bold py-3 rounded-lg disabled:opacity-60"
                  >
                    {processing ? "Submitting…" : "Complete Free Submission"}
                  </button>
                ) : selectedGateway === "razorpay" ? (
                  <div className="w-56 max-w-full">
                    <RazorpayPayButton
                      amountLabel={formatMoney(totalVisitor, curCtx.visitorCurrency)}
                      description="BoxOfficeZone festival submission"
                      createOrder={createRazorpaySubmissionOrder}
                      onApprove={handleRazorpayApprove}
                      onError={(msg) => msg && setPurchaseError(msg)}
                      disabled={processing || checkingDuplicates || duplicateKeys.size > 0 || missingStudentId}
                    />
                  </div>
                ) : (
                  <div className="w-56 max-w-full">
                    <PayPalPayButton
                      createOrder={createPayPalSubmissionOrder}
                      onApprove={handlePayPalApprove}
                      onError={(msg) => msg && setPurchaseError(msg)}
                      disabled={processing || checkingDuplicates || duplicateKeys.size > 0 || missingStudentId}
                    />
                  </div>
                )}
              </div>

              {total > 0 && (
                <ExtraGatewayButtons
                  flow="submission"
                  amountLabel={formatMoney(totalVisitor, curCtx.visitorCurrency)}
                  returnPath="/creator-dashboard?section=submissions"
                  disabled={processing || checkingDuplicates || duplicateKeys.size > 0 || missingStudentId}
                  onError={(msg) => setPurchaseError(msg)}
                  payload={{
                    items: buildCartRequestItems(),
                    currency: curCtx.visitorCurrency,
                    ...(needsUpgrade ? { membershipUpgrade: { tier: requestedTier as "Pro" | "Premium" } } : {}),
                    protection,
                  }}
                />
              )}
            </div>
          )}

          {step === "receipt" && (
            <div className="py-10 text-center space-y-6 animate-[fadeSlide_0.4s_ease_forwards]">
              <div className="w-20 h-20 rounded-full bg-emerald-500/10 flex items-center justify-center mx-auto">
                <svg className="w-10 h-10 text-emerald-500" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </div>
              <div>
                <h2 className="font-serif text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mb-2">Submission{purchasedItems.length !== 1 ? "s" : ""} Confirmed</h2>
                <p className="text-slate-500 dark:text-slate-400 text-sm">
                  Reference <span className="font-mono font-bold text-slate-700 dark:text-slate-300">{bookingRef}</span>
                </p>
              </div>

              <div className="glass rounded-lg overflow-hidden max-w-lg mx-auto text-left">
                <div className="px-5 py-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
                  <h3 className="text-xs font-bold uppercase tracking-widest text-slate-500">What you submitted</h3>
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-800/80 px-5">
                  {purchasedItems.map((item) => (
                    <div key={item.id} className="py-3">
                      <p className="text-sm font-bold text-slate-800 dark:text-slate-200">{item.projectTitle}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{item.festivalName} — {item.categories.map((c) => c.name).join(", ")}</p>
                    </div>
                  ))}
                </div>
                {purchasedProtection && (
                  <div className="px-5 py-3 flex items-center gap-2 text-xs font-semibold text-emerald-600 dark:text-emerald-400 border-t border-slate-100 dark:border-slate-800/80">
                    <IconShield /> Submission Protection included
                  </div>
                )}
                {purchasedUpgrade && (
                  <div className="px-5 py-3 flex items-center gap-2 text-xs font-semibold text-amber-600 dark:text-amber-400 border-t border-slate-100 dark:border-slate-800/80">
                    <IconSparkle /> Upgraded to {purchasedUpgrade.tier} membership
                  </div>
                )}
              </div>

              <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
                <a href="/creator-dashboard?section=submissions" className="px-6 py-3 rounded-lg text-sm font-bold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-all">
                  View My Submissions
                </a>
                <Link prefetch={false} href="/festivals" className="px-6 py-3 rounded-lg text-sm font-bold text-white btn-red shadow-md transition-all">
                  Browse More Festivals
                </Link>
              </div>
            </div>
          )}
        </main>
      </div>
      <Footer />
    </div>
  );
}
