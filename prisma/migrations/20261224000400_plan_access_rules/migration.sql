CREATE TABLE "plan_access_rule" (
  "role" TEXT NOT NULL,
  "plan" TEXT NOT NULL,
  "feature" TEXT NOT NULL,
  "enabled" BOOLEAN NOT NULL,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "plan_access_rule_pkey" PRIMARY KEY ("role", "plan", "feature")
);
