-- Audience voting: organizer sets a voting window on the festival, ticket
-- holders cast one vote each (per ticket order) for a submitted project.
ALTER TABLE "festival" ADD COLUMN "votingStartAt" TIMESTAMP(3);
ALTER TABLE "festival" ADD COLUMN "votingEndAt" TIMESTAMP(3);

CREATE TABLE "vote" (
    "id" TEXT NOT NULL,
    "festivalId" TEXT NOT NULL,
    "submissionId" TEXT NOT NULL,
    "ticketOrderId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "vote_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "vote_ticketOrderId_key" ON "vote"("ticketOrderId");

CREATE INDEX "vote_festivalId_submissionId_idx" ON "vote"("festivalId", "submissionId");

ALTER TABLE "vote" ADD CONSTRAINT "vote_festivalId_fkey" FOREIGN KEY ("festivalId") REFERENCES "festival"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "vote" ADD CONSTRAINT "vote_submissionId_fkey" FOREIGN KEY ("submissionId") REFERENCES "submission"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "vote" ADD CONSTRAINT "vote_ticketOrderId_fkey" FOREIGN KEY ("ticketOrderId") REFERENCES "ticket_order"("id") ON DELETE CASCADE ON UPDATE CASCADE;
