CREATE TABLE "design_reference" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "requestId" TEXT NOT NULL REFERENCES "design_service_request"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "position" INTEGER NOT NULL,
  "mimeType" TEXT NOT NULL,
  "content" BYTEA NOT NULL
);
CREATE UNIQUE INDEX "design_reference_requestId_position_key" ON "design_reference"("requestId", "position");

CREATE TABLE "design_status_email" (
  "id" TEXT NOT NULL PRIMARY KEY,
  "requestId" TEXT NOT NULL REFERENCES "design_service_request"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "status" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "nextAttemptAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "attempts" INTEGER NOT NULL DEFAULT 0,
  "deliveredAt" TIMESTAMP(3)
);
CREATE INDEX "design_status_email_deliveredAt_nextAttemptAt_idx" ON "design_status_email"("deliveredAt", "nextAttemptAt");
