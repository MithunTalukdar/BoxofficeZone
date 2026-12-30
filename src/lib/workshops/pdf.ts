"use client";

import QRCode from "qrcode";
import { loadBrandLogo } from "@/lib/pdf-brand";
import { BOZ_PDF_COLORS, INVOICE_LOGO_ASPECT } from "@/lib/pdf-invoice-theme";

export async function generateQrDataUrl(text: string): Promise<string> {
  return QRCode.toDataURL(text, {
    width: 320,
    margin: 2,
    errorCorrectionLevel: "M",
    color: { dark: "#0f172a", light: "#ffffff" },
  });
}

export type WorkshopEticketInput = {
  ticketCode: string;
  workshopTitle: string;
  providerName: string;
  dateLabel: string;
  timezone: string;
  mode: string;
  venueOrNote: string;
  status: string;
  totalLabel: string;
  attendees: Array<{ fullName: string; qrCode: string }>;
};

export async function downloadWorkshopTicketPdf(input: WorkshopEticketInput) {
  const [{ jsPDF }, logo] = await Promise.all([import("jspdf"), loadBrandLogo()]);
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageW = doc.internal.pageSize.getWidth();
  const margin = 42;

  // Obsidian hero header
  doc.setFillColor(...BOZ_PDF_COLORS.obsidian);
  doc.rect(0, 0, pageW, 118, "F");
  doc.setFillColor(...BOZ_PDF_COLORS.violet);
  doc.rect(0, 118, pageW / 2, 4, "F");
  doc.setFillColor(...BOZ_PDF_COLORS.cyan);
  doc.rect(pageW / 2, 118, pageW / 2, 4, "F");

  if (logo) {
    const h = 34;
    doc.addImage(logo, "PNG", margin, 26, h * INVOICE_LOGO_ASPECT, h);
  }
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.text("BoxOfficeZone", margin + (logo ? 50 : 0), 47);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(203, 213, 225);
  doc.text("OFFICIAL WORKSHOP E-TICKET", margin + (logo ? 50 : 0), 63);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(196, 181, 253);
  doc.text(input.ticketCode, pageW - margin, 48, { align: "right" });
  doc.setFontSize(9);
  doc.setTextColor(110, 231, 183);
  doc.text(input.status.toUpperCase().replace(/_/g, " "), pageW - margin, 64, { align: "right" });

  // Workshop summary
  let y = 152;
  doc.setTextColor(...BOZ_PDF_COLORS.ink);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  const titleLines = doc.splitTextToSize(input.workshopTitle, pageW - margin * 2);
  doc.text(titleLines, margin, y);
  y += titleLines.length * 24 + 8;

  doc.setFontSize(10.5);
  doc.setTextColor(...BOZ_PDF_COLORS.slate);
  doc.setFont("helvetica", "normal");
  doc.text(`Hosted by ${input.providerName}`, margin, y);
  y += 26;

  // Detail card
  doc.setFillColor(...BOZ_PDF_COLORS.softSlateBg);
  doc.setDrawColor(...BOZ_PDF_COLORS.border);
  doc.roundedRect(margin, y, pageW - margin * 2, 86, 10, 10, "FD");
  const col2 = margin + (pageW - margin * 2) / 2;

  const drawField = (label: string, val: string, x: number, fy: number) => {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(...BOZ_PDF_COLORS.muted);
    doc.text(label.toUpperCase(), x, fy);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10.5);
    doc.setTextColor(...BOZ_PDF_COLORS.ink);
    doc.text(doc.splitTextToSize(val || "TBA", 220).slice(0, 1), x, fy + 14);
  };

  drawField("Date & Time", `${input.dateLabel} (${input.timezone})`, margin + 16, y + 24);
  drawField("Delivery Mode", input.mode, col2, y + 24);
  drawField("Location / Access", input.venueOrNote, margin + 16, y + 58);
  drawField("Booking Total", input.totalLabel, col2, y + 58);
  y += 116;

  // Attendee QR Passes
  for (let i = 0; i < input.attendees.length; i++) {
    const att = input.attendees[i];
    if (y > 680) {
      doc.addPage();
      y = 50;
    }
    const qrDataUrl = await generateQrDataUrl(att.qrCode);
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(...BOZ_PDF_COLORS.borderViolet);
    doc.roundedRect(margin, y, pageW - margin * 2, 118, 12, 12, "FD");
    doc.addImage(qrDataUrl, "PNG", margin + 16, y + 12, 94, 94);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(...BOZ_PDF_COLORS.violet);
    doc.text(`PASS ${i + 1} OF ${input.attendees.length}`, margin + 130, y + 34);
    doc.setFontSize(15);
    doc.setTextColor(...BOZ_PDF_COLORS.ink);
    doc.text(att.fullName, margin + 130, y + 56);
    doc.setFont("courier", "bold");
    doc.setFontSize(11);
    doc.setTextColor(...BOZ_PDF_COLORS.slate);
    doc.text(`QR ID: ${att.qrCode}`, margin + 130, y + 76);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(...BOZ_PDF_COLORS.muted);
    doc.text("Present this QR code at workshop check-in.", margin + 130, y + 95);
    y += 134;
  }

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(...BOZ_PDF_COLORS.muted);
  doc.text("BoxOfficeZone · Official Workshop Admission Pass · support@boxofficezone.com", pageW / 2, 804, {
    align: "center",
  });

  doc.save(`workshop-ticket-${input.ticketCode}.pdf`);
}

