import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import fs from "fs";
import path from "path";
import { getCurrencySymbol } from "@/lib/currency";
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

export function buildMarketingBookingInvoicePdf(params: {
  bookingId: string;
  buyerName: string;
  buyerEmail: string;
  serviceTitle: string;
  serviceCategory: string;
  tierLabel: string;
  unit: "day" | "week" | "month";
  startDateLabel: string;
  endDateLabel: string;
  price: number;
  currency: string;
  purchaseDateLabel: string;
  upgrade?: { fromTier: string; toTier: string; addOn: number };
}): Buffer {
  const {
    bookingId, buyerName, buyerEmail, serviceTitle, serviceCategory,
    tierLabel, unit, startDateLabel, endDateLabel, price, currency, purchaseDateLabel, upgrade,
  } = params;

  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const money = (n: number) => pdfMoney(getCurrencySymbol(currency), n);
  const total = price + (upgrade?.addOn ?? 0);
  const catLabel = serviceCategory ? `${serviceCategory[0].toUpperCase()}${serviceCategory.slice(1)}` : "Marketing";

  const body: string[][] = [[
    "1",
    `${serviceTitle}\n${catLabel} · ${startDateLabel} – ${endDateLabel}`,
    tierLabel,
    unit[0].toUpperCase() + unit.slice(1),
    money(price),
  ]];
  if (upgrade) {
    body.push([
      "2",
      `Membership Upgrade (${upgrade.fromTier[0].toUpperCase() + upgrade.fromTier.slice(1)} -> ${upgrade.toTier[0].toUpperCase() + upgrade.toTier.slice(1)})`,
      upgrade.toTier.toUpperCase(),
      "Add-on",
      money(upgrade.addOn),
    ]);
  }

  const summaryLines = [
    { label: "Service Subtotal", value: money(price), tone: "default" as const },
    ...(upgrade
      ? [{ label: "Membership Upgrade Add-on", value: `+${money(upgrade.addOn)}`, tone: "muted" as const }]
      : []),
  ];

  renderExecutiveInvoicePdf(doc, autoTable, {
    logoData: getLogoDataUrl(),
    documentLabel: "Marketing Booking Invoice",
    issuedDate: purchaseDateLabel,
    heroTitle: serviceTitle,
    heroSubtitle: `${catLabel} Marketing · ${tierLabel} Tier`,
    statusLabel: "PAID",
    meta: [
      { label: "Booking ID", value: bookingId },
      { label: "Issued Date", value: purchaseDateLabel },
      { label: "Billing Unit", value: unit[0].toUpperCase() + unit.slice(1) },
      { label: "Currency", value: currency || "USD" },
    ],
    parties: [
      {
        heading: "Billed To",
        name: buyerName,
        lines: [buyerEmail],
      },
      {
        heading: "Campaign Window & Issuer",
        name: "BoxOfficeZone Marketing",
        lines: [`${startDateLabel} – ${endDateLabel}`, "support@boxofficezone.com"],
      },
    ],
    itemsTable: {
      sectionTitle: "Booking Breakdown",
      head: ["#", "Service Description", "Tier", "Unit", "Amount"],
      body,
      align: ["center", "left", "center", "center", "right"],
      columnWidths: { 0: 30, 2: 76, 3: 68, 4: 96 },
    },
    summaryLines,
    totalLabel: "Total Paid",
    totalValue: money(total),
    notesTitle: "Approval & Campaign Notes",
    notesBody: [
      "This booking is activated once reviewed and approved by the BoxOfficeZone team.",
      "You will receive a confirmation email once your placement goes live.",
    ],
    footerNote: "BoxOfficeZone · Official Marketing Booking Invoice · support@boxofficezone.com",
  });

  return Buffer.from(doc.output("arraybuffer"));
}
