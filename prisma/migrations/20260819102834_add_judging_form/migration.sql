-- AddColumn
ALTER TABLE "submission" ADD COLUMN "criteriaScores" JSONB;
ALTER TABLE "submission" ADD COLUMN "recommendation" TEXT;
ALTER TABLE "submission" ADD COLUMN "customAnswers" JSONB;

-- CreateTable
CREATE TABLE "judging_form" (
    "id" TEXT NOT NULL,
    "festivalId" TEXT NOT NULL,
    "projectType" TEXT NOT NULL DEFAULT 'Film / Video',
    "mode" TEXT NOT NULL DEFAULT 'default',
    "criteria" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "showComments" BOOLEAN NOT NULL DEFAULT true,
    "showRecommendation" BOOLEAN NOT NULL DEFAULT true,
    "customQuestions" JSONB NOT NULL DEFAULT '[]',
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "judging_form_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "judging_form_festivalId_key" ON "judging_form"("festivalId");

-- AddForeignKey
ALTER TABLE "judging_form" ADD CONSTRAINT "judging_form_festivalId_fkey" FOREIGN KEY ("festivalId") REFERENCES "festival"("id") ON DELETE CASCADE ON UPDATE CASCADE;
