// Client-safe shared payout method definitions, labels, validation, and
// PCI-DSS-compliant masking helpers. Zero server/DB imports.
import { z } from "zod";

export const PAYOUT_METHOD_KEYS = ["bank", "paypal", "upi", "stripe", "cashfree", "card"] as const;
export type PayoutMethodKey = (typeof PAYOUT_METHOD_KEYS)[number];

export const PAYOUT_METHOD_OPTIONS: ReadonlyArray<{ key: PayoutMethodKey; label: string; badge?: string }> = [
  { key: "bank", label: "Bank Account" },
  { key: "paypal", label: "PayPal" },
  { key: "upi", label: "UPI" },
  { key: "stripe", label: "Stripe", badge: "Global" },
  { key: "cashfree", label: "Cashfree", badge: "India" },
  { key: "card", label: "Credit / Debit Card", badge: "Push-to-Card" },
];

export function formatPayoutMethodLabel(method: string | null | undefined): string {
  switch (method) {
    case "bank":
    case "bank_transfer":
      return "Bank Account";
    case "paypal":
      return "PayPal";
    case "upi":
      return "UPI";
    case "razorpay":
      return "Razorpay";
    case "stripe":
      return "Stripe";
    case "cashfree":
      return "Cashfree";
    case "card":
      return "Credit / Debit Card";
    default:
      return "Not set";
  }
}

export interface PayoutMethodExtras {
  stripeAccountId?: string | null;
  stripeEmail?: string | null;
  stripeCountry?: string | null;
  cashfreeBeneficiaryId?: string | null;
  cashfreeAccountHolder?: string | null;
  cashfreeBankAccount?: string | null;
  cashfreeIfsc?: string | null;
  cashfreeUpi?: string | null;
  cashfreeEmail?: string | null;
  cardAccountHolder?: string | null;
  cardNetwork?: string | null;
  cardLast4?: string | null;
  cardIssuingBank?: string | null;
  cardBillingEmail?: string | null;
  cardTokenRef?: string | null;
}

const CARD_NUMBER_LIKE = /\b(?:\d[ -]?){13,19}\b/;

export function containsRawCardNumber(value: string | null | undefined): boolean {
  if (!value) return false;
  return CARD_NUMBER_LIKE.test(value);
}

export const payoutExtrasFieldsSchema = {
  stripeAccountId: z.string().trim().max(120).optional(),
  stripeEmail: z.string().trim().email().max(180).optional().or(z.literal("")),
  stripeCountry: z.string().trim().max(8).optional(),
  cashfreeBeneficiaryId: z.string().trim().max(100).optional(),
  cashfreeAccountHolder: z.string().trim().max(120).optional(),
  cashfreeBankAccount: z.string().trim().max(40).optional(),
  cashfreeIfsc: z.string().trim().max(24).optional(),
  cashfreeUpi: z.string().trim().max(120).optional(),
  cashfreeEmail: z.string().trim().email().max(180).optional().or(z.literal("")),
  cardAccountHolder: z.string().trim().max(120).optional(),
  cardNetwork: z.enum(["Visa", "Mastercard", "RuPay", "Amex", "Discover", "Other"]).optional(),
  cardLast4: z.string().trim().regex(/^\d{4}$/, "Enter only the last 4 digits of the card.").optional().or(z.literal("")),
  cardIssuingBank: z.string().trim().max(120).optional(),
  cardBillingEmail: z.string().trim().email().max(180).optional().or(z.literal("")),
  cardTokenRef: z.string().trim().max(140).optional(),
};

export function validateExtraPayoutMethod(
  data: {
    method: PayoutMethodKey;
    stripeAccountId?: string;
    stripeEmail?: string;
    cashfreeBeneficiaryId?: string;
    cashfreeAccountHolder?: string;
    cashfreeBankAccount?: string;
    cashfreeUpi?: string;
    cashfreeEmail?: string;
    cardAccountHolder?: string;
    cardNetwork?: string;
    cardLast4?: string;
    cardIssuingBank?: string;
    cardBillingEmail?: string;
    cardTokenRef?: string;
  },
  ctx: z.RefinementCtx,
): void {
  if (data.method === "stripe" && !data.stripeAccountId && !data.stripeEmail) {
    ctx.addIssue({
      code: "custom",
      message: "Enter your Stripe Connect Account ID (acct_…) or Stripe email.",
      path: ["stripeAccountId"],
    });
  }
  if (data.method === "stripe" && data.stripeAccountId && !/^acct_[a-zA-Z0-9]+$/.test(data.stripeAccountId)) {
    ctx.addIssue({
      code: "custom",
      message: "Stripe Account ID should start with acct_.",
      path: ["stripeAccountId"],
    });
  }
  if (
    data.method === "cashfree" &&
    !data.cashfreeBeneficiaryId &&
    !data.cashfreeUpi &&
    !(data.cashfreeAccountHolder && data.cashfreeBankAccount) &&
    !data.cashfreeEmail
  ) {
    ctx.addIssue({
      code: "custom",
      message: "Enter your Cashfree Beneficiary ID, UPI ID, email, or Bank account details.",
      path: ["cashfreeBeneficiaryId"],
    });
  }
  if (data.method === "card") {
    if (!data.cardAccountHolder || !data.cardLast4) {
      ctx.addIssue({
        code: "custom",
        message: "Cardholder name and the last 4 digits are required (never enter the full card number).",
        path: ["cardLast4"],
      });
    }
    if (
      containsRawCardNumber(data.cardAccountHolder) ||
      containsRawCardNumber(data.cardIssuingBank) ||
      containsRawCardNumber(data.cardTokenRef) ||
      containsRawCardNumber(data.cardLast4)
    ) {
      ctx.addIssue({
        code: "custom",
        message: "For PCI security, never enter a full card number or CVV. Only the last 4 digits are allowed.",
        path: ["cardLast4"],
      });
    }
  }
}

