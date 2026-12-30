-- CreateTable
CREATE TABLE "organizer_email_log" (
    "id" TEXT NOT NULL,
    "organizerId" TEXT NOT NULL,
    "groupKey" TEXT NOT NULL,
    "groupLabel" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "bodyHtml" TEXT NOT NULL,
    "toLabel" TEXT NOT NULL,
    "recipientCount" INTEGER NOT NULL,
    "failedCount" INTEGER NOT NULL DEFAULT 0,
    "projectAssignment" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "organizer_email_log_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "organizer_email_log_organizerId_groupKey_idx" ON "organizer_email_log"("organizerId", "groupKey");

-- AddForeignKey
ALTER TABLE "organizer_email_log" ADD CONSTRAINT "organizer_email_log_organizerId_fkey" FOREIGN KEY ("organizerId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
