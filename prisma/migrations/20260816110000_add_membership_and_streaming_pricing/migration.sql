-- CreateTable
CREATE TABLE "membership_pricing" (
    "id" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "planId" TEXT NOT NULL,
    "monthly" DECIMAL(10,2) NOT NULL,
    "annual" DECIMAL(10,2) NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "membership_pricing_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "streaming_plan_pricing" (
    "id" TEXT NOT NULL,
    "planId" TEXT NOT NULL,
    "price" DECIMAL(10,2) NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "streaming_plan_pricing_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "membership_pricing_role_planId_key" ON "membership_pricing"("role", "planId");

-- CreateIndex
CREATE UNIQUE INDEX "streaming_plan_pricing_planId_key" ON "streaming_plan_pricing"("planId");
