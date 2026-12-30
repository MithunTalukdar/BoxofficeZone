CREATE TABLE "ticket_hold" (
  "holdId" TEXT NOT NULL,
  "ticketTypeId" TEXT NOT NULL,
  "quantity" INTEGER NOT NULL,
  "cartHash" TEXT NOT NULL,
  "buyerHash" TEXT NOT NULL,
  "expiresAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ticket_hold_pkey" PRIMARY KEY ("holdId", "ticketTypeId"),
  CONSTRAINT "ticket_hold_ticketTypeId_fkey" FOREIGN KEY ("ticketTypeId")
    REFERENCES "ticket_type"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "ticket_hold_ticketTypeId_expiresAt_idx" ON "ticket_hold"("ticketTypeId", "expiresAt");
CREATE INDEX "ticket_hold_buyerHash_expiresAt_idx" ON "ticket_hold"("buyerHash", "expiresAt");
