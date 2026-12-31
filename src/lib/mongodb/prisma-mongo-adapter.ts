import { randomBytes, randomUUID } from "node:crypto";
import { Binary, Decimal128, type ClientSession, type Db, type Document, type MongoClient } from "mongodb";
import { Prisma } from "@/generated/prisma/client";
import { getMongoClient, getMongoDb, withMongoTx } from "./client";
import {
  DELEGATE_TO_MODEL,
  MONGO_SCHEMA_MODELS,
  type FieldMeta,
  type ModelMeta,
  type RelationMeta,
} from "./schema-meta.generated";
import { executeMongoExecuteRaw, executeMongoQueryRaw } from "./raw-sql-mongo";

// Prisma-compatible error shape so existing `err.code === "P2002"` / "P2025" handlers work identically.
export class MongoPrismaRequestError extends Error {
  code: string;
  meta?: Record<string, unknown>;
  clientVersion = "7.8.0-mongo";
  constructor(code: string, message: string, meta?: Record<string, unknown>) {
    super(message);
    this.name = "PrismaClientKnownRequestError";
    this.code = code;
    this.meta = meta;
  }
}

function generateCuid(): string {
  return `c${Date.now().toString(36)}${randomBytes(8).toString("hex")}`;
}

function mapMongoWriteError(err: unknown, model: ModelMeta): never {
  if (typeof err === "object" && err !== null && (err as { code?: number }).code === 11000) {
    const keyPattern = (err as { keyPattern?: Record<string, unknown> }).keyPattern ?? {};
    throw new MongoPrismaRequestError(
      "P2002",
      `Unique constraint failed on ${model.name} (${Object.keys(keyPattern).join(", ")})`,
      { modelName: model.name, target: Object.keys(keyPattern) },
    );
  }
  throw err;
}

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v) && !(v instanceof Date) && !(v instanceof Uint8Array) && !Buffer.isBuffer(v) && !("_bsontype" in v) && !(v instanceof Prisma.Decimal);
}

function isDbNullSentinel(v: unknown): boolean {
  return v === Prisma.DbNull || v === Prisma.JsonNull || v === Prisma.AnyNull;
}

function dbFieldName(model: ModelMeta, field: string): string {
  return model.fieldMapToDb[field] ?? field;
}

function isSinglePkField(model: ModelMeta, field: string): boolean {
  return model.pk.length === 1 && model.pk[0] === field;
}

function mongoQueryField(model: ModelMeta, field: string): string {
  return isSinglePkField(model, field) ? "_id" : dbFieldName(model, field);
}

function toDbScalar(value: unknown, meta?: FieldMeta): unknown {
  if (value === undefined) return undefined;
  if (value === null || isDbNullSentinel(value)) return null;
  if (!meta) return value;
  if (meta.isList && Array.isArray(value)) {
    return value.map((item) => toDbScalar(item, { ...meta, isList: false }));
  }
  switch (meta.type) {
    case "Decimal":
      if (value instanceof Decimal128) return value;
      return Decimal128.fromString(new Prisma.Decimal(value as string | number | Prisma.Decimal).toString());
    case "DateTime":
      if (value instanceof Date) return value;
      return new Date(value as string | number);
    case "Int":
      return typeof value === "number" ? Math.trunc(value) : Math.trunc(Number(value));
    case "Float":
      return typeof value === "number" ? value : Number(value);
    case "BigInt":
      return typeof value === "bigint" ? value.toString() : String(value);
    case "Boolean":
      return Boolean(value);
    case "Bytes":
      if (value instanceof Binary) return value;
      if (Buffer.isBuffer(value)) return new Binary(value);
      if (value instanceof Uint8Array) return new Binary(Buffer.from(value));
      return value;
    case "String":
      return typeof value === "string" ? value : String(value);
    default:
      return value;
  }
}

function fromDbScalar(value: unknown, meta?: FieldMeta): unknown {
  if (value === undefined) return meta?.isOptional ? null : undefined;
  if (value === null) return null;
  if (!meta) return value;
  if (meta.isList && Array.isArray(value)) {
    return value.map((item) => fromDbScalar(item, { ...meta, isList: false }));
  }
  switch (meta.type) {
    case "Decimal":
      if (value instanceof Prisma.Decimal) return value;
      if (value instanceof Decimal128) return new Prisma.Decimal(value.toString());
      return new Prisma.Decimal(String(value));
    case "DateTime":
      if (value instanceof Date) return value;
      return new Date(value as string | number);
    case "BigInt":
      return typeof value === "bigint" ? value : BigInt(String(value));
    case "Bytes":
      if (value instanceof Binary) return Buffer.from(value.buffer);
      if (Buffer.isBuffer(value)) return value;
      return value;
    case "Float":
      if (typeof value === "object" && value && "_bsontype" in value && (value as { _bsontype: string })._bsontype === "Double") {
        return Number((value as { valueOf(): number }).valueOf());
      }
      return typeof value === "number" ? value : Number(value);
    case "Int":
      return typeof value === "number" ? Math.trunc(value) : Math.trunc(Number(value));
    default:
      return value;
  }
}

function docToModelScalars(model: ModelMeta, doc: Document): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [field, meta] of Object.entries(model.fields)) {
    const dbName = dbFieldName(model, field);
    let raw = doc[dbName];
    if (raw === undefined && isSinglePkField(model, field) && doc._id !== undefined) {
      raw = doc._id;
    }
    if (raw === undefined || (raw === null && meta.isList)) {
      out[field] = meta.isList ? [] : null;
    } else {
      out[field] = fromDbScalar(raw, meta);
    }
  }
  return out;
}

function buildCompositeKeyMap(model: ModelMeta): Record<string, string[]> {
  const map: Record<string, string[]> = {};
  if (model.pk.length > 1) map[model.pk.join("_")] = model.pk;
  for (const uniq of model.uniques) {
    if (uniq.length > 1) map[uniq.join("_")] = uniq;
  }
  return map;
}

function unpackCompoundWhere(model: ModelMeta, where: Record<string, unknown>): Record<string, unknown> {
  const comp = buildCompositeKeyMap(model);
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(where)) {
    if (comp[k] && isPlainObject(v)) {
      for (const sub of comp[k]) {
        out[sub] = v[sub];
      }
    } else {
      out[k] = v;
    }
  }
  return out;
}

async function nextAutoIncrement(db: Db, session: ClientSession | undefined, key: string): Promise<number> {
  const doc = await db.collection<Document>("_boz_counters").findOneAndUpdate(
    { _id: key as never },
    { $inc: { seq: 1 } },
    { upsert: true, returnDocument: "after", ...(session ? { session } : {}) },
  );
  return Number(doc?.seq ?? 1);
}

async function buildDefaultValue(
  db: Db,
  session: ClientSession | undefined,
  model: ModelMeta,
  field: string,
  meta: FieldMeta,
): Promise<unknown> {
  if (!meta.default) return undefined;
  switch (meta.default.kind) {
    case "now": return new Date();
    case "cuid": return generateCuid();
    case "uuid": return randomUUID();
    case "autoincrement": return nextAutoIncrement(db, session, `${model.collection}.${dbFieldName(model, field)}`);
    case "value": return toDbScalar(structuredClone(meta.default.value), meta);
    default: return undefined;
  }
}

