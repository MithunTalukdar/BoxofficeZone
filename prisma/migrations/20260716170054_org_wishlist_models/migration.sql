-- CreateTable
CREATE TABLE "organizer_favorite" (
    "id" TEXT NOT NULL,
    "organizerId" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "organizer_favorite_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "org_custom_list" (
    "id" TEXT NOT NULL,
    "organizerId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "org_custom_list_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "org_custom_list_project" (
    "id" TEXT NOT NULL,
    "listId" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "org_custom_list_project_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "organizer_favorite_organizerId_projectId_key" ON "organizer_favorite"("organizerId", "projectId");

-- CreateIndex
CREATE UNIQUE INDEX "org_custom_list_project_listId_projectId_key" ON "org_custom_list_project"("listId", "projectId");

-- AddForeignKey
ALTER TABLE "organizer_favorite" ADD CONSTRAINT "organizer_favorite_organizerId_fkey" FOREIGN KEY ("organizerId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "organizer_favorite" ADD CONSTRAINT "organizer_favorite_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "org_custom_list" ADD CONSTRAINT "org_custom_list_organizerId_fkey" FOREIGN KEY ("organizerId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "org_custom_list_project" ADD CONSTRAINT "org_custom_list_project_listId_fkey" FOREIGN KEY ("listId") REFERENCES "org_custom_list"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "org_custom_list_project" ADD CONSTRAINT "org_custom_list_project_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

