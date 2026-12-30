import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import fs from "fs";
import path from "path";
import { pdfMoney, renderExecutiveInvoicePdf } from "@/lib/pdf-invoice-theme";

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

export function buildMembershipInvoicePdf(params: {
  invoiceNumber: string;
  role: "Creator" | "Organizer";
  planName: string;
  billing: "monthly" | "annual";
  paymentMethod: string;
  buyerName: string;
  buyerEmail: string;
  purchaseDateLabel: string;
  expiresDateLabel: string;
  subtotal: number;
  discount?: { code: string; amount: number };
  amountPaid: number;
  paidToday: boolean;
}): Buffer {
  const {
    invoiceNumber, role, planName, billing, paymentMethod, buyerName, buyerEmail,
    purchaseDateLabel, expiresDateLabel, subtotal, discount, amountPaid, paidToday,
  } = params;

  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const money = (n: number) => pdfMoney("$", n);

  const summaryLines = [
    { label: "Subtotal", value: money(subtotal), tone: "default" as const },
    ...(discount
      ? [{ label: `Coupon (${discount.code})`, value: `-${money(discount.amount)}`, tone: "discount" as const }]
      : []),
  ];

  renderExecutiveInvoicePdf(doc, autoTable, {
    logoData: getLogoDataUrl(),
    documentLabel: "Membership Invoice",
    issuedDate: purchaseDateLabel,
    heroTitle: `${planName} — ${role} Membership`,
    heroSubtitle: `${billing === "annual" ? "Billed annually" : "Billed monthly"} · Renews / expires ${expiresDateLabel}`,
    statusLabel: paidToday ? "PAID" : "PAY LATER",
    meta: [
      { label: "Invoice Number", value: invoiceNumber },
      { label: "Billing Cycle", value: billing === "annual" ? "Annual" : "Monthly" },
      { label: "Valid Until", value: expiresDateLabel },
      { label: "Payment Method", value: paymentMethod },
    ],
    parties: [
      {
        heading: "Billed To",
        name: buyerName,
        lines: [buyerEmail, `Account Role: ${role}`],
      },
      {
        heading: "Issued By",
        name: "BoxOfficeZone",
        lines: ["Membership & Subscription Billing", "support@boxofficezone.com"],
      },
    ],
    itemsTable: {
      sectionTitle: "Subscription Plan Details",
      head: ["#", "Plan Description", "Cycle", "Method", "Amount"],
      body: [[
        "1",
        `${planName} ${role} Plan\nActive through ${expiresDateLabel}`,
        billing === "annual" ? "Annual" : "Monthly",
        paymentMethod,
        money(subtotal),
      ]],
      align: ["center", "left", "center", "center", "right"],
      columnWidths: { 0: 30, 2: 72, 3: 94, 4: 94 },
    },
    summaryLines,
    totalLabel: paidToday ? "Total Paid" : "Total Due",
    totalValue: money(amountPaid),
    notesTitle: "Membership Billing Notes",
    notesBody: [
      paidToday
        ? "Payment has been completed. Your plan benefits are active immediately."
        : "Pay Later selected — balance will be reconciled as agreed in your account billing terms.",
      "Manage renewals or download past invoices anytime inside your dashboard.",
    ],
    footerNote: "BoxOfficeZone · Official Membership Invoice · support@boxofficezone.com",
  });

  return Buffer.from(doc.output("arraybuffer"));
}
