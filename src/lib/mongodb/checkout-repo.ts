import { randomUUID } from "node:crypto";
import type { ClientSession, Db } from "mongodb";
import { lockUserInTx } from "./client";
import {
  centsToDecimal128,
  decimalToNumber,
  decimalToString,
  MongoAppError,
  toCents,
  type BozDoc,
  type MoneyLike,
} from "./decimal";
import { settleOrganizerDebtInTx } from "./finance-repo";

export async function lockDocInTx(
  db: Db,
  session: ClientSession,
  collection: string,
  id: string,
  notFoundMessage = "Record not found.",
): Promise<BozDoc> {
  const doc = await db.collection<BozDoc>(collection).findOneAndUpdate(
    { _id: id },
    { $inc: { _bozLockVersion: 1 } },
    { session, returnDocument: "after" },
  );
  if (!doc) throw new MongoAppError(404, "NOT_FOUND", notFoundMessage);
  return doc;
}

export async function computeTicketAvailabilityInTx(
  db: Db,
  session: ClientSession,
  ticketTypeId: string,
  excludeHoldId?: string | null,
): Promise<{ capacity: number; sold: number; held: number; available: number }> {
  const tt = await lockDocInTx(db, session, "ticket_type", ticketTypeId, "Ticket type not found.");
  const capacity = Number(tt.quantity ?? 0);
  const now = new Date();

  const [orderAgg, holdAgg] = await Promise.all([
    db.collection<BozDoc>("ticket_order").aggregate(
      [
        { $match: { ticketTypeId, status: { $ne: "Refunded" } } },
        {
          $group: {
            _id: null,
            net: {
              $sum: {
                $max: [0, { $subtract: [{ $ifNull: ["$quantity", 0] }, { $ifNull: ["$refundedQuantity", 0] }] }],
              },
            },
          },
        },
      ],
      { session },
    ).toArray(),
    db.collection<BozDoc>("ticket_hold").aggregate(
      [
        {
          $match: {
            ticketTypeId,
            expiresAt: { $gt: now },
            ...(excludeHoldId ? { holdId: { $ne: excludeHoldId } } : {}),
          },
        },
        { $group: { _id: null, total: { $sum: { $ifNull: ["$quantity", 0] } } } },
      ],
      { session },
    ).toArray(),
  ]);

  const sold = Number(orderAgg[0]?.net ?? 0);
  const held = Number(holdAgg[0]?.total ?? 0);
  return { capacity, sold, held, available: Math.max(0, capacity - sold - held) };
}

export async function holdTicketsInTx(
  db: Db,
  session: ClientSession,
  input: {
    holdId: string;
    ticketTypeId: string;
    quantity: number;
    cartHash: string;
    buyerHash: string;
    ttlMs?: number;
  },
) {
  if (!Number.isInteger(input.quantity) || input.quantity <= 0) {
    throw new MongoAppError(400, "INVALID_QUANTITY", "Quantity must be a positive integer.");
  }
  const avail = await computeTicketAvailabilityInTx(db, session, input.ticketTypeId, input.holdId);
  if (input.quantity > avail.available) {
    throw new MongoAppError(409, "SOLD_OUT", "Not enough tickets remain for this pass.");
  }
  const expiresAt = new Date(Date.now() + (input.ttlMs ?? 10 * 60_000));
  const id = `${input.holdId}:${input.ticketTypeId}`;
  await db.collection<BozDoc>("ticket_hold").replaceOne(
    { _id: id },
    {
      _id: id,
      holdId: input.holdId,
      ticketTypeId: input.ticketTypeId,
      quantity: input.quantity,
      cartHash: input.cartHash,
      buyerHash: input.buyerHash,
      expiresAt,
    },
    { session, upsert: true },
  );
  return { holdId: input.holdId, expiresAt, remainingAfterHold: avail.available - input.quantity };
}

export async function releaseExpiredTicketHolds(db: Db): Promise<number> {
  const res = await db.collection<BozDoc>("ticket_hold").deleteMany({ expiresAt: { $lte: new Date() } });
  return res.deletedCount;
}

export async function claimSubmissionBatchItemInTx(
  db: Db,
  session: ClientSession,
  input: { batchItemId: string; submissionId: string },
) {
  const claimed = await db.collection<BozDoc>("submission_payment_batch_item").findOneAndUpdate(
    { _id: input.batchItemId, claimed: false },
    { $set: { claimed: true, submissionId: input.submissionId, claimedAt: new Date() } },
    { session, returnDocument: "after" },
  );
  if (!claimed) {
    throw new MongoAppError(409, "BATCH_ITEM_ALREADY_CLAIMED", "This payment item has already been claimed.");
  }
  return claimed;
}

