import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireCreatorAccess } from "@/lib/creator-auth";
import { buildSubmissionInvoicePdf } from "@/lib/server/submission-invoice-pdf";
import { submissionInvoiceNumberFor } from "@/lib/server/submission-emails";
import { getCurrencySymbol } from "@/lib/currency";
import { trackingLabel } from "@/lib/tracking-code";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { creatorId, error } = await requireCreatorAccess("submissions", "view");
  if (error) return error;
  const { id } = await params;

  const submission = await prisma.submission.findFirst({
    where: { id, creatorId: creatorId! },
    include: {
      project: { select: { title: true } },
      festival: { select: { name: true, location: true, organizer: { select: { name: true } } } },
      categoryFees: { orderBy: { sortOrder: "asc" } },
      creator: { select: { name: true, email: true } },
    },
  });
  if (!submission) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Invoice not found." } }, { status: 404 });
  }

  const amountPaid = Number(submission.totalPaid);
  const discountAmount = submission.discountAmount ? Number(submission.discountAmount) : 0;
  const feeTotal = submission.categoryFees.reduce((sum, f) => sum + Number(f.amount), 0);
  const subtotal = feeTotal > 0 ? feeTotal : amountPaid + discountAmount;
  const lineItems = submission.categoryFees.length > 0
    ? submission.categoryFees.map((f) => ({
        categoryName: f.categoryName,
        tier: "Standard",
        note: f.note,
        amount: Number(f.amount),
      }))
    : undefined;

  const pdf = buildSubmissionInvoicePdf({
    invoiceNumber: submissionInvoiceNumberFor(submission),
    submissionRef: trackingLabel(submission),
    projectTitle: submission.project.title,
    festivalName: submission.festival.name,
    festivalLocation: submission.festival.location,
    organizerName: submission.festival.organizer?.name ?? null,
    categoryName: submission.categoryFees[0]?.categoryName ?? "General",
    // The tier at time of submission isn't stored on the record — "Standard"
    // is a safe, non-financial label default for a regenerated invoice.
    tier: "Standard",
    buyerName: submission.creator.name,
    buyerEmail: submission.creator.email,
    submittedDateLabel: submission.submittedAt.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" }),
    subtotal,
    discounts: submission.discountCode && discountAmount > 0 ? [{ label: `Discount Code (${submission.discountCode})`, amount: discountAmount }] : undefined,
    amountPaid,
    currencySymbol: getCurrencySymbol(submission.currency),
    currencyCode: submission.currency,
    lineItems,
  });

  return new NextResponse(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${submissionInvoiceNumberFor(submission)}.pdf"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
