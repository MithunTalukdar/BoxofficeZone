import { randomUUID } from "node:crypto";
import type { ClientSession, Db, MongoClient } from "mongodb";
import { lockUserInTx, withMongoTx } from "./client";
import { centsToDecimal128, decimalToString, MongoAppError, toCents, type BozDoc, type MoneyLike } from "./decimal";

export type WalletRole = "creator" | "organizer";

export function walletFieldForRole(role: WalletRole): "creatorWalletDebt" | "organizerWalletDebt" {
  return role === "creator" ? "creatorWalletDebt" : "organizerWalletDebt";
}

export interface WalletAdjustmentInput {
  userId: string;
  role: WalletRole;
  delta: MoneyLike;
  reason: string;
  adminId: string;
  rejectIfPositiveDebt?: boolean;
}

// Atomic signed wallet adjustment with exact Decimal128 balanceAfter + audit row.
export async function adjustWalletInTx(db: Db, session: ClientSession, input: WalletAdjustmentInput) {
  const deltaCents = toCents(input.delta);
  if (deltaCents === 0) {
    throw new MongoAppError(400, "INVALID_AMOUNT", "Amount must be non-zero.");
  }
  const field = walletFieldForRole(input.role);
  const locked = await lockUserInTx(db, session, input.userId);
  const currentCents = toCents(locked[field] as MoneyLike);
  if (input.rejectIfPositiveDebt && currentCents > 0) {
    throw new MongoAppError(
      409,
      "OUTSTANDING_BALANCE",
      "Clear your outstanding wallet balance before making another wallet purchase.",
    );
  }
  const nextBalance = centsToDecimal128(currentCents + deltaCents);
  const roundedDelta = centsToDecimal128(deltaCents);
  const now = new Date();

  await db.collection<BozDoc>("user").updateOne(
    { _id: input.userId },
    { $set: { [field]: nextBalance, updatedAt: now } },
    { session },
  );

  const id = randomUUID();
  const adjustment = {
    _id: id,
    id,
    userId: input.userId,
    role: input.role,
    delta: roundedDelta,
    reason: input.reason,
    balanceAfter: nextBalance,
    adminId: input.adminId,
    createdAt: now,
  };
  await db.collection<BozDoc>("wallet_adjustment").insertOne(adjustment, { session });
  return { balanceAfter: nextBalance, adjustment };
}

export async function adjustWallet(client: MongoClient, db: Db, input: WalletAdjustmentInput) {
  return withMongoTx(client, (session) => adjustWalletInTx(db, session, input));
}

export interface AwardPrizeInput {
  organizerId: string;
  submissionId: string;
  amount: MoneyLike;
  currency?: string;
  selectionStatus?: string;
  paidVia?: "wallet" | "paypal" | "razorpay";
  platformFeeRate?: number;
  usdRate?: number;
  paypalOrderId?: string | null;
  paypalCaptureId?: string | null;
  razorpayOrderId?: string | null;
  razorpayPaymentId?: string | null;
}

