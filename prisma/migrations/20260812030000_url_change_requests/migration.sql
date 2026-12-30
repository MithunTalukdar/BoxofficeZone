-- AlterTable
ALTER TABLE "creator_profile" ADD COLUMN "usernameChangedOnce" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "project" ADD COLUMN "slugChangedOnce" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "festival_slug_change_request" (
    "id" TEXT NOT NULL,
    "festivalId" TEXT NOT NULL,
    "currentValue" TEXT NOT NULL,
    "requestedValue" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "reviewedById" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "reviewNote" TEXT,
    "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "festival_slug_change_request_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "creator_username_change_request" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "currentValue" TEXT NOT NULL,
    "requestedValue" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "reviewedById" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "reviewNote" TEXT,
    "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "creator_username_change_request_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "project_slug_change_request" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "currentValue" TEXT NOT NULL,
    "requestedValue" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "reviewedById" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "reviewNote" TEXT,
    "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "project_slug_change_request_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "festival_slug_change_request_festivalId_key" ON "festival_slug_change_request"("festivalId");

-- CreateIndex
CREATE UNIQUE INDEX "creator_username_change_request_userId_key" ON "creator_username_change_request"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "project_slug_change_request_projectId_key" ON "project_slug_change_request"("projectId");

-- AddForeignKey
ALTER TABLE "festival_slug_change_request" ADD CONSTRAINT "festival_slug_change_request_festivalId_fkey" FOREIGN KEY ("festivalId") REFERENCES "festival"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "creator_username_change_request" ADD CONSTRAINT "creator_username_change_request_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "project_slug_change_request" ADD CONSTRAINT "project_slug_change_request_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "project"("id") ON DELETE CASCADE ON UPDATE CASCADE;
