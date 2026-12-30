// Phase 1 MongoDB replica-set runtime foundation for BoxOfficeZone cutover.
// Mirrors the exact ACID, Decimal128, replay-protection, FOR UPDATE lock, and
// Super Admin aggregation contracts verified in Batches 68-93 on PostgreSQL.
// Uses the isolated mongodb@6.22.0 dependency under var/boz-mongo-tools/ until
// Phase 2 installs mongodb in root package.json after owner sign-off.
import { createRequire } from "node:module";
import { randomUUID } from "node:crypto";
import { resolve } from "node:path";

const requireTool = createRequire(resolve("var/boz-mongo-tools/package.json"));
export const { Decimal128, BSON } = requireTool("mongodb");

export class MongoAppError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

// Convert Decimal128 / number / numeric string to exact integer cents.
export function toCents(value) {
  if (value === null || value === undefined) return 0;
  const raw = typeof value === "object" && value._bsontype === "Decimal128"
    ? value.toString()
    : String(value);
  const num = Number(raw);
  if (!Number.isFinite(num)) throw new MongoAppError(400, "INVALID_AMOUNT", "Invalid numeric amount.");
  return Math.round(num * 100);
}

export function centsToDecimal128(cents) {
  if (!Number.isSafeInteger(cents)) {
    throw new MongoAppError(400, "INVALID_AMOUNT", "Amount exceeds safe integer cents.");
  }
  const sign = cents < 0 ? "-" : "";
  const abs = Math.abs(cents);
  const dollars = Math.floor(abs / 100);
  const remainder = String(abs % 100).padStart(2, "0");
  return Decimal128.fromString(`${sign}${dollars}.${remainder}`);
}

export function roundDecimal128(value) {
  return centsToDecimal128(toCents(value));
}

export function decimalToString(value) {
  return centsToDecimal128(toCents(value)).toString();
}

// Replica-set ACID transaction wrapper with automatic retry for transient
// write conflicts (equivalent to PostgreSQL serialization retries).
export async function withMongoTx(client, fn, { maxAttempts = 8 } = {}) {
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const session = client.startSession();
    try {
      let result;
      await session.withTransaction(
        async () => {
          result = await fn(session);
        },
        {
          readConcern: { level: "snapshot" },
          writeConcern: { w: "majority" },
          readPreference: "primary",
        },
      );
      return result;
    } catch (err) {
      if (err instanceof MongoAppError) throw err;
      const labels = err?.errorLabels ?? [];
      const retryable =
        err?.code === 112 ||
        (typeof err?.hasErrorLabel === "function" &&
          (err.hasErrorLabel("TransientTransactionError") ||
            err.hasErrorLabel("UnknownTransactionCommitResult"))) ||
        labels.includes("TransientTransactionError") ||
        labels.includes("UnknownTransactionCommitResult");
      if (retryable && attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, Math.min(200, 15 * attempt)));
        continue;
      }
      throw err;
    } finally {
      await session.endSession();
    }
  }
  throw new MongoAppError(409, "WRITE_CONFLICT", "Too many concurrent updates; please retry.");
}

// Equivalent of PostgreSQL `SELECT id FROM "user" WHERE id = $1 FOR UPDATE`.
// Touching `_bozLockVersion` inside the transaction forces MongoDB WiredTiger
// to serialize any two concurrent transactions locking the same user document.
export async function lockUserInTx(db, session, userId) {
  const res = await db.collection("user").findOneAndUpdate(
    { _id: userId },
    { $inc: { _bozLockVersion: 1 } },
    { session, returnDocument: "after" },
  );
  if (!res) throw new MongoAppError(404, "NOT_FOUND", "User not found.");
  return res;
}

export function walletFieldForRole(role) {
  return role === "creator" ? "creatorWalletDebt" : "organizerWalletDebt";
}

// Atomic signed wallet adjustment with exact Decimal128 balanceAfter + audit row.
export async function adjustWalletInTx(
  db,
  session,
  { userId, role, delta, reason, adminId, rejectIfPositiveDebt = false },
) {
  const deltaCents = toCents(delta);
  if (deltaCents === 0) {
    throw new MongoAppError(400, "INVALID_AMOUNT", "Amount must be non-zero.");
  }
  const field = walletFieldForRole(role);
  const locked = await lockUserInTx(db, session, userId);
  const currentCents = toCents(locked[field]);
  if (rejectIfPositiveDebt && currentCents > 0) {
    throw new MongoAppError(
      409,
      "OUTSTANDING_BALANCE",
      "Clear your outstanding wallet balance before making another wallet purchase.",
    );
  }
  const nextCents = currentCents + deltaCents;
  const nextBalance = centsToDecimal128(nextCents);
  const roundedDelta = centsToDecimal128(deltaCents);

  await db.collection("user").updateOne(
    { _id: userId },
    { $set: { [field]: nextBalance, updatedAt: new Date() } },
    { session },
  );

  const adjustment = {
    _id: randomUUID(),
    id: randomUUID(),
    userId,
    role,
    delta: roundedDelta,
    reason,
    balanceAfter: nextBalance,
    adminId,
    createdAt: new Date(),
  };
  adjustment.id = adjustment._id;
  await db.collection("wallet_adjustment").insertOne(adjustment, { session });
  return { balanceAfter: nextBalance, adjustment };
}

