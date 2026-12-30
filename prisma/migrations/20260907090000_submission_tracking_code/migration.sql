-- Give every submission the festival's own tracking code (prefix + a
-- per-festival number starting at "trackingStartNumber", e.g. "NFF1000").
-- Until now the dashboards printed the raw global row counter, so the first
-- submissions on the platform read "#1", "#2" — and the tracking prefix /
-- starting number organizers configure was collected but never used.
ALTER TABLE "festival" ADD COLUMN "trackingNextNumber" INTEGER;
ALTER TABLE "submission" ADD COLUMN "trackingCode" TEXT;

-- Backfill: number each festival's existing submissions in the order they
-- were issued (the global counter is monotonic, so it is the true order),
-- starting from that festival's configured start number.
UPDATE "submission" AS s
SET "trackingCode" = COALESCE(f."trackingPrefix", '')
  || (GREATEST(COALESCE(f."trackingStartNumber", 1), 1) + seq.rn - 1)::text
FROM (
  SELECT id, festival_id, ROW_NUMBER() OVER (PARTITION BY festival_id ORDER BY "trackingNumber") AS rn
  FROM (SELECT id, "festivalId" AS festival_id, "trackingNumber" FROM "submission") x
) AS seq
JOIN "festival" f ON f.id = seq.festival_id
WHERE s.id = seq.id;

-- Park each festival's counter just past what the backfill handed out.
UPDATE "festival" f
SET "trackingNextNumber" = GREATEST(COALESCE(f."trackingStartNumber", 1), 1) + c.n
FROM (SELECT "festivalId", COUNT(*) AS n FROM "submission" GROUP BY "festivalId") c
WHERE c."festivalId" = f.id;

CREATE UNIQUE INDEX "submission_festivalId_trackingCode_key" ON "submission"("festivalId", "trackingCode");
