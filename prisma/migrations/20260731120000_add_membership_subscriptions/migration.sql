-- AlterTable
ALTER TABLE "user" ADD COLUMN     "creatorWalletDebt" DECIMAL(10,2) NOT NULL DEFAULT 0,
ADD COLUMN     "organizerWalletDebt" DECIMAL(10,2) NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "membership_subscription" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "planId" TEXT NOT NULL,
    "billing" TEXT NOT NULL,
    "paidVia" TEXT NOT NULL,
    "amount" DECIMAL(10,2) NOT NULL,
    "couponCode" TEXT,
    "status" TEXT NOT NULL DEFAULT 'active',
    "purchasedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "cancelledAt" TIMESTAMP(3),
    "refundAmount" DECIMAL(10,2),
    "remindersSent" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "membership_subscription_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "membership_subscription_userId_role_idx" ON "membership_subscription"("userId", "role");

-- CreateIndex
CREATE INDEX "membership_subscription_status_expiresAt_idx" ON "membership_subscription"("status", "expiresAt");

-- AddForeignKey
ALTER TABLE "membership_subscription" ADD CONSTRAINT "membership_subscription_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
