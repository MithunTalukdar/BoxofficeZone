-- A project may only be submitted to a given festival category once. Until now
-- that was enforced only by a findFirst check in POST /api/v1/submissions,
-- which reads before the transaction writes. Submission checkout fires one
-- request per (cart item x category) in parallel, so two identical requests
-- both read "no existing row" and both inserted -- producing two submissions
-- for the same project/category milliseconds apart.

-- Collapse any existing duplicates first, keeping the earliest row of each
-- group (the one whose trackingNumber the creator and organizer already saw).
-- Ordered by (submittedAt, id) so a tie is still resolved deterministically.
DELETE FROM "submission" a
 USING "submission" b
 WHERE a."projectId"  = b."projectId"
   AND a."festivalId" = b."festivalId"
   AND a."categoryId" = b."categoryId"
   AND (a."submittedAt", a."id") > (b."submittedAt", b."id");

-- CreateIndex
CREATE UNIQUE INDEX "submission_projectId_festivalId_categoryId_key"
    ON "submission"("projectId", "festivalId", "categoryId");
