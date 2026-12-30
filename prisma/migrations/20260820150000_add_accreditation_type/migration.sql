-- CreateTable
CREATE TABLE "accreditation_type" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "subtitle" TEXT,
    "logo" TEXT,
    "accentColorFrom" TEXT NOT NULL DEFAULT '#0177cf',
    "accentColorTo" TEXT NOT NULL DEFAULT '#014a80',
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "accreditation_type_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "accreditation_type_slug_key" ON "accreditation_type"("slug");
