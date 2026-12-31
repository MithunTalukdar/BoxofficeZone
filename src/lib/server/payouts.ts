import { prisma } from "@/lib/auth";
import { type PayoutMethodExtras } from "@/lib/server/payout-method-extras";
import { parseCurrencyCode } from "@/lib/currency";
import { getExchangeRate } from "@/lib/server/geo-currency";
import type { OrganizerPayoutSettings } from "@/generated/prisma/client";
import { getOrganizerAvailableBalance, OrganizerTransactionRateUnavailableError } from "@/lib/server/organizer-transactions";
import { createNotification } from "@/lib/notifications";
import { isNotificationCategoryEnabled, getNotificationEmail } from "@/lib/notification-preferences";
import { sendEmail } from "@/lib/email";
import { adminAlertEmail } from "@/lib/email-templates";
import { formatMoney } from "@/lib/currency";
import { logActivity, actorFromUserId } from "@/lib/activity-log";

async function notifyPayout(organizerId: string, title: string, body: string) {
  await createNotification(prisma, {
    userId: organizerId,
    source: "System",
    title,
    body,
    audience: "organizer",
    category: "payouts",
  });

  if (!(await isNotificationCategoryEnabled(prisma, organizerId, "organizer", "payouts"))) return;
  const organizer = await prisma.user.findUnique({ where: { id: organizerId }, select: { email: true } });
  if (!organizer?.email) return;
  await sendEmail({
    to: (await getNotificationEmail(prisma, organizerId, "organizer")) ?? organizer.email,
    subject: title,
    html: adminAlertEmail({ title, body }),
  }).catch((err) => console.error("Failed to send payout email:", err));
}

// A snapshot of wherever the money should actually go, taken at the moment
// a payout is generated/approved — so a later edit to the organizer's saved
// payout method never silently rewrites a payout already in flight.
export function snapshotPayoutDestination(
  settings: OrganizerPayoutSettings,
  extras?: PayoutMethodExtras,
): Record<string, string> {
  if (settings.method === "bank") {
    return {
      accountHolder: settings.bankAccountHolder ?? "",
      accountNumber: settings.bankAccountNumber ?? "",
      ifscSwift: settings.bankIfscSwift ?? "",
      bankName: settings.bankName ?? "",
    };
  }
  if (settings.method === "paypal") return { paypalEmail: settings.paypalEmail ?? "" };
  if (settings.method === "upi") return { upiId: settings.upiId ?? "" };
  if (settings.method === "stripe") {
    return {
      stripeAccountId: extras?.stripeAccountId ?? "",
      stripeEmail: extras?.stripeEmail ?? "",
      stripeCountry: extras?.stripeCountry ?? "",
    };
  }
  if (settings.method === "cashfree") {
    return {
      cashfreeBeneficiaryId: extras?.cashfreeBeneficiaryId ?? "",
      cashfreeAccountHolder: extras?.cashfreeAccountHolder ?? "",
      cashfreeBankAccount: extras?.cashfreeBankAccount ?? "",
      cashfreeIfsc: extras?.cashfreeIfsc ?? "",
      cashfreeUpi: extras?.cashfreeUpi ?? "",
      cashfreeEmail: extras?.cashfreeEmail ?? "",
    };
  }
  if (settings.method === "card") {
    return {
      cardAccountHolder: extras?.cardAccountHolder ?? "",
      cardNetwork: extras?.cardNetwork ?? "Visa",
      cardLast4: extras?.cardLast4 ?? "",
      cardIssuingBank: extras?.cardIssuingBank ?? "",
      cardBillingEmail: extras?.cardBillingEmail ?? "",
      cardTokenRef: extras?.cardTokenRef ?? "",
    };
  }
  return {};
}

// Claims specific unclaimed (payoutId: null) TicketOrder/Submission/Donation
// rows into a Payout by setting their payoutId, so they drop out of the
// organizer's future available-balance calculations (see
// buildOrganizerTransactions in organizer-transactions.ts, which filters on
// payoutId: null). All amounts are converted to USD at claim time, same
// convention as the rest of the payout math.
//
// "on_demand" claims whole rows, oldest first, until the claimed total
// covers targetAmount — a deliberate v1 simplification (no splitting a
// single order's value across two payouts).
export type ClaimScope =
  | { type: "monthly"; organizerId: string; periodLabel: string } // periodLabel: "YYYY-MM"
  | { type: "festival_end"; organizerId: string; festivalId: string }
  | { type: "on_demand"; organizerId: string; targetAmount: number };

export type ClaimResult = {
  claimedAmount: number;
  ticketOrderIds: string[];
  submissionIds: string[];
  donationIds: string[];
};

