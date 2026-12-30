-- Indexes to support the new admin analytics/reports queries (date-range and
-- country groupBy/aggregate over submission, ticket_order, donation, and
-- festival), added ahead of building those reports so they never run
-- unindexed against production-scale data.

CREATE INDEX IF NOT EXISTS "submission_festivalId_submittedAt_idx" ON "submission" ("festivalId", "submittedAt");
CREATE INDEX IF NOT EXISTS "submission_submissionStatus_submittedAt_idx" ON "submission" ("submissionStatus", "submittedAt");
CREATE INDEX IF NOT EXISTS "submission_country_idx" ON "submission" ("country");

CREATE INDEX IF NOT EXISTS "ticket_order_festivalId_createdAt_idx" ON "ticket_order" ("festivalId", "createdAt");
CREATE INDEX IF NOT EXISTS "ticket_order_status_createdAt_idx" ON "ticket_order" ("status", "createdAt");

CREATE INDEX IF NOT EXISTS "donation_festivalId_createdAt_idx" ON "donation" ("festivalId", "createdAt");

CREATE INDEX IF NOT EXISTS "festival_approvalStatus_createdAt_idx" ON "festival" ("approvalStatus", "createdAt");
