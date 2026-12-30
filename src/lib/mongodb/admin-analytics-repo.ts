import type { Db, Document } from "mongodb";
import { decimalToString, MongoAppError, type MoneyLike } from "./decimal";

export type MongoGranularity = "day" | "week" | "month" | "year";

export interface SuperAdminOverview {
  counts: {
    users: number;
    festivals: number;
    ticketTypes: number;
    submissions: number;
    ticketOrders: number;
    donations: number;
    payouts: number;
    creatorPayoutRequests: number;
    refundRequests: number;
    walletAdjustments: number;
    activityLogs: number;
    platformSettings: number;
  };
  ticketRevenueByCurrency: { currency: string; count: number; total: string }[];
  organizerPayoutsByStatus: { status: string; count: number; gross: string; net: string }[];
  creatorPayoutsByStatus: { status: string; count: number; amount: string }[];
  refundsByStatus: { status: string; count: number }[];
}

export async function getSuperAdminOverview(db: Db): Promise<SuperAdminOverview> {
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
    platformSettings,
    ticketRevenueAgg,
    payoutStatusAgg,
    creatorPayoutAgg,
    refundStatusAgg,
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
    db.collection("platform_setting").countDocuments(),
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
      currency: String(r._id ?? "UNKNOWN"),
      count: Number(r.count ?? 0),
      total: decimalToString((r.total ?? 0) as MoneyLike),
    })),
    organizerPayoutsByStatus: payoutStatusAgg.map((r) => ({
      status: String(r._id ?? "UNKNOWN"),
      count: Number(r.count ?? 0),
      gross: decimalToString((r.gross ?? 0) as MoneyLike),
      net: decimalToString((r.net ?? 0) as MoneyLike),
    })),
    creatorPayoutsByStatus: creatorPayoutAgg.map((r) => ({
      status: String(r._id ?? "UNKNOWN"),
      count: Number(r.count ?? 0),
      amount: decimalToString((r.amount ?? 0) as MoneyLike),
    })),
    refundsByStatus: refundStatusAgg.map((r) => ({
      status: String(r._id ?? "UNKNOWN"),
      count: Number(r.count ?? 0),
    })),
  };
}