// Atomic MongoDB port of Batch 92/93 awardSubmissionPrize().
export async function awardPrizeInTx(db: Db, session: ClientSession, input: AwardPrizeInput) {
  const grossCents = toCents(input.amount);
  if (grossCents <= 0) throw new MongoAppError(400, "INVALID_AMOUNT", "Prize amount must be positive.");
  const currency = input.currency ?? "USD";
  const paidVia = input.paidVia ?? "wallet";
  const platformFeeRate = input.platformFeeRate ?? 0.1;
  const usdRate = input.usdRate ?? 1;
  if (!(usdRate > 0) || !Number.isFinite(usdRate)) {
    throw new MongoAppError(503, "RATE_UNAVAILABLE", "Could not confirm the exchange rate. Please retry.");
  }

  const org = await lockUserInTx(db, session, input.organizerId);

  if (paidVia === "paypal" && (input.paypalCaptureId || input.paypalOrderId)) {
    const clauses = [
      ...(input.paypalCaptureId ? [{ paypalCaptureId: input.paypalCaptureId }] : []),
      ...(input.paypalOrderId ? [{ paypalOrderId: input.paypalOrderId }] : []),
    ];
    if (await db.collection<BozDoc>("creator_earning").findOne({ $or: clauses }, { session, projection: { _id: 1 } })) {
      throw new MongoAppError(409, "PAYMENT_ALREADY_USED", "This payment reference has already been used.");
    }
  } else if (paidVia === "razorpay" && (input.razorpayPaymentId || input.razorpayOrderId)) {
    const clauses = [
      ...(input.razorpayPaymentId ? [{ razorpayPaymentId: input.razorpayPaymentId }] : []),
      ...(input.razorpayOrderId ? [{ razorpayOrderId: input.razorpayOrderId }] : []),
    ];
    if (await db.collection<BozDoc>("creator_earning").findOne({ $or: clauses }, { session, projection: { _id: 1 } })) {
      throw new MongoAppError(409, "PAYMENT_ALREADY_USED", "This payment reference has already been used.");
    }
  }

  const orgDebtCents = toCents(org.organizerWalletDebt as MoneyLike);
  const orgCreditCents = currency === "USD" ? Math.max(0, -orgDebtCents) : 0;
  const walletCents = Math.min(orgCreditCents, grossCents);
  const gatewayCents = grossCents - walletCents;

  if (gatewayCents > 1 && paidVia === "wallet") {
    throw new MongoAppError(409, "INSUFFICIENT_WALLET_BALANCE", "Wallet credit does not cover this prize.");
  }

  const now = new Date();
  const claimed = await db.collection<BozDoc>("submission").findOneAndUpdate(
    {
      _id: input.submissionId,
      organizerId: input.organizerId,
      prizeCreditedAt: null,
      submissionStatus: { $ne: "Withdrawn" },
    },
    {
      $set: {
        prizeAmount: centsToDecimal128(grossCents),
        prizeCurrency: currency,
        prizeAwardedAt: now,
        prizeCreditedAt: now,
        selectionStatus: input.selectionStatus ?? "Winner",
        updatedAt: now,
      },
    },
    { session, returnDocument: "after" },
  );
  if (!claimed) {
    throw new MongoAppError(409, "ALREADY_AWARDED", "A prize has already been credited or submission withdrawn.");
  }

  if (walletCents > 0) {
    await db.collection<BozDoc>("user").updateOne(
      { _id: input.organizerId },
      { $set: { organizerWalletDebt: centsToDecimal128(orgDebtCents + walletCents), updatedAt: now } },
      { session },
    );
  }

  const creatorId = String(claimed.creatorId);
  const creator = await lockUserInTx(db, session, creatorId);
  const feeCents = Math.round(grossCents * platformFeeRate);
  const netCents = grossCents - feeCents;
  const netUsdCents = Math.round(netCents * usdRate);
  const creatorDebtCents = toCents(creator.creatorWalletDebt as MoneyLike);

  await db.collection<BozDoc>("user").updateOne(
    { _id: creatorId },
    { $set: { creatorWalletDebt: centsToDecimal128(creatorDebtCents - netUsdCents), updatedAt: now } },
    { session },
  );

  const earningId = randomUUID();
  const earning = {
    _id: earningId,
    id: earningId,
    creatorId,
    submissionId: input.submissionId,
    festivalId: claimed.festivalId,
    grossAmount: centsToDecimal128(grossCents),
    platformFee: centsToDecimal128(feeCents),
    netAmount: centsToDecimal128(netCents),
    currency,
    netAmountUsd: centsToDecimal128(netUsdCents),
    paidVia: input.paypalCaptureId || input.razorpayPaymentId ? paidVia : "wallet",
    organizerWalletAmount: centsToDecimal128(walletCents),
    organizerGatewayAmount: centsToDecimal128(gatewayCents),
    paypalOrderId: input.paypalOrderId ?? null,
    paypalCaptureId: input.paypalCaptureId ?? null,
    razorpayOrderId: input.razorpayOrderId ?? null,
    razorpayPaymentId: input.razorpayPaymentId ?? null,
    createdAt: now,
  };
  await db.collection<BozDoc>("creator_earning").insertOne(earning, { session });
  return { submission: claimed, earning };
}

export async function approveCreatorPayoutInTx(
  db: Db,
  session: ClientSession,
  input: { payoutRequestId: string; adminId: string },
) {
  const reqDoc = await db.collection<BozDoc>("creator_payout_request").findOne({ _id: input.payoutRequestId }, { session });
  if (!reqDoc) throw new MongoAppError(404, "NOT_FOUND", "Withdrawal request not found.");
  if (reqDoc.status !== "Processing") {
    throw new MongoAppError(409, "CONFLICT", `Request is already ${String(reqDoc.status)}.`);
  }

  const creatorId = String(reqDoc.creatorId);
  const creator = await lockUserInTx(db, session, creatorId);
  const amountCents = toCents(reqDoc.amount as MoneyLike);
  const debtCents = toCents(creator.creatorWalletDebt as MoneyLike);
  const balanceCents = debtCents < 0 ? Math.abs(debtCents) : 0;

  const [pending] = await db
    .collection<BozDoc>("creator_payout_request")
    .aggregate(
      [
        { $match: { creatorId, status: "Processing", _id: { $ne: input.payoutRequestId } } },
        { $group: { _id: null, total: { $sum: "$amount" } } },
      ],
      { session },
    )
    .toArray();
  const reservedCents = toCents(pending?.total as MoneyLike);
  const availableCents = Math.max(0, balanceCents - reservedCents);
  if (amountCents > availableCents) {
    throw new MongoAppError(409, "INSUFFICIENT_BALANCE", "Creator available balance no longer covers this request.");
  }

  const now = new Date();
  const claimed = await db.collection<BozDoc>("creator_payout_request").updateOne(
    { _id: input.payoutRequestId, status: "Processing" },
    { $set: { status: "Approved", approvedAt: now, approvedByAdminId: input.adminId } },
    { session },
  );
  if (claimed.modifiedCount !== 1) {
    throw new MongoAppError(409, "CONFLICT", "Request is no longer pending approval.");
  }

  await db.collection<BozDoc>("user").updateOne(
    { _id: creatorId },
    { $set: { creatorWalletDebt: centsToDecimal128(debtCents + amountCents), updatedAt: now } },
    { session },
  );
  return { ok: true, amount: centsToDecimal128(amountCents) };
}

