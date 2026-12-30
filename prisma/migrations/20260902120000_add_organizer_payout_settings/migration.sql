-- AlterTable: admin-configurable fee % on self-service on-demand payout requests
ALTER TABLE "platform_setting" ADD COLUMN "onDemandPayoutFeePct" DECIMAL(5,2) NOT NULL DEFAULT 2;

-- CreateTable
CREATE TABLE "organizer_payout_settings" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "preference" TEXT NOT NULL DEFAULT 'monthly',
    "method" TEXT,
    "paypalEmail" TEXT,
    "bankAccountHolder" TEXT,
    "bankAccountNumber" TEXT,
    "bankIfscSwift" TEXT,
    "bankName" TEXT,
    "upiId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "organizer_payout_settings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "organizer_payout_request" (
    "id" TEXT NOT NULL,
    "organizerId" TEXT NOT NULL,
    "amount" DECIMAL(10,2) NOT NULL,
    "feePct" DECIMAL(5,2) NOT NULL,
    "feeAmount" DECIMAL(10,2) NOT NULL,
    "netAmount" DECIMAL(10,2) NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'Processing',
    "requestedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "organizer_payout_request_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "organizer_payout_settings_userId_key" ON "organizer_payout_settings"("userId");

-- CreateIndex
CREATE INDEX "organizer_payout_request_organizerId_idx" ON "organizer_payout_request"("organizerId");

-- AddForeignKey
ALTER TABLE "organizer_payout_settings" ADD CONSTRAINT "organizer_payout_settings_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "organizer_payout_request" ADD CONSTRAINT "organizer_payout_request_organizerId_fkey" FOREIGN KEY ("organizerId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
