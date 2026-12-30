-- Backfill the BoxOfficeZone fee on transactions created before the fee
-- snapshot columns existed. Uses, in order of precedence: the organizer's
-- per-account override, then the festival's plan-tier default rate, then a
-- hardcoded fallback. Only touches rows that carry money and have no fee
-- recorded yet, so it is idempotent and a no-op on fresh installs.

-- Ensure the settings singleton exists so the rate lookups below resolve.
INSERT INTO "platform_setting" ("id", "updatedAt")
VALUES ('singleton', NOW())
ON CONFLICT ("id") DO NOTHING;

-- Ticket orders
UPDATE "ticket_order" o SET
  "platformFeePct"    = calc.pct,
  "platformFeeAmount" = ROUND(o."total" * calc.pct / 100.0, 2),
  "organizerNet"      = ROUND(o."total" - (o."total" * calc.pct / 100.0), 2)
FROM (
  SELECT
    f."id" AS fid,
    COALESCE(
      u."organizerTicketFeePct",
      CASE f."membership"
        WHEN 'premium' THEN ps."ticketFeePremiumPct"
        WHEN 'pro'     THEN ps."ticketFeeProPct"
        ELSE 0
      END
    ) AS pct
  FROM "festival" f
  JOIN "user" u ON u."id" = f."organizerId"
  CROSS JOIN "platform_setting" ps
  WHERE ps."id" = 'singleton'
) calc
WHERE o."festivalId" = calc.fid
  AND o."total" > 0
  AND o."platformFeeAmount" = 0;

-- Submissions
UPDATE "submission" s SET
  "platformFeePct"    = calc.pct,
  "platformFeeAmount" = ROUND(s."totalPaid" * calc.pct / 100.0, 2),
  "organizerNet"      = ROUND(s."totalPaid" - (s."totalPaid" * calc.pct / 100.0), 2)
FROM (
  SELECT
    f."id" AS fid,
    COALESCE(
      u."organizerSubmissionFeePct",
      CASE f."membership"
        WHEN 'premium' THEN ps."submissionFeePremiumPct"
        WHEN 'pro'     THEN ps."submissionFeeProPct"
        ELSE 0
      END
    ) AS pct
  FROM "festival" f
  JOIN "user" u ON u."id" = f."organizerId"
  CROSS JOIN "platform_setting" ps
  WHERE ps."id" = 'singleton'
) calc
WHERE s."festivalId" = calc.fid
  AND s."totalPaid" > 0
  AND s."platformFeeAmount" = 0;
