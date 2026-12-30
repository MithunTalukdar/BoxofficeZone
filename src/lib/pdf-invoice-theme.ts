import type { jsPDF } from "jspdf";
import type autoTableFn from "jspdf-autotable";

export const INVOICE_LOGO_ASPECT = 150 / 129;

// Standard jsPDF Helvetica uses WinAnsi/Latin-1 encoding; replace symbols that
// would otherwise render as broken boxes with clear ISO currency prefixes.
const UNSUPPORTED_SYMBOL_MAP: Readonly<Record<string, string>> = {
  "₹": "INR ",
  "₩": "KRW ",
  "د.إ": "AED ",
  "CN¥": "CNY ",
  "₺": "TRY ",
  "₽": "RUB ",
};

export function pdfSafeSymbol(symbol: string | undefined): string {
  if (!symbol) return "$";
  const trimmed = symbol.trim();
  if (trimmed in UNSUPPORTED_SYMBOL_MAP) return UNSUPPORTED_SYMBOL_MAP[trimmed];
  if (symbol in UNSUPPORTED_SYMBOL_MAP) return UNSUPPORTED_SYMBOL_MAP[symbol];
  // Strip any remaining non-WinAnsi glyph cleanly.
  return /[^\x20-\x7E\u00A0-\u00FF\u20AC]/.test(symbol) ? "USD " : symbol;
}

export function pdfMoney(symbol: string | undefined, amount: number): string {
  const safe = pdfSafeSymbol(symbol);
  const abs = Math.abs(amount).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return amount < 0 ? `-${safe}${abs}` : `${safe}${abs}`;
}

export const BOZ_PDF_COLORS = {
  obsidian: [11, 16, 36] as [number, number, number],
  headerTable: [23, 29, 54] as [number, number, number],
  violet: [113, 53, 230] as [number, number, number],
  magenta: [216, 70, 186] as [number, number, number],
  cyan: [14, 165, 233] as [number, number, number],
  softVioletBg: [245, 243, 255] as [number, number, number],
  softSlateBg: [248, 250, 252] as [number, number, number],
  border: [226, 232, 240] as [number, number, number],
  borderViolet: [216, 205, 254] as [number, number, number],
  ink: [15, 23, 42] as [number, number, number],
  slate: [71, 85, 105] as [number, number, number],
  muted: [100, 116, 139] as [number, number, number],
  subtle: [148, 163, 184] as [number, number, number],
  emerald: [5, 150, 105] as [number, number, number],
};

const STATUS_STYLE: Record<string, { fg: [number, number, number]; bg: [number, number, number]; border: [number, number, number] }> = {
  PAID: { fg: [6, 95, 70], bg: [209, 250, 229], border: [110, 231, 183] },
  CONFIRMED: { fg: [6, 95, 70], bg: [209, 250, 229], border: [110, 231, 183] },
  RECEIVED: { fg: [6, 95, 70], bg: [209, 250, 229], border: [110, 231, 183] },
  "PAY LATER": { fg: [146, 64, 14], bg: [254, 243, 199], border: [252, 211, 77] },
  PENDING: { fg: [146, 64, 14], bg: [254, 243, 199], border: [252, 211, 77] },
  PROCESSING: { fg: [30, 64, 175], bg: [219, 234, 254], border: [147, 197, 253] },
  REFUNDED: { fg: [146, 64, 14], bg: [254, 243, 199], border: [252, 211, 77] },
  FAILED: { fg: [153, 27, 27], bg: [254, 226, 226], border: [252, 165, 165] },
};

export type ExecutiveParty = {
  heading: string;
  name: string;
  lines?: (string | null | undefined)[];
};

export type ExecutiveMetaCell = {
  label: string;
  value: string;
};

export type ExecutiveSummaryLine = {
  label: string;
  value: string;
  tone?: "default" | "discount" | "muted";
};

export type ExecutiveTableSpec = {
  sectionTitle?: string;
  head: string[];
  body: string[][];
  align?: ("left" | "center" | "right")[];
  columnWidths?: Record<number, number>;
};

