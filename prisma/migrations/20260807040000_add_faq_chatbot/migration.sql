-- CreateTable
CREATE TABLE "chatbot_category" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "icon" TEXT NOT NULL DEFAULT 'chat',
    "order" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "isSupportLink" BOOLEAN NOT NULL DEFAULT false,
    "introText" TEXT,
    "ctaLabel" TEXT,
    "ctaUrl" TEXT,
    "supportEmail" TEXT,
    "supportHours" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "chatbot_category_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "chatbot_question" (
    "id" TEXT NOT NULL,
    "categoryId" TEXT NOT NULL,
    "question" TEXT NOT NULL,
    "answer" TEXT NOT NULL,
    "order" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "chatbot_question_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "chatbot_category_key_key" ON "chatbot_category"("key");

-- CreateIndex
CREATE INDEX "chatbot_question_categoryId_idx" ON "chatbot_question"("categoryId");

-- AddForeignKey
ALTER TABLE "chatbot_question" ADD CONSTRAINT "chatbot_question_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "chatbot_category"("id") ON DELETE CASCADE ON UPDATE CASCADE;
