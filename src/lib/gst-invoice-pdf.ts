"use client";

import { loadBrandLogo } from "@/lib/pdf-brand";
import { pdfMoney, renderExecutiveInvoicePdf } from "@/lib/pdf-invoice-theme";
import { getCurrencySymbol } from "@/lib/currency";
import type { GstInvoiceRequestRecord } from "@/lib/gst";

export async function downloadGstTaxInvoicePdf(rec: GstInvoiceRequestRecord) {
  const [{ jsPDF }, { default: autoTable }, logo] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
    loadBrandLogo(),
  ]);

  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const sym = getCurrencySymbol(rec.currency);
  const money = (v: number) => pdfMoney(sym, v);
  const b = rec.breakdown;

  const summaryLines: Array<{ label: string; value: string; tone?: "default" | "discount" | "muted" }> = [
    { label: "Taxable Value", value: money(b.baseAmount), tone: "default" },
  ];
  if (b.cgstAmount > 0 || b.sgstAmount > 0) {
    summaryLines.push({ label: `CGST (${b.cgstPct}%)`, value: money(b.cgstAmount), tone: "muted" });
    summaryLines.push({ label: `SGST (${b.sgstPct}%)`, value: money(b.sgstAmount), tone: "muted" });
  } else if (b.igstAmount > 0) {
    summaryLines.push({ label: `${b.taxLabel} (${b.igstPct}%)`, value: money(b.igstAmount), tone: "muted" });
  } else {
    summaryLines.push({ label: `${b.taxLabel} (0%)`, value: money(0), tone: "muted" });
  }

  renderExecutiveInvoicePdf(doc, autoTable, {
    logoData: logo,
    documentLabel: `${b.taxLabel} Tax Invoice`,
    issuedDate: (rec.reviewedAt ?? rec.requestedAt).slice(0, 10),
    heroTitle: `Tax Invoice — ${rec.transactionRef}`,
    heroSubtitle: `${rec.sourceType.toUpperCase()} · SAC/HSN: ${rec.sacHsn}`,
    statusLabel: rec.status === "issued" ? "ISSUED" : rec.status.toUpperCase(),
    meta: [
      { label: "Invoice No.", value: rec.invoiceNumber },
      { label: "Order Ref", value: rec.transactionRef },
      { label: "SAC / HSN", value: rec.sacHsn },
      { label: "Status", value: rec.status.toUpperCase() },
    ],
    parties: [
      {
        heading: "Billed To (Buyer)",
        name: rec.buyerLegalName,
        lines: [
          rec.buyerTaxId ? `GSTIN / Tax ID: ${rec.buyerTaxId}` : "Unregistered / Consumer",
          rec.billingAddress,
          [rec.billingState, rec.billingCountry].filter(Boolean).join(", "),
        ],
      },
      {
        heading: "Issued By (Supplier)",
        name: rec.sellerLegalName,
        lines: [
          rec.sellerGstin ? `GSTIN: ${rec.sellerGstin}` : "GSTIN pending configuration",
          rec.sellerAddress,
          "support@boxofficezone.com",
        ],
      },
    ],
    itemsTable: {
      sectionTitle: "Taxable Supply Details",
      head: ["#", "Description", "SAC/HSN", "Taxable Amt"],
      body: [[
        "1",
        `BoxOfficeZone ${rec.sourceType} service (${rec.transactionRef})`,
        rec.sacHsn,
        money(b.baseAmount),
      ]],
      align: ["center", "left", "center", "right"],
      columnWidths: { 0: 34, 2: 80, 3: 108 },
    },
    summaryLines,
    totalLabel: "Total Invoice Value",
    totalValue: money(b.grandTotal),
    notesBody: [
      "First receipts issued at checkout are non-GST payment receipts. This formal tax invoice was issued upon buyer request.",
      rec.adminNote ? `Admin note: ${rec.adminNote}` : "Digitally generated tax invoice — no physical signature required.",
    ],
    footerNote: "BoxOfficeZone · Official Tax Invoice · support@boxofficezone.com",
  });

  doc.save(`gst-invoice-${rec.invoiceNumber}.pdf`);
}
