-- AlterTable
ALTER TABLE "platform_setting" ADD COLUMN     "creatorStorageFreeGB" INTEGER DEFAULT 5,
ADD COLUMN     "creatorStorageFreeUpOnDelete" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "creatorStoragePremiumGB" INTEGER,
ADD COLUMN     "creatorStorageProGB" INTEGER DEFAULT 30;

-- AlterTable
ALTER TABLE "user" ADD COLUMN     "creatorStorageUsedMB" DOUBLE PRECISION NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "creator_storage_grant" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "bonusGB" INTEGER NOT NULL DEFAULT 0,
    "grantedByAdminId" TEXT,
    "grantedByAdminName" TEXT,
    "adminNote" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "creator_storage_grant_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "creator_storage_grant_userId_key" ON "creator_storage_grant"("userId");

-- AddForeignKey
ALTER TABLE "creator_storage_grant" ADD CONSTRAINT "creator_storage_grant_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