export async function rejectCreatorPayoutInTx(
  db: Db,
  session: ClientSession,
  input: { payoutRequestId: string; reason: string },
) {
  const reqDoc = await db.collection<BozDoc>("creator_payout_request").findOne({ _id: input.payoutRequestId }, { session });
  if (!reqDoc) throw new MongoAppError(404, "NOT_FOUND", "Withdrawal request not found.");
  if (reqDoc.status !== "Processing" && reqDoc.status !== "Approved") {
    throw new MongoAppError(409, "CONFLICT", `Request is already ${String(reqDoc.status)}.`);
  }

  const creatorId = String(reqDoc.creatorId);
  const creator = await lockUserInTx(db, session, creatorId);
  const now = new Date();
  const claimed = await db.collection<BozDoc>("creator_payout_request").updateOne(
    { _id: input.payoutRequestId, status: reqDoc.status },
    { $set: { status: "Rejected", rejectedAt: now, rejectedReason: input.reason } },
    { session },
  );
  if (claimed.modifiedCount !== 1) {
    throw new MongoAppError(409, "CONFLICT", "Request status changed before rejection could be applied.");
  }

  if (reqDoc.status === "Approved") {
    const refundCents = toCents(reqDoc.amount as MoneyLike);
    const nextDebt = centsToDecimal128(toCents(creator.creatorWalletDebt as MoneyLike) - refundCents);
    await db.collection<BozDoc>("user").updateOne(
      { _id: creatorId },
      { $set: { creatorWalletDebt: nextDebt, updatedAt: now } },
      { session },
    );
    await db.collection<BozDoc>("creator_earning").updateMany(
      { payoutRequestId: input.payoutRequestId },
      { $set: { payoutRequestId: null } },
      { session },
    );
  }
  return { ok: true, previousStatus: String(reqDoc.status) };
}

// Atomic MongoDB port of Batch 93 settleOrganizerDebtFromRevenue().
export async function settleOrganizerDebtInTx(
  db: Db,
  session: ClientSession,
  input: { organizerId: string; revenueUsd: MoneyLike },
) {
  const revenueCents = toCents(input.revenueUsd);
  if (revenueCents <= 0) return { settled: "0.00" };
  const user = await lockUserInTx(db, session, input.organizerId);
  const debtCents = toCents(user.organizerWalletDebt as MoneyLike);
  if (debtCents <= 0) return { settled: "0.00" };

  const settledCents = Math.min(debtCents, revenueCents);
  const nextBalance = centsToDecimal128(debtCents - settledCents);
  const now = new Date();
  await db.collection<BozDoc>("user").updateOne(
    { _id: input.organizerId },
    { $set: { organizerWalletDebt: nextBalance, updatedAt: now } },
    { session },
  );
  const id = randomUUID();
  await db.collection<BozDoc>("wallet_adjustment").insertOne(
    {
      _id: id,
      id,
      userId: input.organizerId,
      role: "organizer",
      delta: centsToDecimal128(-settledCents),
      reason: "Auto-settled from incoming revenue",
      balanceAfter: nextBalance,
      adminId: "system",
      createdAt: now,
    },
    { session },
  );
  return { settled: decimalToString(centsToDecimal128(settledCents)), balanceAfter: decimalToString(nextBalance) };
}

// Atomic ticket hold/purchase decrement equivalent of `ticket_type FOR UPDATE`.
export async function claimTicketInventoryInTx(
  db: Db,
  session: ClientSession,
  input: { ticketTypeId: string; festivalId: string; quantity: number },
) {
  if (!Number.isInteger(input.quantity) || input.quantity <= 0) {
    throw new MongoAppError(400, "INVALID_QUANTITY", "Quantity must be a positive integer.");
  }
  const ticketType = await db.collection<BozDoc>("ticket_type").findOne(
    { _id: input.ticketTypeId, festivalId: input.festivalId },
    { session },
  );
  if (!ticketType) {
    throw new MongoAppError(404, "NOT_FOUND", "Ticket type not found.");
  }
  const qtyLimit = typeof ticketType.quantity === "number" ? ticketType.quantity : null;
  if (qtyLimit === null) {
    return ticketType;
  }
  const updated = await db.collection<BozDoc>("ticket_type").findOneAndUpdate(
    {
      _id: input.ticketTypeId,
      festivalId: input.festivalId,
      $expr: { $lte: [{ $add: [{ $ifNull: ["$soldCount", 0] }, input.quantity] }, "$quantity"] },
    },
    { $inc: { soldCount: input.quantity } },
    { session, returnDocument: "after" },
  );
  if (!updated) {
    throw new MongoAppError(409, "SOLD_OUT", "Not enough tickets remain for this pass.");
  }
  return updated;
}
