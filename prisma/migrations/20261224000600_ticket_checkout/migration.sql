CREATE TABLE "ticket_checkout" (
  "gateway" TEXT NOT NULL,
  "orderId" TEXT NOT NULL,
  "cartHash" TEXT NOT NULL,
  "amount" DECIMAL(16,2) NOT NULL,
  "currency" TEXT NOT NULL,
  "exchangeRate" DOUBLE PRECISION NOT NULL,
  "bookingRef" TEXT,
  "paymentId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ticket_checkout_pkey" PRIMARY KEY ("gateway", "orderId")
);
CREATE UNIQUE INDEX "ticket_checkout_bookingRef_key" ON "ticket_checkout"("bookingRef");
CREATE UNIQUE INDEX "ticket_checkout_gateway_paymentId_key" ON "ticket_checkout"("gateway", "paymentId");