function makeScalarFilterCondition(meta: FieldMeta | undefined, value: unknown): unknown {
  if (value === null || isDbNullSentinel(value)) return null;
  if (!isPlainObject(value)) {
    return toDbScalar(value, meta);
  }
  const insensitive = value.mode === "insensitive";
  const cond: Record<string, unknown> = {};
  let hasOp = false;

  if ("equals" in value) {
    hasOp = true;
    const eq = value.equals;
    if (eq === null || isDbNullSentinel(eq)) {
      cond.$eq = null;
    } else if (insensitive && typeof eq === "string") {
      cond.$regex = `^${escapeRegex(eq)}$`;
      cond.$options = "i";
    } else {
      cond.$eq = toDbScalar(eq, meta);
    }
  }
  if ("not" in value) {
    hasOp = true;
    const notVal = value.not;
    if (notVal === null || isDbNullSentinel(notVal)) {
      cond.$ne = null;
    } else if (isPlainObject(notVal)) {
      const inner = makeScalarFilterCondition(meta, notVal);
      if (isPlainObject(inner)) return { $not: inner };
      cond.$ne = inner;
    } else if (insensitive && typeof notVal === "string") {
      return { $not: { $regex: `^${escapeRegex(notVal)}$`, $options: "i" } };
    } else {
      cond.$ne = toDbScalar(notVal, meta);
    }
  }
  if ("in" in value && Array.isArray(value.in)) {
    hasOp = true;
    cond.$in = value.in.map((x) => toDbScalar(x, meta));
  }
  if ("notIn" in value && Array.isArray(value.notIn)) {
    hasOp = true;
    cond.$nin = value.notIn.map((x) => toDbScalar(x, meta));
  }
  if ("lt" in value) { hasOp = true; cond.$lt = toDbScalar(value.lt, meta); }
  if ("lte" in value) { hasOp = true; cond.$lte = toDbScalar(value.lte, meta); }
  if ("gt" in value) { hasOp = true; cond.$gt = toDbScalar(value.gt, meta); }
  if ("gte" in value) { hasOp = true; cond.$gte = toDbScalar(value.gte, meta); }
  if ("contains" in value && typeof value.contains === "string") {
    hasOp = true;
    cond.$regex = escapeRegex(value.contains);
    if (insensitive) cond.$options = "i";
  }
  if ("startsWith" in value && typeof value.startsWith === "string") {
    hasOp = true;
    cond.$regex = `^${escapeRegex(value.startsWith)}`;
    if (insensitive) cond.$options = "i";
  }
  if ("endsWith" in value && typeof value.endsWith === "string") {
    hasOp = true;
    cond.$regex = `${escapeRegex(value.endsWith)}$`;
    if (insensitive) cond.$options = "i";
  }
  if ("has" in value) {
    hasOp = true;
    cond.$eq = toDbScalar(value.has, meta ? { ...meta, isList: false } : undefined);
  }
  if ("hasEvery" in value && Array.isArray(value.hasEvery)) {
    hasOp = true;
    cond.$all = value.hasEvery.map((x) => toDbScalar(x, meta ? { ...meta, isList: false } : undefined));
  }
  if ("hasSome" in value && Array.isArray(value.hasSome)) {
    hasOp = true;
    cond.$in = value.hasSome.map((x) => toDbScalar(x, meta ? { ...meta, isList: false } : undefined));
  }
  if ("isEmpty" in value) {
    hasOp = true;
    return value.isEmpty ? { $size: 0 } : { $exists: true, $not: { $size: 0 } };
  }
  if ("path" in value && Array.isArray(value.path)) {
    // Nested JSON field path predicate handled cleanly via dot notation.
    return value;
  }
  return hasOp ? cond : value;
}

function getRelationKeys(model: ModelMeta, rel: RelationMeta): {
  localFields: string[];
  remoteFields: string[];
  owning: boolean;
} {
  if (rel.fields.length > 0 && rel.references.length > 0) {
    return { localFields: rel.fields, remoteFields: rel.references, owning: true };
  }
  return {
    localFields: rel.targetReferences ?? [],
    remoteFields: rel.targetFields ?? [],
    owning: false,
  };
}

async function resolveRelationFilter(
  db: Db,
  session: ClientSession | undefined,
  model: ModelMeta,
  rel: RelationMeta,
  filterVal: unknown,
): Promise<Document> {
  const targetModel = MONGO_SCHEMA_MODELS[rel.target];
  if (!targetModel) return { _id: { $in: [] } };
  const { localFields, remoteFields } = getRelationKeys(model, rel);
  if (localFields.length !== 1 || remoteFields.length !== 1) return {};
  const localField = localFields[0];
  const remoteField = remoteFields[0];
  const qLocal = mongoQueryField(model, localField);
  const qRemote = mongoQueryField(targetModel, remoteField);
  const targetCol = db.collection(targetModel.collection);
  const findOpts = session ? { session } : {};

  if (filterVal === null) return { [qLocal]: null };

  if (!isPlainObject(filterVal)) return {};

  // Singular relation filters: is / isNot
  if ("is" in filterVal || "isNot" in filterVal) {
    const clauses: Document[] = [];
    if ("is" in filterVal) {
      if (filterVal.is === null) {
        clauses.push({ [qLocal]: null });
      } else {
        const sub = await buildMongoFilter(db, session, targetModel, filterVal.is as Record<string, unknown>);
        const ids = await targetCol.distinct(qRemote, sub, findOpts);
        clauses.push({ [qLocal]: { $in: ids } });
      }
    }
    if ("isNot" in filterVal) {
      if (filterVal.isNot === null) {
        clauses.push({ [qLocal]: { $ne: null } });
      } else {
        const sub = await buildMongoFilter(db, session, targetModel, filterVal.isNot as Record<string, unknown>);
        const ids = await targetCol.distinct(qRemote, sub, findOpts);
        clauses.push({ [qLocal]: { $nin: ids } });
      }
    }
    return clauses.length === 1 ? clauses[0] : { $and: clauses };
  }

  // List relation filters: some / none / every
  if ("some" in filterVal || "none" in filterVal || "every" in filterVal) {
    const clauses: Document[] = [];
    if ("some" in filterVal) {
      const sub = await buildMongoFilter(db, session, targetModel, (filterVal.some ?? {}) as Record<string, unknown>);
      const ids = await targetCol.distinct(qRemote, sub, findOpts);
      clauses.push({ [qLocal]: { $in: ids } });
    }
    if ("none" in filterVal) {
      const sub = await buildMongoFilter(db, session, targetModel, (filterVal.none ?? {}) as Record<string, unknown>);
      const ids = await targetCol.distinct(qRemote, sub, findOpts);
      clauses.push({ [qLocal]: { $nin: ids } });
    }
    if ("every" in filterVal) {
      const sub = await buildMongoFilter(db, session, targetModel, (filterVal.every ?? {}) as Record<string, unknown>);
      const badSub: Document = Object.keys(sub).length === 0 ? { _id: { $in: [] } } : { $nor: [sub] };
      const badIds = await targetCol.distinct(qRemote, badSub, findOpts);
      clauses.push({ [qLocal]: { $nin: badIds } });
    }
    return clauses.length === 1 ? clauses[0] : { $and: clauses };
  }

  // Implicit singular relation shorthand: { festival: { slug: "abc" } }
  const sub = await buildMongoFilter(db, session, targetModel, filterVal);
  const ids = await targetCol.distinct(qRemote, sub, findOpts);
  return { [qLocal]: { $in: ids } };
}

async function buildMongoFilter(
  db: Db,
  session: ClientSession | undefined,
  model: ModelMeta,
  rawWhere?: Record<string, unknown> | null,
): Promise<Document> {
  if (!rawWhere || typeof rawWhere !== "object") return {};
  const where = unpackCompoundWhere(model, rawWhere);
  const clauses: Document[] = [];

  for (const [key, val] of Object.entries(where)) {
    if (val === undefined) continue;
    if (key === "AND") {
      const items = Array.isArray(val) ? val : [val];
      for (const item of items) {
        const sub = await buildMongoFilter(db, session, model, item as Record<string, unknown>);
        if (Object.keys(sub).length) clauses.push(sub);
      }
      continue;
    }
    if (key === "OR") {
      const items = Array.isArray(val) ? val : [val];
      const orClauses: Document[] = [];
      for (const item of items) {
        const sub = await buildMongoFilter(db, session, model, item as Record<string, unknown>);
        orClauses.push(sub);
      }
      if (orClauses.length) clauses.push({ $or: orClauses });
      continue;
    }
    if (key === "NOT") {
      const items = Array.isArray(val) ? val : [val];
      const norClauses: Document[] = [];
      for (const item of items) {
        const sub = await buildMongoFilter(db, session, model, item as Record<string, unknown>);
        if (Object.keys(sub).length) norClauses.push(sub);
      }
      if (norClauses.length) clauses.push({ $nor: norClauses });
      continue;
    }

    const rel = model.relations[key];
    if (rel) {
      clauses.push(await resolveRelationFilter(db, session, model, rel, val));
      continue;
    }

    const fieldMeta = model.fields[key];
    if (!fieldMeta) continue;
    const qField = mongoQueryField(model, key);

    // JSON path shorthand: { path: ["a", "b"], equals: ... }
    if (isPlainObject(val) && "path" in val && Array.isArray(val.path)) {
      const dot = `${qField}.${val.path.join(".")}`;
      const inner = { ...val };
      delete inner.path;
      const cond = makeScalarFilterCondition(undefined, inner);
      clauses.push({ [dot]: cond });
      continue;
    }

    const cond = makeScalarFilterCondition(fieldMeta, val);
    // Match missing fields as null for SQL parity.
    if (cond === null || (isPlainObject(cond) && "$eq" in cond && cond.$eq === null)) {
      clauses.push({ $or: [{ [qField]: null }, { [qField]: { $exists: false } }] });
    } else {
      clauses.push({ [qField]: cond });
    }
  }

  if (clauses.length === 0) return {};
  if (clauses.length === 1) return clauses[0];
  return { $and: clauses };
}

