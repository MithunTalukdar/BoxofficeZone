-- CreateTable
CREATE TABLE "creator_profile" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "designation" TEXT,
    "city" TEXT,
    "country" TEXT,
    "language" TEXT DEFAULT 'English',
    "companyName" TEXT,
    "companyRegistrationNumber" TEXT,
    "memberSince" TEXT,
    "bio" TEXT,
    "phone" TEXT,
    "address" TEXT,
    "postalCode" TEXT,
    "profileImage" TEXT,
    "bannerImage" TEXT,
    "isVerified" BOOLEAN NOT NULL DEFAULT false,
    "birthDate" TEXT,
    "livesIn" TEXT,
    "gender" TEXT,
    "nationality" TEXT,
    "height" TEXT,
    "weight" TEXT,
    "zodiacSign" TEXT,
    "eyeColor" TEXT,
    "skinColor" TEXT,
    "married" TEXT,
    "children" TEXT,
    "customFieldLabel" TEXT,
    "customFieldValue" TEXT,
    "emailVisibility" TEXT NOT NULL DEFAULT 'public',
    "phoneVisibility" TEXT NOT NULL DEFAULT 'public',
    "companyVisibility" TEXT NOT NULL DEFAULT 'public',
    "registrationVisibility" TEXT NOT NULL DEFAULT 'public',
    "addressVisibility" TEXT NOT NULL DEFAULT 'public',
    "postalCodeVisibility" TEXT NOT NULL DEFAULT 'public',
    "cityVisibility" TEXT NOT NULL DEFAULT 'public',
    "countryVisibility" TEXT NOT NULL DEFAULT 'public',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "creator_profile_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "creator_social_link" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "platform" TEXT NOT NULL,
    "url" TEXT NOT NULL,

    CONSTRAINT "creator_social_link_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "creator_education" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "degree" TEXT NOT NULL,
    "institution" TEXT NOT NULL,
    "year" TEXT,
    "fieldOfStudy" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "creator_education_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "creator_article" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "source" TEXT,
    "date" TEXT,
    "url" TEXT,
    "imageUrl" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "creator_article_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "creator_attachment" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "fileSize" TEXT,
    "fileType" TEXT,
    "url" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "creator_attachment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "creator_gallery_image" (
    "id" TEXT NOT NULL,
    "profileId" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "creator_gallery_image_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "organizer_profile" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "yourName" TEXT,
    "orgName" TEXT,
    "profileUrl" TEXT,
    "contactEmail" TEXT,
    "orgBio" TEXT,
    "phoneNo" TEXT,
    "gender" TEXT,
    "birthdate" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "organizer_profile_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "creator_profile_userId_key" ON "creator_profile"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "creator_profile_username_key" ON "creator_profile"("username");

-- CreateIndex
CREATE UNIQUE INDEX "organizer_profile_userId_key" ON "organizer_profile"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "organizer_profile_profileUrl_key" ON "organizer_profile"("profileUrl");

-- AddForeignKey
ALTER TABLE "creator_profile" ADD CONSTRAINT "creator_profile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "creator_social_link" ADD CONSTRAINT "creator_social_link_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "creator_profile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "creator_education" ADD CONSTRAINT "creator_education_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "creator_profile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "creator_article" ADD CONSTRAINT "creator_article_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "creator_profile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "creator_attachment" ADD CONSTRAINT "creator_attachment_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "creator_profile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "creator_gallery_image" ADD CONSTRAINT "creator_gallery_image_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "creator_profile"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "organizer_profile" ADD CONSTRAINT "organizer_profile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;
