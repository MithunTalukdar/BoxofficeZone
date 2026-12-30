-- CreateTable
CREATE TABLE "submission_payment_batch" (
    "id" TEXT NOT NULL,
    "creatorId" TEXT NOT NULL,
    "gateway" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "currency" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "submission_payment_batch_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "submission_payment_batch_item" (
    "id" TEXT NOT NULL,
    "batchId" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "festivalId" TEXT NOT NULL,
    "categoryId" TEXT NOT NULL,
    "tier" TEXT NOT NULL,
    "expectedFee" DECIMAL(10,2) NOT NULL,
    "claimed" BOOLEAN NOT NULL DEFAULT false,
    "claimedAt" TIMESTAMP(3),
    "submissionId" TEXT,

    CONSTRAINT "submission_payment_batch_item_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "submission_payment_batch_orderId_key" ON "submission_payment_batch"("orderId");

-- CreateIndex
CREATE INDEX "submission_payment_batch_creatorId_idx" ON "submission_payment_batch"("creatorId");

-- CreateIndex
CREATE INDEX "submission_payment_batch_item_batchId_festivalId_categoryId_idx" ON "submission_payment_batch_item"("batchId", "festivalId", "categoryId", "tier", "claimed");

-- AddForeignKey
ALTER TABLE "submission_payment_batch_item" ADD CONSTRAINT "submission_payment_batch_item_batchId_fkey" FOREIGN KEY ("batchId") REFERENCES "submission_payment_batch"("id") ON DELETE CASCADE ON UPDATE CASCADE;