export async function createMarketingBookingInTx(
  db: Db,
  session: ClientSession,
  input: {
    userId: string;
    role: "creator" | "organizer";
    serviceId: string;
    slotsPerUnit: number;
    startDate: Date;
    endDate: Date;
    total: MoneyLike;
    currency?: string;
    paidVia: "wallet" | "paypal" | "razorpay";
    paypalOrderId?: string | null;
    paypalCaptureId?: string | null;
    razorpayOrderId?: string | null;
    razorpayPaymentId?: string | null;
  },
) {
  const currency = input.currency ?? "USD";
  const totalCents = toCents(input.total);
  if (totalCents < 0) throw new MongoAppError(400, "INVALID_AMOUNT", "Invalid booking total.");

  // Serialize wallet + slot claims cleanly inside the replica-set tx.
  const user = await lockUserInTx(db, session, input.userId);
  await lockDocInTx(db, session, "marketing_service", input.serviceId, "Marketing service not found.");

  if (input.paidVia === "paypal" && (input.paypalCaptureId || input.paypalOrderId)) {
    const clauses = [
      ...(input.paypalCaptureId ? [{ paypalCaptureId: input.paypalCaptureId }] : []),
      ...(input.paypalOrderId ? [{ paypalOrderId: input.paypalOrderId }] : []),
    ];
    if (await db.collection<BozDoc>("marketing_booking").findOne({ $or: clauses }, { session, projection: { _id: 1 } })) {
      throw new MongoAppError(409, "PAYMENT_ALREADY_USED", "This payment reference has already been used for another booking.");
    }
  } else if (input.paidVia === "razorpay" && (input.razorpayPaymentId || input.razorpayOrderId)) {
    const clauses = [
      ...(input.razorpayPaymentId ? [{ razorpayPaymentId: input.razorpayPaymentId }] : []),
      ...(input.razorpayOrderId ? [{ razorpayOrderId: input.razorpayOrderId }] : []),
    ];
    if (await db.collection<BozDoc>("marketing_booking").findOne({ $or: clauses }, { session, projection: { _id: 1 } })) {
      throw new MongoAppError(409, "PAYMENT_ALREADY_USED", "This payment reference has already been used for another booking.");
    }
  }

  const overlapping = await db.collection<BozDoc>("marketing_booking").countDocuments(
    {
      serviceId: input.serviceId,
      status: { $in: ["pending", "approved"] },
      startDate: { $lt: input.endDate },
      endDate: { $gt: input.startDate },
    },
    { session },
  );
  if (overlapping >= input.slotsPerUnit) {
    throw new MongoAppError(409, "UNAVAILABLE", "That date is no longer available for this service.");
  }

  const field = input.role === "creator" ? "creatorWalletDebt" : "organizerWalletDebt";
  const debtCents = toCents(user[field] as MoneyLike);
  const creditCents = currency === "USD" ? Math.max(0, -debtCents) : 0;
  const walletCents = Math.min(creditCents, totalCents);
  const gatewayCents = totalCents - walletCents;

  if (gatewayCents > 1 && input.paidVia === "wallet") {
    throw new MongoAppError(409, "INSUFFICIENT_WALLET_BALANCE", "Wallet credit does not cover this booking.");
  }

  const now = new Date();
  if (walletCents > 0) {
    await db.collection<BozDoc>("user").updateOne(
      { _id: input.userId },
      { $set: { [field]: centsToDecimal128(debtCents + walletCents), updatedAt: now } },
      { session },
    );
  }

  const id = randomUUID();
  const booking = {
    _id: id,
    id,
    serviceId: input.serviceId,
    userId: input.userId,
    role: input.role,
    startDate: input.startDate,
    endDate: input.endDate,
    price: centsToDecimal128(totalCents),
    currency,
    paidVia: input.paypalCaptureId || input.razorpayPaymentId ? input.paidVia : "wallet",
    walletAmount: centsToDecimal128(walletCents),
    gatewayAmount: centsToDecimal128(gatewayCents),
    paypalOrderId: input.paypalOrderId ?? null,
    paypalCaptureId: input.paypalCaptureId ?? null,
    razorpayOrderId: input.razorpayOrderId ?? null,
    razorpayPaymentId: input.razorpayPaymentId ?? null,
    status: "pending",
    createdAt: now,
  };
  await db.collection<BozDoc>("marketing_booking").insertOne(booking, { session });
  return booking;
}