export class PayoutRateUnavailableError extends Error {
  code = "RATE_UNAVAILABLE" as const;
  constructor(currency: string) {
    super(`Could not confirm the ${currency} to USD exchange rate. Please retry.`);
  }
}

async function usdRateMap(currencies: string[]): Promise<Map<string, number>> {
  const unique = [...new Set(currencies.map(parseCurrencyCode))];
  const rates = new Map<string, number>([["USD", 1]]);
  await Promise.all(
    unique.filter((c) => c !== "USD").map(async (c) => {
      const rate = await getExchangeRate(c, "USD");
      if (!rate || !Number.isFinite(rate) || rate <= 0) {
        throw new PayoutRateUnavailableError(c);
      }
      rates.set(c, rate);
    }),
  );
  return rates;
}

function monthRange(periodLabel: string): { gte: Date; lt: Date } {
  const [y, m] = periodLabel.split("-").map(Number);
  return { gte: new Date(Date.UTC(y, m - 1, 1)), lt: new Date(Date.UTC(y, m, 1)) };
}

// Read-only — figures out which rows a payout WOULD claim. Callers create
// the Payout row from the returned amount, then call linkClaimToPayout to
// actually commit the links (kept as two steps so the Payout's id exists
// before rows are stamped with it).
export async function claimUnclaimedRevenue(scope: ClaimScope): Promise<ClaimResult | null> {
  const organizerId = scope.organizerId;

  // Only online-checkout sales are payout-eligible; Box Office (manual) sales are not.
  const ticketWhere: Record<string, unknown> = { festival: { organizerId }, payoutId: null, status: "Confirmed", source: "checkout", organizerNet: { gt: 0 } };
  const submissionWhere: Record<string, unknown> = { organizerId, payoutId: null, totalPaid: { gt: 0 } };
  const donationWhere: Record<string, unknown> = { festival: { organizerId }, payoutId: null, status: "Received" };

  if (scope.type === "monthly") {
    const range = monthRange(scope.periodLabel);
    ticketWhere.createdAt = range;
    submissionWhere.submittedAt = range;
    donationWhere.createdAt = range;
  } else if (scope.type === "festival_end") {
    ticketWhere.festivalId = scope.festivalId;
    submissionWhere.festivalId = scope.festivalId;
    donationWhere.festivalId = scope.festivalId;
  }

  const [ticketOrders, submissions, donations] = await Promise.all([
    prisma.ticketOrder.findMany({ where: ticketWhere, orderBy: { createdAt: "asc" } }),
    prisma.submission.findMany({ where: submissionWhere, orderBy: { submittedAt: "asc" } }),
    prisma.donation.findMany({ where: donationWhere, orderBy: { createdAt: "asc" } }),
  ]);

  const rates = await usdRateMap([
    ...ticketOrders.map((o) => o.currency),
    ...submissions.map((s) => s.currency),
    ...donations.map((d) => d.currency),
  ]);
  const toUsd = (amount: number, currency: string) => {
    const code = parseCurrencyCode(currency);
    const rate = rates.get(code);
    if (!rate || !Number.isFinite(rate) || rate <= 0) throw new PayoutRateUnavailableError(code);
    return Math.round(amount * rate * 100) / 100;
  };

  type Candidate = { kind: "ticket" | "submission" | "donation"; id: string; date: Date; netUsd: number };
  const candidates: Candidate[] = [
    ...ticketOrders.map((o) => ({ kind: "ticket" as const, id: o.id, date: o.createdAt, netUsd: toUsd(Number(o.organizerNet), o.currency) })),
    ...submissions.map((s) => ({ kind: "submission" as const, id: s.id, date: s.submittedAt, netUsd: toUsd(Number(s.organizerNet), s.currency) })),
    // Donations have no per-record platform-fee snapshot (flat-rate
    // estimate only, same as organizer-payout-math.ts) — claim the full
    // amount; the flat commission is accounted for purely in the
    // organizer-facing balance display, not in what gets physically paid.
    ...donations.map((d) => ({ kind: "donation" as const, id: d.id, date: d.createdAt, netUsd: toUsd(Number(d.amount), d.currency) })),
  ];

  let selected = candidates;
  if (scope.type === "on_demand") {
    candidates.sort((a, b) => a.date.getTime() - b.date.getTime());
    selected = [];
    let running = 0;
    for (const c of candidates) {
      if (running >= scope.targetAmount) break;
      selected.push(c);
      running += c.netUsd;
    }
  }

  const claimedAmount = Math.round(selected.reduce((sum, c) => sum + c.netUsd, 0) * 100) / 100;
  if (claimedAmount <= 0) return null;

  const ticketOrderIds = selected.filter((c) => c.kind === "ticket").map((c) => c.id);
  const submissionIds = selected.filter((c) => c.kind === "submission").map((c) => c.id);
  const donationIds = selected.filter((c) => c.kind === "donation").map((c) => c.id);

  return { claimedAmount, ticketOrderIds, submissionIds, donationIds };
}

