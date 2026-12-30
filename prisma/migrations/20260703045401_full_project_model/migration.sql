-- AlterTable
ALTER TABLE "project" ADD COLUMN     "bannerImage" TEXT,
ADD COLUMN     "categories" TEXT[],
ADD COLUMN     "city" TEXT,
ADD COLUMN     "completionYear" TEXT,
ADD COLUMN     "country" TEXT,
ADD COLUMN     "downloadPermission" TEXT NOT NULL DEFAULT 'request',
ADD COLUMN     "filePassword" TEXT,
ADD COLUMN     "filePrivacy" TEXT NOT NULL DEFAULT 'public',
ADD COLUMN     "genres" TEXT[],
ADD COLUMN     "language" TEXT,
ADD COLUMN     "mainProjectUrl" TEXT,
ADD COLUMN     "profileRoles" TEXT[],
ADD COLUMN     "projectType" TEXT,
ADD COLUMN     "projectWebsite" TEXT,
ADD COLUMN     "synopsis" TEXT,
ADD COLUMN     "trailerUrl" TEXT,
ADD COLUMN     "visibility" TEXT NOT NULL DEFAULT 'draft';

-- CreateTable
CREATE TABLE "project_credit" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "project_credit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "project_spec" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "project_spec_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "project_award" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "festival" TEXT NOT NULL,
    "category" TEXT,
    "year" TEXT,
    "type" TEXT,
    "country" TEXT,
    "place" TEXT,
    "date" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "project_award_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "project_gallery" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "type" TEXT NOT NULL DEFAULT 'link',
    "name" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "project_gallery_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "project_attachment" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "fileSize" TEXT,
    "fileType" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "project_attachment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "project_article" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "articleName" TEXT NOT NULL,
    "publisherName" TEXT,
    "thumbnailUrl" TEXT,
    "articleUrl" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "project_article_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "project_accreditation" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "organization" TEXT NOT NULL,
    "title" TEXT,
    "date" TEXT,
    "description" TEXT,
    "country" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "project_accreditation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "project_social_link" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "platform" TEXT NOT NULL,
    "url" TEXT NOT NULL,

    CONSTRAINT "project_social_link_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "project_credit" ADD CONSTRAINT "project_credit_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project_spec" ADD CONSTRAINT "project_spec_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project_award" ADD CONSTRAINT "project_award_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project_gallery" ADD CONSTRAINT "project_gallery_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project_attachment" ADD CONSTRAINT "project_attachment_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project_article" ADD CONSTRAINT "project_article_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project_accreditation" ADD CONSTRAINT "project_accreditation_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project_social_link" ADD CONSTRAINT "project_social_link_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "project"("id") ON DELETE CASCADE ON UPDATE CASCADE;