export type ExecutiveInvoiceOptions = {
  logoData?: string | HTMLImageElement | null;
  documentLabel: string;
  issuedDate: string;
  heroTitle: string;
  heroSubtitle: string;
  statusLabel: string;
  meta: ExecutiveMetaCell[];
  parties: [ExecutiveParty, ExecutiveParty];
  detailsTable?: ExecutiveTableSpec;
  itemsTable: ExecutiveTableSpec;
  summaryLines: ExecutiveSummaryLine[];
  totalLabel: string;
  totalValue: string;
  notesTitle?: string;
  notesBody?: string[];
  footerNote?: string;
};

function drawAccentRibbon(doc: jsPDF, y: number, width: number, height = 3) {
  const seg = width / 3;
  doc.setFillColor(...BOZ_PDF_COLORS.violet);
  doc.rect(0, y, seg + 1, height, "F");
  doc.setFillColor(...BOZ_PDF_COLORS.magenta);
  doc.rect(seg, y, seg + 1, height, "F");
  doc.setFillColor(...BOZ_PDF_COLORS.cyan);
  doc.rect(seg * 2, y, seg + 1, height, "F");
}

function stampFooters(doc: jsPDF, footerNote: string) {
  const pageCount = doc.getNumberOfPages();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 40;
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setDrawColor(...BOZ_PDF_COLORS.border);
    doc.setLineWidth(0.75);
    doc.line(marginX, pageHeight - 46, pageWidth - marginX, pageHeight - 46);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(...BOZ_PDF_COLORS.muted);
    doc.text(footerNote, marginX, pageHeight - 31, { maxWidth: pageWidth - marginX * 2 - 90 });
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(...BOZ_PDF_COLORS.violet);
    doc.text(`BOXOFFICEZONE  ·  Page ${i} of ${pageCount}`, pageWidth - marginX, pageHeight - 31, { align: "right" });
  }
}

