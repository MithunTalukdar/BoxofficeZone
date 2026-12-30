-- Per-(category, deadline) fee overrides. A missing row for a given deadline
-- means that deadline uses the category's own standard/premium/pro/studentFee.
CREATE TABLE "category_deadline_price" (
    "id" TEXT NOT NULL,
    "categoryId" TEXT NOT NULL,
    "deadlineId" TEXT NOT NULL,
    "standardFee" TEXT,
    "premiumFee" TEXT,
    "proFee" TEXT,
    "studentFee" TEXT,

    CONSTRAINT "category_deadline_price_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "category_deadline_price_categoryId_deadlineId_key" ON "category_deadline_price"("categoryId", "deadlineId");

ALTER TABLE "category_deadline_price" ADD CONSTRAINT "category_deadline_price_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "festival_category"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "category_deadline_price" ADD CONSTRAINT "category_deadline_price_deadlineId_fkey" FOREIGN KEY ("deadlineId") REFERENCES "festival_deadline"("id") ON DELETE CASCADE ON UPDATE CASCADE;
