-- AlterTable
ALTER TABLE "submission" ADD COLUMN "invitationId" TEXT;

-- CreateTable
CREATE TABLE "festival_invite" (
    "id" TEXT NOT NULL,
    "festivalId" TEXT NOT NULL,
    "organizerId" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "creatorId" TEXT NOT NULL,
    "discountPercent" DECIMAL(5,2) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "festival_invite_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "festival_invite_festivalId_projectId_key" ON "festival_invite"("festivalId", "projectId");

-- AddForeignKey
ALTER TABLE "festival_invite" ADD CONSTRAINT "festival_invite_festivalId_fkey" FOREIGN KEY ("festivalId") REFERENCES "festival"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "festival_invite" ADD CONSTRAINT "festival_invite_organizerId_fkey" FOREIGN KEY ("organizerId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "festival_invite" ADD CONSTRAINT "festival_invite_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "festival_invite" ADD CONSTRAINT "festival_invite_creatorId_fkey" FOREIGN KEY ("creatorId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "submission" ADD CONSTRAINT "submission_invitationId_fkey" FOREIGN KEY ("invitationId") REFERENCES "festival_invite"("id") ON DELETE SET NULL ON UPDATE CASCADE;
