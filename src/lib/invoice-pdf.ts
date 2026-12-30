"use client";

import { loadBrandLogo } from "@/lib/pdf-brand";
import { pdfMoney, renderExecutiveInvoicePdf } from "@/lib/pdf-invoice-theme";

export type InvoiceLineItem = { label: string; amount: number; note?: string };

export type InvoiceParty = { name: string; email?: string; phone?: string; address?: string };

export type InvoiceData = {
  invoiceNumber: string;
  issuedDate: string;
  billedTo: InvoiceParty;
  billedFrom: InvoiceParty;
  projectTitle: string;
  lineItems: InvoiceLineItem[];
  discount?: { label: string; amount: number };
  total: number;
  currencySymbol?: string;
  notes?: string;
  /** Header caption, e.g. "PAYMENT INVOICE". Defaults to "SUBMISSION INVOICE". */
  documentLabel?: string;
  /** Sub-line under the title block. Defaults to "Submitted to {billedFrom.name}". */
  blockSubtitle?: string;
  /** Status pill in the reference block. Defaults to "PAID". */
  statusLabel?: string;
  /** Label beside the grand total. Defaults to "Total Paid". */
  totalLabel?: string;
};

export async function downloadInvoicePdf(data: InvoiceData) {
  const [{ jsPDF }, { default: autoTable }, logo] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
    loadBrandLogo(),
  ]);
  const symbol = data.currencySymbol ?? "$";
  const money = (amount: number) => pdfMoney(symbol, amount);
  const doc = new jsPDF({ unit: "pt", format: "a4" });

  const items = data.lineItems.length > 0
    ? data.lineItems
    : [{ label: "Service / Transaction Fee", amount: data.total }];

  const subtotal = items.reduce((s, item) => s + item.amount, 0);
  const rows = items.map((item, idx) => [
    String(idx + 1),
    item.note ? `${item.label}\n${item.note}` : item.label,
    money(item.amount),
  ]);

  const summaryLines = [
    { label: "Subtotal", value: money(subtotal), tone: "default" as const },
    ...(data.discount
      ? [{ label: data.discount.label, value: `-${money(data.discount.amount)}`, tone: "discount" as const }]
      : []),
  ];

  renderExecutiveInvoicePdf(doc, autoTable, {
    logoData: logo,
    documentLabel: data.documentLabel ?? "Submission Invoice",
    issuedDate: data.issuedDate,
    heroTitle: data.projectTitle,
    heroSubtitle: data.blockSubtitle ?? `Issued by ${data.billedFrom.name}`,
    statusLabel: data.statusLabel ?? "PAID",
    meta: [
      { label: "Invoice Number", value: String(data.invoiceNumber) },
      { label: "Issued Date", value: data.issuedDate },
      { label: "Line Items", value: String(items.length) },
      { label: "Status", value: (data.statusLabel ?? "PAID").toUpperCase() },
    ],
    parties: [
      {
        heading: "Billed To",
        name: data.billedTo.name,
        lines: [data.billedTo.email, data.billedTo.phone, data.billedTo.address],
      },
      {
        heading: "Billed From",
        name: data.billedFrom.name,
        lines: [data.billedFrom.email, data.billedFrom.phone, data.billedFrom.address],
      },
    ],
    itemsTable: {
      sectionTitle: "Itemized Fee Breakdown",
      head: ["#", "Description", "Amount"],
      body: rows,
      align: ["center", "left", "right"],
      columnWidths: { 0: 34, 2: 112 },
    },
    summaryLines,
    totalLabel: data.totalLabel ?? "Total Paid",
    totalValue: money(data.total),
    notesBody: data.notes
      ? [data.notes, "Digitally generated invoice — no physical signature required."]
      : undefined,
    footerNote: "BoxOfficeZone · Official Digitally Generated Invoice · support@boxofficezone.com",
  });

  doc.save(`invoice-${data.invoiceNumber}.pdf`);
}
