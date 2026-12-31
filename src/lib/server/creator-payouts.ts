import { prisma } from "@/lib/auth";
import type { CreatorPayoutSettings, Prisma } from "@/generated/prisma/client";
import { getPayoutMethodExtras, type PayoutMethodExtras } from "@/lib/server/payout-method-extras";
import { createNotification } from "@/lib/notifications";
import { formatMoney } from "@/lib/currency";
import { logActivity, actorFromUserId } from "@/lib/activity-log";

export const AUTO_WITHDRAW_THRESHOLD = 50;

// Find-or-create the creator's payout settings row — mirrors
// ensurePayoutSettings() in src/lib/server/payout-settings.ts (organizer
// side). Defaults: preference "auto", method null (nothing saved yet).
export async function ensureCreatorPayoutSettings(userId: string) {
  const existing = await prisma.creatorPayoutSettings.findUnique({ where: { userId } });
  if (existing) return existing;
  return prisma.creatorPayoutSettings.create({ data: { userId } });
}

// A snapshot of wherever the money should actually go, taken at the moment
// a payout request is made — so a later edit to the creator's saved payout
// method never silently rewrites a request already in flight. Mirrors
// snapshotPayoutDestination() in src/lib/server/payouts.ts.
export function snapshotCreatorPayoutDestination(
  settings: CreatorPayoutSettings,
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

// The creator's real, server-authoritative available balance — the wallet
// credit (User.creatorWalletDebt, negative = credit) minus whatever's
// already reserved by withdrawal requests still awaiting admin action
// (Processing), so a second request can't be submitted against money
// that's already spoken for. Never trust a client-supplied balance figure
// when validating a withdrawal request.
export async function getCreatorAvailableBalance(
  creatorId: string,
  opts: { excludeRequestId?: string } = {},
): Promise<{ available: number; balance: number; owed: number }> {
  const [user, pending] = await Promise.all([
    prisma.user.findUniqueOrThrow({ where: { id: creatorId }, select: { creatorWalletDebt: true } }),
    prisma.creatorPayoutRequest.aggregate({
      where: { creatorId, status: "Processing", ...(opts.excludeRequestId ? { id: { not: opts.excludeRequestId } } : {}) },
      _sum: { amount: true },
    }),
  ]);
  const debt = Number(user.creatorWalletDebt);
  const balance = debt < 0 ? Math.round(Math.abs(debt) * 100) / 100 : 0;
  const owed = debt > 0 ? debt : 0;
  const reserved = Number(pending._sum.amount ?? 0);
  const available = Math.max(0, Math.round((balance - reserved) * 100) / 100);
  return { available, balance, owed };
}

// Links unclaimed CreatorEarning rows (oldest first) to a payout request
// once it's approved, purely so the request has a real "earnings by
// festival" breakdown to show — never re-derives the debited amount from
// this (that's the wallet ledger's job, see getCreatorAvailableBalance).
// Mirrors claimUnclaimedRevenue's on_demand mode in src/lib/server/payouts.ts.
async function claimCreatorEarnings(
  tx: Prisma.TransactionClient,
  creatorId: string,
  requestId: string,
  targetAmount: number,
) {
  const unclaimed = await tx.creatorEarning.findMany({
    where: { creatorId, payoutRequestId: null },
    orderBy: { createdAt: "asc" },
  });
  const selected: string[] = [];
  let running = 0;
  for (const e of unclaimed) {
    if (running >= targetAmount) break;
    selected.push(e.id);
    running += Number(e.netAmountUsd);
  }
  if (selected.length) {
    await tx.creatorEarning.updateMany({ where: { id: { in: selected } }, data: { payoutRequestId: requestId } });
  }
}

export class CreatorPayoutError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

// Creates a self-service on-demand withdrawal request. Nothing is debited
// from the wallet yet — that happens for real when an admin approves it
// (see approveCreatorPayout below), same timing as the organizer on-demand
// flow in src/lib/server/payouts.ts.
export async function requestCreatorPayout(creatorId: string, amount: number) {
  if (!(amount > 0)) throw new CreatorPayoutError(400, "INVALID_AMOUNT", "Enter a valid withdrawal amount.");

  const settings = await ensureCreatorPayoutSettings(creatorId);
  if (!settings.method) {
    throw new CreatorPayoutError(409, "NO_PAYOUT_METHOD", "Set up your payout method before requesting a withdrawal.");
  }

  const { available } = await getCreatorAvailableBalance(creatorId);
  if (amount > available) {
    throw new CreatorPayoutError(409, "INSUFFICIENT_BALANCE", `Amount can't exceed your available balance of $${available.toFixed(2)}.`);
  }

  const extras = await getPayoutMethodExtras("creator", creatorId);
  const request = await prisma.creatorPayoutRequest.create({
    data: {
      creatorId,
      type: "on_demand",
      amount,
      feePct: 0,
      feeAmount: 0,
      netAmount: amount,
      method: settings.method,
      destinationSnapshot: snapshotCreatorPayoutDestination(settings, extras),
    },
  });

  await logActivity(prisma, {
    action: "creator_payout.request",
    actor: await actorFromUserId(prisma, creatorId, "creator"),
    entityType: "CreatorPayoutRequest",
    entityId: request.id,
    summary: `A creator requested a ${formatMoney(amount, "USD")} withdrawal (${settings.method}).`,
    metadata: { amount, method: settings.method },
  }).catch((err) => console.error("Failed to log creator_payout.request:", err));

  await createNotification(prisma, {
    userId: creatorId,
    source: "System",
    title: "Withdrawal Requested",
    body: `Your withdrawal request for ${formatMoney(amount, "USD")} is now pending admin review.`,
    audience: "creator",
  });

  return request;
}

export type CreatorPayoutActionResult = { ok: true } | { ok: false; code: string; message: string };

// Shared transition logic used by the admin routes — mirrors
// approvePayout/rejectPayout/markPayoutPaid in src/lib/server/payouts.ts.
// Approval is where the money actually leaves the creator's wallet (there's
// no separate revenue ledger to "claim" from the way organizer payouts do —
// the wallet balance already is the ledger), "Paid" is just the admin
// attesting they sent it externally.
export async function approveCreatorPayout(id: string, adminId: string): Promise<CreatorPayoutActionResult> {
  const request = await prisma.creatorPayoutRequest.findUnique({ where: { id } });
  if (!request) return { ok: false, code: "NOT_FOUND", message: "Withdrawal request not found." };
  if (request.status !== "Processing") return { ok: false, code: "CONFLICT", message: `Request is already ${request.status}.` };

  const amount = Number(request.amount);

  try {
    await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "user" WHERE id = ${request.creatorId} FOR UPDATE`;
      const user = await tx.user.findUniqueOrThrow({ where: { id: request.creatorId }, select: { creatorWalletDebt: true } });
      const debt = Number(user.creatorWalletDebt);
      const balance = debt < 0 ? Math.round(Math.abs(debt) * 100) / 100 : 0;
      const otherPending = await tx.creatorPayoutRequest.aggregate({
        where: { creatorId: request.creatorId, status: "Processing", id: { not: id } },
        _sum: { amount: true },
      });
      const reserved = Number(otherPending._sum.amount ?? 0);
      const availableForThis = Math.max(0, Math.round((balance - reserved) * 100) / 100);
      if (amount > availableForThis) {
        throw new CreatorPayoutError(409, "INSUFFICIENT_BALANCE", `Creator's available balance ($${availableForThis.toFixed(2)}) no longer covers this request.`);
      }

      const claimed = await tx.creatorPayoutRequest.updateMany({
        where: { id, status: "Processing" },
        data: { status: "Approved", approvedAt: new Date(), approvedByAdminId: adminId },
      });
      if (claimed.count === 0) {
        throw new CreatorPayoutError(409, "CONFLICT", "Request is no longer pending approval.");
      }

      // Debit the wallet for real — this is what actually moves the money
      // out of the creator's available balance.
      await tx.user.update({ where: { id: request.creatorId }, data: { creatorWalletDebt: { increment: amount } } });
      // Attach the underlying earnings this request is paying out, oldest
      // first — a real breakdown for the Payouts tab, not itself part of
      // the balance math.
      await claimCreatorEarnings(tx, request.creatorId, id, amount);
    });
  } catch (err) {
    if (err instanceof CreatorPayoutError) return { ok: false, code: err.code, message: err.message };
    throw err;
  }

  await logActivity(prisma, {
    action: "creator_payout.approve",
    actor: await actorFromUserId(prisma, adminId, "admin"),
    entityType: "CreatorPayoutRequest",
    entityId: id,
    summary: `Admin approved a creator withdrawal of ${formatMoney(amount, "USD")}.`,
    metadata: { creatorId: request.creatorId, amount },
  }).catch((err) => console.error("Failed to log creator_payout.approve:", err));

  await createNotification(prisma, {
    userId: request.creatorId,
    source: "System",
    title: "Withdrawal Approved",
    body: `Your withdrawal of ${formatMoney(amount, "USD")} has been approved and will be paid soon.`,
    audience: "creator",
  });

  return { ok: true };
}

