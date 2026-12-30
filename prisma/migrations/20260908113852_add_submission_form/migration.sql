-- AlterTable
ALTER TABLE "submission" ADD COLUMN "submissionFormAnswers" JSONB;

-- CreateTable
CREATE TABLE "submission_form" (
    "id" TEXT NOT NULL,
    "festivalId" TEXT NOT NULL,
    "customQuestions" JSONB NOT NULL DEFAULT '[]',
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "submission_form_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "submission_form_festivalId_key" ON "submission_form"("festivalId");

-- AddForeignKey
ALTER TABLE "submission_form" ADD CONSTRAINT "submission_form_festivalId_fkey" FOREIGN KEY ("festivalId") REFERENCES "festival"("id") ON DELETE CASCADE ON UPDATE CASCADE;
