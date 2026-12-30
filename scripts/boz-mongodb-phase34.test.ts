// Phase 3-4 MongoDB 7.0.24 replica-set tests covering checkout, holds,
// submission batch claims, marketing bookings, donations, invite credits,
// streaming plans, refund decisions, organizer payouts, platform policies,
// Super Admin analytics suite, and role-scoped dashboard summaries.
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import test from "node:test";
import { BSON, MongoClient } from "mongodb";
import { loadArchive } from "./boz-archive.mjs";
import {
  type BozDoc,
  MongoAppError,
  approveOrganizerPayoutInTx,
  centsToDecimal128,
  claimSubmissionBatchItemInTx,
  createMarketingBookingInTx,
  decideRefundRequestInTx,
  decimalToString,
  ensureCoreMongoIndexes,
  getCreatorDashboardSummary,
  getOrganizerDashboardSummary,
  getPlatformPolicies,
  getSuperAdminAnalyticsSuite,
  getSuperAdminOverview,
  holdTicketsInTx,
  purchaseInviteCreditsInTx,
  purchaseStreamingPlanInTx,
  recordDonationInTx,
  releaseExpiredTicketHolds,
  updatePlatformPoliciesInTx,
  withMongoTx,
} from "../src/lib/mongodb";

const requireTool = createRequire(resolve("var/boz-mongo-tools/package.json"));
for (const key of Object.keys(process.env)) {
  if (/^MONGOMS_/i.test(key)) delete process.env[key];
}
process.env.MONGOMS_RUNTIME_DOWNLOAD = "false";
const { MongoMemoryReplSet } = requireTool("mongodb-memory-server-core");

function latestCurrentMongoArchive() {
  const files = readdirSync("var/backups")
    .filter((name) => /^mongo-\d{4}-\d{2}-\d{2}T.*\.boz$/.test(name))
    .sort();
  assert.ok(files.length > 0, "Expected at least one local mongo-*.boz archive");
  return join("var/backups", files[files.length - 1]);
}

