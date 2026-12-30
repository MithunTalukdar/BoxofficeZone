// Real MongoDB 7.0.24 replica-set integration tests for Phase 1 runtime core.
// Restores the encrypted local snapshot (159 collections, 903 docs, 298 indexes)
// into a disposable in-process replica set and verifies Super Admin queries,
// Decimal128 precision, partial unique replay indexes, rollback atomicity, and
// concurrent double-spend / double-award / double-payout races. Never prints PII.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readdirSync } from "node:fs";
import { resolve, join } from "node:path";
import test from "node:test";
import { loadArchive } from "./boz-archive.mjs";
import {
  MongoAppError,
  adjustWalletInTx,
  approveCreatorPayoutInTx,
  awardPrizeInTx,
  centsToDecimal128,
  decimalToString,
  ensurePaymentReplayIndexes,
  getSuperAdminOverview,
  rejectCreatorPayoutInTx,
  runBucketedAgg,
  withMongoTx,
} from "./boz-mongo-runtime.mjs";

const requireTool = createRequire(resolve("var/boz-mongo-tools/package.json"));
for (const key of Object.keys(process.env)) {
  if (/^MONGOMS_/i.test(key)) delete process.env[key];
}
process.env.MONGOMS_RUNTIME_DOWNLOAD = "false";
const { MongoMemoryReplSet } = requireTool("mongodb-memory-server-core");
const { MongoClient, BSON } = requireTool("mongodb");

function latestCurrentMongoArchive() {
  const files = readdirSync("var/backups")
    .filter((name) => /^mongo-\d{4}-\d{2}-\d{2}T.*\.boz$/.test(name))
    .sort();
  assert.ok(files.length > 0, "Expected at least one local mongo-*.boz archive in var/backups");
  return join("var/backups", files[files.length - 1]);
}