// DB-level partial unique indexes protecting every payment collection against
// cross-user same-millisecond replay of PayPal/Razorpay payment references.
// Multiple null/absent values remain allowed.
export const PAYMENT_REPLAY_COLLECTIONS = [
  "submission",
  "creator_earning",
  "marketing_booking",
  "donation",
  "invite_credit_purchase",
  "membership_subscription",
  "organizer_streaming_plan",
];

export async function ensurePaymentReplayIndexes(db) {
  const created = [];
  const skipped = [];
  const ensureOne = async (colName, key, idxName, partialFilterExpression) => {
    const col = db.collection(colName);
    const existing = await col.listIndexes().toArray();
    const keyJson = JSON.stringify(key);
    const alreadyUnique = existing.some(
      (idx) => idx.unique && JSON.stringify(idx.key) === keyJson && idx.partialFilterExpression,
    );
    if (alreadyUnique) {
      skipped.push(`${colName}.${Object.keys(key).join("+")}`);
      return;
    }
    await col.createIndex(key, { name: idxName, unique: true, partialFilterExpression });
    created.push(`${colName}.${Object.keys(key).join("+")}`);
  };
  for (const name of PAYMENT_REPLAY_COLLECTIONS) {
    for (const field of ["paypalCaptureId", "razorpayPaymentId"]) {
      await ensureOne(name, { [field]: 1 }, `boz_replay_uniq_${field}`, { [field]: { $type: "string" } });
    }
  }
  // TicketOrder allows one capture across multiple ticket types in a cart.
  for (const field of ["paypalCaptureId", "razorpayPaymentId"]) {
    await ensureOne(
      "ticket_order",
      { [field]: 1, ticketTypeId: 1 },
      `boz_replay_uniq_${field}_ticketTypeId`,
      { [field]: { $type: "string" } },
    );
  }
  return { created, skipped };
}

// Atomic MongoDB port of Batch 92/93 awardSubmissionPrize().
export async function awardPrizeInTx(
  db,
  session,
  {
    organizerId,
    submissionId,
    amount,
    currency = "USD",
    selectionStatus = "Winner",
    paidVia = "wallet",
    platformFeeRate = 0.1,
    usdRate = 1,
    paypalOrderId = null,
    paypalCaptureId = null,
    razorpayOrderId = null,
    razorpayPaymentId = null,
  },
) {
  const grossCents = toCents(amount);
  if (grossCents <= 0) throw new MongoAppError(400, "INVALID_AMOUNT", "Prize amount must be positive.");

  const org = await lockUserInTx(db, session, organizerId);

  if (paidVia === "paypal" && (paypalCaptureId || paypalOrderId)) {
    const clauses = [
      ...(paypalCaptureId ? [{ paypalCaptureId }] : []),
      ...(paypalOrderId ? [{ paypalOrderId }] : []),
    ];
    if (await db.collection("creator_earning").findOne({ $or: clauses }, { session, projection: { _id: 1 } })) {
      throw new MongoAppError(409, "PAYMENT_ALREADY_USED", "This payment reference has already been used.");
    }
  } else if (paidVia === "razorpay" && (razorpayPaymentId || razorpayOrderId)) {
    const clauses = [
      ...(razorpayPaymentId ? [{ razorpayPaymentId }] : []),
      ...(razorpayOrderId ? [{ razorpayOrderId }] : []),
    ];
    if (await db.collection("creator_earning").findOne({ $or: clauses }, { session, projection: { _id: 1 } })) {
      throw new MongoAppError(409, "PAYMENT_ALREADY_USED", "This payment reference has already been used.");
    }
  }

  const orgDebtCents = toCents(org.organizerWalletDebt);
  const orgCreditCents = currency === "USD" ? Math.max(0, -orgDebtCents) : 0;
  const walletCents = Math.min(orgCreditCents, grossCents);
  const gatewayCents = grossCents - walletCents;

  if (gatewayCents > 1 && paidVia === "wallet") {
    throw new MongoAppError(409, "INSUFFICIENT_WALLET_BALANCE", "Wallet credit does not cover this prize.");
  }

  const now = new Date();
  const claimed = await db.collection("submission").findOneAndUpdate(
    {
      _id: submissionId,
      organizerId,
      prizeCreditedAt: null,
      submissionStatus: { $ne: "Withdrawn" },
    },
    {
      $set: {
        prizeAmount: centsToDecimal128(grossCents),
        prizeCurrency: currency,
        prizeAwardedAt: now,
        prizeCreditedAt: now,
        selectionStatus,
        updatedAt: now,
      },
    },
    { session, returnDocument: "after" },
  );
  if (!claimed) {
    throw new MongoAppError(409, "ALREADY_AWARDED", "A prize has already been credited or submission withdrawn.");
  }

  if (walletCents > 0) {
    await db.collection("user").updateOne(
      { _id: organizerId },
      { $set: { organizerWalletDebt: centsToDecimal128(orgDebtCents + walletCents), updatedAt: now } },
      { session },
    );
  }

  const creator = await lockUserInTx(db, session, claimed.creatorId);
  const feeCents = Math.round(grossCents * platformFeeRate);
  const netCents = grossCents - feeCents;
  const netUsdCents = Math.round(netCents * usdRate);
  const creatorDebtCents = toCents(creator.creatorWalletDebt);

  await db.collection("user").updateOne(
    { _id: claimed.creatorId },
    { $set: { creatorWalletDebt: centsToDecimal128(creatorDebtCents - netUsdCents), updatedAt: now } },
    { session },
  );

  const earningId = randomUUID();
  const earning = {
    _id: earningId,
    id: earningId,
    creatorId: claimed.creatorId,
    submissionId,
    festivalId: claimed.festivalId,
    grossAmount: centsToDecimal128(grossCents),
    platformFee: centsToDecimal128(feeCents),
    netAmount: centsToDecimal128(netCents),
    currency,
    netAmountUsd: centsToDecimal128(netUsdCents),
    paidVia: paypalCaptureId || razorpayPaymentId ? paidVia : "wallet",
    organizerWalletAmount: centsToDecimal128(walletCents),
    organizerGatewayAmount: centsToDecimal128(gatewayCents),
    paypalOrderId,
    paypalCaptureId,
    razorpayOrderId,
    razorpayPaymentId,
    createdAt: now,
  };
  await db.collection("creator_earning").insertOne(earning, { session });
  return { submission: claimed, earning };
}

