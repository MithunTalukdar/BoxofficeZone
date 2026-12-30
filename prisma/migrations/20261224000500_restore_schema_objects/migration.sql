-- Forward-only repair of the checked-in history. Existing columns and legacy media remain intact.
BEGIN;

CREATE TABLE IF NOT EXISTS "video_asset" (
    "id" TEXT NOT NULL,
    "ownerUserId" TEXT,
    "purpose" TEXT NOT NULL,
    "sizeMB" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "claimTokenHash" TEXT,
    "createdIp" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "video_asset_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "plan_card_feature_list" (
    "role" TEXT NOT NULL,
    "plan" TEXT NOT NULL,
    "features" TEXT[],
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "plan_card_feature_list_pkey" PRIMARY KEY ("role","plan")
);

ALTER TABLE "creator_verification_request"
    ADD COLUMN IF NOT EXISTS "contactInfo" TEXT,
    ADD COLUMN IF NOT EXISTS "pastWorkLinks" JSONB NOT NULL DEFAULT '[]';

ALTER TABLE "dashboard_banner"
    ADD COLUMN IF NOT EXISTS "ctaUrl" TEXT;

ALTER TABLE "download_request"
    ADD COLUMN IF NOT EXISTS "organizerSeenAt" TIMESTAMP(3);

ALTER TABLE "festival"
    ADD COLUMN IF NOT EXISTS "eventCategories" TEXT[] DEFAULT ARRAY[]::TEXT[],
    ADD COLUMN IF NOT EXISTS "prospectivePrizeAmount" TEXT,
    ADD COLUMN IF NOT EXISTS "prospectiveVenues" TEXT,
    ADD COLUMN IF NOT EXISTS "registrationVisibility" TEXT NOT NULL DEFAULT 'private',
    ADD COLUMN IF NOT EXISTS "trackingSuffix" TEXT;

ALTER TABLE "festival_event_date"
    ADD COLUMN IF NOT EXISTS "timezone" TEXT;

ALTER TABLE "festival_gallery"
    ADD COLUMN IF NOT EXISTS "isFeatured" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "festival_venue_verification"
    ADD COLUMN IF NOT EXISTS "eventMode" TEXT NOT NULL DEFAULT 'physical',
    ADD COLUMN IF NOT EXISTS "pastEventDocs" JSONB NOT NULL DEFAULT '[]',
    ADD COLUMN IF NOT EXISTS "platformLinks" JSONB NOT NULL DEFAULT '[]',
    ADD COLUMN IF NOT EXISTS "streamingPlatform" TEXT,
    ADD COLUMN IF NOT EXISTS "websiteLinks" JSONB NOT NULL DEFAULT '[]';

ALTER TABLE "invite_credit_purchase"
    ADD COLUMN IF NOT EXISTS "chargedAmount" DECIMAL(12,2),
    ADD COLUMN IF NOT EXISTS "currency" TEXT NOT NULL DEFAULT 'USD';

ALTER TABLE "organizer_verification_request"
    ADD COLUMN IF NOT EXISTS "contactInfo" TEXT,
    ADD COLUMN IF NOT EXISTS "pastWorkLinks" JSONB NOT NULL DEFAULT '[]',
    ADD COLUMN IF NOT EXISTS "requestedVisibility" TEXT;

ALTER TABLE "platform_setting"
    ADD COLUMN IF NOT EXISTS "cartSuggestedFestivalIds" TEXT[],
    ADD COLUMN IF NOT EXISTS "cartSuggestionsEnabled" BOOLEAN NOT NULL DEFAULT true,
    ADD COLUMN IF NOT EXISTS "cartSuggestionsLimit" INTEGER NOT NULL DEFAULT 4,
    ADD COLUMN IF NOT EXISTS "cartSuggestionsMode" TEXT NOT NULL DEFAULT 'auto',
    ADD COLUMN IF NOT EXISTS "heroStats" JSONB,
    ADD COLUMN IF NOT EXISTS "submissionProtectionFreeForPremium" BOOLEAN NOT NULL DEFAULT true,
    ADD COLUMN IF NOT EXISTS "submissionProtectionFreeForPro" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "project_category_option"
    ADD COLUMN IF NOT EXISTS "projectTypeId" TEXT;

ALTER TABLE "project_genre_option"
    ADD COLUMN IF NOT EXISTS "projectTypeId" TEXT;

ALTER TABLE "screening_playlist_item"
    ADD COLUMN IF NOT EXISTS "bunnyVideoId" TEXT;

