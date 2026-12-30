-- AlterTable
ALTER TABLE "submission" ADD COLUMN "prizeAmount" DECIMAL(10,2);
ALTER TABLE "submission" ADD COLUMN "prizeCurrency" TEXT;
ALTER TABLE "submission" ADD COLUMN "prizeAwardedAt" TIMESTAMP(3);
ALTER TABLE "submission" ADD COLUMN "prizeCreditedAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "creator_earning" (
    "id" TEXT NOT NULL,
    "creatorId" TEXT NOT NULL,
    "submissionId" TEXT NOT NULL,
    "festivalId" TEXT NOT NULL,
    "projectTitle" TEXT NOT NULL,
    "festivalName" TEXT NOT NULL,
    "grossAmount" DECIMAL(10,2) NOT NULL,
    "platformFee" DECIMAL(10,2) NOT NULL,
    "netAmount" DECIMAL(10,2) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "netAmountUsd" DECIMAL(10,2) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "creator_earning_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "creator_earning_submissionId_key" ON "creator_earning"("submissionId");

-- CreateIndex
CREATE INDEX "creator_earning_creatorId_createdAt_idx" ON "creator_earning"("creatorId", "createdAt");

-- AddForeignKey
ALTER TABLE "creator_earning" ADD CONSTRAINT "creator_earning_creatorId_fkey" FOREIGN KEY ("creatorId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "creator_earning" ADD CONSTRAINT "creator_earning_submissionId_fkey" FOREIGN KEY ("submissionId") REFERENCES "submission"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "creator_earning" ADD CONSTRAINT "creator_earning_festivalId_fkey" FOREIGN KEY ("festivalId") REFERENCES "festival"("id") ON DELETE CASCADE ON UPDATE CASCADE;
