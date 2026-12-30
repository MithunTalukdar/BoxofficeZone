-- CreateTable
CREATE TABLE "organizer_transaction" (
    "id" TEXT NOT NULL,
    "organizerId" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "type" TEXT NOT NULL,
    "project" TEXT NOT NULL,
    "festival" TEXT,
    "amount" DECIMAL(10,2) NOT NULL,
    "status" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "organizer_transaction_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "organizer_transaction_organizerId_idx" ON "organizer_transaction"("organizerId");

-- AddForeignKey
ALTER TABLE "organizer_transaction" ADD CONSTRAINT "organizer_transaction_organizerId_fkey" FOREIGN KEY ("organizerId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