function compareValues(a: unknown, b: unknown, dir: "asc" | "desc", nulls?: "first" | "last"): number {
  const aNull = a === null || a === undefined;
  const bNull = b === null || b === undefined;
  if (aNull && bNull) return 0;
  if (aNull) return nulls === "first" ? -1 : nulls === "last" ? 1 : dir === "asc" ? 1 : -1;
  if (bNull) return nulls === "first" ? 1 : nulls === "last" ? -1 : dir === "asc" ? -1 : 1;

  let cmp = 0;
  if (a instanceof Prisma.Decimal || b instanceof Prisma.Decimal) {
    cmp = new Prisma.Decimal(String(a)).cmp(new Prisma.Decimal(String(b)));
  } else if (a instanceof Date || b instanceof Date) {
    cmp = new Date(a as Date).getTime() - new Date(b as Date).getTime();
  } else if (typeof a === "number" && typeof b === "number") {
    cmp = a - b;
  } else if (typeof a === "boolean" && typeof b === "boolean") {
    cmp = Number(a) - Number(b);
  } else if (typeof a === "bigint" && typeof b === "bigint") {
    cmp = a < b ? -1 : a > b ? 1 : 0;
  } else {
    cmp = String(a).localeCompare(String(b));
  }
  return dir === "asc" ? cmp : -cmp;
}

function buildMongoSort(model: ModelMeta, orderBy: unknown): Document | null {
  if (!orderBy) return null;
  const list = Array.isArray(orderBy) ? orderBy : [orderBy];
  const sort: Document = {};
  for (const item of list) {
    if (!isPlainObject(item)) continue;
    for (const [k, v] of Object.entries(item)) {
      if (model.relations[k] || k === "_count") return null; // sort in JS after hydration
      const qField = mongoQueryField(model, k);
      if (typeof v === "string") {
        sort[qField] = v.toLowerCase() === "desc" ? -1 : 1;
      } else if (isPlainObject(v) && typeof v.sort === "string") {
        if (v.nulls) return null; // nulls-first/last sorted in JS
        sort[qField] = v.sort.toLowerCase() === "desc" ? -1 : 1;
      }
    }
  }
  return Object.keys(sort).length ? sort : null;
}

async function applyJsOrderBy(
  db: Db,
  session: ClientSession | undefined,
  model: ModelMeta,
  rows: Record<string, unknown>[],
  orderBy: unknown,
): Promise<Record<string, unknown>[]> {
  const list = Array.isArray(orderBy) ? orderBy : [orderBy];
  const relCache = new Map<string, Map<string, unknown>>();

  for (const item of list) {
    if (!isPlainObject(item)) continue;
    for (const [k, v] of Object.entries(item)) {
      const rel = model.relations[k];
      if (!rel || !isPlainObject(v) || rel.isList) continue;
      const targetModel = MONGO_SCHEMA_MODELS[rel.target];
      const { localFields, remoteFields } = getRelationKeys(model, rel);
      if (!targetModel || localFields.length !== 1 || remoteFields.length !== 1) continue;
      const lf = localFields[0];
      const rf = remoteFields[0];
      const ids = [...new Set(rows.map((r) => r[lf]).filter((x) => x !== null && x !== undefined))];
      const targets = ids.length
        ? await db.collection(targetModel.collection).find({ [mongoQueryField(targetModel, rf)]: { $in: ids } }, session ? { session } : {}).toArray()
        : [];
      const [subKey] = Object.keys(v);
      const tMap = new Map<string, unknown>();
      for (const td of targets) {
        const scalars = docToModelScalars(targetModel, td);
        tMap.set(String(scalars[rf]), scalars[subKey]);
      }
      relCache.set(`${k}.${subKey}`, tMap);
    }
  }

  return [...rows].sort((a, b) => {
    for (const item of list) {
      if (!isPlainObject(item)) continue;
      for (const [k, v] of Object.entries(item)) {
        const rel = model.relations[k];
        if (rel && isPlainObject(v)) {
          const [subKey, subVal] = Object.entries(v)[0] ?? [];
          const dir = (typeof subVal === "string" ? subVal : "asc").toLowerCase() === "desc" ? "desc" : "asc";
          const lf = getRelationKeys(model, rel).localFields[0];
          const map = relCache.get(`${k}.${subKey}`);
          const av = map?.get(String(a[lf]));
          const bv = map?.get(String(b[lf]));
          const c = compareValues(av, bv, dir);
          if (c !== 0) return c;
          continue;
        }
        const dir = (typeof v === "string" ? v : isPlainObject(v) && typeof v.sort === "string" ? v.sort : "asc").toLowerCase() === "desc" ? "desc" : "asc";
        const nulls = isPlainObject(v) && (v.nulls === "first" || v.nulls === "last") ? v.nulls : undefined;
        const c = compareValues(a[k], b[k], dir, nulls);
        if (c !== 0) return c;
      }
    }
    return 0;
  });
}

