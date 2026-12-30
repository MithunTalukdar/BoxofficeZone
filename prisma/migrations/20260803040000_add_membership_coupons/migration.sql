-- CreateTable
CREATE TABLE "membership_coupon" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "discountPercent" DECIMAL(5,2) NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'both',
    "userId" TEXT,
    "maxRedemptions" INTEGER,
    "currentRedemptions" INTEGER NOT NULL DEFAULT 0,
    "expiresAt" TIMESTAMP(3),
    "status" TEXT NOT NULL DEFAULT 'active',
    "createdBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "membership_coupon_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "membership_coupon_redemption" (
    "id" TEXT NOT NULL,
    "couponId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "subscriptionId" TEXT,
    "redeemedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "membership_coupon_redemption_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "membership_coupon_code_key" ON "membership_coupon"("code");

-- CreateIndex
CREATE UNIQUE INDEX "membership_coupon_redemption_couponId_userId_key" ON "membership_coupon_redemption"("couponId", "userId");

-- AddForeignKey
ALTER TABLE "membership_coupon" ADD CONSTRAINT "membership_coupon_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "membership_coupon_redemption" ADD CONSTRAINT "membership_coupon_redemption_couponId_fkey" FOREIGN KEY ("couponId") REFERENCES "membership_coupon"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "membership_coupon_redemption" ADD CONSTRAINT "membership_coupon_redemption_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
