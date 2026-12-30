-- AlterTable
ALTER TABLE "membership_subscription" ADD COLUMN     "cancellationStatus" TEXT,
ADD COLUMN     "cancellationRequestedAt" TIMESTAMP(3),
ADD COLUMN     "cancellationRejectionReason" TEXT;

-- CreateTable
CREATE TABLE "wallet_adjustment" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "delta" DECIMAL(10,2) NOT NULL,
    "reason" TEXT NOT NULL,
    "balanceAfter" DECIMAL(10,2) NOT NULL,
    "adminId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "wallet_adjustment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "wallet_adjustment_userId_role_idx" ON "wallet_adjustment"("userId", "role");

-- AddForeignKey
ALTER TABLE "wallet_adjustment" ADD CONSTRAINT "wallet_adjustment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
