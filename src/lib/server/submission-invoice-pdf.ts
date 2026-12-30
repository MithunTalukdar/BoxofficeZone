import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import fs from "fs";
import path from "path";
import { pdfMoney, pdfSafeSymbol, renderExecutiveInvoicePdf } from "@/lib/pdf-invoice-theme";

let cachedLogoDataUrl: string | null | undefined;

function getLogoDataUrl(): string | null {
  if (cachedLogoDataUrl !== undefined) return cachedLogoDataUrl;
  try {
    const buf = fs.readFileSync(path.join(process.cwd(), "public", "Boxofficezoneicon.png"));
    cachedLogoDataUrl = `data:image/png;base64,${buf.toString("base64")}`;
  } catch {
    cachedLogoDataUrl = null;
  }
  return cachedLogoDataUrl;
}

export interface SubmissionInvoiceLine {
  categoryName: string;
  tier?: string;
  note?: string | null;
  amount: number;
}

export function buildSubmissionInvoicePdf(params: {
  invoiceNumber: string;
  submissionRef: string;
  projectTitle: string;
  festivalName: string;
  festivalLocation?: string | null;
  organizerName?: string | null;
  categoryName: string;
  tier: string;
  buyerName: string;
  buyerEmail: string;
  submittedDateLabel: string;
  subtotal: number;
  discounts?: { label: string; amount: number }[];
  amountPaid: number;
  currencySymbol?: string;
  currencyCode?: string | null;
  paymentReference?: string | null;
  lineItems?: SubmissionInvoiceLine[];
}): Buffer {
  const {
    invoiceNumber,
    submissionRef,
    projectTitle,
    festivalName,
    festivalLocation,
    organizerName,
    categoryName,
    tier,
    buyerName,
    buyerEmail,
    submittedDateLabel,
    subtotal,
    discounts,
    amountPaid,
    currencySymbol = "$",
    currencyCode,
    paymentReference,
    lineItems,
  } = params;

  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const money = (n: number) => pdfMoney(currencySymbol, n);
  const currencyLabel = (currencyCode ?? pdfSafeSymbol(currencySymbol).trim()) || "USD";

  const rows = (lineItems && lineItems.length > 0
    ? lineItems
    : [{ categoryName, tier, note: null, amount: subtotal }]
  ).map((item, idx) => [
    String(idx + 1),
    item.note ? `${item.categoryName}\n${item.note}` : item.categoryName,
    item.tier || tier || "Standard",
    money(item.amount),
  ]);

  const summaryLines = [
    { label: "Subtotal", value: money(subtotal), tone: "default" as const },
    ...(discounts ?? []).map((d) => ({
      label: d.label,
      value: `-${money(d.amount)}`,
      tone: "discount" as const,
    })),
  ];

  renderExecutiveInvoicePdf(doc, autoTable, {
    logoData: getLogoDataUrl(),
    documentLabel: "Submission Invoice",
    issuedDate: submittedDateLabel,
    heroTitle: projectTitle,
    heroSubtitle: `Submitted to ${festivalName}${festivalLocation ? ` · ${festivalLocation}` : ""} — ${categoryName} (${tier})`,
    statusLabel: amountPaid <= 0 && subtotal <= 0 ? "CONFIRMED" : "PAID",
    meta: [
      { label: "Invoice Number", value: invoiceNumber },
      { label: "Submission ID", value: submissionRef },
      { label: "Issued Date", value: submittedDateLabel },
      { label: "Currency / Ref", value: paymentReference ? `${currencyLabel} · ${paymentReference.slice(0, 12)}` : currencyLabel },
    ],
    parties: [
      {
        heading: "Billed To",
        name: buyerName,
        lines: [
          buyerEmail,
          `Submission ID: ${submissionRef}`,
        ],
      },
      {
        heading: "Festival & Platform",
        name: festivalName,
        lines: [
          organizerName ? `Organizer: ${organizerName}` : null,
          festivalLocation || null,
          "Processed via BoxOfficeZone",
        ],
      },
    ],
    itemsTable: {
      sectionTitle: "Submission Fee Breakdown",
      head: ["#", "Category / Description", "Tier", "Amount"],
      body: rows,
      align: ["center", "left", "center", "right"],
      columnWidths: { 0: 34, 2: 96, 3: 108 },
    },
    summaryLines,
    totalLabel: "Total Paid",
    totalValue: money(amountPaid),
    notesTitle: "Billing & Verification Notes",
    notesBody: [
      "Keep this official invoice for your festival submission records and accounting.",
      `Submission tracking reference: ${submissionRef}.`,
      "Questions? Contact support@boxofficezone.com.",
      "Digitally generated invoice — no physical signature required.",
    ],
    footerNote: "BoxOfficeZone · Official Submission Invoice · support@boxofficezone.com",
  });

  return Buffer.from(doc.output("arraybuffer"));
}
