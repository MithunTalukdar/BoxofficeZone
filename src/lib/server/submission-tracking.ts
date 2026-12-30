import type { PrismaClient, Prisma } from "@/generated/prisma/client";
import { DEFAULT_TRACKING_START, formatTrackingCode } from "@/lib/tracking-code";

type DbClient = PrismaClient | Prisma.TransactionClient;

// Hands out the next tracking code for a festival. The counter lives on the
// festival row and is bumped with a single UPDATE, so concurrent submissions
// (checkout fires one request per cart item x category, in parallel) each take
// a distinct number rather than both reading the same MAX. It seeds itself
// from the festival's starting number on that festival's first submission.
//
// Must run inside the same transaction as the submission insert: if that
// insert rolls back, the number goes back to the sequence with it.
export async function allocateTrackingCode(db: DbClient, festivalId: string): Promise<string | null> {
  const rows = await db.$queryRaw<{ n: number; prefix: string | null; suffix: string | null; name: string }[]>`
    UPDATE "festival"
    SET "trackingNextNumber" = COALESCE(
      "trackingNextNumber",
      CASE WHEN COALESCE("trackingStartNumber", 0) > 1 THEN "trackingStartNumber" ELSE ${DEFAULT_TRACKING_START} END
    ) + 1
    WHERE "id" = ${festivalId}
    RETURNING "trackingNextNumber" - 1 AS n, "trackingPrefix" AS prefix, "trackingSuffix" AS suffix, "name"
  `;
  const row = rows[0];
  if (!row) return null;
  return formatTrackingCode(row.prefix, row.name, Number(row.n), row.suffix);
}