async function hydrateRows(
  db: Db,
  session: ClientSession | undefined,
  model: ModelMeta,
  rawDocs: Document[],
  args: { select?: Record<string, unknown>; include?: Record<string, unknown>; omit?: Record<string, unknown> } = {},
): Promise<Record<string, unknown>[]> {
  if (!rawDocs.length) return [];
  const select = args.select;
  const include = args.include;
  const omit = args.omit;
  const baseRows = rawDocs.map((d) => docToModelScalars(model, d));
  const opts = session ? { session } : {};

  // Determine which relations & _count entries must be hydrated.
  const relSpec = new Map<string, unknown>();
  let countSpec: unknown = null;

  if (select) {
    for (const [k, v] of Object.entries(select)) {
      if (!v) continue;
      if (k === "_count") countSpec = v;
      else if (model.relations[k]) relSpec.set(k, v);
    }
  } else if (include) {
    for (const [k, v] of Object.entries(include)) {
      if (!v) continue;
      if (k === "_count") countSpec = v;
      else if (model.relations[k]) relSpec.set(k, v);
    }
  }

  // Hydrate each requested relation in batched queries (no N+1).
  const relResults = new Map<string, unknown[]>();
  for (const [relName, spec] of relSpec.entries()) {
    const rel = model.relations[relName];
    const targetModel = MONGO_SCHEMA_MODELS[rel.target];
    if (!targetModel) continue;
    const { localFields, remoteFields } = getRelationKeys(model, rel);
    if (localFields.length !== 1 || remoteFields.length !== 1) continue;
    const lf = localFields[0];
    const rf = remoteFields[0];
    const subArgs = isPlainObject(spec) ? spec : {};
    const extraWhere = await buildMongoFilter(db, session, targetModel, subArgs.where as Record<string, unknown> | undefined);
    const localIds = [...new Set(baseRows.map((r) => r[lf]).filter((x) => x !== null && x !== undefined))];
    const arr = new Array<unknown>(baseRows.length).fill(rel.isList ? [] : null);

    if (localIds.length > 0) {
      const qRemote = mongoQueryField(targetModel, rf);
      const query: Document = Object.keys(extraWhere).length
        ? { $and: [{ [qRemote]: { $in: localIds } }, extraWhere] }
        : { [qRemote]: { $in: localIds } };
      const targetDocs = await db.collection(targetModel.collection).find(query, opts).toArray();
      const childFilterMap = new Map<string, Document[]>();
      for (const td of targetDocs) {
        const keyVal = td[qRemote] ?? (isSinglePkField(targetModel, rf) ? td._id : undefined);
        if (keyVal === undefined || keyVal === null) continue;
        const k = String(keyVal);
        const bucket = childFilterMap.get(k) ?? [];
        bucket.push(td);
        childFilterMap.set(k, bucket);
      }

      // Apply per-parent ordering / take / skip when requested, then hydrate recursively.
      const needsPerParentSlice = subArgs.take !== undefined || subArgs.skip !== undefined;
      if (needsPerParentSlice || subArgs.orderBy) {
        for (let i = 0; i < baseRows.length; i++) {
          const lv = baseRows[i][lf];
          if (lv === null || lv === undefined) continue;
          let docs = childFilterMap.get(String(lv)) ?? [];
          if (!docs.length) continue;
          if (subArgs.orderBy) {
            const hydratedTmp = docs.map((d) => ({ d, s: docToModelScalars(targetModel, d) }));
            const sortedS = await applyJsOrderBy(db, session, targetModel, hydratedTmp.map((x) => x.s), subArgs.orderBy);
            const pk = targetModel.pk[0];
            const orderMap = new Map(sortedS.map((s, idx) => [String(s[pk] ?? idx), idx]));
            hydratedTmp.sort((a, b) => (orderMap.get(String(a.s[pk])) ?? 0) - (orderMap.get(String(b.s[pk])) ?? 0));
            docs = hydratedTmp.map((x) => x.d);
          }
          if (typeof subArgs.skip === "number") docs = docs.slice(subArgs.skip);
          if (typeof subArgs.take === "number") docs = subArgs.take < 0 ? docs.slice(subArgs.take) : docs.slice(0, subArgs.take);
          const hydrated = await hydrateRows(db, session, targetModel, docs, subArgs as { select?: Record<string, unknown>; include?: Record<string, unknown>; omit?: Record<string, unknown> });
          arr[i] = rel.isList ? hydrated : hydrated[0] ?? null;
        }
      } else {
        // Fast flat batch hydration.
        const hydratedAll = await hydrateRows(db, session, targetModel, targetDocs, subArgs as { select?: Record<string, unknown>; include?: Record<string, unknown>; omit?: Record<string, unknown> });
        const byRemote = new Map<string, Record<string, unknown>[]>();
        for (let j = 0; j < targetDocs.length; j++) {
          const rawKey = targetDocs[j][qRemote] ?? (isSinglePkField(targetModel, rf) ? targetDocs[j]._id : undefined);
          if (rawKey === undefined || rawKey === null) continue;
          const k = String(rawKey);
          const bucket = byRemote.get(k) ?? [];
          bucket.push(hydratedAll[j]);
          byRemote.set(k, bucket);
        }
        for (let i = 0; i < baseRows.length; i++) {
          const lv = baseRows[i][lf];
          if (lv === null || lv === undefined) continue;
          const matches = byRemote.get(String(lv)) ?? [];
          arr[i] = rel.isList ? matches : matches[0] ?? null;
        }
      }
    }
    relResults.set(relName, arr);
  }

  // Hydrate `_count`.
  const countResults: Record<string, number>[] | null = countSpec ? baseRows.map(() => ({})) : null;
  if (countSpec && countResults) {
    const countSelect: Record<string, unknown> =
      isPlainObject(countSpec) && isPlainObject(countSpec.select)
        ? countSpec.select
        : Object.fromEntries(Object.entries(model.relations).filter(([, r]) => r.isList).map(([n]) => [n, true]));

    for (const [relName, relFlag] of Object.entries(countSelect)) {
      if (!relFlag) continue;
      const rel = model.relations[relName];
      if (!rel) continue;
      const targetModel = MONGO_SCHEMA_MODELS[rel.target];
      if (!targetModel) continue;
      const { localFields, remoteFields } = getRelationKeys(model, rel);
      if (localFields.length !== 1 || remoteFields.length !== 1) continue;
      const lf = localFields[0];
      const rf = remoteFields[0];
      const localIds = [...new Set(baseRows.map((r) => r[lf]).filter((x) => x !== null && x !== undefined))];
      const countsMap = new Map<string, number>();
      if (localIds.length > 0) {
        const qRemote = mongoQueryField(targetModel, rf);
        const subWhere = isPlainObject(relFlag) && isPlainObject(relFlag.where)
          ? await buildMongoFilter(db, session, targetModel, relFlag.where)
          : {};
        const match: Document = Object.keys(subWhere).length
          ? { $and: [{ [qRemote]: { $in: localIds } }, subWhere] }
          : { [qRemote]: { $in: localIds } };
        const grouped = await db.collection(targetModel.collection).aggregate([
          { $match: match },
          { $group: { _id: `$${qRemote}`, c: { $sum: 1 } } },
        ], opts).toArray();
        for (const g of grouped) countsMap.set(String(g._id), Number(g.c));
      }
      for (let i = 0; i < baseRows.length; i++) {
        const lv = baseRows[i][lf];
        countResults[i][relName] = lv === null || lv === undefined ? 0 : countsMap.get(String(lv)) ?? 0;
      }
    }
  }

  return baseRows.map((row, i) => {
    const out: Record<string, unknown> = {};
    if (select) {
      for (const [k, v] of Object.entries(select)) {
        if (!v) continue;
        if (k === "_count" && countResults) out._count = countResults[i];
        else if (relResults.has(k)) out[k] = relResults.get(k)![i];
        else if (k in row) out[k] = row[k];
      }
    } else {
      for (const [k, v] of Object.entries(row)) {
        if (omit && omit[k]) continue;
        out[k] = v;
      }
      for (const [relName, arr] of relResults.entries()) {
        out[relName] = arr[i];
      }
      if (countResults) out._count = countResults[i];
    }
    return out;
  });
}

function applyAtomicScalarOp(cur: unknown, op: Record<string, unknown>, meta?: FieldMeta): unknown {
  if ("set" in op) return toDbScalar(op.set, meta);
  if ("push" in op) {
    const arr = Array.isArray(cur) ? [...cur] : [];
    const vals = Array.isArray(op.push) ? op.push : [op.push];
    return [...arr, ...vals.map((x) => toDbScalar(x, meta ? { ...meta, isList: false } : undefined))];
  }
  const isDec = meta?.type === "Decimal";
  const curDec = isDec ? new Prisma.Decimal(cur ? String(cur) : "0") : null;
  if ("increment" in op) {
    if (isDec && curDec) return Decimal128.fromString(curDec.plus(String(op.increment)).toString());
    return Number(cur ?? 0) + Number(op.increment);
  }
  if ("decrement" in op) {
    if (isDec && curDec) return Decimal128.fromString(curDec.minus(String(op.decrement)).toString());
    return Number(cur ?? 0) - Number(op.decrement);
  }
  if ("multiply" in op) {
    if (isDec && curDec) return Decimal128.fromString(curDec.times(String(op.multiply)).toString());
    return Number(cur ?? 0) * Number(op.multiply);
  }
  if ("divide" in op) {
    if (isDec && curDec) return Decimal128.fromString(curDec.dividedBy(String(op.divide)).toString());
    return Number(cur ?? 0) / Number(op.divide);
  }
  return toDbScalar(op, meta);
}

function computeIdFromDoc(model: ModelMeta, dbDoc: Document): unknown {
  if (model.pk.length === 1) {
    return dbDoc[dbFieldName(model, model.pk[0])];
  }
  const obj: Record<string, unknown> = {};
  for (const k of model.pk) obj[k] = dbDoc[dbFieldName(model, k)];
  return obj;
}

