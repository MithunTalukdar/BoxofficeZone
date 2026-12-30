// Explicit offline conversion and opt-in import into a new staging database only.
import { createRequire } from "node:module";
import { randomBytes } from "node:crypto";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { loadArchive, saveArchive } from "./boz-archive.mjs";
import { verifySql } from "./boz-backup.mjs";

const requireTool = createRequire(resolve("var/boz-mongo-tools/package.json"));
const { BSON, MongoClient, Decimal128, Double, Binary } = requireTool("mongodb");
const parseArray = createRequire(import.meta.url)("pg").types.getTypeParser(1009);
const bsonTypes = { text: "string", int4: "int", timestamp: "date", bool: "bool",
  numeric: "decimal", float8: "double", bytea: "binData", _text: "array", jsonb: "object" };

export function convert(type, raw) {
  if (raw === null) return null;
  switch (type) {
    case "text": return raw;
    case "int4": return Number(raw);
    case "bool": return raw === "true";
    case "numeric": return Decimal128.fromString(raw);
    case "float8": return new Double(Number(raw));
    case "_text": return parseArray(raw);
    case "bytea":
      if (!/^\\x([0-9a-f]{2})*$/i.test(raw)) throw Error("Invalid binary");
      return new Binary(Buffer.from(raw.slice(2), "hex"));
    case "timestamp": {
      const date = new Date(raw.replace(" ", "T") + "Z");
      if (!Number.isFinite(+date) || /\.\d{4}/.test(raw)) throw Error("Unsupported timestamp");
      return date;
    }
    case "jsonb": return JSON.parse(raw, (key, value, ctx) => {
      if (typeof value === "number" && (!Number.isFinite(value) ||
        (Number.isInteger(value) && !Number.isSafeInteger(value)) ||
        (ctx?.source && ctx.source.replace(/[-.0]/g, "").length > 15))) throw Error("Review JSON precision");
      return value;
    });
    default: throw Error("Unmapped column");
  }
}

function collection({ name, fields, pk, indexes, rows }) {
  if (fields.some(f => !Object.hasOwn(bsonTypes, f.type) || f.field === "_id") || !pk.length)
    throw Error("Invalid mapping");
  const records = rows.map(row => {
    const data = Object.fromEntries(fields.map(({field, type}, i) => [field, convert(type, row[i])]));
    const id = pk.length === 1 ? data[pk[0]] : Object.fromEntries(pk.map(k => [k, data[k]]));
    const bytes = BSON.serialize({ _id: id, ...data });
    if (bytes.length > 16 * 1024 ** 2) throw Error("BSON limit");
    return bytes.toString("base64");
  });
  const specs = indexes.map(({ keys, uniq }, i) => {
    const spec = { name: "sql_" + i, key: Object.fromEntries(keys.map(k => [k, 1])) };
    if (uniq) {
      spec.unique = true;
      if (keys.join() !== pk.join()) {
        spec.partialFilterExpression = Object.fromEntries(keys.map(k => {
          const type = fields.find(f => f.field === k).type;
          if (type === "jsonb" || type === "_text") throw Error("Review unique multikey index");
          return [k, { $type: bsonTypes[type] }];
        }));
      }
    }
    return spec;
  });
  return { name, pk, fields, specs, records };
}

async function restore(client, archive, dbName) {
  if (archive.kind !== "mongo" || archive.format !== 1 || !archive.collections?.length ||
    !/^boz_stage_[a-f0-9]{24}$/.test(dbName)) throw Error("Invalid staging input");
  const db = client.db(dbName);
  if (await db.listCollections({}, { nameOnly: true }).hasNext()) throw Error("Target occupied");
  // Create every namespace explicitly. Never upsert, drop, or resume a partial import.
  const state = await db.createCollection("_boz_import");
  await state.insertOne({ _id: "status", complete: false, sourceAt: archive.at, source: archive.source });
  let total = 0, indexes = 0;
  for (const { name, records, specs } of archive.collections) {
    const target = await db.createCollection(name);
    if (specs.length) await target.createIndexes(specs);
    const actual = await target.listIndexes().toArray();
    if (actual.length !== specs.length + 1 || specs.some(spec => !actual.some(index =>
      spec.name === index.name && !!spec.unique === !!index.unique &&
      JSON.stringify(spec.key) === JSON.stringify(index.key)))) throw Error("Index mismatch");
    indexes += specs.length;
    const bytes = records.map(s => Buffer.from(s, "base64"));
    const docs = bytes.map(b => BSON.deserialize(b, { promoteValues: false }));
    if (docs.length) await target.insertMany(docs, { ordered: true });
    if (await target.countDocuments() !== docs.length) throw Error("Count mismatch");
    const expected = new Map(docs.map((doc, i) => [BSON.serialize({ _id: doc._id }).toString("base64"), bytes[i]]));
    for await (const doc of target.find({}, { promoteValues: false })) {
      const id = BSON.serialize({ _id: doc._id }).toString("base64");
      if (!expected.get(id)?.equals(BSON.serialize(doc))) throw Error("Content mismatch");
      expected.delete(id);
    }
    if (expected.size) throw Error("Missing documents");
    total += docs.length;
  }
  const summary = { tables: archive.collections.length, total, indexes };
  await state.updateOne({ _id: "status" }, { $set: { complete: true, ...summary } });
  console.log("PASS MongoDB readback", summary);
}

