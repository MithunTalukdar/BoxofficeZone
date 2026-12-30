-- Recognition section (EditProfilePanel's "Accreditations" editor +
-- ProfileRecognition.tsx on the public page) was fully built on both ends
-- with no table to persist to — every save silently discarded it.
CREATE TABLE "creator_accreditation" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "organization" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "date" TEXT,
    "description" TEXT,
    "country" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "creator_accreditation_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "creator_accreditation" ADD CONSTRAINT "creator_accreditation_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "creator_profile"("id") ON DELETE CASCADE ON UPDATE CASCADE;
