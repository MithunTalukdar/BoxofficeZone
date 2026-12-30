import { z } from "zod";

export const gstSettingsSchema = z.object({
  enabled: z.boolean().default(false),
  companyLegalName: z.string().trim().min(2).max(160).default("BoxOfficeZone"),
  gstin: z.string().trim().max(40).default(""),
  companyAddress: z.string().trim().max(400).default("Kolkata, West Bengal, India"),
  companyState: z.string().trim().max(80).default("West Bengal"),
  companyCountry: z.string().trim().max(80).default("India"),
  defaultSacHsn: z.string().trim().max(20).default("998314"),
  defaultTaxPct: z.number().finite().min(0).max(50).default(18),
  internationalTaxPct: z.number().finite().min(0).max(50).default(0),
  taxLabel: z.string().trim().min(2).max(20).default("GST"),
});

export type GstSettings = z.infer<typeof gstSettingsSchema>;

export const DEFAULT_GST_SETTINGS: GstSettings = gstSettingsSchema.parse({});

export type GstTaxBreakdown = {
  baseAmount: number;
  taxLabel: string;
  taxPct: number;
  cgstPct: number;
  sgstPct: number;
  igstPct: number;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  taxTotal: number;
  grandTotal: number;
};

const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

export function calculateGstBreakdown(input: {
  grossPaidAmount: number;
  buyerCountry: string;
  buyerState?: string;
  settings: GstSettings;
}): GstTaxBreakdown {
  const gross = Math.max(0, round2(input.grossPaidAmount));
  const sameCountry =
    input.buyerCountry.trim().toLowerCase() === input.settings.companyCountry.trim().toLowerCase();
  const rate = input.settings.enabled
    ? sameCountry
      ? input.settings.defaultTaxPct
      : input.settings.internationalTaxPct
    : 0;

  if (rate <= 0 || gross <= 0) {
    return {
      baseAmount: gross,
      taxLabel: input.settings.taxLabel,
      taxPct: 0,
      cgstPct: 0,
      sgstPct: 0,
      igstPct: 0,
      cgstAmount: 0,
      sgstAmount: 0,
      igstAmount: 0,
      taxTotal: 0,
      grandTotal: gross,
    };
  }

  // Inclusive extraction from an already-paid receipt so buyer invoice totals always reconcile.
  const baseAmount = round2(gross / (1 + rate / 100));
  const taxTotal = round2(gross - baseAmount);
  const intraState =
    sameCountry &&
    (input.buyerState ?? "").trim().toLowerCase() === input.settings.companyState.trim().toLowerCase();

  if (intraState) {
    const halfPct = round2(rate / 2);
    const cgstAmount = round2(taxTotal / 2);
    const sgstAmount = round2(taxTotal - cgstAmount);
    return {
      baseAmount,
      taxLabel: input.settings.taxLabel,
      taxPct: rate,
      cgstPct: halfPct,
      sgstPct: halfPct,
      igstPct: 0,
      cgstAmount,
      sgstAmount,
      igstAmount: 0,
      taxTotal,
      grandTotal: gross,
    };
  }

  return {
    baseAmount,
    taxLabel: sameCountry ? "IGST" : input.settings.taxLabel,
    taxPct: rate,
    cgstPct: 0,
    sgstPct: 0,
    igstPct: rate,
    cgstAmount: 0,
    sgstAmount: 0,
    igstAmount: taxTotal,
    taxTotal,
    grandTotal: gross,
  };
}

export const gstInvoiceRequestInputSchema = z.object({
  transactionRef: z.string().trim().min(3).max(80),
  sourceType: z.enum(["submission", "ticket", "workshop", "membership", "marketing", "design"]).default("submission"),
  amount: z.number().finite().positive().max(10_000_000),
  currency: z.string().trim().length(3).default("USD"),
  buyerLegalName: z.string().trim().min(2).max(160),
  buyerTaxId: z.string().trim().max(40).optional().default(""),
  billingAddress: z.string().trim().min(5).max(400),
  billingState: z.string().trim().max(80).optional().default(""),
  billingCountry: z.string().trim().min(2).max(80).default("India"),
});

export type GstInvoiceRequestRecord = {
  id: string;
  invoiceNumber: string;
  userId: string;
  userEmail: string;
  transactionRef: string;
  sourceType: "submission" | "ticket" | "workshop" | "membership" | "marketing" | "design";
  currency: string;
  buyerLegalName: string;
  buyerTaxId: string;
  billingAddress: string;
  billingState: string;
  billingCountry: string;
  breakdown: GstTaxBreakdown;
  sellerLegalName: string;
  sellerGstin: string;
  sellerAddress: string;
  sacHsn: string;
  status: "requested" | "issued" | "rejected";
  adminNote: string;
  requestedAt: string;
  reviewedAt: string | null;
};
