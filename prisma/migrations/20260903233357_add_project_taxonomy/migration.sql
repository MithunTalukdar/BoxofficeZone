-- CreateTable
CREATE TABLE "project_type_option" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "project_type_option_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "project_category_option" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "project_category_option_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "project_genre_option" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "project_genre_option_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "project_type_option_name_key" ON "project_type_option"("name");

-- CreateIndex
CREATE UNIQUE INDEX "project_category_option_name_key" ON "project_category_option"("name");

-- CreateIndex
CREATE UNIQUE INDEX "project_genre_option_name_key" ON "project_genre_option"("name");

