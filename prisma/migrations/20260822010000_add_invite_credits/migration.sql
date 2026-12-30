-- CreateTable
CREATE TABLE "invite_credit_plan" (
    "id" TEXT NOT NULL,
    "credits" INTEGER NOT NULL,
    "monthlyPrice" DECIMAL(10,2) NOT NULL,
    "annualPrice" DECIMAL(10,2) NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "invite_credit_plan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "invite_limit_override" (
    "id" TEXT NOT NULL,
    "planId" TEXT NOT NULL,
    "monthly" INTEGER NOT NULL,
    "annual" INTEGER NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "invite_limit_override_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "invite_credit_purchase" (
    "id" TEXT NOT NULL,
    "organizerId" TEXT NOT NULL,
    "credits" INTEGER NOT NULL,
    "creditsUsed" INTEGER NOT NULL DEFAULT 0,
    "billing" TEXT NOT NULL,
    "amount" DECIMAL(10,2) NOT NULL,
    "paidVia" TEXT NOT NULL,
    "purchasedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "invite_credit_purchase_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "invite_limit_override_planId_key" ON "invite_limit_override"("planId");

-- CreateIndex
CREATE INDEX "invite_credit_purchase_organizerId_idx" ON "invite_credit_purchase"("organizerId");

-- AddForeignKey
ALTER TABLE "invite_credit_purchase" ADD CONSTRAINT "invite_credit_purchase_organizerId_fkey" FOREIGN KEY ("organizerId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
