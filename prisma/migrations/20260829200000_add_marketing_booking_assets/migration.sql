-- CreateTable
CREATE TABLE "marketing_booking_asset" (
    "id" TEXT NOT NULL,
    "bookingId" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "filename" TEXT NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "marketing_booking_asset_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "marketing_booking_asset_bookingId_idx" ON "marketing_booking_asset"("bookingId");

-- AddForeignKey
ALTER TABLE "marketing_booking_asset" ADD CONSTRAINT "marketing_booking_asset_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "marketing_booking"("id") ON DELETE CASCADE ON UPDATE CASCADE;