export async function rejectCreatorPayout(id: string, reason: string): Promise<CreatorPayoutActionResult> {
  const request = await prisma.creatorPayoutRequest.findUnique({ where: { id } });
  if (!request) return { ok: false, code: "NOT_FOUND", message: "Withdrawal request not found." };
  if (request.status !== "Processing" && request.status !== "Approved") {
    return { ok: false, code: "CONFLICT", message: `Request is already ${request.status}.` };
  }

  try {
    await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "user" WHERE id = ${request.creatorId} FOR UPDATE`;
      const claimed = await tx.creatorPayoutRequest.updateMany({
        where: { id, status: request.status },
        data: { status: "Rejected", rejectedAt: new Date(), rejectedReason: reason },
      });
      if (claimed.count === 0) {
        throw new CreatorPayoutError(409, "CONFLICT", "Request status changed before rejection could be applied.");
      }
      // An Approved request already debited the wallet — refund it since the
      // withdrawal never actually happened. A Processing request never
      // touched the wallet (see approveCreatorPayout), so there's nothing to
      // undo there.
      if (request.status === "Approved") {
        await tx.user.update({ where: { id: request.creatorId }, data: { creatorWalletDebt: { decrement: Number(request.amount) } } });
        await tx.creatorEarning.updateMany({ where: { payoutRequestId: id }, data: { payoutRequestId: null } });
      }
    });
  } catch (err) {
    if (err instanceof CreatorPayoutError) return { ok: false, code: err.code, message: err.message };
    throw err;
  }

  await logActivity(prisma, {
    action: "creator_payout.reject",
    actor: { id: null, role: "admin" },
    entityType: "CreatorPayoutRequest",
    entityId: id,
    summary: `Admin rejected a creator withdrawal of ${formatMoney(Number(request.amount), "USD")}${reason ? ` — "${reason}"` : ""}.`,
    metadata: { creatorId: request.creatorId, amount: Number(request.amount), reason, previousStatus: request.status },
  }).catch((err) => console.error("Failed to log creator_payout.reject:", err));

  await createNotification(prisma, {
    userId: request.creatorId,
    source: "System",
    title: "Withdrawal Rejected",
    body: `Your withdrawal request for ${formatMoney(Number(request.amount), "USD")} was rejected${reason ? `: "${reason}"` : "."}`,
    audience: "creator",
  });

  return { ok: true };
}

export async function markCreatorPayoutPaid(id: string, adminId: string, referenceNote: string): Promise<CreatorPayoutActionResult> {
  const request = await prisma.creatorPayoutRequest.findUnique({ where: { id } });
  if (!request) return { ok: false, code: "NOT_FOUND", message: "Withdrawal request not found." };
  if (request.status !== "Approved") {
    return { ok: false, code: "CONFLICT", message: `Request must be Approved first (currently ${request.status}).` };
  }

  await prisma.creatorPayoutRequest.update({
    where: { id },
    data: { status: "Paid", paidAt: new Date(), paidByAdminId: adminId, referenceNote },
  });

  await logActivity(prisma, {
    action: "creator_payout.paid",
    actor: await actorFromUserId(prisma, adminId, "admin"),
    entityType: "CreatorPayoutRequest",
    entityId: id,
    summary: `Admin marked a creator withdrawal of ${formatMoney(Number(request.netAmount), "USD")} as paid (ref: ${referenceNote}).`,
    metadata: { creatorId: request.creatorId, netAmount: Number(request.netAmount), referenceNote },
  }).catch((err) => console.error("Failed to log creator_payout.paid:", err));

  await createNotification(prisma, {
    userId: request.creatorId,
    source: "System",
    title: "Withdrawal Paid",
    body: `Your withdrawal of ${formatMoney(Number(request.netAmount), "USD")} has been sent. Reference: ${referenceNote}`,
    audience: "creator",
  });

  return { ok: true };
}
