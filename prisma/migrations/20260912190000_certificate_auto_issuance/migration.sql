-- CreateTable
CREATE TABLE "certificate_rule" (
    "id" TEXT NOT NULL,
    "festivalId" TEXT NOT NULL,
    "triggerStatus" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "certificate_rule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "certificate_issuance" (
    "id" TEXT NOT NULL,
    "ruleId" TEXT NOT NULL,
    "submissionId" TEXT NOT NULL,
    "issuedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "emailedTo" TEXT,

    CONSTRAINT "certificate_issuance_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "certificate_rule_festivalId_triggerStatus_key" ON "certificate_rule"("festivalId", "triggerStatus");

-- CreateIndex
CREATE UNIQUE INDEX "certificate_issuance_ruleId_submissionId_key" ON "certificate_issuance"("ruleId", "submissionId");

-- AddForeignKey
ALTER TABLE "certificate_rule" ADD CONSTRAINT "certificate_rule_festivalId_fkey" FOREIGN KEY ("festivalId") REFERENCES "festival"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "certificate_issuance" ADD CONSTRAINT "certificate_issuance_ruleId_fkey" FOREIGN KEY ("ruleId") REFERENCES "certificate_rule"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "certificate_issuance" ADD CONSTRAINT "certificate_issuance_submissionId_fkey" FOREIGN KEY ("submissionId") REFERENCES "submission"("id") ON DELETE CASCADE ON UPDATE CASCADE;