async function cascadeOnDelete(
  db: Db,
  session: ClientSession | undefined,
  model: ModelMeta,
  deletedDocs: Document[],
) {
  if (!deletedDocs.length) return;
  for (const rel of Object.values(model.relations)) {
    if (rel.fields.length > 0) continue; // only handle children referencing this model
    const onDel = rel.inverseOnDelete;
    if (onDel !== "Cascade" && onDel !== "SetNull") continue;
    const childModel = MONGO_SCHEMA_MODELS[rel.target];
    if (!childModel || !rel.targetFields?.length || !rel.targetReferences?.length) continue;
    if (rel.targetFields.length !== 1 || rel.targetReferences.length !== 1) continue;
    const parentRef = rel.targetReferences[0];
    const childFk = rel.targetFields[0];
    const parentIds = deletedDocs.map((d) => (isSinglePkField(model, parentRef) ? d._id : d[dbFieldName(model, parentRef)])).filter((x) => x !== undefined && x !== null);
    if (!parentIds.length) continue;
    const childDbFk = mongoQueryField(childModel, childFk);
    const childCol = db.collection(childModel.collection);
    const opts = session ? { session } : {};
    if (onDel === "Cascade") {
      const childDocs = await childCol.find({ [childDbFk]: { $in: parentIds } }, opts).toArray();
      if (childDocs.length) {
        await childCol.deleteMany({ _id: { $in: childDocs.map((c) => c._id) } }, opts);
        await cascadeOnDelete(db, session, childModel, childDocs);
      }
    } else if (onDel === "SetNull") {
      await childCol.updateMany({ [childDbFk]: { $in: parentIds } }, { $set: { [childDbFk]: null } }, opts);
    }
  }
}

async function createRecord(
  db: Db,
  session: ClientSession | undefined,
  model: ModelMeta,
  data: Record<string, unknown>,
  args: { select?: Record<string, unknown>; include?: Record<string, unknown>; omit?: Record<string, unknown> } = {},
  skipHydrate = false,
): Promise<{ raw: Document; hydrated: Record<string, unknown> }> {
  const dbDoc: Document = {};
  const deferredChildren: { rel: RelationMeta; targetModel: ModelMeta; payload: unknown }[] = [];

  for (const [k, v] of Object.entries(data)) {
    if (v === undefined) continue;
    const rel = model.relations[k];
    if (rel && isPlainObject(v)) {
      const { owning, localFields, remoteFields } = getRelationKeys(model, rel);
      const targetModel = MONGO_SCHEMA_MODELS[rel.target];
      if (!targetModel) continue;
      if (owning && localFields.length === 1 && remoteFields.length === 1) {
        const lf = localFields[0];
        const rf = remoteFields[0];
        if ("connect" in v && v.connect) {
          const found = await findOneDoc(db, session, targetModel, v.connect as Record<string, unknown>);
          if (!found) throw new MongoPrismaRequestError("P2025", `Related ${targetModel.name} not found to connect.`);
          dbDoc[dbFieldName(model, lf)] = isSinglePkField(targetModel, rf) ? found._id : found[dbFieldName(targetModel, rf)];
        } else if ("create" in v && v.create) {
          const created = await createRecord(db, session, targetModel, v.create as Record<string, unknown>, {}, true);
          dbDoc[dbFieldName(model, lf)] = isSinglePkField(targetModel, rf) ? created.raw._id : created.raw[dbFieldName(targetModel, rf)];
        } else if ("connectOrCreate" in v && isPlainObject(v.connectOrCreate)) {
          const existing = await findOneDoc(db, session, targetModel, v.connectOrCreate.where as Record<string, unknown>);
          if (existing) {
            dbDoc[dbFieldName(model, lf)] = isSinglePkField(targetModel, rf) ? existing._id : existing[dbFieldName(targetModel, rf)];
          } else {
            const created = await createRecord(db, session, targetModel, v.connectOrCreate.create as Record<string, unknown>, {}, true);
            dbDoc[dbFieldName(model, lf)] = isSinglePkField(targetModel, rf) ? created.raw._id : created.raw[dbFieldName(targetModel, rf)];
          }
        }
      } else {
        deferredChildren.push({ rel, targetModel, payload: v });
      }
      continue;
    }

    const fieldMeta = model.fields[k];
    if (!fieldMeta) continue;
    dbDoc[dbFieldName(model, k)] = toDbScalar(v, fieldMeta);
  }

  // Apply defaults and updatedAt.
  for (const [field, meta] of Object.entries(model.fields)) {
    const dName = dbFieldName(model, field);
    if (dbDoc[dName] === undefined) {
      if (meta.isUpdatedAt) dbDoc[dName] = new Date();
      else if (meta.default) dbDoc[dName] = await buildDefaultValue(db, session, model, field, meta);
      else if (meta.isList) dbDoc[dName] = [];
      else if (meta.isOptional) dbDoc[dName] = null;
    }
  }

  const pkVal = computeIdFromDoc(model, dbDoc);
  if (pkVal !== undefined) dbDoc._id = pkVal;

  try {
    await db.collection(model.collection).insertOne(dbDoc, session ? { session } : {});
  } catch (err) {
    mapMongoWriteError(err, model);
  }

  // Create/connect deferred inverse child relations after parent `_id` exists.
  for (const { rel, targetModel, payload } of deferredChildren) {
    if (!isPlainObject(payload)) continue;
    const { localFields, remoteFields } = getRelationKeys(model, rel);
    if (localFields.length !== 1 || remoteFields.length !== 1) continue;
    const parentVal = isSinglePkField(model, localFields[0]) ? dbDoc._id : dbDoc[dbFieldName(model, localFields[0])];
    const fk = remoteFields[0];

    if ("create" in payload && payload.create) {
      const items = Array.isArray(payload.create) ? payload.create : [payload.create];
      for (const item of items) {
        await createRecord(db, session, targetModel, { ...(item as Record<string, unknown>), [fk]: parentVal }, {}, true);
      }
    }
    if ("createMany" in payload && isPlainObject(payload.createMany) && Array.isArray(payload.createMany.data)) {
      for (const item of payload.createMany.data) {
        await createRecord(db, session, targetModel, { ...(item as Record<string, unknown>), [fk]: parentVal }, {}, true);
      }
    }
    if ("connect" in payload && payload.connect) {
      const items = Array.isArray(payload.connect) ? payload.connect : [payload.connect];
      for (const item of items) {
        const w = await buildMongoFilter(db, session, targetModel, item as Record<string, unknown>);
        await db.collection(targetModel.collection).updateMany(w, { $set: { [mongoQueryField(targetModel, fk)]: parentVal } }, session ? { session } : {});
      }
    }
  }

  const hydrated = skipHydrate ? docToModelScalars(model, dbDoc) : (await hydrateRows(db, session, model, [dbDoc], args))[0];
  return { raw: dbDoc, hydrated };
}

async function findOneDoc(
  db: Db,
  session: ClientSession | undefined,
  model: ModelMeta,
  where: Record<string, unknown>,
): Promise<Document | null> {
  const filter = await buildMongoFilter(db, session, model, where);
  return db.collection(model.collection).findOne(filter, session ? { session } : {});
}

