-- AlterTable
ALTER TABLE "organizer_profile" ADD COLUMN     "isVerified" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "project" ADD COLUMN     "suspendReason" TEXT,
ADD COLUMN     "suspended" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "creator_verification_request" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "idProofUrl" TEXT NOT NULL,
    "idProofFilename" TEXT,
    "pastWorkName" TEXT,
    "pastWorkAttachmentUrl" TEXT,
    "pastWorkAttachmentFilename" TEXT,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "reviewedById" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "reviewNote" TEXT,
    "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "creator_verification_request_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "organizer_verification_request" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "idProofUrl" TEXT NOT NULL,
    "idProofFilename" TEXT,
    "pastWorkName" TEXT,
    "pastWorkAttachmentUrl" TEXT,
    "pastWorkAttachmentFilename" TEXT,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "reviewedById" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "reviewNote" TEXT,
    "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "organizer_verification_request_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "festival_accreditation_verification" (
    "id" TEXT NOT NULL,
    "festivalId" TEXT NOT NULL,
    "accreditationTypes" TEXT[],
    "status" TEXT NOT NULL DEFAULT 'pending',
    "reviewedById" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "reviewNote" TEXT,
    "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "festival_accreditation_verification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "festival_accreditation_proof" (
    "id" TEXT NOT NULL,
    "verificationId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "documentUrl" TEXT,
    "documentFilename" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "festival_accreditation_proof_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "creator_verification_request_userId_key" ON "creator_verification_request"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "organizer_verification_request_userId_key" ON "organizer_verification_request"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "festival_accreditation_verification_festivalId_key" ON "festival_accreditation_verification"("festivalId");

-- AddForeignKey
ALTER TABLE "creator_verification_request" ADD CONSTRAINT "creator_verification_request_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "organizer_verification_request" ADD CONSTRAINT "organizer_verification_request_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "festival_accreditation_verification" ADD CONSTRAINT "festival_accreditation_verification_festivalId_fkey" FOREIGN KEY ("festivalId") REFERENCES "festival"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "festival_accreditation_proof" ADD CONSTRAINT "festival_accreditation_proof_verificationId_fkey" FOREIGN KEY ("verificationId") REFERENCES "festival_accreditation_verification"("id") ON DELETE CASCADE ON UPDATE CASCADE;