test("MongoDB 7.0.24 replica-set Phase 1 runtime enforces ACID, Decimal128, replay protection, concurrency locks, and Super Admin parity", async (t) => {
  const archive = loadArchive(latestCurrentMongoArchive());
  assert.equal(archive.kind, "mongo");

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
  const client = new MongoClient(replSet.getUri(), { serverSelectionTimeoutMS: 15000 });

  t.after(async () => {
    await client.close().catch(() => {});
    await replSet.stop().catch(() => {});
  });

  await client.connect();
  const db = client.db("boz_runtime_test");

  // Restore every collection and index from the real encrypted snapshot.
  let restoredDocs = 0;
  for (const { name, records, specs } of archive.collections) {
    const col = await db.createCollection(name);
    if (specs.length) await col.createIndexes(specs);
    const docs = records.map((b64) => BSON.deserialize(Buffer.from(b64, "base64"), { promoteValues: false }));
    if (docs.length) await col.insertMany(docs, { ordered: true });
    restoredDocs += docs.length;
  }
  assert.ok(archive.collections.length >= 159);
  assert.ok(restoredDocs >= 900);

  await t.test("Super Admin overview reads real restored snapshot accurately", async () => {
    const overview = await getSuperAdminOverview(db);
    assert.equal(overview.counts.users, 18);
    assert.equal(overview.counts.festivals, 16);
    assert.equal(overview.counts.ticketTypes, 36);
    assert.ok(overview.counts.platformSettings >= 1);
  });

  await t.test("ensurePaymentReplayIndexes blocks cross-user replay while allowing multiple nulls", async () => {
    const { created, skipped } = await ensurePaymentReplayIndexes(db);
    assert.equal(created.length + skipped.length, 16);
    assert.ok(created.includes("submission.razorpayPaymentId"));
    assert.ok(created.includes("creator_earning.razorpayPaymentId"));
    assert.ok(created.includes("marketing_booking.razorpayPaymentId"));
    const subs = db.collection("submission");
    await subs.insertMany([
      { _id: "replay-null-1", id: "replay-null-1", paypalCaptureId: null, razorpayPaymentId: null },
      { _id: "replay-null-2", id: "replay-null-2", paypalCaptureId: null, razorpayPaymentId: null },
      { _id: "replay-rzp-1", id: "replay-rzp-1", razorpayPaymentId: "pay_test_dup_1", userId: "user-a" },
    ]);
    await assert.rejects(
      subs.insertOne({ _id: "replay-rzp-2", id: "replay-rzp-2", razorpayPaymentId: "pay_test_dup_1", userId: "user-b" }),
      { code: 11000 },
    );
    await subs.deleteMany({ _id: { $in: ["replay-null-1", "replay-null-2", "replay-rzp-1"] } });
  });

  await t.test("10 concurrent Decimal128 wallet adjustments lose zero updates and zero cents", async () => {
    await db.collection("user").insertOne({
      _id: "boz-wallet-user",
      id: "boz-wallet-user",
      email: "wallet-race@example.invalid",
      creatorWalletDebt: centsToDecimal128(0),
      organizerWalletDebt: centsToDecimal128(0),
    });
    const deltas = ["10.10", "-3.05", "0.10", "0.20", "1.99", "-0.99", "5.55", "-2.22", "3.33", "-1.01"];
    await Promise.all(
      deltas.map((delta, i) =>
        withMongoTx(client, (session) =>
          adjustWalletInTx(db, session, {
            userId: "boz-wallet-user",
            role: "creator",
            delta,
            reason: `race-${i}`,
            adminId: "admin-test",
          }),
        ),
      ),
    );
    const user = await db.collection("user").findOne({ _id: "boz-wallet-user" });
    assert.equal(decimalToString(user.creatorWalletDebt), "14.00");
    assert.equal(await db.collection("wallet_adjustment").countDocuments({ userId: "boz-wallet-user" }), 10);
  });

  await t.test("mid-transaction error rolls back wallet and audit row completely", async () => {
    await assert.rejects(
      withMongoTx(client, async (session) => {
        await adjustWalletInTx(db, session, {
          userId: "boz-wallet-user",
          role: "creator",
          delta: "99.99",
          reason: "should-rollback",
          adminId: "admin-test",
        });
        throw new Error("Simulated crash before commit");
      }),
      /Simulated crash/,
    );
    const user = await db.collection("user").findOne({ _id: "boz-wallet-user" });
    assert.equal(decimalToString(user.creatorWalletDebt), "14.00");
    assert.equal(await db.collection("wallet_adjustment").countDocuments({ reason: "should-rollback" }), 0);
  });

  await t.test("5 concurrent prize awards credit creator wallet exactly once", async () => {
    await db.collection("user").insertMany([
      { _id: "boz-org-prize", id: "boz-org-prize", email: "org-prize@example.invalid", organizerWalletDebt: centsToDecimal128(-20000), creatorWalletDebt: centsToDecimal128(0) },
      { _id: "boz-creator-prize", id: "boz-creator-prize", email: "creator-prize@example.invalid", organizerWalletDebt: centsToDecimal128(0), creatorWalletDebt: centsToDecimal128(0) },
    ]);
    await db.collection("submission").insertOne({
      _id: "boz-sub-prize",
      id: "boz-sub-prize",
      organizerId: "boz-org-prize",
      creatorId: "boz-creator-prize",
      festivalId: "boz-fest-prize",
      submissionStatus: "In Consideration",
      prizeCreditedAt: null,
    });
    const outcomes = await Promise.allSettled(
      Array.from({ length: 5 }, () =>
        withMongoTx(client, (session) =>
          awardPrizeInTx(db, session, {
            organizerId: "boz-org-prize",
            submissionId: "boz-sub-prize",
            amount: "100.00",
            currency: "USD",
            paidVia: "wallet",
          }),
        ),
      ),
    );
    const ok = outcomes.filter((r) => r.status === "fulfilled");
    const err = outcomes.filter((r) => r.status === "rejected");
    assert.equal(ok.length, 1);
    assert.equal(err.length, 4);
    assert.ok(err.every((r) => r.reason instanceof MongoAppError && r.reason.code === "ALREADY_AWARDED"));

    const org = await db.collection("user").findOne({ _id: "boz-org-prize" });
    const creator = await db.collection("user").findOne({ _id: "boz-creator-prize" });
    assert.equal(decimalToString(org.organizerWalletDebt), "-100.00");
    assert.equal(decimalToString(creator.creatorWalletDebt), "-90.00");
    assert.equal(await db.collection("creator_earning").countDocuments({ submissionId: "boz-sub-prize" }), 1);
  });

  await t.test("5 concurrent creator payout approvals and 5 rejections prevent double-debit and double-refund", async () => {
    await db.collection("user").insertOne({
      _id: "boz-creator-pay",
      id: "boz-creator-pay",
      email: "creator-pay@example.invalid",
      creatorWalletDebt: centsToDecimal128(-10000),
      organizerWalletDebt: centsToDecimal128(0),
    });
    await db.collection("creator_payout_request").insertOne({
      _id: "boz-payreq-1",
      id: "boz-payreq-1",
      creatorId: "boz-creator-pay",
      amount: centsToDecimal128(6000),
      status: "Processing",
    });
    const approvals = await Promise.allSettled(
      Array.from({ length: 5 }, () =>
        withMongoTx(client, (session) =>
          approveCreatorPayoutInTx(db, session, { payoutRequestId: "boz-payreq-1", adminId: "admin-1" }),
        ),
      ),
    );
    assert.equal(approvals.filter((r) => r.status === "fulfilled").length, 1);
    assert.equal(decimalToString((await db.collection("user").findOne({ _id: "boz-creator-pay" })).creatorWalletDebt), "-40.00");

    const rejections = await Promise.allSettled(
      Array.from({ length: 5 }, () =>
        withMongoTx(client, (session) =>
          rejectCreatorPayoutInTx(db, session, { payoutRequestId: "boz-payreq-1", reason: "Bank mismatch" }),
        ),
      ),
    );
    assert.equal(rejections.filter((r) => r.status === "fulfilled").length, 1);
    assert.equal(decimalToString((await db.collection("user").findOne({ _id: "boz-creator-pay" })).creatorWalletDebt), "-100.00");
  });

  await t.test("runBucketedAgg ($dateTrunc) matches exact date-bounded sums", async () => {
    const col = db.collection("boz_analytics_fixture");
    await col.insertMany([
      { _id: "a1", createdAt: new Date("2026-12-01T10:00:00Z"), total: centsToDecimal128(1250) },
      { _id: "a2", createdAt: new Date("2026-12-01T22:00:00Z"), total: centsToDecimal128(750) },
      { _id: "a3", createdAt: new Date("2026-12-02T05:00:00Z"), total: centsToDecimal128(500) },
      { _id: "a4", createdAt: new Date("2026-12-05T00:00:00Z"), total: centsToDecimal128(9900) },
    ]);
    const rows = await runBucketedAgg(db, {
      collection: "boz_analytics_fixture",
      dateField: "createdAt",
      sumField: "total",
      granularity: "day",
      from: new Date("2026-12-01T00:00:00Z"),
      to: new Date("2026-12-03T00:00:00Z"),
    });
    assert.equal(rows.length, 2);
    assert.equal(rows[0].value, "20.00");
    assert.equal(rows[1].value, "5.00");
  });
});