// Atomic MongoDB port of Batch 93 approveCreatorPayout().
export async function approveCreatorPayoutInTx(db, session, { payoutRequestId, adminId }) {
  const reqDoc = await db.collection("creator_payout_request").findOne({ _id: payoutRequestId }, { session });
  if (!reqDoc) throw new MongoAppError(404, "NOT_FOUND", "Withdrawal request not found.");
  if (reqDoc.status !== "Processing") {
    throw new MongoAppError(409, "CONFLICT", `Request is already ${reqDoc.status}.`);
  }

  const creator = await lockUserInTx(db, session, reqDoc.creatorId);
  const amountCents = toCents(reqDoc.amount);
  const debtCents = toCents(creator.creatorWalletDebt);
  const balanceCents = debtCents < 0 ? Math.abs(debtCents) : 0;

  const [pending] = await db.collection("creator_payout_request").aggregate(
    [
      { $match: { creatorId: reqDoc.creatorId, status: "Processing", _id: { $ne: payoutRequestId } } },
      { $group: { _id: null, total: { $sum: "$amount" } } },
    ],
    { session },
  ).toArray();
  const reservedCents = toCents(pending?.total ?? 0);
  const availableCents = Math.max(0, balanceCents - reservedCents);
  if (amountCents > availableCents) {
    throw new MongoAppError(409, "INSUFFICIENT_BALANCE", "Creator available balance no longer covers this request.");
  }

  const now = new Date();
  const claimed = await db.collection("creator_payout_request").updateOne(
    { _id: payoutRequestId, status: "Processing" },
    { $set: { status: "Approved", approvedAt: now, approvedByAdminId: adminId } },
    { session },
  );
  if (claimed.modifiedCount !== 1) {
    throw new MongoAppError(409, "CONFLICT", "Request is no longer pending approval.");
  }

  await db.collection("user").updateOne(
    { _id: reqDoc.creatorId },
    { $set: { creatorWalletDebt: centsToDecimal128(debtCents + amountCents), updatedAt: now } },
    { session },
  );
  return { ok: true, amount: centsToDecimal128(amountCents) };
}

