-- AlterTable
ALTER TABLE "platform_setting" ADD COLUMN     "showBrandMarqueeSection" BOOLEAN NOT NULL DEFAULT true;

-- CreateTable
CREATE TABLE "brand_logo" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "image" TEXT NOT NULL,
    "link" TEXT,
    "isOnHome" BOOLEAN NOT NULL DEFAULT true,
    "order" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "brand_logo_pkey" PRIMARY KEY ("id")
);
