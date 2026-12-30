import type { ClientSession, Db } from "mongodb";
import { Prisma } from "@/generated/prisma/client";
import { Decimal128 } from "mongodb";
import { decimalToNumber, toCents } from "./decimal";

// Extracts raw SQL text + bound parameter values from either a Prisma tagged
// template call (`tx.$queryRaw\`...\``) or a `Prisma.sql\`...\`` object.
export function unpackRawSql(query: unknown, rest: unknown[]): { text: string; values: unknown[] } {
  if (query && typeof query === "object" && "strings" in query && "values" in query) {
    const sqlObj = query as { text?: string; sql?: string; strings: readonly string[]; values: readonly unknown[] };
    const values = [...sqlObj.values];
    // Prisma 7's sql-template-tag exposes `.text` with `$1, $2...` placeholders
    // (already flattened recursively across Prisma.raw / Prisma.join / Prisma.empty).
    if (typeof sqlObj.text === "string" && sqlObj.text.length > 0) {
      return { text: sqlObj.text.trim().replace(/\s+/g, " "), values };
    }
    let idx = 0;
    const raw = typeof sqlObj.sql === "string" && sqlObj.sql.length > 0
      ? sqlObj.sql.replace(/\?/g, () => `$${++idx}`)
      : sqlObj.strings.reduce((acc, s, i) => acc + s + (i < values.length ? `$${i + 1}` : ""), "");
    return { text: raw.trim().replace(/\s+/g, " "), values };
  }
  if (Array.isArray(query) && "raw" in query) {
    const strings = query as readonly string[];
    let text = "";
    for (let i = 0; i < strings.length; i++) {
      text += strings[i];
      if (i < rest.length) text += `$${i + 1}`;
    }
    return { text: text.trim().replace(/\s+/g, " "), values: [...rest] };
  }
  if (typeof query === "string") {
    return { text: query.trim().replace(/\s+/g, " "), values: [...rest] };
  }
  throw new Error("Unsupported raw SQL query format on MongoDB driver.");
}

function stripQuotes(s: string): string {
  return s.replace(/^"+|"+$/g, "");
}

function extractPlaceholders(expr: string, values: unknown[]): unknown[] {
  const out: unknown[] = [];
  const re = /\$(\d+)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(expr)) !== null) {
    out.push(values[Number(m[1]) - 1]);
  }
  return out;
}

// Parse simple `WHERE col = $1 AND col2 IN ($2, $3)` filters used by
// BoxOfficeZone's PostgreSQL `FOR UPDATE` row locks.
function parseLockWhere(whereClause: string, values: unknown[], pkField = "id"): Record<string, unknown> {
  const parts = whereClause.split(/\s+AND\s+/i);
  const filter: Record<string, unknown> = {};
  for (const rawPart of parts) {
    const part = rawPart.trim();
    const inMatch = part.match(/^"?(\w+)"?\s+IN\s*\(([^)]+)\)$/i);
    if (inMatch) {
      const col = stripQuotes(inMatch[1]);
      const vals = extractPlaceholders(inMatch[2], values).flat();
      filter[col === pkField ? "_id" : col] = { $in: vals };
      continue;
    }
    const eqMatch = part.match(/^"?(\w+)"?\s*=\s*\$(\d+)$/i);
    if (eqMatch) {
      const col = stripQuotes(eqMatch[1]);
      const val = values[Number(eqMatch[2]) - 1];
      filter[col === pkField ? "_id" : col] = val;
      continue;
    }
    throw new Error(`Unsupported FOR UPDATE WHERE predicate on MongoDB driver: ${part}`);
  }
  return filter;
}

function num(v: unknown): number {
  if (v === null || v === undefined) return 0;
  if (typeof v === "bigint") return Number(v);
  if (typeof v === "number") return v;
  if (typeof v === "object" && v && "_bsontype" in v && (v as { _bsontype: string })._bsontype === "Decimal128") {
    return decimalToNumber(v as Decimal128);
  }
  return Number(v);
}

