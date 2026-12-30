-- CreateTable
CREATE TABLE "marketing_service" (
    "id" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "targetRole" TEXT NOT NULL DEFAULT 'both',
    "title" TEXT NOT NULL,
    "tagline" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "highlights" TEXT[],
    "images" TEXT[],
    "units" TEXT[],
    "tiers" JSONB NOT NULL DEFAULT '[]',
    "deliveryNotes" JSONB NOT NULL DEFAULT '{}',
    "reachNote" TEXT,
    "slotsPerUnit" INTEGER NOT NULL DEFAULT 1,
    "recommended" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "marketing_service_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "marketing_booking" (
    "id" TEXT NOT NULL,
    "serviceId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "festivalId" TEXT,
    "projectId" TEXT,
    "tierKey" TEXT NOT NULL,
    "tierLabel" TEXT NOT NULL,
    "unit" TEXT NOT NULL,
    "startDate" TIMESTAMP(3) NOT NULL,
    "endDate" TIMESTAMP(3) NOT NULL,
    "price" DECIMAL(10,2) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "status" TEXT NOT NULL DEFAULT 'pending',
    "reviewNote" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "reviewedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "marketing_booking_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "marketing_booking_serviceId_status_startDate_endDate_idx" ON "marketing_booking"("serviceId", "status", "startDate", "endDate");

-- AddForeignKey
ALTER TABLE "marketing_booking" ADD CONSTRAINT "marketing_booking_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "marketing_service"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "marketing_booking" ADD CONSTRAINT "marketing_booking_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "marketing_booking" ADD CONSTRAINT "marketing_booking_festivalId_fkey" FOREIGN KEY ("festivalId") REFERENCES "festival"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "marketing_booking" ADD CONSTRAINT "marketing_booking_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "project"("id") ON DELETE SET NULL ON UPDATE CASCADE;
