-- The previous migration handed unconfigured festivals a sequence starting at
-- "1", which is exactly the "#1, #2" the tracking code exists to replace. Give
-- every festival that never set a prefix / starting number the same defaults
-- the app now applies: the initials of its name plus a sequence from 1000
-- (see src/lib/tracking-code.ts), and recode its submissions to match.
WITH defaults AS (
  SELECT
    f.id,
    CASE
      WHEN COALESCE(NULLIF(BTRIM(f."trackingPrefix"), ''), '') <> '' THEN BTRIM(f."trackingPrefix")
      WHEN LENGTH(COALESCE(i.initials, '')) >= 2 THEN i.initials
      WHEN COALESCE(NULLIF(UPPER(LEFT(regexp_replace(f."name", '[^A-Za-z0-9]', '', 'g'), 3)), ''), '') <> ''
        THEN UPPER(LEFT(regexp_replace(f."name", '[^A-Za-z0-9]', '', 'g'), 3))
      ELSE 'SUB'
    END AS prefix,
    CASE WHEN COALESCE(f."trackingStartNumber", 0) > 1 THEN f."trackingStartNumber" ELSE 1000 END AS start_number
  FROM "festival" f
  LEFT JOIN LATERAL (
    SELECT LEFT(string_agg(UPPER(LEFT(w, 1)), '' ORDER BY ord), 4) AS initials
    FROM regexp_split_to_table(regexp_replace(f."name", '[^A-Za-z0-9]+', ' ', 'g'), '\s+') WITH ORDINALITY AS t(w, ord)
    WHERE w <> ''
  ) i ON TRUE
)
UPDATE "submission" AS s
SET "trackingCode" = d.prefix || (d.start_number + seq.rn - 1)::text
FROM (
  SELECT id, "festivalId", ROW_NUMBER() OVER (PARTITION BY "festivalId" ORDER BY "trackingNumber") AS rn
  FROM "submission"
) AS seq
JOIN defaults d ON d.id = seq."festivalId"
WHERE s.id = seq.id;

-- Re-park each festival's counter past what it has now handed out.
WITH defaults AS (
  SELECT
    f.id,
    CASE WHEN COALESCE(f."trackingStartNumber", 0) > 1 THEN f."trackingStartNumber" ELSE 1000 END AS start_number,
    (SELECT COUNT(*) FROM "submission" s WHERE s."festivalId" = f.id) AS issued
  FROM "festival" f
)
UPDATE "festival" f
SET "trackingNextNumber" = d.start_number + d.issued
FROM defaults d
WHERE d.id = f.id AND f."trackingNextNumber" IS NOT NULL;
