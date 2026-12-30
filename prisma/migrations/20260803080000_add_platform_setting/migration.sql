-- CreateTable
CREATE TABLE "platform_setting" (
    "id" TEXT NOT NULL DEFAULT 'singleton',
    "systemNotificationsForCreators" BOOLEAN NOT NULL DEFAULT true,
    "systemNotificationsForOrganizers" BOOLEAN NOT NULL DEFAULT true,
    "festivalNotificationsForCreators" BOOLEAN NOT NULL DEFAULT true,
    "festivalNotificationsForOrganizers" BOOLEAN NOT NULL DEFAULT true,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "platform_setting_pkey" PRIMARY KEY ("id")
);