export function renderExecutiveInvoicePdf(
  doc: jsPDF,
  autoTable: typeof autoTableFn,
  opts: ExecutiveInvoiceOptions,
) {
  const pageWidth = doc.internal.pageSize.getWidth();
  const marginX = 40;
  const contentW = pageWidth - marginX * 2;
  const rightEdge = pageWidth - marginX;

  // ── 1. Top Obsidian Executive Banner ──
  const bannerH = 74;
  doc.setFillColor(...BOZ_PDF_COLORS.obsidian);
  doc.rect(0, 0, pageWidth, bannerH, "F");
  drawAccentRibbon(doc, bannerH, pageWidth, 3);

  let brandX = marginX;
  if (opts.logoData) {
    try {
      const logoH = 26;
      const logoW = logoH * INVOICE_LOGO_ASPECT;
      doc.addImage(opts.logoData, "PNG", marginX, 24, logoW, logoH);
      brandX = marginX + logoW + 10;
    } catch {
      // Continue cleanly if logo cannot be embedded.
    }
  }
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.setTextColor(255, 255, 255);
  doc.text("BoxOffice", brandX, 43);
  const prefixW = doc.getTextWidth("BoxOffice");
  doc.setTextColor(196, 181, 253);
  doc.text("Zone", brandX + prefixW, 43);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(148, 163, 184);
  doc.text("Global Festivals, Tickets & Submissions", brandX, 55);

  // Right document title badge
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(255, 255, 255);
  doc.text(opts.documentLabel.toUpperCase(), rightEdge, 36, { align: "right" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(203, 213, 225);
  doc.text(`Issued: ${opts.issuedDate}`, rightEdge, 50, { align: "right" });

  let y = bannerH + 22;

  // ── 2. Subject / Event Hero Card + Status Pill ──
  const statusUpper = opts.statusLabel.trim().toUpperCase();
  const sStyle = STATUS_STYLE[statusUpper] ?? STATUS_STYLE.PAID;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  const badgeW = Math.max(66, doc.getTextWidth(statusUpper) + 24);
  const heroTitleMaxW = contentW - badgeW - 44;
  const heroTitleLines = doc.splitTextToSize(opts.heroTitle || "BoxOfficeZone Order", heroTitleMaxW);
  const heroSubLines = doc.splitTextToSize(opts.heroSubtitle || "", heroTitleMaxW);
  const heroH = Math.max(54, 24 + heroTitleLines.length * 15 + heroSubLines.length * 12);

  doc.setFillColor(...BOZ_PDF_COLORS.softVioletBg);
  doc.setDrawColor(...BOZ_PDF_COLORS.borderViolet);
  doc.setLineWidth(0.9);
  doc.roundedRect(marginX, y, contentW, heroH, 6, 6, "FD");
  // Left violet accent bar
  doc.setFillColor(...BOZ_PDF_COLORS.violet);
  doc.roundedRect(marginX, y, 4.5, heroH, 2, 2, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(...BOZ_PDF_COLORS.ink);
  doc.text(heroTitleLines, marginX + 16, y + 23);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.8);
  doc.setTextColor(...BOZ_PDF_COLORS.slate);
  doc.text(heroSubLines, marginX + 16, y + 23 + heroTitleLines.length * 14 + 2);

  const badgeX = rightEdge - badgeW - 14;
  const badgeY = y + (heroH - 22) / 2;
  doc.setFillColor(...sStyle.bg);
  doc.setDrawColor(...sStyle.border);
  doc.setLineWidth(0.9);
  doc.roundedRect(badgeX, badgeY, badgeW, 22, 11, 11, "FD");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(...sStyle.fg);
  doc.text(statusUpper, badgeX + badgeW / 2, badgeY + 14, { align: "center" });

  y += heroH + 14;

  // ── 3. Structured Reference Meta Strip ──
  const metaItems = opts.meta.slice(0, 4);
  if (metaItems.length > 0) {
    const stripH = 44;
    doc.setFillColor(...BOZ_PDF_COLORS.softSlateBg);
    doc.setDrawColor(...BOZ_PDF_COLORS.border);
    doc.setLineWidth(0.8);
    doc.roundedRect(marginX, y, contentW, stripH, 5, 5, "FD");
    const cellW = contentW / metaItems.length;
    metaItems.forEach((m, idx) => {
      const cx = marginX + cellW * idx;
      if (idx > 0) {
        doc.setDrawColor(...BOZ_PDF_COLORS.border);
        doc.setLineWidth(0.6);
        doc.line(cx, y + 8, cx, y + stripH - 8);
      }
      doc.setFont("helvetica", "bold");
      doc.setFontSize(6.8);
      doc.setTextColor(...BOZ_PDF_COLORS.muted);
      doc.text(m.label.toUpperCase(), cx + 12, y + 16);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9.5);
      doc.setTextColor(...BOZ_PDF_COLORS.ink);
      const valLines = doc.splitTextToSize(m.value || "—", cellW - 20);
      doc.text(valLines[0] ?? "—", cx + 12, y + 31);
    });
    y += stripH + 16;
  }

  // ── 4. Two-Column Separated Party Cards ──
  const cardGap = 14;
  const partyW = (contentW - cardGap) / 2;
  const measureParty = (party: ExecutiveParty) => {
    const lines = (party.lines ?? []).filter((l): l is string => Boolean(l && l.trim()));
    let h = 42;
    doc.setFontSize(8.5);
    for (const line of lines) {
      h += doc.splitTextToSize(line, partyW - 24).length * 12;
    }
    return Math.max(70, h + 10);
  };
  const partyH = Math.max(measureParty(opts.parties[0]), measureParty(opts.parties[1]));

  opts.parties.forEach((party, idx) => {
    const px = marginX + idx * (partyW + cardGap);
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(...BOZ_PDF_COLORS.border);
    doc.setLineWidth(0.8);
    doc.roundedRect(px, y, partyW, partyH, 5, 5, "FD");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(7.2);
    doc.setTextColor(...BOZ_PDF_COLORS.violet);
    doc.text(party.heading.toUpperCase(), px + 12, y + 16);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10.5);
    doc.setTextColor(...BOZ_PDF_COLORS.ink);
    const nameLine = doc.splitTextToSize(party.name || "—", partyW - 24);
    doc.text(nameLine[0] ?? "—", px + 12, y + 32);

    let ly = y + 46;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(...BOZ_PDF_COLORS.slate);
    for (const line of (party.lines ?? []).filter((l): l is string => Boolean(l && l.trim()))) {
      const wrapped = doc.splitTextToSize(line, partyW - 24);
      doc.text(wrapped, px + 12, ly);
      ly += wrapped.length * 12;
    }
  });
  y += partyH + 18;

  // Helper to draw clean executive tables with strictly matched header/cell alignment
  const drawTable = (spec: ExecutiveTableSpec) => {
    if (spec.sectionTitle) {
      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(...BOZ_PDF_COLORS.violet);
      doc.text(spec.sectionTitle.toUpperCase(), marginX, y);
      y += 7;
    }
    const columnStyles: Record<number, { halign?: "left" | "center" | "right"; cellWidth?: number; fontStyle?: "bold" | "normal" }> = {};
    spec.head.forEach((_, colIdx) => {
      const align = spec.align?.[colIdx] ?? "left";
      const width = spec.columnWidths?.[colIdx];
      columnStyles[colIdx] = {
        halign: align,
        ...(width ? { cellWidth: width } : {}),
        ...(colIdx === spec.head.length - 1 && align === "right" ? { fontStyle: "bold" as const } : {}),
      };
    });

    autoTable(doc, {
      startY: y,
      margin: { left: marginX, right: marginX, bottom: 60 },
      head: [spec.head],
      body: spec.body,
      theme: "grid",
      styles: {
        font: "helvetica",
        fontSize: 8.8,
        textColor: BOZ_PDF_COLORS.ink,
        cellPadding: { top: 8, bottom: 8, left: 10, right: 10 },
        lineColor: BOZ_PDF_COLORS.border,
        lineWidth: 0.5,
        overflow: "linebreak",
      },
      headStyles: {
        fillColor: BOZ_PDF_COLORS.headerTable,
        textColor: [255, 255, 255],
        fontStyle: "bold",
        fontSize: 8,
        lineColor: BOZ_PDF_COLORS.headerTable,
        cellPadding: { top: 8, bottom: 8, left: 10, right: 10 },
      },
      alternateRowStyles: {
        fillColor: BOZ_PDF_COLORS.softSlateBg,
      },
      columnStyles,
      didParseCell: (hookData) => {
        const align = spec.align?.[hookData.column.index];
        if (align) hookData.cell.styles.halign = align;
      },
    });
    // @ts-expect-error — jspdf-autotable augments jsPDF with lastAutoTable at runtime
    y = (doc.lastAutoTable?.finalY ?? y) + 16;
  };

  // ── 5. Optional Details Table (e.g. schedule / placement window) ──
  if (opts.detailsTable && opts.detailsTable.body.length > 0) {
    drawTable(opts.detailsTable);
  }

  // ── 6. Main Itemized Table ──
  drawTable(opts.itemsTable);

  // Check remaining space before Notes + Totals block
  const pageHeight = doc.internal.pageSize.getHeight();
  const estSummaryH = Math.max(96, 46 + opts.summaryLines.length * 17 + 34);
  if (y + estSummaryH > pageHeight - 62) {
    doc.addPage();
    y = 48;
  }

  // ── 7. Left Verification Note Box + Right Summary Card ──
  const summaryW = 232;
  const noteW = contentW - summaryW - 14;
  const summaryX = rightEdge - summaryW;

  // Summary card
  const sH = 18 + opts.summaryLines.length * 17 + 38;
  const notes = (opts.notesBody ?? [
    "This document confirms your transaction on BoxOfficeZone.",
    "Questions or GST/billing support: support@boxofficezone.com",
    "Digitally issued receipt — no physical signature required.",
  ]).filter(Boolean);

  // Calculate note box height to match summary neatly
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  let noteTextH = 26;
  const wrappedNotes: string[][] = [];
  for (const line of notes) {
    const w = doc.splitTextToSize(line, noteW - 24);
    wrappedNotes.push(w);
    noteTextH += w.length * 11 + 4;
  }
  const blockH = Math.max(sH, noteTextH + 8);

  // Draw Left Note Box
  doc.setFillColor(...BOZ_PDF_COLORS.softSlateBg);
  doc.setDrawColor(...BOZ_PDF_COLORS.border);
  doc.setLineWidth(0.75);
  doc.roundedRect(marginX, y, noteW, blockH, 5, 5, "FD");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.setTextColor(...BOZ_PDF_COLORS.violet);
  doc.text((opts.notesTitle ?? "PAYMENT & VERIFICATION NOTES").toUpperCase(), marginX + 12, y + 16);
  let ny = y + 30;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(...BOZ_PDF_COLORS.slate);
  for (const w of wrappedNotes) {
    doc.text(w, marginX + 12, ny);
    ny += w.length * 11 + 4;
  }

  // Draw Right Summary Box
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(...BOZ_PDF_COLORS.border);
  doc.setLineWidth(0.85);
  doc.roundedRect(summaryX, y, summaryW, blockH, 5, 5, "FD");

  let sy = y + 17;
  doc.setFontSize(8.8);
  for (const line of opts.summaryLines) {
    doc.setFont("helvetica", "normal");
    if (line.tone === "discount") {
      doc.setTextColor(...BOZ_PDF_COLORS.emerald);
    } else if (line.tone === "muted") {
      doc.setTextColor(...BOZ_PDF_COLORS.muted);
    } else {
      doc.setTextColor(...BOZ_PDF_COLORS.slate);
    }
    doc.text(line.label, summaryX + 12, sy, { maxWidth: summaryW - 96 });
    doc.setFont("helvetica", "bold");
    if (line.tone === "discount") {
      doc.setTextColor(...BOZ_PDF_COLORS.emerald);
    } else {
      doc.setTextColor(...BOZ_PDF_COLORS.ink);
    }
    doc.text(line.value, summaryX + summaryW - 12, sy, { align: "right" });
    sy += 17;
  }

  // Bold Total Strip pinned at the bottom of the Summary Card
  const totalBarH = 34;
  const totalY = y + blockH - totalBarH;
  doc.setFillColor(...BOZ_PDF_COLORS.obsidian);
  doc.roundedRect(summaryX, totalY, summaryW, totalBarH, 4, 4, "F");
  // Flatten top corners slightly so it docks cleanly inside the box
  doc.rect(summaryX, totalY, summaryW, 8, "F");
  doc.setFillColor(...BOZ_PDF_COLORS.violet);
  doc.rect(summaryX, totalY, summaryW, 1.5, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(226, 232, 240);
  doc.text(opts.totalLabel, summaryX + 12, totalY + 21);
  doc.setFontSize(13.5);
  doc.setTextColor(255, 255, 255);
  doc.text(opts.totalValue, summaryX + summaryW - 12, totalY + 22, { align: "right" });

  // ── 8. Executive Footer on every page ──
  stampFooters(
    doc,
    opts.footerNote ?? "BoxOfficeZone · Official digitally generated invoice · No signature required.",
  );
}

const NUMERIC_HEADER_RE = /\b(amount|price|total|fee|subtotal|paid|payout|net|requested|discount|revenue|qty|quantity|balance)\b/i;

export function renderExecutiveReportPdf(
  doc: jsPDF,
  autoTable: typeof autoTableFn,
  opts: {
    logoData?: string | HTMLImageElement | null;
    title: string;
    subtitle?: string;
    headers: string[];
    rows: string[][];
    kpis?: { label: string; value: string }[];
  },
) {
  const pageWidth = doc.internal.pageSize.getWidth();
  const marginX = 36;
  const contentW = pageWidth - marginX * 2;
  const rightEdge = pageWidth - marginX;
  const issued = new Date().toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  // Top dark obsidian header
  const bannerH = 60;
  doc.setFillColor(...BOZ_PDF_COLORS.obsidian);
  doc.rect(0, 0, pageWidth, bannerH, "F");
  drawAccentRibbon(doc, bannerH, pageWidth, 2.5);

  let tx = marginX;
  if (opts.logoData) {
    try {
      const h = 22;
      const w = h * INVOICE_LOGO_ASPECT;
      doc.addImage(opts.logoData, "PNG", marginX, 19, w, h);
      tx = marginX + w + 10;
    } catch {
      // Ignore logo failure.
    }
  }
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.setTextColor(255, 255, 255);
  doc.text(opts.title, tx, 30);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.2);
  doc.setTextColor(203, 213, 225);
  doc.text(opts.subtitle ?? "BoxOfficeZone Structured Export Report", tx, 44);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(196, 181, 253);
  doc.text("OFFICIAL REPORT", rightEdge, 29, { align: "right" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(203, 213, 225);
  doc.text(`Generated: ${issued}`, rightEdge, 43, { align: "right" });

  let y = bannerH + 16;

  // KPI strip
  const kpis = opts.kpis && opts.kpis.length > 0
    ? opts.kpis
    : [{ label: "Total Records", value: String(opts.rows.length) }];
  const gap = 10;
  const kw = (contentW - gap * (kpis.length - 1)) / kpis.length;
  kpis.forEach((k, i) => {
    const kx = marginX + i * (kw + gap);
    doc.setFillColor(...BOZ_PDF_COLORS.softVioletBg);
    doc.setDrawColor(...BOZ_PDF_COLORS.borderViolet);
    doc.setLineWidth(0.75);
    doc.roundedRect(kx, y, kw, 40, 5, 5, "FD");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(6.8);
    doc.setTextColor(...BOZ_PDF_COLORS.violet);
    doc.text(k.label.toUpperCase(), kx + 10, y + 14, { maxWidth: kw - 20 });
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(...BOZ_PDF_COLORS.ink);
    doc.text(k.value, kx + 10, y + 30, { maxWidth: kw - 20 });
  });
  y += 54;

  // Compute safe alignments based on headers
  const aligns = opts.headers.map((h) => (NUMERIC_HEADER_RE.test(h) ? "right" : "left")) as ("left" | "right")[];
  const columnStyles: Record<number, { halign: "left" | "right" }> = {};
  aligns.forEach((a, i) => { columnStyles[i] = { halign: a }; });

  autoTable(doc, {
    startY: y,
    margin: { left: marginX, right: marginX, bottom: 54 },
    head: [opts.headers],
    body: opts.rows,
    theme: "grid",
    styles: {
      font: "helvetica",
      fontSize: 7.8,
      textColor: BOZ_PDF_COLORS.ink,
      cellPadding: { top: 6, bottom: 6, left: 7, right: 7 },
      lineColor: BOZ_PDF_COLORS.border,
      lineWidth: 0.4,
      overflow: "linebreak",
    },
    headStyles: {
      fillColor: BOZ_PDF_COLORS.headerTable,
      textColor: [255, 255, 255],
      fontStyle: "bold",
      fontSize: 7.5,
      lineColor: BOZ_PDF_COLORS.headerTable,
    },
    alternateRowStyles: { fillColor: BOZ_PDF_COLORS.softSlateBg },
    columnStyles,
    didParseCell: (hookData) => {
      const a = aligns[hookData.column.index];
      if (a) hookData.cell.styles.halign = a;
    },
  });

  stampFooters(doc, `BoxOfficeZone · ${opts.title} · Generated ${issued} · Confidential Report`);
}
