-- CreateTable
CREATE TABLE "auto_membership_setting" (
    "id" TEXT NOT NULL DEFAULT 'singleton',
    "isActive" BOOLEAN NOT NULL DEFAULT false,
    "campaignName" TEXT NOT NULL DEFAULT '',
    "startDate" TIMESTAMP(3) NOT NULL,
    "endDate" TIMESTAMP(3) NOT NULL,
    "targetCreator" BOOLEAN NOT NULL DEFAULT true,
    "targetOrganizer" BOOLEAN NOT NULL DEFAULT true,
    "planId" TEXT NOT NULL,
    "durationType" TEXT NOT NULL,
    "durationDays" INTEGER,
    "emailSubject" TEXT NOT NULL,
    "emailBody" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "auto_membership_setting_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "auto_membership_grant" (
    "id" TEXT NOT NULL,
    "settingId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "planId" TEXT NOT NULL,
    "subscriptionId" TEXT,
    "grantedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "auto_membership_grant_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "auto_membership_grant_settingId_userId_role_key" ON "auto_membership_grant"("settingId", "userId", "role");

-- AddForeignKey
ALTER TABLE "auto_membership_grant" ADD CONSTRAINT "auto_membership_grant_settingId_fkey" FOREIGN KEY ("settingId") REFERENCES "auto_membership_setting"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "auto_membership_grant" ADD CONSTRAINT "auto_membership_grant_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
