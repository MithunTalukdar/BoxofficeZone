-- AlterTable
ALTER TABLE "festival" ADD COLUMN "ticketUrlSlug" TEXT;
ALTER TABLE "festival" ADD COLUMN "ticketUrlChangedOnce" BOOLEAN NOT NULL DEFAULT false;

-- CreateIndex
CREATE UNIQUE INDEX "festival_ticketUrlSlug_key" ON "festival"("ticketUrlSlug");

-- CreateTable
CREATE TABLE "festival_ticket_url_change_request" (
    "id" TEXT NOT NULL,
    "festivalId" TEXT NOT NULL,
    "currentValue" TEXT NOT NULL,
    "requestedValue" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "reviewedById" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "reviewNote" TEXT,
    "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "festival_ticket_url_change_request_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "festival_ticket_url_change_request_festivalId_key" ON "festival_ticket_url_change_request"("festivalId");

-- AddForeignKey
ALTER TABLE "festival_ticket_url_change_request" ADD CONSTRAINT "festival_ticket_url_change_request_festivalId_fkey" FOREIGN KEY ("festivalId") REFERENCES "festival"("id") ON DELETE CASCADE ON UPDATE CASCADE;