async function applyNestedRelationUpdates(
  db: Db,
  session: ClientSession | undefined,
  model: ModelMeta,
  parentDoc: Document,
  rel: RelationMeta,
  spec: Record<string, unknown>,
  $set: Document,
) {
  const targetModel = MONGO_SCHEMA_MODELS[rel.target];
  if (!targetModel) return;
  const { owning, localFields, remoteFields } = getRelationKeys(model, rel);
  if (localFields.length !== 1 || remoteFields.length !== 1) return;
  const lf = localFields[0];
  const rf = remoteFields[0];
  const opts = session ? { session } : {};

  if (owning) {
    if ("connect" in spec && spec.connect) {
      const found = await findOneDoc(db, session, targetModel, spec.connect as Record<string, unknown>);
      if (!found) throw new MongoPrismaRequestError("P2025", `Related ${targetModel.name} not found.`);
      $set[dbFieldName(model, lf)] = isSinglePkField(targetModel, rf) ? found._id : found[dbFieldName(targetModel, rf)];
    } else if ("disconnect" in spec && spec.disconnect) {
      $set[dbFieldName(model, lf)] = null;
    } else if ("create" in spec && spec.create) {
      const created = await createRecord(db, session, targetModel, spec.create as Record<string, unknown>, {}, true);
      $set[dbFieldName(model, lf)] = isSinglePkField(targetModel, rf) ? created.raw._id : created.raw[dbFieldName(targetModel, rf)];
    } else if ("update" in spec && spec.update) {
      const curId = parentDoc[dbFieldName(model, lf)];
      if (curId !== null && curId !== undefined) {
        await updateRecordByDoc(db, session, targetModel, await findOneDoc(db, session, targetModel, { [rf]: curId }), spec.update as Record<string, unknown>);
      }
    }
    return;
  }

  const parentVal = isSinglePkField(model, lf) ? parentDoc._id : parentDoc[dbFieldName(model, lf)];
  const childCol = db.collection(targetModel.collection);
  const childFk = mongoQueryField(targetModel, rf);

  if ("deleteMany" in spec && spec.deleteMany) {
    const items = Array.isArray(spec.deleteMany) ? spec.deleteMany : [spec.deleteMany];
    for (const item of items) {
      const sub = await buildMongoFilter(db, session, targetModel, item as Record<string, unknown>);
      const delFilter: Document = Object.keys(sub).length ? { $and: [{ [childFk]: parentVal }, sub] } : { [childFk]: parentVal };
      await childCol.deleteMany(delFilter, opts);
    }
  }
  if ("create" in spec && spec.create) {
    const items = Array.isArray(spec.create) ? spec.create : [spec.create];
    for (const item of items) {
      await createRecord(db, session, targetModel, { ...(item as Record<string, unknown>), [rf]: parentVal }, {}, true);
    }
  }
  if ("createMany" in spec && isPlainObject(spec.createMany) && Array.isArray(spec.createMany.data)) {
    for (const item of spec.createMany.data) {
      await createRecord(db, session, targetModel, { ...(item as Record<string, unknown>), [rf]: parentVal }, {}, true);
    }
  }
  if ("updateMany" in spec && spec.updateMany) {
    const items = Array.isArray(spec.updateMany) ? spec.updateMany : [spec.updateMany];
    for (const item of items) {
      if (!isPlainObject(item)) continue;
      const sub = await buildMongoFilter(db, session, targetModel, item.where as Record<string, unknown>);
      const updFilter: Document = Object.keys(sub).length ? { $and: [{ [childFk]: parentVal }, sub] } : { [childFk]: parentVal };
      const docs = await childCol.find(updFilter, opts).toArray();
      for (const cd of docs) await updateRecordByDoc(db, session, targetModel, cd, item.data as Record<string, unknown>);
    }
  }
  if ("update" in spec && spec.update) {
    const items = Array.isArray(spec.update) ? spec.update : [spec.update];
    for (const item of items) {
      if (!isPlainObject(item)) continue;
      if ("where" in item && "data" in item) {
        const sub = await buildMongoFilter(db, session, targetModel, item.where as Record<string, unknown>);
        const cd = await childCol.findOne({ $and: [{ [childFk]: parentVal }, sub] }, opts);
        if (cd) await updateRecordByDoc(db, session, targetModel, cd, item.data as Record<string, unknown>);
      } else {
        const cd = await childCol.findOne({ [childFk]: parentVal }, opts);
        if (cd) await updateRecordByDoc(db, session, targetModel, cd, item);
      }
    }
  }
  if ("upsert" in spec && spec.upsert) {
    const items = Array.isArray(spec.upsert) ? spec.upsert : [spec.upsert];
    for (const item of items) {
      if (!isPlainObject(item)) continue;
      const sub = await buildMongoFilter(db, session, targetModel, item.where as Record<string, unknown>);
      const cd = await childCol.findOne({ $and: [{ [childFk]: parentVal }, sub] }, opts);
      if (cd) await updateRecordByDoc(db, session, targetModel, cd, item.update as Record<string, unknown>);
      else await createRecord(db, session, targetModel, { ...(item.create as Record<string, unknown>), [rf]: parentVal }, {}, true);
    }
  }
  if ("set" in spec && Array.isArray(spec.set)) {
    await childCol.updateMany({ [childFk]: parentVal }, { $set: { [childFk]: null } }, opts);
    for (const item of spec.set) {
      const sub = await buildMongoFilter(db, session, targetModel, item as Record<string, unknown>);
      await childCol.updateMany(sub, { $set: { [childFk]: parentVal } }, opts);
    }
  }
  if ("connect" in spec && spec.connect) {
    const items = Array.isArray(spec.connect) ? spec.connect : [spec.connect];
    for (const item of items) {
      const sub = await buildMongoFilter(db, session, targetModel, item as Record<string, unknown>);
      await childCol.updateMany(sub, { $set: { [childFk]: parentVal } }, opts);
    }
  }
}

async function updateRecordByDoc(
  db: Db,
  session: ClientSession | undefined,
  model: ModelMeta,
  existing: Document | null,
  data: Record<string, unknown>,
): Promise<Document | null> {
  if (!existing) return null;
  const $set: Document = {};
  for (const [k, v] of Object.entries(data)) {
    if (v === undefined) continue;
    const rel = model.relations[k];
    if (rel && isPlainObject(v)) {
      await applyNestedRelationUpdates(db, session, model, existing, rel, v, $set);
      continue;
    }
    const meta = model.fields[k];
    if (!meta) continue;
    const dName = dbFieldName(model, k);
    if (isPlainObject(v) && ("set" in v || "increment" in v || "decrement" in v || "multiply" in v || "divide" in v || "push" in v)) {
      $set[dName] = applyAtomicScalarOp(existing[dName], v, meta);
    } else {
      $set[dName] = toDbScalar(v, meta);
    }
  }

  for (const [field, meta] of Object.entries(model.fields)) {
    if (meta.isUpdatedAt) {
      const dName = dbFieldName(model, field);
      if ($set[dName] === undefined) $set[dName] = new Date();
    }
  }

  if (Object.keys($set).length === 0) return existing;

  try {
    const updated = await db.collection(model.collection).findOneAndUpdate(
      { _id: existing._id },
      { $set },
      { returnDocument: "after", ...(session ? { session } : {}) },
    );
    return updated ?? { ...existing, ...$set };
  } catch (err) {
    mapMongoWriteError(err, model);
  }
}

function aggValue(field: string, meta: FieldMeta | undefined, values: unknown[], op: "_sum" | "_min" | "_max" | "_avg"): unknown {
  const nonNull = values.filter((v) => v !== null && v !== undefined);
  if (!nonNull.length) return null;
  if (op === "_min") {
    return nonNull.reduce((a, b) => (compareValues(a, b, "asc") <= 0 ? a : b));
  }
  if (op === "_max") {
    return nonNull.reduce((a, b) => (compareValues(a, b, "asc") >= 0 ? a : b));
  }
  if (meta?.type === "Decimal") {
    const sum = nonNull.reduce<Prisma.Decimal>((acc, v) => acc.plus(new Prisma.Decimal(String(v))), new Prisma.Decimal(0));
    return op === "_sum" ? sum : sum.dividedBy(nonNull.length);
  }
  const sum = nonNull.reduce<number>((acc, v) => acc + Number(v), 0);
  void field;
  return op === "_sum" ? sum : sum / nonNull.length;
}

// Lazy PrismaPromise-compatible thenable so batch array `prisma.$transaction([op1, op2])`
// executes every operation inside the same MongoDB Replica Set transaction session.
type OpRunner = (db: Db, session: ClientSession | undefined) => Promise<unknown>;

function makeMongoOperation(
  getSessionedRunner: () => Promise<{ db: Db; session: ClientSession | undefined }>,
  runner: OpRunner,
) {
  let cachedPromise: Promise<unknown> | null = null;
  const exec = (overrideDb?: Db, overrideSession?: ClientSession) => {
    if (overrideDb) return runner(overrideDb, overrideSession);
    if (!cachedPromise) {
      cachedPromise = getSessionedRunner().then(({ db, session }) => runner(db, session));
    }
    return cachedPromise;
  };
  return {
    __bozRunInTx: (db: Db, session: ClientSession) => runner(db, session),
    then: (onfulfilled?: ((v: unknown) => unknown) | null, onrejected?: ((e: unknown) => unknown) | null) =>
      exec().then(onfulfilled, onrejected),
    catch: (onrejected?: ((e: unknown) => unknown) | null) => exec().catch(onrejected),
    finally: (onfinally?: (() => void) | null) => exec().finally(onfinally),
  };
}