ALTER TABLE "submission"
    ADD COLUMN IF NOT EXISTS "isStudentSubmission" BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN IF NOT EXISTS "studentIdFilename" TEXT,
    ADD COLUMN IF NOT EXISTS "studentIdImage" TEXT,
    ADD COLUMN IF NOT EXISTS "studentIdReviewNote" TEXT,
    ADD COLUMN IF NOT EXISTS "studentIdReviewedAt" TIMESTAMP(3),
    ADD COLUMN IF NOT EXISTS "studentIdStatus" TEXT;

ALTER TABLE "submission_payment_batch_item"
    ADD COLUMN IF NOT EXISTS "protection" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "ticket_order"
    ADD COLUMN IF NOT EXISTS "archivedAt" TIMESTAMP(3);

ALTER TABLE "user"
    ADD COLUMN IF NOT EXISTS "deletionRecoveryTokenHash" TEXT,
    ADD COLUMN IF NOT EXISTS "deletionScheduledAt" TIMESTAMP(3);

-- Do not publish previously unclassified contact information on existing festivals.
-- Use the schema defaults only for future records when adding these columns.
DO $$ BEGIN
    IF NOT EXISTS (SELECT FROM pg_attribute WHERE attrelid = 'festival'::regclass AND attname = 'addressVisibility' AND NOT attisdropped) THEN
        ALTER TABLE "festival" ADD COLUMN "addressVisibility" TEXT NOT NULL DEFAULT 'private';
        ALTER TABLE "festival" ALTER COLUMN "addressVisibility" SET DEFAULT 'public';
    END IF;
END $$;
DO $$ BEGIN
    IF NOT EXISTS (SELECT FROM pg_attribute WHERE attrelid = 'festival'::regclass AND attname = 'companyVisibility' AND NOT attisdropped) THEN
        ALTER TABLE "festival" ADD COLUMN "companyVisibility" TEXT NOT NULL DEFAULT 'private';
        ALTER TABLE "festival" ALTER COLUMN "companyVisibility" SET DEFAULT 'public';
    END IF;
END $$;
DO $$ BEGIN
    IF NOT EXISTS (SELECT FROM pg_attribute WHERE attrelid = 'festival'::regclass AND attname = 'emailVisibility' AND NOT attisdropped) THEN
        ALTER TABLE "festival" ADD COLUMN "emailVisibility" TEXT NOT NULL DEFAULT 'private';
        ALTER TABLE "festival" ALTER COLUMN "emailVisibility" SET DEFAULT 'public';
    END IF;
END $$;
DO $$ BEGIN
    IF NOT EXISTS (SELECT FROM pg_attribute WHERE attrelid = 'festival'::regclass AND attname = 'phoneVisibility' AND NOT attisdropped) THEN
        ALTER TABLE "festival" ADD COLUMN "phoneVisibility" TEXT NOT NULL DEFAULT 'private';
        ALTER TABLE "festival" ALTER COLUMN "phoneVisibility" SET DEFAULT 'public';
    END IF;
END $$;
DO $$ BEGIN
    IF NOT EXISTS (SELECT FROM pg_attribute WHERE attrelid = 'festival'::regclass AND attname = 'websiteVisibility' AND NOT attisdropped) THEN
        ALTER TABLE "festival" ADD COLUMN "websiteVisibility" TEXT NOT NULL DEFAULT 'private';
        ALTER TABLE "festival" ALTER COLUMN "websiteVisibility" SET DEFAULT 'public';
    END IF;
END $$;

CREATE INDEX IF NOT EXISTS "project_category_option_projectTypeId_idx" ON "project_category_option"("projectTypeId");
CREATE INDEX IF NOT EXISTS "project_genre_option_projectTypeId_idx" ON "project_genre_option"("projectTypeId");
CREATE INDEX IF NOT EXISTS "video_asset_ownerUserId_idx" ON "video_asset"("ownerUserId");
CREATE INDEX IF NOT EXISTS "video_asset_purpose_createdAt_idx" ON "video_asset"("purpose", "createdAt");

DO $$ BEGIN
    IF NOT EXISTS (SELECT FROM pg_constraint WHERE conrelid = 'project_category_option'::regclass AND conname = 'project_category_option_projectTypeId_fkey') THEN
        ALTER TABLE "project_category_option" ADD CONSTRAINT "project_category_option_projectTypeId_fkey" FOREIGN KEY ("projectTypeId") REFERENCES "project_type_option"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;

DO $$ BEGIN
    IF NOT EXISTS (SELECT FROM pg_constraint WHERE conrelid = 'project_genre_option'::regclass AND conname = 'project_genre_option_projectTypeId_fkey') THEN
        ALTER TABLE "project_genre_option" ADD CONSTRAINT "project_genre_option_projectTypeId_fkey" FOREIGN KEY ("projectTypeId") REFERENCES "project_type_option"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;

COMMIT;
