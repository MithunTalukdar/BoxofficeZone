-- CreateTable
CREATE TABLE "organizer_refund" (
    "id" TEXT NOT NULL,
    "organizerId" TEXT NOT NULL,
    "refundDate" TIMESTAMP(3) NOT NULL,
    "type" TEXT NOT NULL,
    "details" TEXT,
    "amount" DECIMAL(10,2) NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'Processing',
    "requestedAt" TIMESTAMP(3),
    "approvedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "organizer_refund_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "organizer_refund_organizerId_idx" ON "organizer_refund"("organizerId");

-- AddForeignKey
ALTER TABLE "organizer_refund" ADD CONSTRAINT "organizer_refund_organizerId_fkey" FOREIGN KEY ("organizerId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