export function cleanExtraFieldsForMethod(
  method: PayoutMethodKey,
  b: Partial<PayoutMethodExtras>,
): PayoutMethodExtras {
  if (method === "stripe") {
    return {
      stripeAccountId: b.stripeAccountId?.trim() || null,
      stripeEmail: b.stripeEmail?.trim() || null,
      stripeCountry: b.stripeCountry?.trim().toUpperCase() || null,
    };
  }
  if (method === "cashfree") {
    return {
      cashfreeBeneficiaryId: b.cashfreeBeneficiaryId?.trim() || null,
      cashfreeAccountHolder: b.cashfreeAccountHolder?.trim() || null,
      cashfreeBankAccount: b.cashfreeBankAccount?.trim() || null,
      cashfreeIfsc: b.cashfreeIfsc?.trim().toUpperCase() || null,
      cashfreeUpi: b.cashfreeUpi?.trim() || null,
      cashfreeEmail: b.cashfreeEmail?.trim() || null,
    };
  }
  if (method === "card") {
    return {
      cardAccountHolder: b.cardAccountHolder?.trim() || null,
      cardNetwork: b.cardNetwork?.trim() || "Visa",
      cardLast4: b.cardLast4?.trim() || null,
      cardIssuingBank: b.cardIssuingBank?.trim() || null,
      cardBillingEmail: b.cardBillingEmail?.trim() || null,
      cardTokenRef: b.cardTokenRef?.trim() || null,
    };
  }
  return {};
}

export function mergePayoutSettingsWithExtras<T extends Record<string, unknown>>(
  base: T,
  extras: PayoutMethodExtras,
): T & PayoutMethodExtras {
  return {
    ...base,
    stripeAccountId: extras.stripeAccountId ?? null,
    stripeEmail: extras.stripeEmail ?? null,
    stripeCountry: extras.stripeCountry ?? null,
    cashfreeBeneficiaryId: extras.cashfreeBeneficiaryId ?? null,
    cashfreeAccountHolder: extras.cashfreeAccountHolder ?? null,
    cashfreeBankAccount: extras.cashfreeBankAccount ?? null,
    cashfreeIfsc: extras.cashfreeIfsc ?? null,
    cashfreeUpi: extras.cashfreeUpi ?? null,
    cashfreeEmail: extras.cashfreeEmail ?? null,
    cardAccountHolder: extras.cardAccountHolder ?? null,
    cardNetwork: extras.cardNetwork ?? null,
    cardLast4: extras.cardLast4 ?? null,
    cardIssuingBank: extras.cardIssuingBank ?? null,
    cardBillingEmail: extras.cardBillingEmail ?? null,
    cardTokenRef: extras.cardTokenRef ?? null,
  };
}

export function formatMaskedPayoutDestination(s: {
  method?: string | null;
  paypalEmail?: string | null;
  upiId?: string | null;
  bankAccountNumber?: string | null;
  stripeAccountId?: string | null;
  stripeEmail?: string | null;
  cashfreeBeneficiaryId?: string | null;
  cashfreeUpi?: string | null;
  cashfreeBankAccount?: string | null;
  cashfreeEmail?: string | null;
  cardNetwork?: string | null;
  cardLast4?: string | null;
}): string {
  if (s.method === "paypal") return s.paypalEmail || "—";
  if (s.method === "upi") return s.upiId || "—";
  if (s.method === "bank") {
    const num = s.bankAccountNumber ?? "";
    return num.length > 4 ? `•••• ${num.slice(-4)}` : num || "—";
  }
  if (s.method === "stripe") return s.stripeAccountId || s.stripeEmail || "—";
  if (s.method === "cashfree") {
    if (s.cashfreeBeneficiaryId) return s.cashfreeBeneficiaryId;
    if (s.cashfreeUpi) return s.cashfreeUpi;
    if (s.cashfreeBankAccount) {
      return s.cashfreeBankAccount.length > 4 ? `•••• ${s.cashfreeBankAccount.slice(-4)}` : s.cashfreeBankAccount;
    }
    return s.cashfreeEmail || "—";
  }
  if (s.method === "card") {
    return s.cardLast4 ? `${s.cardNetwork || "Card"} •••• ${s.cardLast4}` : "—";
  }
  return "Not set";
}