// Atomic MongoDB port of Batch 93 rejectCreatorPayout().
export async function rejectCreatorPayoutInTx(db, session, { payoutRequestId, reason }) {
  const reqDoc = await db.collection("creator_payout_request").findOne({ _id: payoutRequestId }, { session });
  if (!reqDoc) throw new MongoAppError(404, "NOT_FOUND", "Withdrawal request not found.");
  if (reqDoc.status !== "Processing" && reqDoc.status !== "Approved") {
    throw new MongoAppError(409, "CONFLICT", `Request is already ${reqDoc.status}.`);
  }

  const creator = await lockUserInTx(db, session, reqDoc.creatorId);
  const now = new Date();
  const claimed = await db.collection("creator_payout_request").updateOne(
    { _id: payoutRequestId, status: reqDoc.status },
    { $set: { status: "Rejected", rejectedAt: now, rejectedReason: reason } },
    { session },
  );
  if (claimed.modifiedCount !== 1) {
    throw new MongoAppError(409, "CONFLICT", "Request status changed before rejection could be applied.");
  }

  if (reqDoc.status === "Approved") {
    const refundCents = toCents(reqDoc.amount);
    const nextDebt = centsToDecimal128(toCents(creator.creatorWalletDebt) - refundCents);
    await db.collection("user").updateOne(
      { _id: reqDoc.creatorId },
      { $set: { creatorWalletDebt: nextDebt, updatedAt: now } },
      { session },
    );
    await db.collection("creator_earning").updateMany(
      { payoutRequestId },
      { $set: { payoutRequestId: null } },
      { session },
    );
  }
  return { ok: true, previousStatus: reqDoc.status };
}

// Super Admin live cross-collection overview & integrity reconciliation query.
export async function getSuperAdminOverview(db) {
  const [
    users,
    festivals,
    ticketTypes,
    submissions,
    ticketOrders,
    donations,
    payouts,
    creatorPayoutRequests,
    refundRequests,
    walletAdjustments,
    activityLogs,
    ticketRevenueAgg,
    payoutStatusAgg,
    creatorPayoutAgg,
    refundStatusAgg,
    platformSettings,
  ] = await Promise.all([
    db.collection("user").countDocuments(),
    db.collection("festival").countDocuments(),
    db.collection("ticket_type").countDocuments(),
    db.collection("submission").countDocuments(),
    db.collection("ticket_order").countDocuments(),
    db.collection("donation").countDocuments(),
    db.collection("payout").countDocuments(),
    db.collection("creator_payout_request").countDocuments(),
    db.collection("refund_request").countDocuments(),
    db.collection("wallet_adjustment").countDocuments(),
    db.collection("activity_log").countDocuments(),
    db.collection("ticket_order").aggregate([
      { $group: { _id: "$currency", total: { $sum: "$total" }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]).toArray(),
    db.collection("payout").aggregate([
      { $group: { _id: "$status", gross: { $sum: "$grossAmount" }, net: { $sum: "$netAmount" }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]).toArray(),
    db.collection("creator_payout_request").aggregate([
      { $group: { _id: "$status", amount: { $sum: "$amount" }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]).toArray(),
    db.collection("refund_request").aggregate([
      { $group: { _id: "$status", count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]).toArray(),
    db.collection("platform_setting").countDocuments(),
  ]);

  return {
    counts: {
      users,
      festivals,
      ticketTypes,
      submissions,
      ticketOrders,
      donations,
      payouts,
      creatorPayoutRequests,
      refundRequests,
      walletAdjustments,
      activityLogs,
      platformSettings,
    },
    ticketRevenueByCurrency: ticketRevenueAgg.map((r) => ({
      currency: r._id ?? "UNKNOWN",
      count: r.count,
      total: decimalToString(r.total ?? 0),
    })),
    organizerPayoutsByStatus: payoutStatusAgg.map((r) => ({
      status: r._id ?? "UNKNOWN",
      count: r.count,
      gross: decimalToString(r.gross ?? 0),
      net: decimalToString(r.net ?? 0),
    })),
    creatorPayoutsByStatus: creatorPayoutAgg.map((r) => ({
      status: r._id ?? "UNKNOWN",
      count: r.count,
      amount: decimalToString(r.amount ?? 0),
    })),
    refundsByStatus: refundStatusAgg.map((r) => ({
      status: r._id ?? "UNKNOWN",
      count: r.count,
    })),
  };
}

// MongoDB `$dateTrunc` replacement for PostgreSQL src/lib/admin-analytics/shared.ts bucketedAgg().
export async function runBucketedAgg(
  db,
  { collection, dateField, sumField = null, granularity = "day", from, to = null, match = {} },
) {
  if (!["day", "week", "month", "year"].includes(granularity)) {
    throw new MongoAppError(400, "INVALID_GRANULARITY", "Unsupported granularity.");
  }
  const dateFilter = { $gte: from, ...(to ? { $lt: to } : {}) };
  const pipeline = [
    { $match: { ...match, [dateField]: dateFilter } },
    {
      $group: {
        _id: { $dateTrunc: { date: `$${dateField}`, unit: granularity, timezone: "UTC" } },
        value: sumField ? { $sum: `$${sumField}` } : { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
  ];
  const rows = await db.collection(collection).aggregate(pipeline).toArray();
  return rows.map((row) => ({
    bucket: row._id,
    value: sumField ? decimalToString(row.value) : row.value,
  }));
}
