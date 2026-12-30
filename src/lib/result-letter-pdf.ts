"use client";

import { loadBrandLogo, LOGO_ASPECT } from "@/lib/pdf-brand";

export type ResultLetterData = {
  projectTitle: string;
  festivalName: string;
  /** Normalized selection status label, e.g. "Official Selection", "Winner", "Not Selected". */
  result: string;
  /** Formatted notification date, e.g. "Jan 12, 2026". */
  date: string;
  submissionId: string;
};

const BRAND_BLUE: [number, number, number] = [1, 119, 207];
const BRAND_BLUE_DARK: [number, number, number] = [1, 74, 128];
const SLATE: [number, number, number] = [100, 116, 139];
const DARK_TEXT: [number, number, number] = [26, 39, 68];

const POSITIVE_RESULTS = new Set(["Winner", "Official Selection", "Nominee", "Finalist", "Semi-Finalist"]);

function letterBody(data: ResultLetterData): string {
  if (POSITIVE_RESULTS.has(data.result)) {
    return `On behalf of ${data.festivalName}, we are pleased to inform you that your project "${data.projectTitle}" has been recognized with the following result:`;
  }
  return `Thank you for submitting "${data.projectTitle}" to ${data.festivalName}. After careful review, we are writing to share the outcome of your submission:`;
}

export async function downloadResultLetterPdf(data: ResultLetterData) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const marginX = 56;
  const rightEdge = pageWidth - marginX;
  const logo = await loadBrandLogo();

  let logoTextX = marginX;
  if (logo) {
    const logoH = 26;
    const logoW = logoH * LOGO_ASPECT;
    doc.addImage(logo, "PNG", marginX, 30, logoW, logoH);
    logoTextX = marginX + logoW + 10;
  }
  doc.setFont("helvetica", "bold");
  doc.setFontSize(17);
  doc.setTextColor(...BRAND_BLUE);
  doc.text("BoxOfficeZone", logoTextX, 48);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(...SLATE);
  doc.text("OFFICIAL RESULT LETTER", rightEdge, 40, { align: "right" });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(148, 163, 184);
  doc.text(`Issued: ${data.date}`, rightEdge, 52, { align: "right" });

  let y = 74;
  doc.setDrawColor(...BRAND_BLUE);
  doc.setLineWidth(1.4);
  doc.line(marginX, y, rightEdge, y);
  y += 34;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.setTextColor(...DARK_TEXT);
  doc.text(data.festivalName, marginX, y);
  y += 26;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10.5);
  doc.setTextColor(...DARK_TEXT);
  const bodyLines = doc.splitTextToSize(letterBody(data), rightEdge - marginX);
  doc.text(bodyLines, marginX, y);
  y += bodyLines.length * 15 + 20;

  const blockH = 62;
  doc.setFillColor(...BRAND_BLUE_DARK);
  doc.roundedRect(marginX, y, rightEdge - marginX, blockH, 8, 8, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.setTextColor(255, 255, 255);
  doc.text(data.projectTitle, marginX + 18, y + 26);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.setTextColor(210, 228, 250);
  doc.text(`Result: ${data.result}`, marginX + 18, y + 46);
  y += blockH + 26;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(...SLATE);
  doc.text("REFERENCE ID", marginX, y);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(...DARK_TEXT);
  doc.text(data.submissionId, marginX + 80, y);
  y += 36;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(...SLATE);
  const closing = "This letter confirms the official result recorded for this submission on BoxOfficeZone.";
  const closingLines = doc.splitTextToSize(closing, rightEdge - marginX);
  doc.text(closingLines, marginX, y);
  y += closingLines.length * 13 + 20;

  const pageHeight = doc.internal.pageSize.getHeight();
  doc.setDrawColor(226, 237, 247);
  doc.setLineWidth(0.75);
  doc.line(marginX, pageHeight - 58, rightEdge, pageHeight - 58);

  doc.setFont("helvetica", "italic");
  doc.setFontSize(8);
  doc.setTextColor(148, 163, 184);
  doc.text(
    "This is a digitally generated letter and does not require a signature.",
    marginX,
    pageHeight - 40,
  );
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(...BRAND_BLUE);
  doc.text("BOXOFFICEZONE", rightEdge, pageHeight - 40, { align: "right" });

  doc.save(`result-letter-${data.submissionId}.pdf`);
}
