-- AlterTable
ALTER TABLE "submission" ADD COLUMN     "judgeFeedback" TEXT,
ADD COLUMN     "score" INTEGER,
ADD COLUMN     "scoredAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "user" ADD COLUMN     "hasJudgeAccess" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "organizer_role" (
    "id" TEXT NOT NULL,
    "organizerId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "permissions" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "organizer_role_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "organizer_team_member" (
    "id" TEXT NOT NULL,
    "organizerId" TEXT NOT NULL,
    "roleId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'invited',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "organizer_team_member_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "organizer_role_organizerId_name_key" ON "organizer_role"("organizerId", "name");

-- CreateIndex
CREATE UNIQUE INDEX "organizer_team_member_organizerId_email_key" ON "organizer_team_member"("organizerId", "email");

-- AddForeignKey
ALTER TABLE "organizer_role" ADD CONSTRAINT "organizer_role_organizerId_fkey" FOREIGN KEY ("organizerId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "organizer_team_member" ADD CONSTRAINT "organizer_team_member_organizerId_fkey" FOREIGN KEY ("organizerId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "organizer_team_member" ADD CONSTRAINT "organizer_team_member_roleId_fkey" FOREIGN KEY ("roleId") REFERENCES "organizer_role"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