function createModelDelegate(
  model: ModelMeta,
  getCtx: () => Promise<{ db: Db; session: ClientSession | undefined }>,
) {
  const op = (fn: OpRunner) => makeMongoOperation(getCtx, fn);

  const findManyImpl = async (db: Db, session: ClientSession | undefined, args: Record<string, unknown> = {}) => {
    const filter = await buildMongoFilter(db, session, model, args.where as Record<string, unknown> | undefined);
    const col = db.collection(model.collection);
    const opts = session ? { session } : {};
    const mongoSort = buildMongoSort(model, args.orderBy);
    const hasDistinct = Array.isArray(args.distinct) && args.distinct.length > 0;
    const canPushLimit = !hasDistinct && (!args.orderBy || mongoSort !== null);

    let cursor = col.find(filter, opts);
    if (mongoSort) cursor = cursor.sort(mongoSort);
    if (canPushLimit && typeof args.skip === "number") cursor = cursor.skip(args.skip);
    if (canPushLimit && typeof args.take === "number" && args.take >= 0) cursor = cursor.limit(args.take);

    let rawDocs = await cursor.toArray();
    if (!canPushLimit && args.orderBy) {
      const scalars = rawDocs.map((d) => ({ d, s: docToModelScalars(model, d) }));
      const sorted = await applyJsOrderBy(db, session, model, scalars.map((x) => x.s), args.orderBy);
      const pk = model.pk;
      const keyOf = (s: Record<string, unknown>) => pk.map((k) => String(s[k] ?? "")).join("|");
      const orderIdx = new Map(sorted.map((s, i) => [keyOf(s), i]));
      scalars.sort((a, b) => (orderIdx.get(keyOf(a.s)) ?? 0) - (orderIdx.get(keyOf(b.s)) ?? 0));
      rawDocs = scalars.map((x) => x.d);
    }

    if (hasDistinct) {
      const seen = new Set<string>();
      const fields = args.distinct as string[];
      rawDocs = rawDocs.filter((d) => {
        const key = fields.map((f) => JSON.stringify(d[mongoQueryField(model, f)] ?? null)).join("|");
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
    }

    if (!canPushLimit) {
      if (typeof args.skip === "number") rawDocs = rawDocs.slice(args.skip);
      if (typeof args.take === "number") {
        rawDocs = args.take < 0 ? rawDocs.slice(args.take) : rawDocs.slice(0, args.take);
      }
    }

    return hydrateRows(db, session, model, rawDocs, args as { select?: Record<string, unknown>; include?: Record<string, unknown>; omit?: Record<string, unknown> });
  };

  return {
    findUnique: (args: Record<string, unknown> = {}) =>
      op(async (db, session) => {
        const doc = await findOneDoc(db, session, model, args.where as Record<string, unknown>);
        if (!doc) return null;
        return (await hydrateRows(db, session, model, [doc], args as { select?: Record<string, unknown>; include?: Record<string, unknown>; omit?: Record<string, unknown> }))[0];
      }),

    findUniqueOrThrow: (args: Record<string, unknown> = {}) =>
      op(async (db, session) => {
        const doc = await findOneDoc(db, session, model, args.where as Record<string, unknown>);
        if (!doc) throw new MongoPrismaRequestError("P2025", `No ${model.name} found.`);
        return (await hydrateRows(db, session, model, [doc], args as { select?: Record<string, unknown>; include?: Record<string, unknown>; omit?: Record<string, unknown> }))[0];
      }),

    findFirst: (args: Record<string, unknown> = {}) =>
      op(async (db, session) => {
        const rows = await findManyImpl(db, session, { ...args, take: 1 });
        return rows[0] ?? null;
      }),

    findFirstOrThrow: (args: Record<string, unknown> = {}) =>
      op(async (db, session) => {
        const rows = await findManyImpl(db, session, { ...args, take: 1 });
        if (!rows[0]) throw new MongoPrismaRequestError("P2025", `No ${model.name} found.`);
        return rows[0];
      }),

    findMany: (args: Record<string, unknown> = {}) =>
      op((db, session) => findManyImpl(db, session, args)),

    create: (args: Record<string, unknown>) =>
      op(async (db, session) => {
        const { hydrated } = await createRecord(
          db,
          session,
          model,
          (args.data ?? {}) as Record<string, unknown>,
          args as { select?: Record<string, unknown>; include?: Record<string, unknown>; omit?: Record<string, unknown> },
        );
        return hydrated;
      }),

    createMany: (args: Record<string, unknown>) =>
      op(async (db, session) => {
        const dataList = Array.isArray(args.data) ? args.data : [args.data];
        const skipDuplicates = Boolean(args.skipDuplicates);
        let count = 0;
        for (const item of dataList) {
          try {
            await createRecord(db, session, model, item as Record<string, unknown>, {}, true);
            count++;
          } catch (err) {
            if (skipDuplicates && err instanceof MongoPrismaRequestError && err.code === "P2002") continue;
            throw err;
          }
        }
        return { count };
      }),

    createManyAndReturn: (args: Record<string, unknown>) =>
      op(async (db, session) => {
        const dataList = Array.isArray(args.data) ? args.data : [args.data];
        const skipDuplicates = Boolean(args.skipDuplicates);
        const out: Record<string, unknown>[] = [];
        for (const item of dataList) {
          try {
            const { hydrated } = await createRecord(
              db,
              session,
              model,
              item as Record<string, unknown>,
              args as { select?: Record<string, unknown>; include?: Record<string, unknown>; omit?: Record<string, unknown> },
            );
            out.push(hydrated);
          } catch (err) {
            if (skipDuplicates && err instanceof MongoPrismaRequestError && err.code === "P2002") continue;
            throw err;
          }
        }
        return out;
      }),

    update: (args: Record<string, unknown>) =>
      op(async (db, session) => {
        const existing = await findOneDoc(db, session, model, args.where as Record<string, unknown>);
        if (!existing) throw new MongoPrismaRequestError("P2025", `No ${model.name} found to update.`);
        const updated = await updateRecordByDoc(db, session, model, existing, (args.data ?? {}) as Record<string, unknown>);
        return (await hydrateRows(db, session, model, [updated!], args as { select?: Record<string, unknown>; include?: Record<string, unknown>; omit?: Record<string, unknown> }))[0];
      }),

    updateMany: (args: Record<string, unknown>) =>
      op(async (db, session) => {
        const filter = await buildMongoFilter(db, session, model, args.where as Record<string, unknown> | undefined);
        const docs = await db.collection(model.collection).find(filter, session ? { session } : {}).toArray();
        for (const doc of docs) {
          await updateRecordByDoc(db, session, model, doc, (args.data ?? {}) as Record<string, unknown>);
        }
        return { count: docs.length };
      }),

    upsert: (args: Record<string, unknown>) =>
      op(async (db, session) => {
        const existing = await findOneDoc(db, session, model, args.where as Record<string, unknown>);
        if (existing) {
          const updated = await updateRecordByDoc(db, session, model, existing, (args.update ?? {}) as Record<string, unknown>);
          return (await hydrateRows(db, session, model, [updated!], args as { select?: Record<string, unknown>; include?: Record<string, unknown>; omit?: Record<string, unknown> }))[0];
        }
        const { hydrated } = await createRecord(
          db,
          session,
          model,
          (args.create ?? {}) as Record<string, unknown>,
          args as { select?: Record<string, unknown>; include?: Record<string, unknown>; omit?: Record<string, unknown> },
        );
        return hydrated;
      }),

    delete: (args: Record<string, unknown>) =>
      op(async (db, session) => {
        const existing = await findOneDoc(db, session, model, args.where as Record<string, unknown>);
        if (!existing) throw new MongoPrismaRequestError("P2025", `No ${model.name} found to delete.`);
        const hydrated = (await hydrateRows(db, session, model, [existing], args as { select?: Record<string, unknown>; include?: Record<string, unknown>; omit?: Record<string, unknown> }))[0];
        await db.collection(model.collection).deleteOne({ _id: existing._id }, session ? { session } : {});
        await cascadeOnDelete(db, session, model, [existing]);
        return hydrated;
      }),

    deleteMany: (args: Record<string, unknown> = {}) =>
      op(async (db, session) => {
        const filter = await buildMongoFilter(db, session, model, args.where as Record<string, unknown> | undefined);
        const col = db.collection(model.collection);
        const docs = await col.find(filter, session ? { session } : {}).toArray();
        if (!docs.length) return { count: 0 };
        await col.deleteMany({ _id: { $in: docs.map((d) => d._id) } }, session ? { session } : {});
        await cascadeOnDelete(db, session, model, docs);
        return { count: docs.length };
      }),

    count: (args: Record<string, unknown> = {}) =>
      op(async (db, session) => {
        const filter = await buildMongoFilter(db, session, model, args.where as Record<string, unknown> | undefined);
        const opts = session ? { session } : {};
        if (!isPlainObject(args.select)) {
          return db.collection(model.collection).countDocuments(filter, opts);
        }
        const docs = await db.collection(model.collection).find(filter, opts).toArray();
        const out: Record<string, number> = {};
        for (const [k, v] of Object.entries(args.select)) {
          if (!v) continue;
          if (k === "_all") out._all = docs.length;
          else out[k] = docs.filter((d) => d[dbFieldName(model, k)] !== null && d[dbFieldName(model, k)] !== undefined).length;
        }
        return out;
      }),

    aggregate: (args: Record<string, unknown> = {}) =>
      op(async (db, session) => {
        const filter = await buildMongoFilter(db, session, model, args.where as Record<string, unknown> | undefined);
        let rawDocs = await db.collection(model.collection).find(filter, session ? { session } : {}).toArray();
        if (typeof args.skip === "number") rawDocs = rawDocs.slice(args.skip);
        if (typeof args.take === "number") rawDocs = args.take < 0 ? rawDocs.slice(args.take) : rawDocs.slice(0, args.take);
        const rows = rawDocs.map((d) => docToModelScalars(model, d));
        const out: Record<string, unknown> = {};
        if (args._count) {
          if (args._count === true) out._count = rows.length;
          else if (isPlainObject(args._count)) {
            const c: Record<string, number> = {};
            for (const [k, v] of Object.entries(args._count)) {
              if (!v) continue;
              c[k] = k === "_all" ? rows.length : rows.filter((r) => r[k] !== null && r[k] !== undefined).length;
            }
            out._count = c;
          }
        }
        for (const aggOp of ["_sum", "_avg", "_min", "_max"] as const) {
          const spec = args[aggOp];
          if (!isPlainObject(spec)) continue;
          const res: Record<string, unknown> = {};
          for (const [field, flag] of Object.entries(spec)) {
            if (!flag) continue;
            res[field] = aggValue(field, model.fields[field], rows.map((r) => r[field]), aggOp);
          }
          out[aggOp] = res;
        }
        return out;
      }),

    groupBy: (args: Record<string, unknown>) =>
      op(async (db, session) => {
        const by = Array.isArray(args.by) ? (args.by as string[]) : [String(args.by)];
        const filter = await buildMongoFilter(db, session, model, args.where as Record<string, unknown> | undefined);
        const rawDocs = await db.collection(model.collection).find(filter, session ? { session } : {}).toArray();
        const rows = rawDocs.map((d) => docToModelScalars(model, d));
        const groups = new Map<string, { keys: Record<string, unknown>; rows: Record<string, unknown>[] }>();
        for (const r of rows) {
          const keyMap: Record<string, unknown> = {};
          for (const k of by) keyMap[k] = r[k] ?? null;
          const sig = JSON.stringify(keyMap);
          const g = groups.get(sig) ?? { keys: keyMap, rows: [] };
          g.rows.push(r);
          groups.set(sig, g);
        }
        let result = [...groups.values()].map((g) => {
          const entry: Record<string, unknown> = { ...g.keys };
          if (args._count === true) entry._count = g.rows.length;
          else if (isPlainObject(args._count)) {
            const c: Record<string, number> = {};
            for (const [k, v] of Object.entries(args._count)) {
              if (!v) continue;
              c[k] = k === "_all" ? g.rows.length : g.rows.filter((r) => r[k] !== null && r[k] !== undefined).length;
            }
            entry._count = c;
          }
          for (const aggOp of ["_sum", "_avg", "_min", "_max"] as const) {
            const spec = args[aggOp];
            if (!isPlainObject(spec)) continue;
            const res: Record<string, unknown> = {};
            for (const [field, flag] of Object.entries(spec)) {
              if (!flag) continue;
              res[field] = aggValue(field, model.fields[field], g.rows.map((r) => r[field]), aggOp);
            }
            entry[aggOp] = res;
          }
          return entry;
        });

        if (args.orderBy) {
          const orderList = Array.isArray(args.orderBy) ? args.orderBy : [args.orderBy];
          result.sort((a, b) => {
            for (const ord of orderList) {
              if (!isPlainObject(ord)) continue;
              for (const [k, v] of Object.entries(ord)) {
                if (k === "_count" && isPlainObject(v)) {
                  const [ck, cd] = Object.entries(v)[0] ?? [];
                  const av = typeof a._count === "number" ? a._count : (a._count as Record<string, number>)?.[ck] ?? 0;
                  const bv = typeof b._count === "number" ? b._count : (b._count as Record<string, number>)?.[ck] ?? 0;
                  const c = compareValues(av, bv, String(cd) === "desc" ? "desc" : "asc");
                  if (c !== 0) return c;
                } else {
                  const c = compareValues(a[k], b[k], String(v) === "desc" ? "desc" : "asc");
                  if (c !== 0) return c;
                }
              }
            }
            return 0;
          });
        }
        if (typeof args.skip === "number") result = result.slice(args.skip);
        if (typeof args.take === "number") result = args.take < 0 ? result.slice(args.take) : result.slice(0, args.take);
        return result;
      }),
  };
}

function buildClientSurface(
  getCtx: () => Promise<{ db: Db; client: MongoClient; session: ClientSession | undefined }>,
  inTx: boolean,
): Record<string, unknown> {
  const target: Record<string, unknown> = {
    $connect: async () => { await getCtx(); },
    $disconnect: async () => { /* managed by closeMongoClient() */ },
    $queryRaw: (query: unknown, ...rest: unknown[]) =>
      makeMongoOperation(getCtx, (db, session) => executeMongoQueryRaw(db, session, query, rest)),
    $queryRawUnsafe: (query: unknown, ...rest: unknown[]) =>
      makeMongoOperation(getCtx, (db, session) => executeMongoQueryRaw(db, session, query, rest)),
    $executeRaw: (query: unknown, ...rest: unknown[]) =>
      makeMongoOperation(getCtx, (db, session) => executeMongoExecuteRaw(db, session, query, rest)),
    $executeRawUnsafe: (query: unknown, ...rest: unknown[]) =>
      makeMongoOperation(getCtx, (db, session) => executeMongoExecuteRaw(db, session, query, rest)),
    $transaction: async (arg: unknown) => {
      const { db, client, session: existingSession } = await getCtx();
      if (typeof arg === "function") {
        if (inTx && existingSession) {
          return arg(buildClientSurface(async () => ({ db, client, session: existingSession }), true));
        }
        return withMongoTx(client, async (session) => {
          const txClient = buildClientSurface(async () => ({ db, client, session }), true);
          return arg(txClient);
        });
      }
      if (Array.isArray(arg)) {
        return withMongoTx(client, async (session) => {
          const results: unknown[] = [];
          for (const item of arg) {
            if (item && typeof item === "object" && "__bozRunInTx" in item && typeof item.__bozRunInTx === "function") {
              results.push(await item.__bozRunInTx(db, session));
            } else {
              results.push(await item);
            }
          }
          return results;
        });
      }
      throw new Error("Unsupported $transaction argument on MongoDB driver.");
    },
  };

  const delegates = new Map<string, ReturnType<typeof createModelDelegate>>();
  return new Proxy(target, {
    get(obj, prop) {
      if (typeof prop === "symbol") return Reflect.get(obj, prop);
      if (prop in obj) return obj[prop];
      const modelName = DELEGATE_TO_MODEL[prop];
      if (!modelName) return undefined;
      let del = delegates.get(modelName);
      if (!del) {
        del = createModelDelegate(MONGO_SCHEMA_MODELS[modelName], async () => {
          const { db, session } = await getCtx();
          return { db, session };
        });
        delegates.set(modelName, del);
      }
      return del;
    },
  });
}

// Creates a PrismaClient-compatible MongoDB client backed by the native
// `mongodb` driver and Replica Set ACID transactions.
export function createMongoPrismaClient(explicit?: { db: Db; client: MongoClient; session?: ClientSession }) {
  return buildClientSurface(
    async () => {
      if (explicit) return { db: explicit.db, client: explicit.client, session: explicit.session };
      const [client, db] = await Promise.all([getMongoClient(), getMongoDb()]);
      return { db, client, session: undefined };
    },
    Boolean(explicit?.session),
  );
}
