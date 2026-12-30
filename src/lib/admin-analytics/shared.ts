// Shared plumbing for the admin Analytics & Reports endpoints
// (src/app/api/v1/admin/analytics/[report]/route.ts). Generalizes the
// day-bucketed $queryRaw pattern already used by
// src/app/api/v1/admin/dashboard/route.ts to also support week/month/year
// granularity, plus common query-param parsing so every report file
// (people.ts, submissions.ts, tickets.ts, ...) shares one implementation.

import { prisma } from "@/lib/auth";

export type Granularity = "day" | "week" | "month" | "year";

export type DateBucketRow = { bucket: Date; value: unknown };

/** Postgres date_trunc() field name for a given granularity. */
function truncField(granularity: Granularity): "day" | "week" | "month" | "year" {
  return granularity;
}

/**
 * Sums (or counts) a numeric column from `table`, grouped by
 * date_trunc(granularity, dateColumn), restricted to rows where
 * dateColumn >= from (and < to, when given). `aggExpr` is the raw SQL
 * aggregate expression, e.g. `SUM("totalPaid")` or `COUNT(*)`.
 *
 * Table/column names are never user input — every caller passes a fixed
 * literal from this codebase, not a request-derived string, so building the
 * query with template interpolation here (rather than parameterizing) is
 * safe; only the `from`/`to` values (which Prisma's tagged-template
 * `$queryRawUnsafe`-free `$queryRaw` parameterizes automatically) come from
 * request input.
 */
export async function bucketedAgg(opts: {
  table: string;
  dateColumn: string;
  aggExpr: string;
  granularity: Granularity;
  from: Date;
  to?: Date;
  extraWhere?: string; // raw SQL fragment, ANDed in — same "no user input" rule as above
}): Promise<DateBucketRow[]> {
  const { table, dateColumn, aggExpr, granularity, from, to, extraWhere } = opts;
  const trunc = truncField(granularity);
  const toClause = to ? `AND "${dateColumn}" < $2` : "";
  const whereExtra = extraWhere ? `AND ${extraWhere}` : "";
  const sql = `
    SELECT date_trunc('${trunc}', "${dateColumn}") AS bucket, ${aggExpr} AS value
    FROM "${table}"
    WHERE "${dateColumn}" >= $1
    ${toClause}
    ${whereExtra}
    GROUP BY bucket
    ORDER BY bucket ASC
  `;
  const params: unknown[] = [from];
  if (to) params.push(to);
  return prisma.$queryRawUnsafe<DateBucketRow[]>(sql, ...params);
}

function bucketKey(d: Date, granularity: Granularity): string {
  const iso = d.toISOString();
  if (granularity === "day") return iso.slice(0, 10);
  if (granularity === "month") return iso.slice(0, 7);
  if (granularity === "year") return iso.slice(0, 4);
  return iso.slice(0, 10); // week buckets are keyed by their truncated start date
}

/** List of bucket-start Date objects (UTC) spanning [from, to], inclusive of from's bucket. */
export function bucketRange(from: Date, to: Date, granularity: Granularity): Date[] {
  const out: Date[] = [];
  const cur = new Date(from);
  if (granularity === "day") cur.setUTCHours(0, 0, 0, 0);
  if (granularity === "month") { cur.setUTCDate(1); cur.setUTCHours(0, 0, 0, 0); }
  if (granularity === "year") { cur.setUTCMonth(0, 1); cur.setUTCHours(0, 0, 0, 0); }
  if (granularity === "week") {
    const day = cur.getUTCDay();
    cur.setUTCDate(cur.getUTCDate() - day);
    cur.setUTCHours(0, 0, 0, 0);
  }
  let guard = 0;
  while (cur <= to && guard < 1000) {
    out.push(new Date(cur));
    if (granularity === "day") cur.setUTCDate(cur.getUTCDate() + 1);
    else if (granularity === "week") cur.setUTCDate(cur.getUTCDate() + 7);
    else if (granularity === "month") cur.setUTCMonth(cur.getUTCMonth() + 1);
    else cur.setUTCFullYear(cur.getUTCFullYear() + 1);
    guard++;
  }
  return out;
}

/** Zero-fills bucketedAgg() rows onto a fixed range so every point exists. */
export function zeroFillBuckets(range: Date[], rows: DateBucketRow[], granularity: Granularity): { bucket: string; value: number }[] {
  const byKey = new Map(rows.map(r => [bucketKey(new Date(r.bucket), granularity), Number(r.value ?? 0)]));
  return range.map(d => ({ bucket: bucketKey(d, granularity), value: byKey.get(bucketKey(d, granularity)) ?? 0 }));
}

export type AnalyticsQuery = {
  from: Date;
  to: Date;
  granularity: Granularity;
  country: string | null;
  festivalId: string | null;
  eventType: string | null;
};

const DAY_MS = 24 * 60 * 60 * 1000;

/** Parses the shared `from`/`to`/`groupBy`/`country`/`festivalId`/`eventType`
 * query params every analytics report accepts, defaulting to the trailing
 * 90 days at day granularity when unset. */
export function parseAnalyticsQuery(searchParams: URLSearchParams): AnalyticsQuery {
  const toParam = searchParams.get("to");
  const fromParam = searchParams.get("from");
  const to = toParam ? new Date(toParam) : new Date();
  const from = fromParam ? new Date(fromParam) : new Date(to.getTime() - 90 * DAY_MS);
  const granularityParam = searchParams.get("groupBy");
  const granularity: Granularity =
    granularityParam === "week" || granularityParam === "month" || granularityParam === "year" ? granularityParam : "day";
  return {
    from,
    to,
    granularity,
    country: searchParams.get("country") || null,
    festivalId: searchParams.get("festivalId") || null,
    eventType: searchParams.get("eventType") || null,
  };
}
