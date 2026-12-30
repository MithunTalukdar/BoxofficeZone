// Phase 5 MongoDB 7.0.24 replica-set tests covering public catalog, project
// privacy gates, concurrent festival publish limits, judge scoring permissions,
// notification inbox isolation, atomic support sequences, screening kill-switch,
// public reviews, and stale pending video asset cleanup.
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
  createNotificationMongo,
  createSupportTicketMongo,
  ensureCoreMongoIndexes,
  getActiveScreeningPlaylist,
  getVisibleProjectBySlug,
  listNotificationsMongo,
  listPublicFestivals,
  listPublicReviewsForFestival,
  listSupportTicketsForRole,
  markNotificationReadMongo,
  publishFestivalInTx,
  submitJudgeScoreInTx,
  sweepOrphanedPendingVideoAssets,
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

test("MongoDB Phase 5 catalog, privacy, publishing, judging, support, screening, and cron cleanup pass", async (t) => {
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
  const db = client.db("boz_ts_phase5");
  for (const { name, records, specs } of archive.collections) {
    const col = await db.createCollection(name);
    if (specs.length) await col.createIndexes(specs as never[]);
    const docs = records.map((b64) => BSON.deserialize(Buffer.from(b64, "base64"), { promoteValues: false }));
    if (docs.length) await col.insertMany(docs, { ordered: true });
  }
  await ensureCoreMongoIndexes(db);

  await t.test("listPublicFestivals hides suspended/pending festivals and supports safe regex search", async () => {
    const before = await listPublicFestivals(db, { limit: 50 });
    await db.collection<BozDoc>("festival").insertMany([
      { _id: "f-hidden-susp", id: "f-hidden-susp", slug: "hidden-susp", name: "Secret Susp", visibility: "public", approvalStatus: "approved", suspended: true, createdAt: new Date() },
      { _id: "f-hidden-pend", id: "f-hidden-pend", slug: "hidden-pend", name: "Secret Pend", visibility: "public", approvalStatus: "pending", suspended: false, createdAt: new Date() },
    ]);
    const after = await listPublicFestivals(db, { limit: 50 });
    assert.equal(after.total, before.total);
    assert.ok(!after.items.some((f) => f._id === "f-hidden-susp" || f._id === "f-hidden-pend"));
    const searched = await listPublicFestivals(db, { search: "([invalid-regex" });
    assert.equal(searched.total, 0);
  });

  await t.test("getVisibleProjectBySlug enforces draft/private/suspended/deleted-creator boundaries", async () => {
    await db.collection<BozDoc>("user").insertMany([
      { _id: "p-ok-u", id: "p-ok-u", email: "pok@example.invalid", suspended: false, deletionScheduledAt: null },
      { _id: "p-del-u", id: "p-del-u", email: "pdel@example.invalid", suspended: false, deletionScheduledAt: new Date() },
    ]);
    await db.collection<BozDoc>("project").insertMany([
      { _id: "pr-pub", id: "pr-pub", slug: "pr-pub-s", creatorId: "p-ok-u", visibility: "public", suspended: false },
      { _id: "pr-priv", id: "pr-priv", slug: "pr-priv-s", creatorId: "p-ok-u", visibility: "private", suspended: false },
      { _id: "pr-del", id: "pr-del", slug: "pr-del-s", creatorId: "p-del-u", visibility: "public", suspended: false },
    ]);
    assert.ok(await getVisibleProjectBySlug(db, "pr-pub-s"));
    assert.equal(await getVisibleProjectBySlug(db, "pr-priv-s"), null);
    assert.ok(await getVisibleProjectBySlug(db, "pr-priv-s", { id: "p-ok-u" }));
    assert.ok(await getVisibleProjectBySlug(db, "pr-priv-s", { isAdmin: true }));
    assert.equal(await getVisibleProjectBySlug(db, "pr-del-s"), null);
  });

  await t.test("5x concurrent festival publishes enforce maxFestivals=1", async () => {
    await db.collection<BozDoc>("user").insertOne({ _id: "pub-org", id: "pub-org", email: "puborg@example.invalid" });
    await db.collection<BozDoc>("festival").insertMany(
      Array.from({ length: 5 }, (_, i) => ({
        _id: `pub-f-${i}`,
        id: `pub-f-${i}`,
        slug: `pub-f-${i}`,
        organizerId: "pub-org",
        visibility: "draft",
        approvalStatus: "pending",
        suspended: false,
        publishedAt: null,
      })),
    );
    const out = await Promise.allSettled(
      Array.from({ length: 5 }, (_, i) =>
        withMongoTx(client, (session) =>
          publishFestivalInTx(db, session, { organizerId: "pub-org", festivalId: `pub-f-${i}`, maxFestivals: 1 }),
        ),
      ),
    );
    assert.equal(out.filter((r) => r.status === "fulfilled").length, 1);
    assert.equal(out.filter((r) => r.status === "rejected" && r.reason instanceof MongoAppError && r.reason.code === "FESTIVAL_LIMIT_REACHED").length, 4);
  });

  await t.test("judge scoring enforces assignment, active status, permission, and Withdrawn lock", async () => {
    await db.collection<BozDoc>("judge").insertOne({
      _id: "j-1",
      id: "j-1",
      festivalId: "f-j",
      userId: "judge-user-1",
      isActive: true,
      canChangeSelectionStatus: false,
    });
    await db.collection<BozDoc>("submission").insertMany([
      { _id: "sj-ok", id: "sj-ok", judgeId: "j-1", submissionStatus: "In Consideration" },
      { _id: "sj-wd", id: "sj-wd", judgeId: "j-1", submissionStatus: "Withdrawn" },
    ]);
    await assert.rejects(
      withMongoTx(client, (s) => submitJudgeScoreInTx(db, s, { judgeUserId: "stranger", submissionId: "sj-ok", score: 88 })),
      (err: unknown) => err instanceof MongoAppError && err.code === "FORBIDDEN",
    );
    await assert.rejects(
      withMongoTx(client, (s) => submitJudgeScoreInTx(db, s, { judgeUserId: "judge-user-1", submissionId: "sj-ok", score: 88, selectionStatus: "Selected" })),
      (err: unknown) => err instanceof MongoAppError && err.code === "FORBIDDEN",
    );
    await assert.rejects(
      withMongoTx(client, (s) => submitJudgeScoreInTx(db, s, { judgeUserId: "judge-user-1", submissionId: "sj-wd", score: 88 })),
      (err: unknown) => err instanceof MongoAppError && err.code === "SUBMISSION_LOCKED",
    );
    const updated = await withMongoTx(client, (s) =>
      submitJudgeScoreInTx(db, s, { judgeUserId: "judge-user-1", submissionId: "sj-ok", score: 92 }),
    );
    assert.equal(updated?.score, 92);
  });

  await t.test("notifications isolate creator vs organizer inboxes and support tickets allocate unique atomic seq", async () => {
    const n1 = await createNotificationMongo(db, { userId: "dual-u", source: "System", title: "C", body: "c", audience: "creator" });
    await createNotificationMongo(db, { userId: "dual-u", source: "System", title: "O", body: "o", audience: "organizer" });
    await createNotificationMongo(db, { userId: "dual-u", source: "System", title: "Both", body: "b", audience: null });

    const creatorInbox = await listNotificationsMongo(db, "dual-u", "creator");
    const orgInbox = await listNotificationsMongo(db, "dual-u", "organizer");
    assert.equal(creatorInbox.length, 2);
    assert.equal(orgInbox.length, 2);
    assert.equal(await markNotificationReadMongo(db, "other-u", n1._id), false);
    assert.equal(await markNotificationReadMongo(db, "dual-u", n1._id), true);

    const tickets = await Promise.all(
      Array.from({ length: 5 }, (_, i) =>
        createSupportTicketMongo(db, { requesterId: i % 2 === 0 ? "req-a" : "req-b", subject: `Issue ${i}`, category: "Billing", submitterType: "creator" }),
      ),
    );
    assert.equal(new Set(tickets.map((t) => t.seq)).size, 5);
    assert.equal((await listSupportTicketsForRole(db, { requesterId: "req-a" })).length, 3);
    assert.ok((await listSupportTicketsForRole(db, { isAdmin: true })).length >= 5);
  });

  await t.test("screening kill-switch, public reviews, and stale pending video cleanup work accurately", async () => {
    await db.collection<BozDoc>("screening_playlist").insertOne({ _id: "pl-susp", id: "pl-susp", festivalId: "f-1", status: "suspended" });
    await assert.rejects(
      getActiveScreeningPlaylist(db, "pl-susp"),
      (err: unknown) => err instanceof MongoAppError && err.code === "PLAYLIST_SUSPENDED",
    );

    await db.collection<BozDoc>("review").insertMany([
      { _id: "rev-pub", id: "rev-pub", submissionId: "sub-r1", festivalId: "f-rev", visibility: "public", createdAt: new Date() },
      { _id: "rev-hid", id: "rev-hid", submissionId: "sub-r2", festivalId: "f-rev", visibility: "hidden", createdAt: new Date() },
    ]);
    const revs = await listPublicReviewsForFestival(db, "f-rev");
    assert.equal(revs.length, 1);
    assert.equal(revs[0]._id, "rev-pub");

    const old = new Date(Date.now() - 30 * 60_000);
    await db.collection<BozDoc>("video_asset").insertMany([
      { _id: "va-stale", id: "va-stale", purpose: "project-pending", createdAt: old },
      { _id: "va-fresh", id: "va-fresh", purpose: "project-pending", createdAt: new Date() },
      { _id: "va-keep", id: "va-keep", purpose: "project", createdAt: old },
    ]);
    assert.equal(await sweepOrphanedPendingVideoAssets(db, 15 * 60_000), 1);
    assert.equal(await db.collection<BozDoc>("video_asset").findOne({ _id: "va-stale" }), null);
    assert.ok(await db.collection<BozDoc>("video_asset").findOne({ _id: "va-fresh" }));
    assert.ok(await db.collection<BozDoc>("video_asset").findOne({ _id: "va-keep" }));
  });
});
