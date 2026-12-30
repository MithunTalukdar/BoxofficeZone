-- CreateTable
CREATE TABLE "creator_payout_settings" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "preference" TEXT NOT NULL DEFAULT 'auto',
    "method" TEXT,
    "paypalEmail" TEXT,
    "bankAccountHolder" TEXT,
    "bankAccountNumber" TEXT,
    "bankIfscSwift" TEXT,
    "bankName" TEXT,
    "upiId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "creator_payout_settings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "creator_payout_request" (
    "id" TEXT NOT NULL,
    "creatorId" TEXT NOT NULL,
    "type" TEXT NOT NULL DEFAULT 'on_demand',
    "amount" DECIMAL(10,2) NOT NULL,
    "feePct" DECIMAL(5,2) NOT NULL DEFAULT 0,
    "feeAmount" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "netAmount" DECIMAL(10,2) NOT NULL,
    "method" TEXT,
    "destinationSnapshot" JSONB,
    "status" TEXT NOT NULL DEFAULT 'Processing',
    "referenceNote" TEXT,
    "approvedAt" TIMESTAMP(3),
    "approvedByAdminId" TEXT,
    "paidAt" TIMESTAMP(3),
    "paidByAdminId" TEXT,
    "rejectedAt" TIMESTAMP(3),
    "rejectedReason" TEXT,
    "requestedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "creator_payout_request_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "creator_payout_settings_userId_key" ON "creator_payout_settings"("userId");

-- CreateIndex
CREATE INDEX "creator_payout_request_creatorId_status_idx" ON "creator_payout_request"("creatorId", "status");

-- AddForeignKey
ALTER TABLE "creator_payout_settings" ADD CONSTRAINT "creator_payout_settings_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "creator_payout_request" ADD CONSTRAINT "creator_payout_request_creatorId_fkey" FOREIGN KEY ("creatorId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