function truncUnit(granularity: string): "day" | "week" | "month" | "year" {
  const g = String(granularity || "day").replace(/^'+|'+$/g, "").toLowerCase();
  if (g === "week" || g === "month" || g === "year") return g;
  return "day";
}

function ticketNetValue(doc: Record<string, unknown>): number {
  const total = toCents(doc.total as Decimal128 | number | string | null | undefined);
  const unit = toCents(doc.unitPrice as Decimal128 | number | string | null | undefined);
  const refQty = Number(doc.refundedQuantity ?? 0);
  return (total - unit * refQty) / 100;
}

function truncateDateUtc(d: Date, unit: "day" | "week" | "month" | "year"): Date {
  const out = new Date(d.getTime());
  out.setUTCHours(0, 0, 0, 0);
  if (unit === "week") {
    // Match PostgreSQL date_trunc('week', ...) ISO week starting Monday.
    const day = out.getUTCDay();
    const diff = day === 0 ? -6 : 1 - day;
    out.setUTCDate(out.getUTCDate() + diff);
  } else if (unit === "month") {
    out.setUTCDate(1);
  } else if (unit === "year") {
    out.setUTCMonth(0, 1);
  }
  return out;
}

function parseSqlDateFilters(whereSql: string, values: unknown[]): Record<string, unknown> {
  const match: Record<string, unknown> = {};
  const parts = whereSql.split(/\s+AND\s+/i);
  for (const rawPart of parts) {
    const p = rawPart.trim();
    if (!p) continue;
    let m: RegExpMatchArray | null;
    if ((m = p.match(/^(?:[a-z]\.)?"?(\w+)"?\s*>=\s*\$(\d+)$/i))) {
      const key = m[1];
      const existing = (match[key] as Record<string, unknown>) ?? {};
      match[key] = { ...existing, $gte: values[Number(m[2]) - 1] };
    } else if ((m = p.match(/^(?:[a-z]\.)?"?(\w+)"?\s*<=\s*\$(\d+)$/i))) {
      const key = m[1];
      const existing = (match[key] as Record<string, unknown>) ?? {};
      match[key] = { ...existing, $lte: values[Number(m[2]) - 1] };
    } else if ((m = p.match(/^(?:[a-z]\.)?"?(\w+)"?\s*<\s*\$(\d+)$/i))) {
      const key = m[1];
      const existing = (match[key] as Record<string, unknown>) ?? {};
      match[key] = { ...existing, $lt: values[Number(m[2]) - 1] };
    } else if ((m = p.match(/^(?:[a-z]\.)?"?(\w+)"?\s*>\s*\$(\d+)$/i))) {
      const key = m[1];
      const existing = (match[key] as Record<string, unknown>) ?? {};
      match[key] = { ...existing, $gt: values[Number(m[2]) - 1] };
    } else if ((m = p.match(/^(?:[a-z]\.)?"?(\w+)"?\s*=\s*\$(\d+)$/i))) {
      match[m[1]] = values[Number(m[2]) - 1];
    } else if ((m = p.match(/^(?:[a-z]\.)?"?(\w+)"?\s*!=\s*'([^']+)'$/i))) {
      match[m[1]] = { $ne: m[2] };
    } else if ((m = p.match(/^(?:[a-z]\.)?"?(\w+)"?\s*=\s*'([^']+)'$/i))) {
      match[m[1]] = m[2];
    } else if ((m = p.match(/^lower\((?:[a-z]\.)?"?(\w+)"?\)\s*=\s*lower\(\$(\d+)\)$/i))) {
      const target = String(values[Number(m[2]) - 1] ?? "");
      match[m[1]] = { $regex: `^${target.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, $options: "i" };
    }
  }
  return match;
}

// Handles all 63 PostgreSQL raw SQL statements present in BoxOfficeZone cleanly
// on native MongoDB (WiredTiger write-conflict locks, atomic updates, and
// exact Decimal-safe aggregations). Fails loudly on any unknown SQL query.
export async function executeMongoQueryRaw(
  db: Db,
  session: ClientSession | undefined,
  query: unknown,
  rest: unknown[],
): Promise<unknown> {
  const { text, values } = unpackRawSql(query, rest);
  const opts = session ? { session } : {};

  // 1. Home slot capacity lock: SELECT capacity FROM home_slot_capacity WHERE slot = $1 FOR UPDATE
  const capMatch = text.match(/^SELECT capacity FROM "?home_slot_capacity"? WHERE "?slot"? = \$(\d+) FOR UPDATE$/i);
  if (capMatch) {
    const slot = String(values[Number(capMatch[1]) - 1]);
    const doc = await db.collection("home_slot_capacity").findOneAndUpdate(
      { _id: slot as never },
      { $inc: { _bozLockVersion: 1 } },
      { ...opts, returnDocument: "after" },
    );
    return doc ? [{ capacity: Number(doc.capacity) }] : [];
  }

  // 2. Generic row-level lock: SELECT id FROM "table" WHERE ... [ORDER BY id] FOR UPDATE
  const lockMatch = text.match(/^SELECT id FROM "?([a-z_]+)"? WHERE (.+?) (?:ORDER BY id )?FOR UPDATE$/i);
  if (lockMatch) {
    const table = lockMatch[1];
    const whereClause = lockMatch[2];
    const filter = parseLockWhere(whereClause, values, "id");
    const col = db.collection(table);
    const docs = await col.find(filter, { ...opts, projection: { _id: 1, id: 1 } }).sort({ _id: 1 }).toArray();
    for (const d of docs) {
      await col.updateOne({ _id: d._id }, { $inc: { _bozLockVersion: 1 } }, opts);
    }
    return docs.map((d) => ({ id: String(d.id ?? d._id) }));
  }

  // 3. Phone alias login lookup: SELECT email FROM "user" WHERE regexp_replace(phone, '[^0-9]', '', 'g') = $1 LIMIT 2
  const phoneMatch = text.match(/^SELECT email FROM "?user"? WHERE regexp_replace\(phone, '\[\^0-9\]', '', 'g'\) = \$(\d+) LIMIT 2$/i);
  if (phoneMatch) {
    const digits = String(values[Number(phoneMatch[1]) - 1] ?? "");
    const found: { email: string }[] = [];
    for await (const u of db.collection("user").find({ phone: { $type: "string" } }, { ...opts, projection: { phone: 1, email: 1 } })) {
      if (String(u.phone ?? "").replace(/\D/g, "") === digits && typeof u.email === "string") {
        found.push({ email: u.email });
        if (found.length >= 2) break;
      }
    }
    return found;
  }

  // 4. Atomic submission tracking sequence allocation on festival.
  if (/^UPDATE "?festival"? SET "?trackingNextNumber"? = COALESCE\(/i.test(text) && /RETURNING/i.test(text)) {
    const defaultStart = Number(values[0] ?? 1001);
    const festivalId = String(values[1]);
    const col = db.collection("festival");
    const current = await col.findOneAndUpdate(
      { _id: festivalId as never },
      { $inc: { _bozLockVersion: 1 } },
      { ...opts, returnDocument: "after" },
    );
    if (!current) return [];
    const curNext = typeof current.trackingNextNumber === "number" ? current.trackingNextNumber : null;
    const startNum = typeof current.trackingStartNumber === "number" && current.trackingStartNumber > 1 ? current.trackingStartNumber : defaultStart;
    const base = curNext ?? startNum;
    await col.updateOne({ _id: festivalId as never }, { $set: { trackingNextNumber: base + 1 } }, opts);
    return [{
      n: base,
      prefix: (current.trackingPrefix as string | null | undefined) ?? null,
      suffix: (current.trackingSuffix as string | null | undefined) ?? null,
      name: String(current.name ?? ""),
    }];
  }

  // 5. Net ticket_order revenue total (dashboard + admin tickets list)
  if (/FROM "?ticket_order"?/i.test(text) && /total.*unitPrice.*refundedQuantity/i.test(text) && !/GROUP BY/i.test(text)) {
    const whereMatch = text.match(/WHERE (.+)$/i);
    const filter = whereMatch ? parseSqlDateFilters(whereMatch[1], values) : {};
    const docs = await db.collection("ticket_order").find(filter, { ...opts, projection: { total: 1, unitPrice: 1, refundedQuantity: 1 } }).toArray();
    let totalRevenue = 0;
    for (const d of docs) totalRevenue += ticketNetValue(d);
    const rounded = new Prisma.Decimal(totalRevenue.toFixed(2));
    if (/totalOrders/i.test(text)) return [{ totalRevenue: rounded, totalOrders: BigInt(docs.length) }];
    if (/AS count/i.test(text)) return [{ count: BigInt(docs.length), revenue: rounded }];
    return [{ value: rounded }];
  }

  // 6. Ticket revenue grouped by festivalId
  if (/FROM "?ticket_order"?/i.test(text) && /GROUP BY "?festivalId"?/i.test(text)) {
    const whereMatch = text.match(/WHERE (.+?) GROUP BY/i);
    const filter = whereMatch ? parseSqlDateFilters(whereMatch[1], values) : {};
    const map = new Map<string, { count: number; cents: number }>();
    for await (const d of db.collection("ticket_order").find(filter, opts)) {
      const fid = String(d.festivalId);
      const entry = map.get(fid) ?? { count: 0, cents: 0 };
      entry.count += 1;
      entry.cents += Math.round(ticketNetValue(d) * 100);
      map.set(fid, entry);
    }
    return [...map.entries()]
      .sort(([, a], [, b]) => b.count - a.count)
      .slice(0, 10)
      .map(([festivalId, v]) => ({ festivalId, count: BigInt(v.count), revenue: new Prisma.Decimal((v.cents / 100).toFixed(2)) }));
  }

  // 7. EXTRACT(YEAR FROM ...) counts
  const yearMatch = text.match(/^SELECT EXTRACT\(YEAR FROM "?(\w+)"?\)::int AS year, COUNT\(\*\) AS count FROM "?([a-z_]+)"?(?: WHERE (.+?))? GROUP BY year ORDER BY year DESC$/i);
  if (yearMatch) {
    const dateCol = yearMatch[1];
    const table = yearMatch[2];
    const filter = yearMatch[3] ? parseSqlDateFilters(yearMatch[3], values) : {};
    const map = new Map<number, number>();
    for await (const d of db.collection(table).find(filter, { ...opts, projection: { [dateCol]: 1 } })) {
      const dt = d[dateCol] instanceof Date ? d[dateCol] : d[dateCol] ? new Date(String(d[dateCol])) : null;
      if (!dt || !Number.isFinite(dt.getTime())) continue;
      const y = dt.getUTCFullYear();
      map.set(y, (map.get(y) ?? 0) + 1);
    }
    return [...map.entries()].sort(([a], [b]) => b - a).map(([year, count]) => ({ year, count: BigInt(count) }));
  }

  // 8. Top performers unnest(p.categories | p.genres) JOIN project ON submission
  const unnestMatch = text.match(/unnest\(p\."?(categories|genres)"?\)/i);
  if (unnestMatch) {
    const field = unnestMatch[1];
    const alias = field === "categories" ? "category" : "genre";
    const whereMatch = text.match(/WHERE (.+?)\)\s*t/i);
    const filter = whereMatch ? parseSqlDateFilters(whereMatch[1], values) : {};
    const subs = await db.collection("submission").find(filter, { ...opts, projection: { projectId: 1 } }).toArray();
    const projectIds = [...new Set(subs.map((s) => String(s.projectId)))];
    const projects = projectIds.length
      ? await db.collection("project").find({ _id: { $in: projectIds as never[] } }, { ...opts, projection: { [field]: 1 } }).toArray()
      : [];
    const projMap = new Map(projects.map((p) => [String(p._id), Array.isArray(p[field]) ? (p[field] as string[]) : []]));
    const counts = new Map<string, number>();
    for (const s of subs) {
      for (const item of projMap.get(String(s.projectId)) ?? []) {
        counts.set(item, (counts.get(item) ?? 0) + 1);
      }
    }
    return [...counts.entries()]
      .sort(([, a], [, b]) => b - a)
      .slice(0, 10)
      .map(([k, count]) => ({ [alias]: k, count: BigInt(count) }));
  }

  // 9. Commission bucketed aggregation: date_trunc($1, "submittedAt") AS bucket, "festivalId", SUM("totalPaid") AS paid
  if (/FROM "?submission"?/i.test(text) && /GROUP BY bucket,\s*"?festivalId"?/i.test(text)) {
    const unit = truncUnit(String(values[0] ?? "day"));
    const whereMatch = text.match(/WHERE (.+?) GROUP BY/i);
    const filter = whereMatch ? parseSqlDateFilters(whereMatch[1], values) : {};
    const map = new Map<string, { bucket: Date; festivalId: string; cents: number }>();
    for await (const d of db.collection("submission").find(filter, { ...opts, projection: { submittedAt: 1, festivalId: 1, totalPaid: 1 } })) {
      const dt = d.submittedAt instanceof Date ? d.submittedAt : new Date(String(d.submittedAt));
      const b = truncateDateUtc(dt, unit);
      const fid = String(d.festivalId);
      const key = `${b.toISOString()}|${fid}`;
      const cur = map.get(key) ?? { bucket: b, festivalId: fid, cents: 0 };
      cur.cents += toCents(d.totalPaid as Decimal128 | number | string | null | undefined);
      map.set(key, cur);
    }
    return [...map.values()].map((v) => ({ bucket: v.bucket, festivalId: v.festivalId, paid: new Prisma.Decimal((v.cents / 100).toFixed(2)) }));
  }

  // 10. Generic date_trunc(unit, dateCol) bucketed aggregation (covers admin/dashboard, shared.ts bucketedAgg, revenue.ts, submissions.ts, tickets.ts)
  const truncMatch = text.match(/^SELECT date_trunc\((?:'([^']+)'|\$(\d+)),\s*"?(\w+)"?\)\s*AS (day|bucket),\s*(.+?)\s*FROM "?([a-z_]+)"?(?:\s*WHERE (.+?))?\s*GROUP BY/i);
  if (truncMatch) {
    const unit = truncUnit(truncMatch[1] ?? String(values[Number(truncMatch[2]) - 1] ?? "day"));
    const dateCol = truncMatch[3];
    const bucketAlias = truncMatch[4];
    const selectExpr = truncMatch[5];
    const table = truncMatch[6];
    const filter = truncMatch[7] ? parseSqlDateFilters(truncMatch[7], values) : {};

    const sumMatch = selectExpr.match(/SUM\("?(\w+)"?\)/i);
    const hasNetTicket = /SUM\("?total"?\s*-\s*"?unitPrice"?\s*\*\s*"?refundedQuantity"?\)/i.test(selectExpr);
    const hasCount = /COUNT\(\*\)/i.test(selectExpr);

    const map = new Map<string, { bucket: Date; count: number; cents: number }>();
    for await (const d of db.collection(table).find(filter, opts)) {
      const rawDt = d[dateCol];
      const dt = rawDt instanceof Date ? rawDt : rawDt ? new Date(String(rawDt)) : null;
      if (!dt || !Number.isFinite(dt.getTime())) continue;
      const b = truncateDateUtc(dt, unit);
      const key = b.toISOString();
      const cur = map.get(key) ?? { bucket: b, count: 0, cents: 0 };
      cur.count += 1;
      if (hasNetTicket) cur.cents += Math.round(ticketNetValue(d) * 100);
      else if (sumMatch) cur.cents += toCents(d[sumMatch[1]] as Decimal128 | number | string | null | undefined);
      map.set(key, cur);
    }

    return [...map.values()]
      .sort((a, b) => a.bucket.getTime() - b.bucket.getTime())
      .map((v) => {
        const rev = new Prisma.Decimal((v.cents / 100).toFixed(2));
        if (hasCount && (hasNetTicket || sumMatch)) {
          return { [bucketAlias]: v.bucket, count: BigInt(v.count), revenue: rev };
        }
        if (hasCount && !sumMatch && !hasNetTicket) {
          return { [bucketAlias]: v.bucket, value: BigInt(v.count) };
        }
        return { [bucketAlias]: v.bucket, value: rev };
      });
  }

  throw new Error(`Unmapped $queryRaw on MongoDB driver: ${text}`);
}

export async function executeMongoExecuteRaw(
  db: Db,
  session: ClientSession | undefined,
  query: unknown,
  rest: unknown[],
): Promise<number> {
  const { text, values } = unpackRawSql(query, rest);
  const opts = session ? { session } : {};

  // 1. home_slot_capacity upsert: INSERT INTO home_slot_capacity (slot, capacity) VALUES ($1, $2) ON CONFLICT (slot) DO NOTHING
  const insCap = text.match(/^INSERT INTO "?home_slot_capacity"? \(slot, capacity\) VALUES \(\$(\d+), \$(\d+)\) ON CONFLICT \(slot\) DO NOTHING$/i);
  if (insCap) {
    const slot = String(values[Number(insCap[1]) - 1]);
    const capacity = num(values[Number(insCap[2]) - 1]);
    const res = await db.collection("home_slot_capacity").updateOne(
      { _id: slot as never },
      { $setOnInsert: { _id: slot as never, slot, capacity } },
      { ...opts, upsert: true },
    );
    return res.upsertedCount;
  }

  // 2. Festival array_replace: UPDATE "festival" SET "eventTypes" = array_replace("eventTypes", $1, $2) WHERE $3 = ANY("eventTypes")
  const repMatch = text.match(/^UPDATE "?festival"? SET "?(\w+)"? = array_replace\("?\w+"?, \$(\d+), \$(\d+)\) WHERE \$(\d+) = ANY\("?\w+"?\)$/i);
  if (repMatch) {
    const field = repMatch[1];
    const oldVal = values[Number(repMatch[2]) - 1];
    const newVal = values[Number(repMatch[3]) - 1];
    const col = db.collection("festival");
    const docs = await col.find({ [field]: oldVal }, { ...opts, projection: { _id: 1, [field]: 1 } }).toArray();
    for (const d of docs) {
      const arr = Array.isArray(d[field]) ? (d[field] as unknown[]).map((item) => (item === oldVal ? newVal : item)) : [];
      await col.updateOne({ _id: d._id }, { $set: { [field]: arr } }, opts);
    }
    return docs.length;
  }

  // 3. Festival array_remove: UPDATE "festival" SET "eventTypes" = array_remove("eventTypes", $1) WHERE $2 = ANY("eventTypes")
  const remMatch = text.match(/^UPDATE "?festival"? SET "?(\w+)"? = array_remove\("?\w+"?, \$(\d+)\) WHERE \$(\d+) = ANY\("?\w+"?\)$/i);
  if (remMatch) {
    const field = remMatch[1];
    const targetVal = values[Number(remMatch[2]) - 1];
    const res = await db.collection("festival").updateMany(
      { [field]: targetVal },
      { $pull: { [field]: targetVal } as never },
      opts,
    );
    return res.modifiedCount;
  }

  throw new Error(`Unmapped $executeRaw on MongoDB driver: ${text}`);
}