export async function recordDonationInTx(
  db: Db,
  session: ClientSession,
  input: {
    festivalId: string;
    organizerId: string;
    donorId?: string | null;
    amount: MoneyLike;
    usdAmount: MoneyLike;
    currency?: string;
    paidVia: "wallet" | "paypal" | "razorpay";
    paypalOrderId?: string | null;
    paypalCaptureId?: string | null;
    razorpayOrderId?: string | null;
    razorpayPaymentId?: string | null;
  },
) {
  const amountCents = toCents(input.amount);
  const usdCents = toCents(input.usdAmount);
  if (amountCents <= 0 || usdCents <= 0) {
    throw new MongoAppError(400, "INVALID_AMOUNT", "Donation amount must be positive.");
  }

  if (input.paidVia === "paypal" && input.paypalCaptureId) {
    const existing = await db.collection<BozDoc>("donation").findOne({ paypalCaptureId: input.paypalCaptureId }, { session });
    if (existing) return existing;
  } else if (input.paidVia === "razorpay" && input.razorpayPaymentId) {
    const existing = await db.collection<BozDoc>("donation").findOne({ razorpayPaymentId: input.razorpayPaymentId }, { session });
    if (existing) return existing;
  }

  const now = new Date();
  if (input.paidVia === "wallet") {
    if (!input.donorId) throw new MongoAppError(401, "UNAUTHENTICATED", "Sign in to donate from your wallet.");
    const donor = await lockUserInTx(db, session, input.donorId);
    const creditCents = -toCents(donor.creatorWalletDebt as MoneyLike);
    if (creditCents <= 0 || usdCents > creditCents) {
      throw new MongoAppError(409, "INSUFFICIENT_WALLET_BALANCE", "Your wallet balance is insufficient for this donation.");
    }
    await db.collection<BozDoc>("user").updateOne(
      { _id: input.donorId },
      { $set: { creatorWalletDebt: centsToDecimal128(-creditCents + usdCents), updatedAt: now } },
      { session },
    );
  }

  const id = randomUUID();
  const donation = {
    _id: id,
    id,
    festivalId: input.festivalId,
    donorId: input.donorId ?? null,
    amount: centsToDecimal128(amountCents),
    currency: input.currency ?? "USD",
    paidVia: input.paidVia,
    paypalOrderId: input.paypalOrderId ?? null,
    paypalCaptureId: input.paypalCaptureId ?? null,
    razorpayOrderId: input.razorpayOrderId ?? null,
    razorpayPaymentId: input.razorpayPaymentId ?? null,
    status: "Received",
    createdAt: now,
  };
  await db.collection<BozDoc>("donation").insertOne(donation, { session });
  await settleOrganizerDebtInTx(db, session, { organizerId: input.organizerId, revenueUsd: centsToDecimal128(usdCents) });
  return donation;
}

