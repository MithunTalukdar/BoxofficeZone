-- AlterTable
ALTER TABLE "platform_setting" ADD COLUMN "showProjectsNavLink" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "showProjectsHomeSection" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN "organizerNavProjectsSlot" TEXT NOT NULL DEFAULT 'festivals';
