-- AlterTable
ALTER TABLE "submission" ADD COLUMN     "payoutId" TEXT;

-- AlterTable
ALTER TABLE "ticket_order" ADD COLUMN     "payoutId" TEXT;

-- AlterTable
ALTER TABLE "donation" ADD COLUMN     "payoutId" TEXT;

-- CreateTable
CREATE TABLE "payout" (
    "id" TEXT NOT NULL,
    "organizerId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "periodLabel" TEXT NOT NULL,
    "festivalId" TEXT,
    "grossAmount" DECIMAL(10,2) NOT NULL,
    "feePct" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "feeAmount" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "netAmount" DECIMAL(10,2) NOT NULL,
    "method" TEXT,
    "destinationSnapshot" JSONB,
    "status" TEXT NOT NULL DEFAULT 'Pending',
    "sourceRequestId" TEXT,
    "referenceNote" TEXT,
    "approvedAt" TIMESTAMP(3),
    "approvedByAdminId" TEXT,
    "paidAt" TIMESTAMP(3),
    "paidByAdminId" TEXT,
    "rejectedAt" TIMESTAMP(3),
    "rejectedReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "payout_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "payout_sourceRequestId_key" ON "payout"("sourceRequestId");

-- CreateIndex
CREATE INDEX "payout_organizerId_status_idx" ON "payout"("organizerId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "payout_organizerId_type_periodLabel_key" ON "payout"("organizerId", "type", "periodLabel");

-- AddForeignKey
ALTER TABLE "payout" ADD CONSTRAINT "payout_organizerId_fkey" FOREIGN KEY ("organizerId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payout" ADD CONSTRAINT "payout_festivalId_fkey" FOREIGN KEY ("festivalId") REFERENCES "festival"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payout" ADD CONSTRAINT "payout_sourceRequestId_fkey" FOREIGN KEY ("sourceRequestId") REFERENCES "organizer_payout_request"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "submission" ADD CONSTRAINT "submission_payoutId_fkey" FOREIGN KEY ("payoutId") REFERENCES "payout"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ticket_order" ADD CONSTRAINT "ticket_order_payoutId_fkey" FOREIGN KEY ("payoutId") REFERENCES "payout"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "donation" ADD CONSTRAINT "donation_payoutId_fkey" FOREIGN KEY ("payoutId") REFERENCES "payout"("id") ON DELETE SET NULL ON UPDATE CASCADE;

