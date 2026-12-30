-- CreateTable
CREATE TABLE "plan_feature_row" (
    "id" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "feature" TEXT NOT NULL,
    "standard" TEXT NOT NULL,
    "pro" TEXT NOT NULL,
    "premium" TEXT NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "plan_feature_row_pkey" PRIMARY KEY ("id")
);
