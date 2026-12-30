import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";
import { decideDonation } from "@/lib/server/refund-decisions";
import { isRefundRequestConflict } from "@/lib/server/refund-gateway";
import { logActivity, requestMeta } from "@/lib/activity-log";
import { headers } from "next/headers";

const bodySchema = z.object({
  amount: z.number().positive().optional(),
  note: z.string().optional(),
});

// Donations have no self-service requester (a donor is often a guest with
// no account, identified only by name/email) — admin creates AND resolves
// the RefundRequest in one action here, e.g. after a support request. See
// docs/refund-system-plan.md §5.2.
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { session, error } = await requireChannelPermission("refunds", "edit");
  if (error) return error;

  const { id } = await params;
  const donation = await prisma.donation.findUnique({ where: { id } });
  if (!donation) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Donation not found." } }, { status: 404 });
  }
  if (donation.status === "Refunded") {
    return NextResponse.json({ error: { code: "CONFLICT", message: "This donation has already been refunded." } }, { status: 409 });
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Invalid request body." } }, { status: 400 });
  }
  // Defaults to what's actually left to refund (cumulative across any
  // earlier partial refund — see decideDonation), not the original donation
  // amount, or a second refund on an already-partially-refunded donation
  // would default to more than remains.
  const remaining = Math.round((Number(donation.amount) - Number(donation.refundAmount ?? 0)) * 100) / 100;
  const amount = parsed.data.amount ?? remaining;

  let refundRequest;
  try {
    refundRequest = await prisma.refundRequest.create({
      data: {
        entityType: "Donation",
        entityId: id,
        requestedById: session!.user.id,
        requestedByRole: "admin",
        reason: parsed.data.note ?? null,
        requestedAmount: amount,
        currency: donation.currency,
        gateway: donation.paidVia,
        status: "pending_admin",
      },
    });
  } catch (err) {
    // The donation.status === "Refunded" check above is racy (TOCTOU) — a
    // double-click on this same button, or a request already filed through
    // the self-service link. The partial unique index on refund_request is
    // the real guard.
    if (isRefundRequestConflict(err)) {
      return NextResponse.json(
        { error: { code: "REQUEST_PENDING", message: "A refund request for this donation is already in flight." } },
        { status: 409 },
      );
    }
    throw err;
  }

  const response = await decideDonation(refundRequest, "approve", amount, parsed.data.note, session!.user.id);

  await logActivity(prisma, {
    action: "admin.refund_request_approve",
    actor: { id: session!.user.id, role: "admin", name: session!.user.name, email: session!.user.email },
    entityType: "RefundRequest",
    entityId: refundRequest.id,
    summary: `Admin refunded a donation ($${amount.toFixed(2)})${parsed.data.note ? ` — "${parsed.data.note}"` : ""}.`,
    request: requestMeta(await headers()),
  });

  return response;
}
