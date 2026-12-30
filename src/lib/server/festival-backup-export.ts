import * as XLSX from "xlsx";
import JSZip from "jszip";
import { prisma } from "@/lib/auth";
import { generateBackupFilename } from "@/lib/server/festival-backup-storage";
import { trackingLabel } from "@/lib/tracking-code";
import type { FestivalOperationalSummary } from "@/lib/server/festival-summary";

// Server-side sibling of src/lib/xlsx-export.ts — that helper calls
// XLSX.writeFile(), which is browser-only (triggers a download / writes to
// a local path via Node's fs when run there, neither of which is what an
// API route wants). This builds an in-memory buffer instead.
function sheetToBuffer(rows: Record<string, string | number>[]) {
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(rows.length ? rows : [{ Note: "No data for this festival." }]);
  XLSX.utils.book_append_sheet(wb, ws, "Sheet1");
  return XLSX.write(wb, { type: "buffer", bookType: "xlsx" }) as Buffer;
}

function fmtDate(d: Date | null | undefined) {
  return d ? d.toISOString().slice(0, 10) : "";
}

/**
 * Exports only the "required parts" of a festival's operational data — not
 * a full raw dump — into a handful of single-sheet .xlsx files, bundled
 * into one .zip. Called by archiveAndResetFestival right before the source
 * rows are deleted.
 */
export async function buildFestivalBackupZip(
  festivalId: string,
  summary: FestivalOperationalSummary,
): Promise<{ zipBuffer: Buffer; filename: string; sizeBytes: number }> {
  const [submissions, ticketOrders, judges, donations, results] = await Promise.all([
    prisma.submission.findMany({
      where: { festivalId },
      select: {
        trackingNumber: true,
        trackingCode: true,
        project: { select: { title: true } },
        creator: { select: { name: true, email: true } },
        category: { select: { name: true } },
        submissionStatus: true,
        selectionStatus: true,
        totalPaid: true,
        currency: true,
        country: true,
        submittedAt: true,
      },
      orderBy: { trackingNumber: "asc" },
    }),
    prisma.ticketOrder.findMany({
      where: { festivalId },
      select: {
        bookingRef: true,
        buyerName: true,
        buyerEmail: true,
        ticketType: { select: { name: true } },
        quantity: true,
        unitPrice: true,
        total: true,
        currency: true,
        status: true,
        cancelledAt: true,
        createdAt: true,
      },
      orderBy: { createdAt: "asc" },
    }),
    prisma.judge.findMany({
      where: { festivalId },
      select: {
        name: true,
        email: true,
        specialization: true,
        isActive: true,
        submissions: { select: { selectionStatus: true, score: true } },
      },
      orderBy: { name: "asc" },
    }),
    prisma.donation.findMany({
      where: { festivalId },
      select: { donorName: true, donorEmail: true, amount: true, currency: true, message: true, createdAt: true },
      orderBy: { createdAt: "asc" },
    }),
    prisma.festivalResult.findMany({
      where: { festivalId },
      select: { edition: true, title: true, selections: true, awards: true, status: true, publishedAt: true },
      orderBy: { createdAt: "asc" },
    }),
  ]);

  const submissionsSheet = submissions.map((s) => ({
    "Tracking #": trackingLabel(s),
    Title: s.project?.title ?? "",
    Creator: s.creator?.name ?? "",
    "Creator Email": s.creator?.email ?? "",
    Category: s.category?.name ?? "",
    "Submission Status": s.submissionStatus,
    "Selection Status": s.selectionStatus,
    "Amount Paid": Number(s.totalPaid),
    Currency: s.currency,
    Country: s.country ?? "",
    "Submitted At": fmtDate(s.submittedAt),
  }));

  const ticketOrdersSheet = ticketOrders.map((o) => ({
    "Booking Ref": o.bookingRef,
    Buyer: o.buyerName,
    Email: o.buyerEmail,
    "Ticket Type": o.ticketType?.name ?? "",
    Quantity: o.quantity,
    "Unit Price": Number(o.unitPrice),
    Total: Number(o.total),
    Currency: o.currency,
    Status: o.cancelledAt ? "Cancelled" : o.status,
    "Purchased At": fmtDate(o.createdAt),
  }));

  const judgesSheet = judges.map((j) => {
    const scored = j.submissions.filter((s) => s.selectionStatus !== "Under Review");
    const scores = j.submissions.map((s) => s.score).filter((s): s is number => s != null);
    return {
      Name: j.name,
      Email: j.email,
      Specialization: j.specialization,
      Active: j.isActive ? "Yes" : "No",
      Assigned: j.submissions.length,
      Completed: scored.length,
      "Avg Score": scores.length ? Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 100) / 100 : "",
    };
  });

  const donationsSheet = donations.map((d) => ({
    Donor: d.donorName ?? "Anonymous",
    Email: d.donorEmail ?? "",
    Amount: Number(d.amount),
    Currency: d.currency,
    Message: d.message ?? "",
    "Donated At": fmtDate(d.createdAt),
  }));

  const resultsSheet = results.map((r) => ({
    Edition: r.edition,
    Title: r.title,
    Selections: r.selections,
    Awards: r.awards,
    Status: r.status,
    "Published At": fmtDate(r.publishedAt),
  }));

  const summarySheet = [
    { Metric: "Total Submissions", Value: summary.totalSubmissions },
    { Metric: "Total Selected", Value: summary.totalSelected },
    { Metric: "Total Submission Revenue", Value: summary.totalSubmissionRevenue },
    { Metric: "Total Ticket Orders", Value: summary.totalTicketOrders },
    { Metric: "Total Tickets Sold", Value: summary.totalTicketsSold },
    { Metric: "Total Ticket Revenue", Value: summary.totalTicketRevenue },
    { Metric: "Total Donation Count", Value: summary.totalDonationCount },
    { Metric: "Total Donation Amount", Value: summary.totalDonationAmount },
    { Metric: "Total Judges", Value: summary.totalJudges },
    { Metric: "Total Reviews", Value: summary.totalReviews },
    { Metric: "Total Favorites", Value: summary.totalFavorites },
    { Metric: "Total Screening Videos", Value: summary.totalScreeningVideos },
  ];

  const zip = new JSZip();
  zip.file("Summary.xlsx", sheetToBuffer(summarySheet));
  zip.file("Submissions.xlsx", sheetToBuffer(submissionsSheet));
  zip.file("TicketOrders.xlsx", sheetToBuffer(ticketOrdersSheet));
  zip.file("Judges.xlsx", sheetToBuffer(judgesSheet));
  zip.file("Donations.xlsx", sheetToBuffer(donationsSheet));
  zip.file("Results.xlsx", sheetToBuffer(resultsSheet));

  const zipBuffer = await zip.generateAsync({ type: "nodebuffer", compression: "DEFLATE" });
  const filename = generateBackupFilename(festivalId);

  return { zipBuffer, filename, sizeBytes: zipBuffer.length };
}
