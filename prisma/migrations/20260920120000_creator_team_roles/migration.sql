-- CreateTable
CREATE TABLE "creator_role" (
    "id" TEXT NOT NULL,
    "creatorId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "permissions" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "creator_role_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "creator_team_member" (
    "id" TEXT NOT NULL,
    "creatorId" TEXT NOT NULL,
    "roleId" TEXT NOT NULL,
    "userId" TEXT,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'invited',
    "acceptedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "creator_team_member_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "creator_role_creatorId_name_key" ON "creator_role"("creatorId", "name");

-- CreateIndex
CREATE INDEX "creator_team_member_userId_idx" ON "creator_team_member"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "creator_team_member_creatorId_email_key" ON "creator_team_member"("creatorId", "email");

-- AddForeignKey
ALTER TABLE "creator_role" ADD CONSTRAINT "creator_role_creatorId_fkey" FOREIGN KEY ("creatorId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "creator_team_member" ADD CONSTRAINT "creator_team_member_creatorId_fkey" FOREIGN KEY ("creatorId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "creator_team_member" ADD CONSTRAINT "creator_team_member_roleId_fkey" FOREIGN KEY ("roleId") REFERENCES "creator_role"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "creator_team_member" ADD CONSTRAINT "creator_team_member_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;