export type WorkshopCertificatePdfInput = {
  certificateNumber: string;
  participantName: string;
  workshopTitle: string;
  providerName: string;
  workshopDateLabel: string;
  certificateType: string;
  authorizedSignature: string;
  issuedDate: string;
  verifyUrl: string;
};

export async function downloadWorkshopCertificatePdf(input: WorkshopCertificatePdfInput) {
  const [{ jsPDF }, logo, qrDataUrl] = await Promise.all([
    import("jspdf"),
    loadBrandLogo(),
    generateQrDataUrl(input.verifyUrl),
  ]);
  const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });
  const w = doc.internal.pageSize.getWidth();
  const h = doc.internal.pageSize.getHeight();

  // Ivory archival canvas
  doc.setFillColor(253, 251, 246);
  doc.rect(0, 0, w, h, "F");

  // Ornate double border (deep obsidian + antique gold)
  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(4);
  doc.rect(22, 22, w - 44, h - 44);
  doc.setDrawColor(184, 134, 11);
  doc.setLineWidth(1.5);
  doc.rect(32, 32, w - 64, h - 64);

  // Subtle top brand bar
  doc.setFillColor(113, 53, 230);
  doc.rect(32, 32, (w - 64) / 2, 5, "F");
  doc.setFillColor(184, 134, 11);
  doc.rect(w / 2, 32, (w - 64) / 2, 5, "F");

  if (logo) {
    const lh = 42;
    doc.addImage(logo, "PNG", w / 2 - (lh * INVOICE_LOGO_ASPECT) / 2, 54, lh * INVOICE_LOGO_ASPECT, lh);
  }

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(113, 53, 230);
  doc.text("BOXOFFICEZONE OFFICIAL CREDENTIAL", w / 2, 114, { align: "center" });

  doc.setFont("times", "bold");
  doc.setFontSize(34);
  doc.setTextColor(15, 23, 42);
  doc.text(input.certificateType, w / 2, 162, { align: "center" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(12);
  doc.setTextColor(100, 116, 139);
  doc.text("This certifies that", w / 2, 200, { align: "center" });

  doc.setFont("times", "bolditalic");
  doc.setFontSize(38);
  doc.setTextColor(91, 33, 182);
  doc.text(input.participantName, w / 2, 248, { align: "center" });

  // Underline
  doc.setDrawColor(184, 134, 11);
  doc.setLineWidth(1);
  doc.line(w / 2 - 190, 260, w / 2 + 190, 260);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(12.5);
  doc.setTextColor(51, 65, 85);
  doc.text("has successfully fulfilled all requirements for the workshop", w / 2, 294, { align: "center" });

  doc.setFont("times", "bold");
  doc.setFontSize(22);
  doc.setTextColor(15, 23, 42);
  const wsLines = doc.splitTextToSize(input.workshopTitle, w - 180);
  doc.text(wsLines.slice(0, 2), w / 2, 330, { align: "center" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.setTextColor(71, 85, 105);
  doc.text(
    `Conducted by ${input.providerName}  ·  Workshop Date: ${input.workshopDateLabel}`,
    w / 2,
    376 + (wsLines.length > 1 ? 16 : 0),
    { align: "center" },
  );

  // Bottom signature, cert number, and verification QR
  const footerY = 472;
  // Authorized signature
  doc.setFont("times", "italic");
  doc.setFontSize(20);
  doc.setTextColor(15, 23, 42);
  doc.text(input.authorizedSignature || input.providerName, 165, footerY - 8, { align: "center" });
  doc.setDrawColor(100, 116, 139);
  doc.setLineWidth(0.8);
  doc.line(78, footerY, 252, footerY);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text("AUTHORIZED SIGNATURE", 165, footerY + 15, { align: "center" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.text(input.providerName, 165, footerY + 28, { align: "center" });

  // Center certificate meta
  doc.setFont("courier", "bold");
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42);
  doc.text(input.certificateNumber, w / 2, footerY - 6, { align: "center" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text(`Issued On: ${input.issuedDate}`, w / 2, footerY + 12, { align: "center" });
  doc.setFontSize(7.5);
  doc.text(input.verifyUrl, w / 2, footerY + 27, { align: "center" });

  // Verification QR Code
  doc.setDrawColor(203, 213, 225);
  doc.setFillColor(255, 255, 255);
  doc.roundedRect(w - 178, footerY - 68, 92, 92, 6, 6, "FD");
  doc.addImage(qrDataUrl, "PNG", w - 172, footerY - 62, 80, 80);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105);
  doc.text("SCAN TO VERIFY", w - 132, footerY + 36, { align: "center" });

  doc.save(`certificate-${input.certificateNumber}.pdf`);
}