export async function purchaseInviteCreditsInTx(
  db: Db,
  session: ClientSession,
  input: {
    organizerId: string;
    credits: number;
    billing: "monthly" | "annual";
    amountUsd: MoneyLike;
    currency?: string;
    chargedAmount?: MoneyLike;
    paidVia: "wallet" | "paypal" | "razorpay";
    paypalOrderId?: string | null;
    paypalCaptureId?: string | null;
    razorpayOrderId?: string | null;
    razorpayPaymentId?: string | null;
  },
) {
  const amountCents = toCents(input.amountUsd);
  const chargedCents = toCents(input.chargedAmount ?? input.amountUsd);
  const org = await lockUserInTx(db, session, input.organizerId);

  if (input.paidVia === "wallet" && toCents(org.organizerWalletDebt as MoneyLike) > 0) {
    throw new MongoAppError(409, "OUTSTANDING_BALANCE", "Clear your outstanding wallet balance before choosing Pay Later.");
  }
  if (input.paidVia === "paypal" && input.paypalCaptureId) {
    const existing = await db.collection<BozDoc>("invite_credit_purchase").findOne({ paypalCaptureId: input.paypalCaptureId }, { session });
    if (existing) return existing;
  } else if (input.paidVia === "razorpay" && input.razorpayPaymentId) {
    const existing = await db.collection<BozDoc>("invite_credit_purchase").findOne({ razorpayPaymentId: input.razorpayPaymentId }, { session });
    if (existing) return existing;
  }

  const now = new Date();
  if (input.paidVia === "wallet") {
    const nextDebt = centsToDecimal128(toCents(org.organizerWalletDebt as MoneyLike) + amountCents);
    await db.collection<BozDoc>("user").updateOne(
      { _id: input.organizerId },
      { $set: { organizerWalletDebt: nextDebt, updatedAt: now } },
      { session },
    );
  }

  const id = randomUUID();
  const doc = {
    _id: id,
    id,
    organizerId: input.organizerId,
    credits: input.credits,
    creditsUsed: 0,
    source: "purchase",
    billing: input.billing,
    amount: centsToDecimal128(amountCents),
    currency: input.currency ?? "USD",
    chargedAmount: centsToDecimal128(chargedCents),
    paidVia: input.paidVia,
    paypalOrderId: input.paypalOrderId ?? null,
    paypalCaptureId: input.paypalCaptureId ?? null,
    razorpayOrderId: input.razorpayOrderId ?? null,
    razorpayPaymentId: input.razorpayPaymentId ?? null,
    purchasedAt: now,
  };
  await db.collection<BozDoc>("invite_credit_purchase").insertOne(doc, { session });
  return doc;
}

export async function purchaseStreamingPlanInTx(
  db: Db,
  session: ClientSession,
  input: {
    organizerId: string;
    planId: string;
    storageGB: number;
    priceUsd: MoneyLike;
    paidVia: "wallet" | "paypal" | "razorpay";
    paypalOrderId?: string | null;
    paypalCaptureId?: string | null;
    razorpayOrderId?: string | null;
    razorpayPaymentId?: string | null;
  },
) {
  const priceCents = toCents(input.priceUsd);
  const org = await lockUserInTx(db, session, input.organizerId);

  if (input.paidVia === "paypal" && (input.paypalCaptureId || input.paypalOrderId)) {
    const clauses = [
      ...(input.paypalCaptureId ? [{ paypalCaptureId: input.paypalCaptureId }] : []),
      ...(input.paypalOrderId ? [{ paypalOrderId: input.paypalOrderId }] : []),
    ];
    if (await db.collection<BozDoc>("organizer_streaming_plan").findOne({ $or: clauses }, { session, projection: { _id: 1 } })) {
      throw new MongoAppError(409, "PAYMENT_ALREADY_USED", "This payment reference has already been used.");
    }
  } else if (input.paidVia === "razorpay" && (input.razorpayPaymentId || input.razorpayOrderId)) {
    const clauses = [
      ...(input.razorpayPaymentId ? [{ razorpayPaymentId: input.razorpayPaymentId }] : []),
      ...(input.razorpayOrderId ? [{ razorpayOrderId: input.razorpayOrderId }] : []),
    ];
    if (await db.collection<BozDoc>("organizer_streaming_plan").findOne({ $or: clauses }, { session, projection: { _id: 1 } })) {
      throw new MongoAppError(409, "PAYMENT_ALREADY_USED", "This payment reference has already been used.");
    }
  }

  const now = new Date();
  if (input.paidVia === "wallet") {
    const debtCents = toCents(org.organizerWalletDebt as MoneyLike);
    if (debtCents > 0) {
      throw new MongoAppError(409, "OUTSTANDING_BALANCE", "Clear your outstanding wallet balance before choosing Pay Later.");
    }
    await db.collection<BozDoc>("user").updateOne(
      { _id: input.organizerId },
      { $set: { organizerWalletDebt: centsToDecimal128(debtCents + priceCents), updatedAt: now } },
      { session },
    );
  }

  const existing = await db.collection<BozDoc>("organizer_streaming_plan").findOne(
    { organizerId: input.organizerId },
    { session, projection: { _id: 1 } },
  );
  const id = existing?._id ?? randomUUID();
  const payload = {
    organizerId: input.organizerId,
    planId: input.planId,
    storageGB: input.storageGB,
    price: centsToDecimal128(priceCents),
    paidVia: input.paidVia,
    paypalOrderId: input.paidVia === "paypal" ? input.paypalOrderId ?? null : null,
    paypalCaptureId: input.paypalCaptureId ?? null,
    razorpayOrderId: input.paidVia === "razorpay" ? input.razorpayOrderId ?? null : null,
    razorpayPaymentId: input.razorpayPaymentId ?? null,
    purchasedAt: now,
  };
  await db.collection<BozDoc>("organizer_streaming_plan").replaceOne(
    { _id: id },
    { _id: id, id, ...payload },
    { session, upsert: true },
  );
  return { _id: id, id, ...payload };
}

