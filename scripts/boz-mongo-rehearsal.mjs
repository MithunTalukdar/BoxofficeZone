// BOZ-28. Windows-only synthetic rehearsal, with no datasource or URI argument.
// npm.cmd install --prefix var/boz-mongo-tools --ignore-scripts --no-audit --no-fund mongodb@6.22.0 mongodb-memory-server-core@10.4.3
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { hashPassword, verifyPassword } from "better-auth/crypto";
import { schemaSQL } from "./boz-schema.mjs";

const requireTool = createRequire(resolve("var/boz-mongo-tools/package.json"));
for (const key of Object.keys(process.env)) {
  if (/^MONGOMS_/i.test(key)) delete process.env[key];
}
const { MongoMemoryReplSet } = requireTool("mongodb-memory-server-core");
const { MongoClient, BSON, Decimal128 } = requireTool("mongodb");
const collections = ["user", "session", "account", "project", "festival", "festival_category",
  "submission", "wallet_adjustment", "organizer_transaction"];
const indexes = {
  user: { email: 1 }, session: { token: 1 }, project: { slug: 1 }, festival: { slug: 1 },
  submission: { projectId: 1, festivalId: 1, categoryId: 1 },
};

const password = randomBytes(32).toString("hex");
const token = randomBytes(32).toString("hex");
const pg = new PGlite();
let mongo, client;
let stage = "SQL schema";

async function seed() {
  await pg.exec(await schemaSQL());
  stage = "isolated fixtures";
  await pg.exec(`
    INSERT INTO "user" (id,name,email,"emailVerified","createdAt","updatedAt","creatorWalletDebt")
      VALUES ('creator','স্রষ্টা','creator@example.invalid',true,now(),now(),10.01),
             ('org','Festival','organizer@example.invalid',true,now(),now(),0),
             ('admin','Admin','admin@example.invalid',true,now(),now(),0);
    INSERT INTO project (id,slug,title,"creatorId",categories,genres,"profileRoles","updatedAt")
      VALUES ('proj','project','Synthetic','creator','{}','{Drama}','{}',now());
    INSERT INTO festival (id,slug,name,"organizerId","eventTypes",tags,"updatedAt")
      VALUES ('fest','festival','Synthetic','org','{}','{}',now());
    INSERT INTO festival_category (id,"festivalId",name,"projectTypes")
      VALUES ('cat','fest','Category','{}');
    INSERT INTO submission (id,"projectId","creatorId","organizerId","festivalId","categoryId","updatedAt")
      VALUES ('sub','proj','creator','org','fest','cat',now());
    INSERT INTO wallet_adjustment (id,"userId",role,delta,reason,"balanceAfter","adminId")
      VALUES ('entry1','creator','creator',12.35,'Synthetic',12.35,'admin'),
             ('entry2','creator','creator',-2.34,'Synthetic',10.01,'admin');
    INSERT INTO organizer_transaction (id,"organizerId",date,type,project,amount,status)
      VALUES ('txn','org',now(),'Submission Fees','Synthetic',1234.56,'Received');
  `);
  await pg.query(`INSERT INTO account (id,"userId","accountId","providerId",password,"createdAt","updatedAt")
    VALUES ('acc','creator','creator','credential',$1,now(),now())`, [await hashPassword(password)]);
  await pg.query(`INSERT INTO session (id,"userId",token,"expiresAt","createdAt","updatedAt")
    VALUES ('sess','creator',$1,now()+interval '1 hour',now(),now())`, [token]);
}

async function extract() {
  const { rows: types } = await pg.query("SELECT table_name, column_name FROM information_schema.columns WHERE table_schema='public' AND data_type='numeric'");
  const docs = new Map();
  for (const table of collections) {
    const { rows } = await pg.query('SELECT * FROM "' + table + '" ORDER BY id');
    const decimals = types.filter(t => t.table_name === table).map(t => t.column_name);
    docs.set(table, rows.map(({ id, ...fields }) => {
      for (const key of decimals) {
        if (fields[key] != null) fields[key] = Decimal128.fromString(String(fields[key]));
      }
      return { _id: id, ...fields };
    }));
  }
  return docs;
}