// Links already-selected rows to a newly-created Payout — kept separate from
// claimUnclaimedRevenue so callers can compute the claim, create the Payout
// row with the resulting amount, then commit the links in one go.
export async function linkClaimToPayout(payoutId: string, claim: ClaimResult) {
  await prisma.$transaction(async tx => {
    const payout = await tx.payout.findUniqueOrThrow({ where: { id: payoutId }, select: { organizerId: true } });
    const organizerId = payout.organizerId;
    const data = { payoutId };
    if (claim.ticketOrderIds.length) {
      const changed = await tx.ticketOrder.updateMany({ where: {
        id: { in: claim.ticketOrderIds }, festival: { organizerId }, source: "checkout",
        payoutId: null, status: "Confirmed", organizerNet: { gt: 0 },
      }, data });
      if (changed.count !== claim.ticketOrderIds.length) throw new Error("Ticket claim changed. Recalculate the payout.");
    }
    if (claim.submissionIds.length) {
      const changed = await tx.submission.updateMany({ where: {
        id: { in: claim.submissionIds }, organizerId, payoutId: null, totalPaid: { gt: 0 },
      }, data });
      if (changed.count !== claim.submissionIds.length) throw new Error("Submission claim changed. Recalculate the payout.");
    }
    if (claim.donationIds.length) {
      const changed = await tx.donation.updateMany({ where: {
        id: { in: claim.donationIds }, festival: { organizerId }, payoutId: null, status: "Received",
      }, data });
      if (changed.count !== claim.donationIds.length) throw new Error("Donation claim changed. Recalculate the payout.");
    }
  });
}

// Frees every row claimed by a rejected payout back to the organizer's
// available pool.
export async function releaseClaim(payoutId: string) {
  await prisma.$transaction([
    prisma.ticketOrder.updateMany({ where: { payoutId }, data: { payoutId: null } }),
    prisma.submission.updateMany({ where: { payoutId }, data: { payoutId: null } }),
    prisma.donation.updateMany({ where: { payoutId }, data: { payoutId: null } }),
  ]);
}

export type PayoutActionResult = { ok: true } | { ok: false; code: string; message: string };

// Shared transition logic used by both the single-payout admin routes
// (PATCH /api/v1/admin/payouts/[id], POST .../[id]/pay) and the bulk route
// (POST /api/v1/admin/payouts/bulk) so the two never drift.
export async function approvePayout(id: string, adminId: string): Promise<PayoutActionResult> {
  const payout = await prisma.payout.findUnique({ where: { id } });
  if (!payout) return { ok: false, code: "NOT_FOUND", message: "Payout not found." };
  if (payout.status !== "Pending") return { ok: false, code: "CONFLICT", message: `Payout is already ${payout.status}.` };

  let grossAmount = Number(payout.grossAmount);
  let feeAmount = Number(payout.feeAmount);
  let netAmount = Number(payout.netAmount);

  if (payout.type === "on_demand") {
    let availableBalance: number;
    try {
      ({ availableBalance } = await getOrganizerAvailableBalance(payout.organizerId));
    } catch (err) {
      if (err instanceof OrganizerTransactionRateUnavailableError) {
        return { ok: false, code: err.code, message: err.message };
      }
      throw err;
    }
    if (grossAmount > availableBalance) {
      return { ok: false, code: "INSUFFICIENT_BALANCE", message: `Organizer's available balance ($${availableBalance.toFixed(2)}) no longer covers this request.` };
    }
    let claim: ClaimResult | null;
    try {
      claim = await claimUnclaimedRevenue({ type: "on_demand", organizerId: payout.organizerId, targetAmount: grossAmount });
    } catch (err) {
      if (err instanceof PayoutRateUnavailableError) {
        return { ok: false, code: err.code, message: err.message };
      }
      throw err;
    }
    if (!claim) return { ok: false, code: "CONFLICT", message: "Nothing available to claim for this payout." };
    // claimUnclaimedRevenue claims whole rows, oldest first, until the
    // running total covers the target — it can never split a single row
    // across two payouts, so it can undershoot (if truly less revenue is
    // available than requested) or overshoot (the row that crosses the
    // target is claimed in full). Reconcile grossAmount/feeAmount/netAmount
    // to what was ACTUALLY claimed before finalizing, so an overshoot pays
    // the organizer for the full claimed amount instead of silently locking
    // the extra to this payout with nobody ever paid for it, and an
    // undershoot is caught here rather than approved anyway.
    if (claim.claimedAmount < grossAmount) {
      return {
        ok: false,
        code: "INSUFFICIENT_BALANCE",
        message: `Only $${claim.claimedAmount.toFixed(2)} of unclaimed revenue is actually available to cover this $${grossAmount.toFixed(2)} request.`,
      };
    }
    await linkClaimToPayout(id, claim);

    grossAmount = claim.claimedAmount;
    const feePct = Number(payout.feePct);
    feeAmount = Math.round(grossAmount * (feePct / 100) * 100) / 100;
    netAmount = Math.round((grossAmount - feeAmount) * 100) / 100;
  }

  await prisma.payout.update({
    where: { id },
    data: { status: "Approved", approvedAt: new Date(), approvedByAdminId: adminId, grossAmount, feeAmount, netAmount },
  });
  if (payout.sourceRequestId) {
    await prisma.organizerPayoutRequest.update({ where: { id: payout.sourceRequestId }, data: { status: "Approved" } });
  }
  await logActivity(prisma, {
    action: "payout.approve",
    actor: await actorFromUserId(prisma, adminId, "admin"),
    entityType: "Payout",
    entityId: id,
    summary: `Admin approved a ${payout.type} payout of ${formatMoney(netAmount, "USD")} (gross ${formatMoney(grossAmount, "USD")}).`,
    metadata: { organizerId: payout.organizerId, type: payout.type, grossAmount, feeAmount, netAmount },
  }).catch((err) => console.error("Failed to log payout.approve:", err));
  await notifyPayout(payout.organizerId, "Payout Approved", `Your payout of ${formatMoney(netAmount, "USD")} has been approved and will be paid soon.`);
  return { ok: true };
}

