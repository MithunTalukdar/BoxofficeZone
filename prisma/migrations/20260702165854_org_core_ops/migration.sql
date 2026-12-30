-- CreateTable
CREATE TABLE "project" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "runtime" TEXT,
    "coverImage" TEXT,
    "creatorId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "project_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "festival" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "location" TEXT,
    "language" TEXT,
    "timezone" TEXT,
    "isOnline" BOOLEAN NOT NULL DEFAULT false,
    "eventTypes" TEXT[],
    "badge" TEXT NOT NULL DEFAULT 'NEW',
    "isSponsored" BOOLEAN NOT NULL DEFAULT false,
    "isVerified" BOOLEAN NOT NULL DEFAULT false,
    "isAccredited" BOOLEAN NOT NULL DEFAULT false,
    "membership" TEXT NOT NULL DEFAULT 'free',
    "yearsRunning" INTEGER NOT NULL DEFAULT 0,
    "openDate" TIMESTAMP(3),
    "submissionCloseDate" TIMESTAMP(3),
    "notificationDate" TIMESTAMP(3),
    "resultPublishDate" TIMESTAMP(3),
    "eventStartDate" TIMESTAMP(3),
    "eventEndDate" TIMESTAMP(3),
    "fromTime" TEXT,
    "toTime" TEXT,
    "hasTickets" BOOLEAN NOT NULL DEFAULT false,
    "creatorCouponCode" TEXT,
    "creatorCouponDiscount" TEXT,
    "buyerCouponCode" TEXT,
    "buyerCouponDiscount" TEXT,
    "awardsDescription" TEXT,
    "coverImage" TEXT,
    "logo" TEXT,
    "tags" TEXT[],
    "phone" TEXT,
    "email" TEXT,
    "address" TEXT,
    "website" TEXT,
    "organizerId" TEXT NOT NULL,
    "visibility" TEXT NOT NULL DEFAULT 'draft',
    "acceptSubmissions" BOOLEAN NOT NULL DEFAULT true,
    "allowMultipleSubmissions" BOOLEAN NOT NULL DEFAULT true,
    "requireScreenerLink" BOOLEAN NOT NULL DEFAULT false,
    "autoConfirm" BOOLEAN NOT NULL DEFAULT true,
    "publicResults" BOOLEAN NOT NULL DEFAULT false,
    "showEntryFees" BOOLEAN NOT NULL DEFAULT true,
    "dcpRequired" BOOLEAN NOT NULL DEFAULT false,
    "trackingId" TEXT,
    "currency" TEXT NOT NULL DEFAULT 'USD ($)',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "festival_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "festival_category" (
    "id" TEXT NOT NULL,
    "festivalId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "deadlineTitle" TEXT,
    "standardFee" TEXT,
    "premiumFee" TEXT,
    "proFee" TEXT,
    "studentFee" TEXT,
    "completionDate" TEXT,
    "projectOriginCountry" TEXT,
    "projectOriginCity" TEXT,
    "projectOriginState" TEXT,
    "studentOnly" BOOLEAN NOT NULL DEFAULT false,
    "password" TEXT,
    "runtimeType" TEXT,
    "runtimeValue" TEXT,
    "runtimeMax" TEXT,
    "projectTypes" TEXT[],
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "festival_category_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "festival_deadline" (
    "id" TEXT NOT NULL,
    "festivalId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "date" TIMESTAMP(3),
    "applyTo" TEXT NOT NULL DEFAULT 'all',
    "specificCategoryIds" TEXT[],
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "festival_deadline_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "festival_event_date" (
    "id" TEXT NOT NULL,
    "festivalId" TEXT NOT NULL,
    "date" TIMESTAMP(3),
    "timingFrom" TEXT,
    "timingTo" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "festival_event_date_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "festival_venue" (
    "id" TEXT NOT NULL,
    "festivalId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "address" TEXT,
    "mapUrl" TEXT,
    "assignedDates" TEXT[],
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "festival_venue_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "festival_organizer_staff" (
    "id" TEXT NOT NULL,
    "festivalId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "designation" TEXT,
    "image" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "festival_organizer_staff_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "festival_rule" (
    "id" TEXT NOT NULL,
    "festivalId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "festival_rule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "festival_attachment" (
    "id" TEXT NOT NULL,
    "festivalId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "type" TEXT NOT NULL DEFAULT 'link',
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "festival_attachment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "festival_gallery" (
    "id" TEXT NOT NULL,
    "festivalId" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "festival_gallery_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "festival_social_link" (
    "id" TEXT NOT NULL,
    "festivalId" TEXT NOT NULL,
    "platform" TEXT NOT NULL,
    "url" TEXT NOT NULL,

    CONSTRAINT "festival_social_link_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "festival_result" (
    "id" TEXT NOT NULL,
    "festivalId" TEXT NOT NULL,
    "edition" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "image" TEXT,
    "selections" INTEGER NOT NULL DEFAULT 0,
    "awards" INTEGER NOT NULL DEFAULT 0,
    "downloadUrl" TEXT,
    "status" TEXT NOT NULL DEFAULT 'Draft',
    "publishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "festival_result_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "judge" (
    "id" TEXT NOT NULL,
    "festivalId" TEXT NOT NULL,
    "userId" TEXT,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "specialization" TEXT NOT NULL DEFAULT 'General',
    "bio" TEXT,
    "profileImage" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "invitedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "acceptedAt" TIMESTAMP(3),

    CONSTRAINT "judge_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "submission" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "festivalId" TEXT NOT NULL,
    "categoryId" TEXT NOT NULL,
    "creatorId" TEXT NOT NULL,
    "organizerId" TEXT NOT NULL,
    "judgeId" TEXT,
    "trackingNumber" SERIAL NOT NULL,
    "submissionStatus" TEXT NOT NULL DEFAULT 'In Consideration',
    "selectionStatus" TEXT NOT NULL DEFAULT 'Under Review',
    "statusNote" TEXT,
    "isArchived" BOOLEAN NOT NULL DEFAULT false,
    "hasCertificate" BOOLEAN NOT NULL DEFAULT false,
    "address" TEXT,
    "city" TEXT,
    "country" TEXT,
    "phone" TEXT,
    "discountCode" TEXT,
    "discountAmount" DECIMAL(10,2),
    "totalPaid" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "deadlineLabel" TEXT,
    "screenerUrl" TEXT,
    "notes" TEXT,
    "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "submission_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "submission_category_fee" (
    "id" TEXT NOT NULL,
    "submissionId" TEXT NOT NULL,
    "categoryName" TEXT NOT NULL,
    "amount" DECIMAL(10,2) NOT NULL,
    "note" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "submission_category_fee_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "project_slug_key" ON "project"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "festival_slug_key" ON "festival"("slug");

-- AddForeignKey
ALTER TABLE "project" ADD CONSTRAINT "project_creatorId_fkey" FOREIGN KEY ("creatorId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "festival" ADD CONSTRAINT "festival_organizerId_fkey" FOREIGN KEY ("organizerId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "festival_category" ADD CONSTRAINT "festival_category_festivalId_fkey" FOREIGN KEY ("festivalId") REFERENCES "festival"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "festival_deadline" ADD CONSTRAINT "festival_deadline_festivalId_fkey" FOREIGN KEY ("festivalId") REFERENCES "festival"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "festival_event_date" ADD CONSTRAINT "festival_event_date_festivalId_fkey" FOREIGN KEY ("festivalId") REFERENCES "festival"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "festival_venue" ADD CONSTRAINT "festival_venue_festivalId_fkey" FOREIGN KEY ("festivalId") REFERENCES "festival"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "festival_organizer_staff" ADD CONSTRAINT "festival_organizer_staff_festivalId_fkey" FOREIGN KEY ("festivalId") REFERENCES "festival"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "festival_rule" ADD CONSTRAINT "festival_rule_festivalId_fkey" FOREIGN KEY ("festivalId") REFERENCES "festival"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "festival_attachment" ADD CONSTRAINT "festival_attachment_festivalId_fkey" FOREIGN KEY ("festivalId") REFERENCES "festival"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "festival_gallery" ADD CONSTRAINT "festival_gallery_festivalId_fkey" FOREIGN KEY ("festivalId") REFERENCES "festival"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "festival_social_link" ADD CONSTRAINT "festival_social_link_festivalId_fkey" FOREIGN KEY ("festivalId") REFERENCES "festival"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "festival_result" ADD CONSTRAINT "festival_result_festivalId_fkey" FOREIGN KEY ("festivalId") REFERENCES "festival"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "judge" ADD CONSTRAINT "judge_festivalId_fkey" FOREIGN KEY ("festivalId") REFERENCES "festival"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "judge" ADD CONSTRAINT "judge_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "submission" ADD CONSTRAINT "submission_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "submission" ADD CONSTRAINT "submission_festivalId_fkey" FOREIGN KEY ("festivalId") REFERENCES "festival"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "submission" ADD CONSTRAINT "submission_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "festival_category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "submission" ADD CONSTRAINT "submission_creatorId_fkey" FOREIGN KEY ("creatorId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "submission" ADD CONSTRAINT "submission_organizerId_fkey" FOREIGN KEY ("organizerId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "submission" ADD CONSTRAINT "submission_judgeId_fkey" FOREIGN KEY ("judgeId") REFERENCES "judge"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "submission_category_fee" ADD CONSTRAINT "submission_category_fee_submissionId_fkey" FOREIGN KEY ("submissionId") REFERENCES "submission"("id") ON DELETE CASCADE ON UPDATE CASCADE;