test("MongoDB Phase 3-4 Financial Core, Super Admin Analytics, and Role Dashboards pass under concurrency", async (t) => {
  const archive = loadArchive(latestCurrentMongoArchive()) as {
    collections: { name: string; records: string[]; specs: Record<string, unknown>[] }[];
  };
  const replSet = await MongoMemoryReplSet.create({
    binary: { version: "7.0.24", downloadDir: resolve("var/boz-mongo-tools/bin"), checkMD5: true },
    replSet: {
      count: 1,
      ip: "127.0.0.1",
      storageEngine: "wiredTiger",
      spawn: { windowsHide: true },
      args: ["--wiredTigerCacheSizeGB", "0.25"],
    },
  });
  const client = new MongoClient(replSet.getUri(), { serverSelectionTimeoutMS: 15_000 });

  t.after(async () => {
    await client.close().catch(() => {});
    await replSet.stop().catch(() => {});
  });

  await client.connect();
  const db = client.db("boz_ts_phase34");
  for (const { name, records, specs } of archive.collections) {
    const col = await db.createCollection(name);
    if (specs.length) await col.createIndexes(specs as never[]);
    const docs = records.map((b64) => BSON.deserialize(Buffer.from(b64, "base64"), { promoteValues: false }));
    if (docs.length) await col.insertMany(docs, { ordered: true });
  }
  await ensureCoreMongoIndexes(db);

  await t.test("ticket holds respect active orders + unexpired holds and release expired holds", async () => {
    await db.collection<BozDoc>("ticket_type").insertOne({ _id: "tt-hold", id: "tt-hold", festivalId: "f-hold", quantity: 5 });
    await db.collection<BozDoc>("ticket_order").insertOne({ _id: "to-1", id: "to-1", festivalId: "f-hold", ticketTypeId: "tt-hold", quantity: 2, refundedQuantity: 0, status: "Confirmed", total: centsToDecimal128(4000), currency: "USD", createdAt: new Date() });
    await db.collection<BozDoc>("ticket_hold").insertOne({ _id: "expired:tt-hold", holdId: "expired", ticketTypeId: "tt-hold", quantity: 2, cartHash: "x", buyerHash: "x", expiresAt: new Date(Date.now() - 1000) });
    assert.equal(await releaseExpiredTicketHolds(db), 1);

    // 3 seats remain: 5 concurrent holds of 1 => exactly 3 succeed, 2 SOLD_OUT.
    const outcomes = await Promise.allSettled(
      Array.from({ length: 5 }, (_, i) =>
        withMongoTx(client, (session) =>
          holdTicketsInTx(db, session, { holdId: `h-${i}`, ticketTypeId: "tt-hold", quantity: 1, cartHash: `c-${i}`, buyerHash: `b-${i}` }),
        ),
      ),
    );
    assert.equal(outcomes.filter((r) => r.status === "fulfilled").length, 3);
    assert.equal(outcomes.filter((r) => r.status === "rejected" && r.reason instanceof MongoAppError && r.reason.code === "SOLD_OUT").length, 2);
  });

  await t.test("submission batch claim allows exactly 1 winner out of 5 concurrent requests", async () => {
    await db.collection<BozDoc>("submission_payment_batch_item").insertOne({ _id: "bi-1", id: "bi-1", claimed: false });
    const outcomes = await Promise.allSettled(
      Array.from({ length: 5 }, (_, i) =>
        withMongoTx(client, (session) => claimSubmissionBatchItemInTx(db, session, { batchItemId: "bi-1", submissionId: `sub-${i}` })),
      ),
    );
    assert.equal(outcomes.filter((r) => r.status === "fulfilled").length, 1);
    assert.equal(outcomes.filter((r) => r.status === "rejected" && r.reason instanceof MongoAppError && r.reason.code === "BATCH_ITEM_ALREADY_CLAIMED").length, 4);
  });

  await t.test("marketing booking blocks slot overbooking, wallet double-spend, and payment replay", async () => {
    await db.collection<BozDoc>("user").insertOne({ _id: "mkt-u", id: "mkt-u", email: "mkt@example.invalid", creatorWalletDebt: centsToDecimal128(-5000), organizerWalletDebt: centsToDecimal128(0) });
    await db.collection<BozDoc>("marketing_service").insertOne({ _id: "mkt-s", id: "mkt-s" });
    const start = new Date("2026-12-28T00:00:00Z");
    const end = new Date("2026-12-29T00:00:00Z");

    const outcomes = await Promise.allSettled(
      Array.from({ length: 5 }, () =>
        withMongoTx(client, (session) =>
          createMarketingBookingInTx(db, session, { userId: "mkt-u", role: "creator", serviceId: "mkt-s", slotsPerUnit: 1, startDate: start, endDate: end, total: "30.00", paidVia: "wallet" }),
        ),
      ),
    );
    assert.equal(outcomes.filter((r) => r.status === "fulfilled").length, 1);
    assert.equal(decimalToString((await db.collection<BozDoc>("user").findOne({ _id: "mkt-u" }))?.creatorWalletDebt), "-20.00");

    // Replay with the same Razorpay reference fails with PAYMENT_ALREADY_USED.
    await withMongoTx(client, (session) =>
      createMarketingBookingInTx(db, session, { userId: "mkt-u", role: "creator", serviceId: "mkt-s", slotsPerUnit: 5, startDate: start, endDate: end, total: "100.00", paidVia: "razorpay", razorpayOrderId: "ord_m1", razorpayPaymentId: "pay_m1" }),
    );
    await assert.rejects(
      withMongoTx(client, (session) =>
        createMarketingBookingInTx(db, session, { userId: "mkt-u", role: "creator", serviceId: "mkt-s", slotsPerUnit: 5, startDate: start, endDate: end, total: "100.00", paidVia: "razorpay", razorpayOrderId: "ord_m1", razorpayPaymentId: "pay_m1" }),
      ),
      (err: unknown) => err instanceof MongoAppError && err.code === "PAYMENT_ALREADY_USED",
    );
  });

  await t.test("donations, invite credits, and streaming plans block concurrent debt/wallet/replay abuse", async () => {
    await db.collection<BozDoc>("user").insertMany([
      { _id: "don-creator", id: "don-creator", email: "donc@example.invalid", creatorWalletDebt: centsToDecimal128(-2500), organizerWalletDebt: centsToDecimal128(0) },
      { _id: "fin-org", id: "fin-org", email: "fino@example.invalid", creatorWalletDebt: centsToDecimal128(0), organizerWalletDebt: centsToDecimal128(0) },
    ]);

    const donOut = await Promise.allSettled(
      Array.from({ length: 5 }, () =>
        withMongoTx(client, (session) =>
          recordDonationInTx(db, session, { festivalId: "f-1", organizerId: "fin-org", donorId: "don-creator", amount: "20.00", usdAmount: "20.00", paidVia: "wallet" }),
        ),
      ),
    );
    assert.equal(donOut.filter((r) => r.status === "fulfilled").length, 1);
    assert.equal(decimalToString((await db.collection<BozDoc>("user").findOne({ _id: "don-creator" }))?.creatorWalletDebt), "-5.00");

    const invOut = await Promise.allSettled(
      Array.from({ length: 5 }, () =>
        withMongoTx(client, (session) =>
          purchaseInviteCreditsInTx(db, session, { organizerId: "fin-org", credits: 10, billing: "monthly", amountUsd: "15.00", paidVia: "wallet" }),
        ),
      ),
    );
    assert.equal(invOut.filter((r) => r.status === "fulfilled").length, 1);
    assert.equal(decimalToString((await db.collection<BozDoc>("user").findOne({ _id: "fin-org" }))?.organizerWalletDebt), "15.00");

    await withMongoTx(client, (session) =>
      purchaseStreamingPlanInTx(db, session, { organizerId: "fin-org", planId: "basic", storageGB: 50, priceUsd: "19.00", paidVia: "razorpay", razorpayOrderId: "ord_sp1", razorpayPaymentId: "pay_sp1" }),
    );
    await assert.rejects(
      withMongoTx(client, (session) =>
        purchaseStreamingPlanInTx(db, session, { organizerId: "fin-org", planId: "standard", storageGB: 200, priceUsd: "49.00", paidVia: "razorpay", razorpayOrderId: "ord_sp1", razorpayPaymentId: "pay_sp1" }),
      ),
      (err: unknown) => err instanceof MongoAppError && err.code === "PAYMENT_ALREADY_USED",
    );
  });

  await t.test("refund decisions and organizer payouts allow exactly 1 atomic approval", async () => {
    await db.collection<BozDoc>("user").insertMany([
      { _id: "ref-buyer", id: "ref-buyer", email: "refb@example.invalid", creatorWalletDebt: centsToDecimal128(0), organizerWalletDebt: centsToDecimal128(0) },
      { _id: "ref-org", id: "ref-org", email: "refo@example.invalid", creatorWalletDebt: centsToDecimal128(0), organizerWalletDebt: centsToDecimal128(0) },
    ]);
    await db.collection<BozDoc>("refund_request").insertOne({ _id: "rr-1", id: "rr-1", status: "pending_admin" });
    const refOut = await Promise.allSettled(
      Array.from({ length: 5 }, () =>
        withMongoTx(client, (session) =>
          decideRefundRequestInTx(db, session, { refundRequestId: "rr-1", adminId: "admin-1", decision: "approve", approvedAmountUsd: "25.00", organizerClawbackUsd: "22.50", refundToBuyerWalletUserId: "ref-buyer", organizerId: "ref-org" }),
        ),
      ),
    );
    assert.equal(refOut.filter((r) => r.status === "fulfilled").length, 1);
    assert.equal(decimalToString((await db.collection<BozDoc>("user").findOne({ _id: "ref-buyer" }))?.creatorWalletDebt), "-25.00");
    assert.equal(decimalToString((await db.collection<BozDoc>("user").findOne({ _id: "ref-org" }))?.organizerWalletDebt), "22.50");

    await db.collection<BozDoc>("payout").insertOne({ _id: "po-1", id: "po-1", organizerId: "ref-org", status: "Pending", grossAmount: centsToDecimal128(10000), netAmount: centsToDecimal128(9000), createdAt: new Date() });
    const poOut = await Promise.allSettled(
      Array.from({ length: 5 }, () =>
        withMongoTx(client, (session) => approveOrganizerPayoutInTx(db, session, { payoutId: "po-1", adminId: "admin-1" })),
      ),
    );
    assert.equal(poOut.filter((r) => r.status === "fulfilled").length, 1);
  });

  await t.test("Super Admin policies, analytics suite, overview (ticket_order.total), and role summaries stay isolated and accurate", async () => {
    const before = await getPlatformPolicies(db);
    assert.equal(before.accountDeletionGraceDays, 7);
    const after = await withMongoTx(client, (session) =>
      updatePlatformPoliciesInTx(db, session, { accountDeletionGraceDays: 30, ticketNonProtectedRefundPct: 25 }),
    );
    assert.equal(after.accountDeletionGraceDays, 30);
    assert.equal(after.ticketNonProtectedRefundPct, 25);

    const overview = await getSuperAdminOverview(db);
    assert.ok(overview.ticketRevenueByCurrency.some((row) => row.currency === "USD" && Number(row.total) >= 40));

    const suite = await getSuperAdminAnalyticsSuite(db, {
      granularity: "day",
      from: new Date(Date.now() - 86_400_000),
      to: new Date(Date.now() + 86_400_000),
    });
    assert.ok(suite.series.ticketsRevenue.length >= 1);

    const orgSummary = await getOrganizerDashboardSummary(db, "ref-org");
    assert.equal(orgSummary.walletDebtUsd, "22.50");
    assert.equal(orgSummary.payoutsByStatus[0]?.status, "Approved");
    assert.equal(orgSummary.payoutsByStatus[0]?.net, "90.00");

    const creatorSummary = await getCreatorDashboardSummary(db, "ref-buyer");
    assert.equal(creatorSummary.walletDebtUsd, "-25.00");
    assert.equal(creatorSummary.earningsCount, 0);
  });
});
