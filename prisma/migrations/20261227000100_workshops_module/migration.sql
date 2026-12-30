-- Additive Workshop module matching Workshop.docx specification.
-- Zero mutations to existing tables. Safe for untracked UI previews.

CREATE TABLE IF NOT EXISTS "workshop_provider" (
  "id" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "displayName" TEXT NOT NULL,
  "providerType" TEXT NOT NULL DEFAULT 'individual',
  "designation" TEXT,
  "bio" TEXT,
  "profileImage" TEXT,
  "contactEmail" TEXT NOT NULL,
  "contactPhone" TEXT,
  "websiteUrl" TEXT,
  "credentialsJson" TEXT NOT NULL DEFAULT '[]',
  "payoutMethod" TEXT NOT NULL DEFAULT 'bank_transfer',
  "payoutDetails" TEXT,
  "verificationStatus" TEXT NOT NULL DEFAULT 'pending',
  "verifiedAt" TIMESTAMP(3),
  "verifiedById" TEXT,
  "verificationNote" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "workshop_provider_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "workshop_provider_userId_key" ON "workshop_provider"("userId");
CREATE INDEX IF NOT EXISTS "workshop_provider_verificationStatus_idx" ON "workshop_provider"("verificationStatus");

CREATE TABLE IF NOT EXISTS "workshop" (
  "id" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "providerId" TEXT NOT NULL,
  "organizerUserId" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'draft',
  "title" TEXT NOT NULL,
  "description" TEXT NOT NULL DEFAULT '',
  "learningObjectives" TEXT NOT NULL DEFAULT '',
  "whatYouWillLearn" TEXT NOT NULL DEFAULT '',
  "topicsCovered" TEXT NOT NULL DEFAULT '',
  "rulesAndRegulations" TEXT NOT NULL DEFAULT '',
  "category" TEXT NOT NULL,
  "subject" TEXT NOT NULL DEFAULT '',
  "formatType" TEXT NOT NULL DEFAULT 'Master Class',
  "skillLevel" TEXT NOT NULL DEFAULT 'All Levels',
  "mode" TEXT NOT NULL DEFAULT 'Online / Virtual',
  "targetAudience" TEXT NOT NULL DEFAULT 'all',
  "deliveryStyle" TEXT NOT NULL DEFAULT 'both',
  "prerequisiteRequired" BOOLEAN NOT NULL DEFAULT false,
  "prerequisiteDetails" TEXT,
  "coverImage" TEXT,
  "promoMediaUrl" TEXT,
  "galleryJson" TEXT NOT NULL DEFAULT '[]',
  "speakersJson" TEXT NOT NULL DEFAULT '[]',
  "minAge" INTEGER,
  "language" TEXT NOT NULL DEFAULT 'English',
  "instructorIsDelivering" BOOLEAN NOT NULL DEFAULT true,
  "hasGuestSpeakers" BOOLEAN NOT NULL DEFAULT false,
  "hasAssignments" BOOLEAN NOT NULL DEFAULT false,
  "hasFeedback" BOOLEAN NOT NULL DEFAULT true,
  "hasQaSession" BOOLEAN NOT NULL DEFAULT true,
  "hasRecordings" BOOLEAN NOT NULL DEFAULT false,
  "hasLearningMaterials" BOOLEAN NOT NULL DEFAULT false,
  "certificateIncluded" BOOLEAN NOT NULL DEFAULT false,
  "certificateType" TEXT NOT NULL DEFAULT 'Certificate of Attendance',
  "certificateRule" TEXT NOT NULL DEFAULT 'attendance_complete',
  "minAttendancePct" INTEGER NOT NULL DEFAULT 75,
  "authorizedSignature" TEXT,
  "venueName" TEXT,
  "venueAddress" TEXT,
  "meetingLink" TEXT,
  "timezone" TEXT NOT NULL DEFAULT 'Asia/Kolkata',
  "durationMinutes" INTEGER NOT NULL DEFAULT 120,
  "startAt" TIMESTAMP(3),
  "endAt" TIMESTAMP(3),
  "registrationCloseAt" TIMESTAMP(3),
  "currency" TEXT NOT NULL DEFAULT 'USD',
  "freeCommissionPct" DECIMAL(5,2) NOT NULL DEFAULT 0,
  "paidCommissionPct" DECIMAL(5,2) NOT NULL DEFAULT 15,
  "processingFeePct" DECIMAL(5,2) NOT NULL DEFAULT 3,
  "processingFeeFixed" DECIMAL(10,2) NOT NULL DEFAULT 0.30,
  "adminNote" TEXT,
  "reviewedById" TEXT,
  "reviewedAt" TIMESTAMP(3),
  "publishedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "workshop_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "workshop_providerId_fkey" FOREIGN KEY ("providerId") REFERENCES "workshop_provider"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "workshop_slug_key" ON "workshop"("slug");
CREATE INDEX IF NOT EXISTS "workshop_status_targetAudience_idx" ON "workshop"("status", "targetAudience");
CREATE INDEX IF NOT EXISTS "workshop_category_mode_idx" ON "workshop"("category", "mode");
CREATE INDEX IF NOT EXISTS "workshop_organizerUserId_idx" ON "workshop"("organizerUserId");

CREATE TABLE IF NOT EXISTS "workshop_session" (
  "id" TEXT NOT NULL,
  "workshopId" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "description" TEXT,
  "startAt" TIMESTAMP(3) NOT NULL,
  "endAt" TIMESTAMP(3) NOT NULL,
  "meetingLink" TEXT,
  "venueNote" TEXT,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "workshop_session_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "workshop_session_workshopId_fkey" FOREIGN KEY ("workshopId") REFERENCES "workshop"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "workshop_session_workshopId_sortOrder_idx" ON "workshop_session"("workshopId", "sortOrder");

CREATE TABLE IF NOT EXISTS "workshop_ticket_type" (
  "id" TEXT NOT NULL,
  "workshopId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "description" TEXT,
  "price" DECIMAL(12,2) NOT NULL DEFAULT 0,
  "currency" TEXT NOT NULL DEFAULT 'USD',
  "capacity" INTEGER NOT NULL DEFAULT 50,
  "maxPerBooking" INTEGER NOT NULL DEFAULT 10,
  "allowTransfer" BOOLEAN NOT NULL DEFAULT false,
  "isGroupTier" BOOLEAN NOT NULL DEFAULT false,
  "saleStartAt" TIMESTAMP(3),
  "saleEndAt" TIMESTAMP(3),
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "workshop_ticket_type_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "workshop_ticket_type_workshopId_fkey" FOREIGN KEY ("workshopId") REFERENCES "workshop"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "workshop_ticket_type_workshopId_sortOrder_idx" ON "workshop_ticket_type"("workshopId", "sortOrder");

CREATE TABLE IF NOT EXISTS "workshop_discount_code" (
  "id" TEXT NOT NULL,
  "workshopId" TEXT NOT NULL,
  "code" TEXT NOT NULL,
  "type" TEXT NOT NULL DEFAULT 'percentage',
  "value" DECIMAL(10,2) NOT NULL DEFAULT 0,
  "maxUses" INTEGER,
  "currentUses" INTEGER NOT NULL DEFAULT 0,
  "expiresAt" TIMESTAMP(3),
  "isActive" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "workshop_discount_code_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "workshop_discount_code_workshopId_fkey" FOREIGN KEY ("workshopId") REFERENCES "workshop"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "workshop_discount_code_workshopId_code_key" ON "workshop_discount_code"("workshopId", "code");

CREATE TABLE IF NOT EXISTS "workshop_booking" (
  "id" TEXT NOT NULL,
  "ticketCode" TEXT NOT NULL,
  "workshopId" TEXT NOT NULL,
  "ticketTypeId" TEXT NOT NULL,
  "userId" TEXT,
  "attendeeName" TEXT NOT NULL,
  "attendeeEmail" TEXT NOT NULL,
  "attendeePhone" TEXT,
  "country" TEXT NOT NULL DEFAULT '',
  "city" TEXT NOT NULL DEFAULT '',
  "seats" INTEGER NOT NULL DEFAULT 1,
  "isGroupBooking" BOOLEAN NOT NULL DEFAULT false,
  "additionalAnswersJson" TEXT NOT NULL DEFAULT '{}',
  "discountCode" TEXT,
  "unitPrice" DECIMAL(12,2) NOT NULL DEFAULT 0,
  "subtotal" DECIMAL(12,2) NOT NULL DEFAULT 0,
  "discountAmount" DECIMAL(12,2) NOT NULL DEFAULT 0,
  "platformCommission" DECIMAL(12,2) NOT NULL DEFAULT 0,
  "processingFee" DECIMAL(12,2) NOT NULL DEFAULT 0,
  "netProviderAmount" DECIMAL(12,2) NOT NULL DEFAULT 0,
  "totalAmount" DECIMAL(12,2) NOT NULL DEFAULT 0,
  "currency" TEXT NOT NULL DEFAULT 'USD',
  "status" TEXT NOT NULL DEFAULT 'confirmed',
  "paymentStatus" TEXT NOT NULL DEFAULT 'free',
  "paymentRef" TEXT,
  "emailVerified" BOOLEAN NOT NULL DEFAULT false,
  "transferredToEmail" TEXT,
  "refundReason" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "workshop_booking_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "workshop_booking_workshopId_fkey" FOREIGN KEY ("workshopId") REFERENCES "workshop"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "workshop_booking_ticketTypeId_fkey" FOREIGN KEY ("ticketTypeId") REFERENCES "workshop_ticket_type"("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "workshop_booking_ticketCode_key" ON "workshop_booking"("ticketCode");
CREATE INDEX IF NOT EXISTS "workshop_booking_workshopId_status_idx" ON "workshop_booking"("workshopId", "status");
CREATE INDEX IF NOT EXISTS "workshop_booking_workshopId_attendeeEmail_idx" ON "workshop_booking"("workshopId", "attendeeEmail");
CREATE INDEX IF NOT EXISTS "workshop_booking_userId_idx" ON "workshop_booking"("userId");

CREATE TABLE IF NOT EXISTS "workshop_attendee" (
  "id" TEXT NOT NULL,
  "bookingId" TEXT NOT NULL,
  "workshopId" TEXT NOT NULL,
  "fullName" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "phone" TEXT,
  "qrCode" TEXT NOT NULL,
  "checkedIn" BOOLEAN NOT NULL DEFAULT false,
  "checkedInAt" TIMESTAMP(3),
  "sessionsAttended" INTEGER NOT NULL DEFAULT 0,
  "attendancePct" INTEGER NOT NULL DEFAULT 0,
  "assignmentSubmitted" BOOLEAN NOT NULL DEFAULT false,
  "instructorApproved" BOOLEAN NOT NULL DEFAULT false,
  "assessmentPassed" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "workshop_attendee_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "workshop_attendee_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "workshop_booking"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "workshop_attendee_workshopId_fkey" FOREIGN KEY ("workshopId") REFERENCES "workshop"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "workshop_attendee_qrCode_key" ON "workshop_attendee"("qrCode");
CREATE INDEX IF NOT EXISTS "workshop_attendee_workshopId_checkedIn_idx" ON "workshop_attendee"("workshopId", "checkedIn");

CREATE TABLE IF NOT EXISTS "workshop_waitlist" (
  "id" TEXT NOT NULL,
  "workshopId" TEXT NOT NULL,
  "ticketTypeId" TEXT,
  "fullName" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "seatsWanted" INTEGER NOT NULL DEFAULT 1,
  "notifiedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "workshop_waitlist_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "workshop_waitlist_workshopId_fkey" FOREIGN KEY ("workshopId") REFERENCES "workshop"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "workshop_waitlist_workshopId_email_key" ON "workshop_waitlist"("workshopId", "email");

CREATE TABLE IF NOT EXISTS "workshop_certificate" (
  "id" TEXT NOT NULL,
  "certificateNumber" TEXT NOT NULL,
  "workshopId" TEXT NOT NULL,
  "bookingId" TEXT NOT NULL,
  "attendeeId" TEXT,
  "participantName" TEXT NOT NULL,
  "participantEmail" TEXT NOT NULL,
  "workshopTitle" TEXT NOT NULL,
  "providerName" TEXT NOT NULL,
  "workshopDateLabel" TEXT NOT NULL,
  "certificateType" TEXT NOT NULL,
  "authorizedSignature" TEXT,
  "issuedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "revokedAt" TIMESTAMP(3),
  CONSTRAINT "workshop_certificate_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "workshop_certificate_workshopId_fkey" FOREIGN KEY ("workshopId") REFERENCES "workshop"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "workshop_certificate_bookingId_fkey" FOREIGN KEY ("bookingId") REFERENCES "workshop_booking"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "workshop_certificate_certificateNumber_key" ON "workshop_certificate"("certificateNumber");
CREATE INDEX IF NOT EXISTS "workshop_certificate_workshopId_idx" ON "workshop_certificate"("workshopId");

CREATE TABLE IF NOT EXISTS "workshop_review" (
  "id" TEXT NOT NULL,
  "workshopId" TEXT NOT NULL,
  "userId" TEXT,
  "authorName" TEXT NOT NULL,
  "rating" INTEGER NOT NULL,
  "comment" TEXT NOT NULL DEFAULT '',
  "isVerifiedAttendee" BOOLEAN NOT NULL DEFAULT false,
  "isHidden" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "workshop_review_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "workshop_review_workshopId_fkey" FOREIGN KEY ("workshopId") REFERENCES "workshop"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "workshop_review_workshopId_createdAt_idx" ON "workshop_review"("workshopId", "createdAt");