export async function decideRefundRequestInTx(
  db: Db,
  session: ClientSession,
  input: {
    refundRequestId: string;
    adminId: string;
    decision: "approve" | "reject";
    approvedAmountUsd?: MoneyLike;
    organizerClawbackUsd?: MoneyLike;
    refundToBuyerWalletUserId?: string | null;
    organizerId?: string | null;
    note?: string | null;
  },
) {
  const reqDoc = await db.collection<BozDoc>("refund_request").findOne({ _id: input.refundRequestId }, { session });
  if (!reqDoc) throw new MongoAppError(404, "NOT_FOUND", "Refund request not found.");
  if (reqDoc.status !== "pending_admin") {
    throw new MongoAppError(409, "CONFLICT", `Refund request is already ${String(reqDoc.status)}.`);
  }

  const now = new Date();
  const nextStatus = input.decision === "approve" ? "refunded" : "rejected_by_admin";
  const claimed = await db.collection<BozDoc>("refund_request").updateOne(
    { _id: input.refundRequestId, status: "pending_admin" },
    {
      $set: {
        status: nextStatus,
        adminDecisionAt: now,
        adminDecisionById: input.adminId,
        adminNote: input.note ?? null,
        ...(input.decision === "approve"
          ? { approvedAmount: centsToDecimal128(toCents(input.approvedAmountUsd ?? 0)), refundedAt: now }
          : {}),
      },
    },
    { session },
  );
  if (claimed.modifiedCount !== 1) {
    throw new MongoAppError(409, "CONFLICT", "Refund request status changed concurrently.");
  }

  if (input.decision === "approve") {
    const lockIds = [
      ...new Set([
        ...(input.refundToBuyerWalletUserId ? [input.refundToBuyerWalletUserId] : []),
        ...(input.organizerId ? [input.organizerId] : []),
      ]),
    ].sort();
    const locked = new Map<string, BozDoc>();
    for (const uid of lockIds) {
      locked.set(uid, await lockUserInTx(db, session, uid));
    }

    const creditCents = toCents(input.approvedAmountUsd ?? 0);
    if (input.refundToBuyerWalletUserId && creditCents > 0) {
      const buyer = locked.get(input.refundToBuyerWalletUserId)!;
      await db.collection<BozDoc>("user").updateOne(
        { _id: input.refundToBuyerWalletUserId },
        { $set: { creatorWalletDebt: centsToDecimal128(toCents(buyer.creatorWalletDebt as MoneyLike) - creditCents), updatedAt: now } },
        { session },
      );
    }

    const clawbackCents = toCents(input.organizerClawbackUsd ?? 0);
    if (input.organizerId && clawbackCents > 0) {
      const org = locked.get(input.organizerId)!;
      const nextBalance = centsToDecimal128(toCents(org.organizerWalletDebt as MoneyLike) + clawbackCents);
      await db.collection<BozDoc>("user").updateOne(
        { _id: input.organizerId },
        { $set: { organizerWalletDebt: nextBalance, updatedAt: now } },
        { session },
      );
      const adjId = randomUUID();
      await db.collection<BozDoc>("wallet_adjustment").insertOne(
        {
          _id: adjId,
          id: adjId,
          userId: input.organizerId,
          role: "organizer",
          delta: centsToDecimal128(clawbackCents),
          reason: `Refund clawback — ${input.refundRequestId}`,
          balanceAfter: nextBalance,
          adminId: input.adminId,
          refundRequestId: input.refundRequestId,
          createdAt: now,
        },
        { session },
      );
    }
  }
  return { ok: true, status: nextStatus };
}

export interface PlatformPolicies {
  ticketNonProtectedWindowHours: number;
  ticketProtectedWindowDaysBeforeEvent: number;
  ticketNonProtectedProcessingFeePct: number;
  ticketNonProtectedRefundPct: number;
  submissionNonProtectedRefundPct: number;
  accountDeletionGraceDays: number;
}