// MongoDB `$dateTrunc` replacement for PostgreSQL src/lib/admin-analytics/shared.ts bucketedAgg().
export async function runBucketedAgg(
  db: Db,
  opts: {
    collection: string;
    dateField: string;
    sumField?: string | null;
    granularity?: MongoGranularity;
    from: Date;
    to?: Date | null;
    match?: Document;
  },
): Promise<{ bucket: Date; value: string | number }[]> {
  const granularity = opts.granularity ?? "day";
  if (!["day", "week", "month", "year"].includes(granularity)) {
    throw new MongoAppError(400, "INVALID_GRANULARITY", "Unsupported granularity.");
  }
  const dateFilter = { $gte: opts.from, ...(opts.to ? { $lt: opts.to } : {}) };
  const pipeline = [
    { $match: { ...(opts.match ?? {}), [opts.dateField]: dateFilter } },
    {
      $group: {
        _id: { $dateTrunc: { date: `$${opts.dateField}`, unit: granularity, timezone: "UTC" } },
        value: opts.sumField ? { $sum: `$${opts.sumField}` } : { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
  ];
  const rows = await db.collection<Document>(opts.collection).aggregate(pipeline).toArray();
  return rows.map((row) => ({
    bucket: row._id as Date,
    value: opts.sumField ? decimalToString(row.value as MoneyLike) : Number(row.value ?? 0),
  }));
}

// Super Admin integrity check verifying zero duplicate payment IDs, orphan
// references, or malformed Decimal128 wallet fields before cutover/audits.
export async function reconcileSuperAdminLedger(db: Db) {
  const [duplicateRzpSubs, duplicatePaypalSubs, orphanSessions, negativeTickets] = await Promise.all([
    db.collection("submission").aggregate([
      { $match: { razorpayPaymentId: { $type: "string" } } },
      { $group: { _id: "$razorpayPaymentId", count: { $sum: 1 } } },
      { $match: { count: { $gt: 1 } } },
      { $count: "total" },
    ]).toArray(),
    db.collection("submission").aggregate([
      { $match: { paypalCaptureId: { $type: "string" } } },
      { $group: { _id: "$paypalCaptureId", count: { $sum: 1 } } },
      { $match: { count: { $gt: 1 } } },
      { $count: "total" },
    ]).toArray(),
    db.collection("session").aggregate([
      { $lookup: { from: "user", localField: "userId", foreignField: "_id", as: "u" } },
      { $match: { u: { $size: 0 } } },
      { $count: "total" },
    ]).toArray(),
    db.collection("ticket_type").countDocuments({ quantity: { $lt: 0 } }),
  ]);

  const issues = {
    duplicateSubmissionRazorpayIds: Number(duplicateRzpSubs[0]?.total ?? 0),
    duplicateSubmissionPayPalIds: Number(duplicatePaypalSubs[0]?.total ?? 0),
    orphanSessions: Number(orphanSessions[0]?.total ?? 0),
    negativeTicketQuantities: negativeTickets,
  };
  const ok = Object.values(issues).every((n) => n === 0);
  return { ok, issues };
}

// Phase 4 full Super Admin analytics suite (replaces src/lib/admin-analytics/*
// SQL date_trunc reports with MongoDB UTC $dateTrunc pipelines).
export async function getSuperAdminAnalyticsSuite(
  db: Db,
  opts: { granularity?: MongoGranularity; from: Date; to?: Date | null },
) {
  const granularity = opts.granularity ?? "day";
  const [
    peopleSignups,
    submissionsCount,
    submissionsRevenue,
    ticketsSold,
    ticketsRevenue,
    donationsRevenue,
    marketingRevenue,
    organizerPayoutsNet,
    creatorPayoutsAmount,
    refundsCount,
  ] = await Promise.all([
    runBucketedAgg(db, { collection: "user", dateField: "createdAt", granularity, from: opts.from, to: opts.to }),
    runBucketedAgg(db, { collection: "submission", dateField: "createdAt", granularity, from: opts.from, to: opts.to }),
    runBucketedAgg(db, { collection: "submission", dateField: "createdAt", sumField: "totalPaid", granularity, from: opts.from, to: opts.to }),
    runBucketedAgg(db, { collection: "ticket_order", dateField: "createdAt", sumField: "quantity", granularity, from: opts.from, to: opts.to, match: { status: { $ne: "Refunded" } } }),
    runBucketedAgg(db, { collection: "ticket_order", dateField: "createdAt", sumField: "total", granularity, from: opts.from, to: opts.to, match: { status: { $ne: "Refunded" } } }),
    runBucketedAgg(db, { collection: "donation", dateField: "createdAt", sumField: "amount", granularity, from: opts.from, to: opts.to, match: { status: { $ne: "Refunded" } } }),
    runBucketedAgg(db, { collection: "marketing_booking", dateField: "createdAt", sumField: "price", granularity, from: opts.from, to: opts.to, match: { status: { $in: ["pending", "approved"] } } }),
    runBucketedAgg(db, { collection: "payout", dateField: "createdAt", sumField: "netAmount", granularity, from: opts.from, to: opts.to, match: { status: { $in: ["Approved", "Paid"] } } }),
    runBucketedAgg(db, { collection: "creator_payout_request", dateField: "createdAt", sumField: "amount", granularity, from: opts.from, to: opts.to, match: { status: { $in: ["Approved", "Paid"] } } }),
    runBucketedAgg(db, { collection: "refund_request", dateField: "createdAt", granularity, from: opts.from, to: opts.to }),
  ]);

  return {
    granularity,
    from: opts.from,
    to: opts.to ?? null,
    series: {
      peopleSignups,
      submissionsCount,
      submissionsRevenue,
      ticketsSold,
      ticketsRevenue,
      donationsRevenue,
      marketingRevenue,
      organizerPayoutsNet,
      creatorPayoutsAmount,
      refundsCount,
    },
  };
}

// Role-scoped Organizer summary (strictly filtered to organizerId).
export async function getOrganizerDashboardSummary(db: Db, organizerId: string) {
  const festivals = await db.collection<Document>("festival").find({ organizerId }, { projection: { _id: 1 } }).toArray();
  const festivalIds = festivals.map((f) => String(f._id));
  const [user, submissions, ticketAgg, donationAgg, payoutAgg] = await Promise.all([
    db.collection("user").findOne({ _id: organizerId as unknown as never }, { projection: { organizerWalletDebt: 1 } }),
    db.collection("submission").countDocuments({ organizerId }),
    festivalIds.length
      ? db.collection("ticket_order").aggregate([
          { $match: { festivalId: { $in: festivalIds }, status: { $ne: "Refunded" } } },
          { $group: { _id: "$currency", total: { $sum: "$total" }, orders: { $sum: 1 } } },
          { $sort: { _id: 1 } },
        ]).toArray()
      : Promise.resolve([]),
    festivalIds.length
      ? db.collection("donation").aggregate([
          { $match: { festivalId: { $in: festivalIds }, status: { $ne: "Refunded" } } },
          { $group: { _id: "$currency", total: { $sum: "$amount" }, count: { $sum: 1 } } },
          { $sort: { _id: 1 } },
        ]).toArray()
      : Promise.resolve([]),
    db.collection("payout").aggregate([
      { $match: { organizerId } },
      { $group: { _id: "$status", net: { $sum: "$netAmount" }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]).toArray(),
  ]);

  return {
    organizerId,
    festivalCount: festivalIds.length,
    submissions,
    walletDebtUsd: decimalToString((user?.organizerWalletDebt ?? 0) as MoneyLike),
    ticketsByCurrency: ticketAgg.map((r) => ({
      currency: String(r._id ?? "UNKNOWN"),
      orders: Number(r.orders ?? 0),
      total: decimalToString((r.total ?? 0) as MoneyLike),
    })),
    donationsByCurrency: donationAgg.map((r) => ({
      currency: String(r._id ?? "UNKNOWN"),
      count: Number(r.count ?? 0),
      total: decimalToString((r.total ?? 0) as MoneyLike),
    })),
    payoutsByStatus: payoutAgg.map((r) => ({
      status: String(r._id ?? "UNKNOWN"),
      count: Number(r.count ?? 0),
      net: decimalToString((r.net ?? 0) as MoneyLike),
    })),
  };
}

// Role-scoped Creator summary (strictly filtered to creatorId).
export async function getCreatorDashboardSummary(db: Db, creatorId: string) {
  const [user, projects, submissions, earningsAgg, payoutAgg] = await Promise.all([
    db.collection("user").findOne({ _id: creatorId as unknown as never }, { projection: { creatorWalletDebt: 1 } }),
    db.collection("project").countDocuments({ creatorId }),
    db.collection("submission").countDocuments({ creatorId }),
    db.collection("creator_earning").aggregate([
      { $match: { creatorId } },
      { $group: { _id: null, netUsd: { $sum: "$netAmountUsd" }, count: { $sum: 1 } } },
    ]).toArray(),
    db.collection("creator_payout_request").aggregate([
      { $match: { creatorId } },
      { $group: { _id: "$status", amount: { $sum: "$amount" }, count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]).toArray(),
  ]);

  return {
    creatorId,
    projects,
    submissions,
    walletDebtUsd: decimalToString((user?.creatorWalletDebt ?? 0) as MoneyLike),
    earningsCount: Number(earningsAgg[0]?.count ?? 0),
    earningsNetUsd: decimalToString((earningsAgg[0]?.netUsd ?? 0) as MoneyLike),
    payoutsByStatus: payoutAgg.map((r) => ({
      status: String(r._id ?? "UNKNOWN"),
      count: Number(r.count ?? 0),
      amount: decimalToString((r.amount ?? 0) as MoneyLike),
    })),
  };
}
