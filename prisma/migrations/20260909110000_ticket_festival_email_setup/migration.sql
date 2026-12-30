-- AlterTable
ALTER TABLE "submission" ADD COLUMN "submissionEmailSentForStatus" TEXT,
ADD COLUMN "selectionEmailSentForStatus" TEXT;

-- AlterTable
ALTER TABLE "festival" ADD COLUMN "resultNotifyMode" TEXT NOT NULL DEFAULT 'on-date';

-- AlterTable
ALTER TABLE "organizer_email_log" ADD COLUMN "source" TEXT NOT NULL DEFAULT 'team';

-- DropIndex
DROP INDEX IF EXISTS "organizer_email_log_organizerId_groupKey_idx";

-- CreateIndex
CREATE INDEX "organizer_email_log_organizerId_source_groupKey_idx" ON "organizer_email_log"("organizerId", "source", "groupKey");

-- CreateTable
CREATE TABLE "ticket_email_template" (
    "id" TEXT NOT NULL,
    "organizerId" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "bodyHtml" TEXT NOT NULL,
    "autoSend" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ticket_email_template_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ticket_email_template_organizerId_status_key" ON "ticket_email_template"("organizerId", "status");

-- AddForeignKey
ALTER TABLE "ticket_email_template" ADD CONSTRAINT "ticket_email_template_organizerId_fkey" FOREIGN KEY ("organizerId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- CreateTable
CREATE TABLE "festival_email_template" (
    "id" TEXT NOT NULL,
    "organizerId" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "subject" TEXT NOT NULL,
    "bodyHtml" TEXT NOT NULL,
    "autoSend" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "festival_email_template_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "festival_email_template_organizerId_category_status_key" ON "festival_email_template"("organizerId", "category", "status");

-- AddForeignKey
ALTER TABLE "festival_email_template" ADD CONSTRAINT "festival_email_template_organizerId_fkey" FOREIGN KEY ("organizerId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