export function stagingUri(uri) {
  if (!/^mongodb(\+srv)?:\/\/[^/?#\s]+\/?$/.test(uri ?? "") || !uri.includes("@"))
    throw Error("Use a dedicated staging URI without a database, query or fragment");
  return uri;
}

async function run(action, path) {
  let archive = loadArchive(path), server, client;
  if (action === "inspect") {
    if (archive.kind !== "mongo" || archive.format !== 1 || !archive.collections?.length) {
      throw Error("Use inspect on a mongo archive");
    }
    const total = archive.collections.reduce((sum, c) => sum + c.records.length, 0);
    const indexes = archive.collections.reduce((sum, c) => sum + c.specs.length, 0);
    console.log(JSON.stringify({
      kind: archive.kind,
      source: archive.source ?? "current",
      at: archive.at,
      collections: archive.collections.length,
      documents: total,
      indexes,
      sequences: archive.sequences?.length ?? 0,
    }));
    return;
  }
  const dbName = "boz_stage_" + randomBytes(12).toString("hex");
  try {
    if (action === "rehearse") {
      await verifySql(archive);
      archive = { kind: "mongo", format: 1, source: archive.source ?? "current", at: archive.at,
        sequences: archive.sequences, collections: archive.tables.map(collection) };
      for (const key of Object.keys(process.env)) if (/^MONGOMS_/i.test(key)) delete process.env[key];
      process.env.MONGOMS_RUNTIME_DOWNLOAD = "false";
      const { MongoMemoryServer } = requireTool("mongodb-memory-server-core");
      const username = "boz_stage", password = randomBytes(32).toString("hex");
      server = await MongoMemoryServer.create({
        binary: { version: "7.0.24", downloadDir: resolve("var/boz-mongo-tools/bin") },
        auth: { enable: true, customRootName: username, customRootPwd: password },
        instance: { ip: "127.0.0.1", storageEngine: "wiredTiger", args: ["--wiredTigerCacheSizeGB","0.25"] },
        spawn: { windowsHide: true },
      });
      client = new MongoClient(server.getUri(), { auth: { username, password }, authSource: "admin", serverSelectionTimeoutMS: 15000 });
    } else if (action === "import" && archive.kind === "mongo") {
      const { config } = await import("dotenv");
      config({ path: ".env.mongodb.local", quiet: true });
      if (process.env.BOZ_STAGE_CONFIRM !== "IMPORT_NEW_STAGING_DB") throw Error("Confirm staging first");
      client = new MongoClient(stagingUri(process.env.BOZ_MONGODB_URI), {
        tls: true, authSource: "admin", serverSelectionTimeoutMS: 15000, writeConcern: { w: "majority" },
      });
      console.log("New staging database", dbName);
    } else throw Error("Use rehearse on preview, inspect on mongo, or import on mongo");
    await client.connect();
    await restore(client, archive, dbName);
    if (server) saveArchive(archive);
  } finally {
    try { await client?.close(); } finally { await server?.stop(); }
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  run(...process.argv.slice(2)).catch(error => {
    console.error("FAIL MongoDB", error.name, Number.isInteger(error.code) ? error.code : "",
      error.stack?.match(/boz-mongo.mjs:\d+/)?.[0] ?? "");
    process.exitCode = 1;
  });
}