export async function rejectPayout(id: string, reason: string): Promise<PayoutActionResult> {
  const payout = await prisma.payout.findUnique({ where: { id } });
  if (!payout) return { ok: false, code: "NOT_FOUND", message: "Payout not found." };
  if (payout.status !== "Pending" && payout.status !== "Approved") {
    return { ok: false, code: "CONFLICT", message: `Payout is already ${payout.status}.` };
  }

  await releaseClaim(id);
  await prisma.payout.update({ where: { id }, data: { status: "Rejected", rejectedAt: new Date(), rejectedReason: reason } });
  if (payout.sourceRequestId) {
    await prisma.organizerPayoutRequest.update({ where: { id: payout.sourceRequestId }, data: { status: "Rejected" } });
  }
  await logActivity(prisma, {
    action: "payout.reject",
    actor: { id: null, role: "admin" },
    entityType: "Payout",
    entityId: id,
    summary: `Admin rejected a ${payout.type} payout of ${formatMoney(Number(payout.netAmount), "USD")}${reason ? ` — "${reason}"` : ""}.`,
    metadata: { organizerId: payout.organizerId, type: payout.type, reason, previousStatus: payout.status },
  }).catch((err) => console.error("Failed to log payout.reject:", err));
  await notifyPayout(payout.organizerId, "Payout Rejected", `Your payout request for ${formatMoney(Number(payout.netAmount), "USD")} was rejected${reason ? `: "${reason}"` : "."}`);
  return { ok: true };
}

export async function markPayoutPaid(id: string, adminId: string, referenceNote: string): Promise<PayoutActionResult> {
  const payout = await prisma.payout.findUnique({ where: { id } });
  if (!payout) return { ok: false, code: "NOT_FOUND", message: "Payout not found." };
  if (payout.status !== "Approved") {
    return { ok: false, code: "CONFLICT", message: `Payout must be Approved first (currently ${payout.status}).` };
  }

  await prisma.payout.update({ where: { id }, data: { status: "Paid", paidAt: new Date(), paidByAdminId: adminId, referenceNote } });
  if (payout.sourceRequestId) {
    await prisma.organizerPayoutRequest.update({ where: { id: payout.sourceRequestId }, data: { status: "Paid" } });
  }
  await logActivity(prisma, {
    action: "payout.paid",
    actor: await actorFromUserId(prisma, adminId, "admin"),
    entityType: "Payout",
    entityId: id,
    summary: `Admin marked a ${payout.type} payout of ${formatMoney(Number(payout.netAmount), "USD")} as paid (ref: ${referenceNote}).`,
    metadata: { organizerId: payout.organizerId, type: payout.type, netAmount: Number(payout.netAmount), referenceNote },
  }).catch((err) => console.error("Failed to log payout.paid:", err));
  await notifyPayout(payout.organizerId, "Payout Paid", `Your payout of ${formatMoney(Number(payout.netAmount), "USD")} has been sent. Reference: ${referenceNote}`);
  return { ok: true };
}