export async function getPlatformPolicies(db: Db, session?: ClientSession): Promise<PlatformPolicies> {
  const doc = await db.collection<BozDoc>("platform_setting").findOne({ _id: "singleton" }, { session });
  return {
    ticketNonProtectedWindowHours: Number(doc?.ticketNonProtectedWindowHours ?? 24),
    ticketProtectedWindowDaysBeforeEvent: Number(doc?.ticketProtectedWindowDaysBeforeEvent ?? 7),
    ticketNonProtectedProcessingFeePct: decimalToNumber((doc?.ticketNonProtectedProcessingFeePct ?? 5) as MoneyLike),
    ticketNonProtectedRefundPct: decimalToNumber((doc?.ticketNonProtectedRefundPct ?? 30) as MoneyLike),
    submissionNonProtectedRefundPct: decimalToNumber((doc?.submissionNonProtectedRefundPct ?? 0) as MoneyLike),
    accountDeletionGraceDays: Number(doc?.accountDeletionGraceDays ?? 7),
  };
}

export async function updatePlatformPoliciesInTx(
  db: Db,
  session: ClientSession,
  patch: Partial<PlatformPolicies>,
): Promise<PlatformPolicies> {
  const set: Record<string, unknown> = { updatedAt: new Date() };
  if (patch.ticketNonProtectedWindowHours !== undefined) {
    if (!Number.isInteger(patch.ticketNonProtectedWindowHours) || patch.ticketNonProtectedWindowHours < 0 || patch.ticketNonProtectedWindowHours > 720) {
      throw new MongoAppError(400, "INVALID_POLICY", "ticketNonProtectedWindowHours must be an integer between 0 and 720.");
    }
    set.ticketNonProtectedWindowHours = patch.ticketNonProtectedWindowHours;
  }
  if (patch.ticketProtectedWindowDaysBeforeEvent !== undefined) {
    if (!Number.isInteger(patch.ticketProtectedWindowDaysBeforeEvent) || patch.ticketProtectedWindowDaysBeforeEvent < 0 || patch.ticketProtectedWindowDaysBeforeEvent > 365) {
      throw new MongoAppError(400, "INVALID_POLICY", "ticketProtectedWindowDaysBeforeEvent must be an integer between 0 and 365.");
    }
    set.ticketProtectedWindowDaysBeforeEvent = patch.ticketProtectedWindowDaysBeforeEvent;
  }
  if (patch.accountDeletionGraceDays !== undefined) {
    if (!Number.isInteger(patch.accountDeletionGraceDays) || patch.accountDeletionGraceDays < 1 || patch.accountDeletionGraceDays > 365) {
      throw new MongoAppError(400, "INVALID_POLICY", "accountDeletionGraceDays must be an integer between 1 and 365.");
    }
    set.accountDeletionGraceDays = patch.accountDeletionGraceDays;
  }
  for (const pctField of ["ticketNonProtectedProcessingFeePct", "ticketNonProtectedRefundPct", "submissionNonProtectedRefundPct"] as const) {
    const val = patch[pctField];
    if (val !== undefined) {
      if (!Number.isFinite(val) || val < 0 || val > 100) {
        throw new MongoAppError(400, "INVALID_POLICY", `${pctField} must be between 0 and 100.`);
      }
      set[pctField] = centsToDecimal128(toCents(val));
    }
  }
  await db.collection<BozDoc>("platform_setting").updateOne({ _id: "singleton" }, { $set: set }, { session, upsert: true });
  return getPlatformPolicies(db, session);
}

export async function approveOrganizerPayoutInTx(
  db: Db,
  session: ClientSession,
  input: { payoutId: string; adminId: string },
) {
  const payout = await db.collection<BozDoc>("payout").findOne({ _id: input.payoutId }, { session });
  if (!payout) throw new MongoAppError(404, "NOT_FOUND", "Payout not found.");
  if (payout.status !== "Pending") {
    throw new MongoAppError(409, "CONFLICT", `Payout is already ${String(payout.status)}.`);
  }
  const claimed = await db.collection<BozDoc>("payout").updateOne(
    { _id: input.payoutId, status: "Pending" },
    { $set: { status: "Approved", approvedAt: new Date(), approvedByAdminId: input.adminId } },
    { session },
  );
  if (claimed.modifiedCount !== 1) {
    throw new MongoAppError(409, "CONFLICT", "Payout status changed concurrently.");
  }
  return { ok: true, netAmount: decimalToString(payout.netAmount as MoneyLike) };
}
