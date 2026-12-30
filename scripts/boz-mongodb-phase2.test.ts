// Phase 2-4 TypeScript MongoDB integration test against a real MongoDB 7.0.24
// replica set loaded from the encrypted local snapshot (no PII logged).
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { readdirSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import test from "node:test";
import { BSON, MongoClient } from "mongodb";
import { loadArchive } from "./boz-archive.mjs";
import {
  type BozDoc,
  MongoAppError,
  adjustWalletInTx,
  checkAdminChannelPermission,
  claimTicketInventoryInTx,
  centsToDecimal128,
  createMongoAuth,
  decimalToString,
  ensureCoreMongoIndexes,
  getSuperAdminOverview,
  logActivityMongo,
  reconcileSuperAdminLedger,
  revokeSessionsForUser,
  settleOrganizerDebtInTx,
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

test("TypeScript src/lib/mongodb Phase 2-4 modules pass Better Auth, RBAC, oversell, debt settle, and reconciliation on MongoDB 7.0.24", async (t) => {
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
  const db = client.db("boz_ts_phase2");

  for (const { name, records, specs } of archive.collections) {
    const col = await db.createCollection(name);
    if (specs.length) await col.createIndexes(specs as never[]);
    const docs = records.map((b64) => BSON.deserialize(Buffer.from(b64, "base64"), { promoteValues: false }));
    if (docs.length) await col.insertMany(docs, { ordered: true });
  }

  await t.test("ensureCoreMongoIndexes is idempotent across restored collections", async () => {
    const first = await ensureCoreMongoIndexes(db);
    assert.ok(first.created.length > 0);
    const second = await ensureCoreMongoIndexes(db);
    assert.equal(second.created.length, 0);
    assert.equal(second.skipped.length, first.created.length + first.skipped.length);
  });

  await t.test("Better Auth mongodbAdapter signs up, signs in, enforces RBAC, logs activity, and revokes sessions", async () => {
    const secret = randomBytes(32).toString("hex");
    const auth = createMongoAuth(db, client, {
      baseURL: "http://127.0.0.1:3000",
      secret,
      sendMails: false,
    });
    const email = "mongo-phase2@example.invalid";
    const password = randomBytes(16).toString("hex");

    const signedUp = await auth.api.signUpEmail({
      body: { name: "Mongo Test", email, password },
    });
    assert.ok(signedUp.user?.id);
    assert.equal(signedUp.user.email, email);

    // Second signup proves Better Auth omits `id` without hitting E11000 `{ id: null }`.
    const signedUp2 = await auth.api.signUpEmail({
      body: { name: "Mongo Test 2", email: "mongo-phase2-b@example.invalid", password },
    });
    assert.ok(signedUp2.user?.id);
    assert.notEqual(signedUp2.user.id, signedUp.user.id);

    const signedIn = await auth.api.signInEmail({
      body: { email, password },
    });
    assert.ok(signedIn.token);
    assert.equal(signedIn.user.id, signedUp.user.id);

    const signedIn2 = await auth.api.signInEmail({
      body: { email: "mongo-phase2-b@example.invalid", password },
    });
    assert.ok(signedIn2.token);

    const roleId = "role-payout-viewer";
    await db.collection<BozDoc>("admin_role_permission").insertOne({
      _id: "perm-1",
      id: "perm-1",
      roleId,
      channel: "payouts",
      canView: true,
      canEdit: false,
      canDelete: false,
    });
    assert.equal(
      (await checkAdminChannelPermission(db, { isAdmin: true, isSuperAdmin: false, adminRoleId: roleId, suspended: false }, "payouts", "view")).allowed,
      true,
    );
    assert.equal(
      (await checkAdminChannelPermission(db, { isAdmin: true, isSuperAdmin: false, adminRoleId: roleId, suspended: false }, "payouts", "edit")).allowed,
      false,
    );
    assert.equal(
      (await checkAdminChannelPermission(db, { isAdmin: true, isSuperAdmin: true, adminRoleId: roleId, suspended: false }, "pricing", "delete")).allowed,
      true,
    );
    assert.equal(
      (await checkAdminChannelPermission(db, { isAdmin: true, isSuperAdmin: true, adminRoleId: null, suspended: true }, "pricing", "view")).allowed,
      false,
    );

    const logDoc = await logActivityMongo(db, {
      actorId: signedUp.user.id,
      actorRole: "admin",
      action: "auth.signin",
      category: "auth",
      summary: "MongoDB Phase 2 auth verification",
    });
    assert.ok(logDoc._id);

    const revoked = await revokeSessionsForUser(db, signedUp.user.id);
    assert.ok(revoked >= 1);
  });

  await t.test("5x concurrent ticket inventory claims never oversell", async () => {
    await db.collection<BozDoc>("ticket_type").insertOne({
      _id: "boz-tt-race",
      id: "boz-tt-race",
      festivalId: "boz-fest-race",
      quantity: 2,
      soldCount: 0,
    });
    const outcomes = await Promise.allSettled(
      Array.from({ length: 5 }, () =>
        withMongoTx(client, (session) =>
          claimTicketInventoryInTx(db, session, {
            ticketTypeId: "boz-tt-race",
            festivalId: "boz-fest-race",
            quantity: 1,
          }),
        ),
      ),
    );
    const ok = outcomes.filter((r) => r.status === "fulfilled");
    const err = outcomes.filter((r) => r.status === "rejected");
    assert.equal(ok.length, 2);
    assert.equal(err.length, 3);
    assert.ok(err.every((r) => r.reason instanceof MongoAppError && r.reason.code === "SOLD_OUT"));
    const tt = await db.collection<BozDoc>("ticket_type").findOne({ _id: "boz-tt-race" });
    assert.equal(tt?.soldCount, 2);
  });

  await t.test("settleOrganizerDebtInTx settles partial debt safely and keeps Decimal128 exact", async () => {
    await db.collection<BozDoc>("user").insertOne({
      _id: "boz-org-settle",
      id: "boz-org-settle",
      email: "org-settle@example.invalid",
      organizerWalletDebt: centsToDecimal128(5000),
      creatorWalletDebt: centsToDecimal128(0),
    });
    const res1 = await withMongoTx(client, (session) =>
      settleOrganizerDebtInTx(db, session, { organizerId: "boz-org-settle", revenueUsd: "30.25" }),
    );
    assert.equal(res1.settled, "30.25");
    assert.equal(res1.balanceAfter, "19.75");
    await assert.rejects(
      withMongoTx(client, (session) =>
        adjustWalletInTx(db, session, {
          userId: "boz-org-settle",
          role: "organizer",
          delta: "5.00",
          reason: "pay-later-blocked",
          adminId: "boz-org-settle",
          rejectIfPositiveDebt: true,
        }),
      ),
      (err: unknown) => err instanceof MongoAppError && err.code === "OUTSTANDING_BALANCE",
    );
    const org = await db.collection<BozDoc>("user").findOne({ _id: "boz-org-settle" });
    assert.equal(decimalToString(org?.organizerWalletDebt), "19.75");
  });

  await t.test("Super Admin overview and ledger reconciliation pass on restored snapshot", async () => {
    const overview = await getSuperAdminOverview(db);
    assert.ok(overview.counts.users >= 18);
    assert.equal(overview.counts.festivals, 16);
    const recon = await reconcileSuperAdminLedger(db);
    assert.equal(recon.ok, true);
    assert.deepEqual(recon.issues, {
      duplicateSubmissionRazorpayIds: 0,
      duplicateSubmissionPayPalIds: 0,
      orphanSessions: 0,
      negativeTicketQuantities: 0,
    });
  });
});