async function load(db, docs) {
  for (const [table, rows] of docs) {
    const collection = db.collection(table);
    if (indexes[table]) await collection.createIndex(indexes[table], { unique: true });
    await collection.insertMany(rows);
  }
}

async function verify(db, docs) {
  const backup = new Map();
  for (const [table, expected] of docs) {
    const actual = await db.collection(table).find().sort({ _id: 1 }).toArray();
    assert.deepEqual(actual, expected);
    backup.set(table, actual.map(row => BSON.serialize(row)));
  }
  const user = await db.collection("user").findOne({ email: "creator@example.invalid" });
  const account = await db.collection("account").findOne({ providerId: "credential", userId: user._id });
  assert.ok(await verifyPassword({ password, hash: account.password }));
  const session = await db.collection("session").findOne({ token, expiresAt: { $gt: new Date() } });
  assert.equal(session.userId, user._id);
  const submission = await db.collection("submission").findOne({ creatorId: user._id });
  const project = await db.collection("project").findOne({ _id: submission.projectId });
  const festival = await db.collection("festival").findOne({ _id: submission.festivalId });
  const category = await db.collection("festival_category").findOne({ _id: submission.categoryId });
  assert.equal(project.creatorId, user._id);
  assert.equal(festival.organizerId, submission.organizerId);
  assert.equal(category.festivalId, festival._id);
  const [sum] = await db.collection("wallet_adjustment").aggregate([
    { $match: { userId: user._id } }, { $group: { _id: "$userId", total: { $sum: "$delta" } } },
  ]).toArray();
  assert.equal(sum.total.toString(), user.creatorWalletDebt.toString());
  assert.equal(sum.total.toString(), "10.01");
  await assert.rejects(db.collection("submission").insertOne({ ...submission, _id: "duplicate" }), { code: 11000 });
  return backup;
}

try {
  await seed();
  stage = "SQL export";
  const source = await extract();
  console.log("PASS SQL fixture and decimal mapping", source.size, "tables");
  stage = "local replica set";
  mongo = await MongoMemoryReplSet.create({
    binary: { version: "7.0.24", downloadDir: resolve("var/boz-mongo-tools/bin"), checkMD5: true },
    replSet: { count: 1, ip: "127.0.0.1", storageEngine: "wiredTiger", spawn: { windowsHide: true },
      args: ["--wiredTigerCacheSizeGB", "0.25"] },
  });
  const uri = mongo.getUri();
  assert.equal(new URL(uri).hostname, "127.0.0.1");
  client = new MongoClient(uri, { serverSelectionTimeoutMS: 15000 });
  await client.connect();
  stage = "trial import";
  const trial = client.db("trial");
  await load(trial, source);
  stage = "document equality and credentials";
  const backup = await verify(trial, source);
  console.log("PASS MongoDB full fixture equality, unique keys, relations, password, session and wallet sum");
  stage = "transaction rollback";
  await client.withSession(async session => {
    session.startTransaction();
    await trial.collection("user").updateOne({ _id: "creator" }, { $set: { creatorWalletDebt: Decimal128.fromString("0") } }, { session });
    await trial.collection("wallet_adjustment").deleteOne({ _id: "entry2" }, { session });
    await session.abortTransaction();
  });
  await verify(trial, source);
  console.log("PASS MongoDB multi-collection transaction rollback");
  stage = "independent database restore";
  const restored = client.db("restore");
  const rows = new Map([...backup].map(([name, records]) => [name, records.map(bytes => BSON.deserialize(bytes))]));
  await load(restored, rows);
  await verify(restored, source);
  assert.deepEqual(await extract(), source);
  console.log("PASS BSON restore, repeat verification and unchanged SQL source");
} catch (error) {
  // Assertions may contain a complete account or session. Log no row values.
  console.error("FAIL", stage, error.name, error.code ?? "", error.position ?? "");
  process.exitCode = 1;
} finally {
  await client?.close();
  await mongo?.stop();
  await pg.close();
}
