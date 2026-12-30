-- Online screening entry gate: booking reference is one-time-use to unlock
-- the watch page; the issued access token is what the browser re-presents
-- on reopen so the same viewer doesn't need to retype the code.
ALTER TABLE "ticket_order" ADD COLUMN "screeningAccessToken" TEXT;
ALTER TABLE "ticket_order" ADD COLUMN "screeningVerifiedAt" TIMESTAMP(3);

CREATE UNIQUE INDEX "ticket_order_screeningAccessToken_key" ON "ticket_order"("screeningAccessToken");
