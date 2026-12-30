-- The previous single-table sponsor/spotlight fields are replaced by the
-- generic SponsorshipSlot model below (dev-only test data, safe to drop).
ALTER TABLE "project" DROP COLUMN "isSponsor";
ALTER TABLE "project" DROP COLUMN "spotlightFrom";
ALTER TABLE "project" DROP COLUMN "spotlightUntil";
ALTER TABLE "project" DROP COLUMN "spotlightOrder";

ALTER TABLE "festival" DROP COLUMN "spotlightFrom";
ALTER TABLE "festival" DROP COLUMN "spotlightUntil";
ALTER TABLE "festival" DROP COLUMN "spotlightOrder";

-- CreateTable
CREATE TABLE "sponsorship_slot" (
    "id" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "slot" TEXT NOT NULL,
    "projectId" TEXT,
    "festivalId" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "startAt" TIMESTAMP(3),
    "endAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sponsorship_slot_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "sponsorship_slot_entityType_slot_idx" ON "sponsorship_slot"("entityType", "slot");

-- AddForeignKey
ALTER TABLE "sponsorship_slot" ADD CONSTRAINT "sponsorship_slot_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sponsorship_slot" ADD CONSTRAINT "sponsorship_slot_festivalId_fkey" FOREIGN KEY ("festivalId") REFERENCES "festival"("id") ON DELETE CASCADE ON UPDATE CASCADE;
