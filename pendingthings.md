# Pending / Incomplete Things — Production Readiness Audit

Read-only audit of the codebase as of 2026-08-02. This is not a list of bugs in shipped
logic — it's a list of places where the UI/data model implies a feature exists, but the
backend, persistence, or the other side of the workflow (e.g. an admin approval screen)
is missing, mocked, or disconnected.

---

## 🔴 Critical — Payments (no real money is ever collected)

- **Update (2026-08-27): Razorpay is now a real, test-mode gateway** everywhere it's offered as a checkout option — tickets (`StepPayment.tsx`), donations (`DonationModal.tsx`), creator/organizer membership upgrades, and Submitter Invite Credit purchases. Each flow opens a real Razorpay Orders API order (`src/lib/razorpay.ts`) sized server-side, runs the Checkout.js widget (`src/components/RazorpayPayButton.tsx`), and verifies the returned payment signature before the purchase is recorded — mirroring the existing PayPal integration. Uses `RAZORPAY_KEY_ID`/`RAZORPAY_KEY_SECRET`/`NEXT_PUBLIC_RAZORPAY_KEY_ID` test credentials; swap to live keys (and re-check `payment_capture`/webhook needs) before going to production. The submission checkout's Razorpay charge is real but not fully server-priced — the order amount comes from the client-computed total (there's no single server-side submission "order" the way tickets/donations/membership have one), so it should still be hardened before launch.
- **Refunds don't refund.** Both the admin "Refunded" ticket status (`src/app/api/v1/admin/tickets/route.ts`) and the organizer cancellation-approval flow (`src/app/api/v1/organizer/tickets/attendees/[id]/route.ts`) only flip a DB status field. No gateway call ever returns money to a buyer.
- **No idempotency** on `/api/v1/tickets/purchase` or `/api/v1/festivals/donate` — a retried/duplicate request creates duplicate paid orders and double-counts discount code uses.
- **Checkout email-OTP is decorative, not enforced.** The purchase endpoint's request schema has no OTP/verification-token field at all — the OTP screen can be skipped entirely by posting directly to the purchase API.
- **Ticket Protection fee** (5%, computed both client- and server-side) is added to the displayed total but never actually collected anywhere, since there's no payment collection at all.

## 🟠 Security

- OTP generation (`checkout-otp/send`) uses `Math.random()`, not a CSPRNG.
- No brute-force protection on OTP verification (`checkout-otp/verify`) — unlimited guesses against a 6-digit code, despite a `TwoFactor` Prisma model that already has `failedVerificationCount`/`lockedUntil` fields this route doesn't use.
- Resend-OTP throttle is a soft per-email DB check only — no real rate limiting, no per-IP limiting.
- Booking-reference lookup (`festivals/[slug]/screening-access`) has no rate limiting/lockout on repeated guesses.
- No `middleware.ts` — RBAC is enforced per-route via `requireAdmin`/`requireOrganizer` helpers. Consistently applied today, but there's no structural backstop if a future route forgets to call the helper.
- Email verification does not appear to be required to use an account (no `requireEmailVerification` found in auth config).

## 🟡 Verification / approval workflows — collected on one side, no admin counterpart

This is the exact pattern flagged: a "submit for verification/review" flow exists and looks complete on the submitting side, but there is **no backend persistence and no admin-side queue** to actually review what was submitted. Admin can only flip a blind `isVerified` boolean with no evidence trail.

- **Creator profile verification** (`src/app/creator-dashboard/components/EditProfilePanel.tsx`, `VerificationModal`): "Submit for Verification" only writes `{ status, submittedAt }` to **`localStorage`** (`VERIFICATION_STORAGE_KEY = "boz_creator_verification"`). No API call, no DB table, nothing an admin can see. Meanwhile `AdminUsersPanel` can toggle `creatorProfile.isVerified` directly — but has no visibility into who actually requested verification or what documents they submitted.
- **Organizer festival "venue verification"** (`OrgManageFestivalsPanel.tsx`, `showVenueVerification`): "Upload Verification Details" + "Submit for Verification" only sets local React state (`venueVerificationSubmitted`), never persisted, never sent to the server. Document "uploads" use `URL.createObjectURL(file)` — a client-only blob URL that dies on page refresh and was never actually uploaded anywhere.
- **Organizer festival accreditation verification** (same file, `showVerificationModal` / `verificationDetails`, "Submit for Review" / "Resubmit for Review"): identical pattern — accreditation name + document URL entries live only in React state, discarded on reload, never reach the backend.
- Net effect: organizers/creators see a full "submit documents → pending review → verified" UX, but **nothing is actually submitted**. The admin side (`AdminFestivalsPanel` verified/accredited/sponsored badges, `AdminUsersPanel` isVerified toggle) is a real, working switch — but it's disconnected from any actual request queue, so admins have no way to know a verification request exists or to see the evidence, and must presumably be told out-of-band (email/Slack) to go flip the toggle manually.
- **This is now a functional blocker, not just cosmetic**: a separate recent change ("Require creator verification to publish projects publicly") now enforces `creatorProfile.isVerified` server-side before a project can go Public — but the only UI path that's supposed to lead to `isVerified: true` (the verification modal above) never reaches the server at all. A creator has no real way to become verified through the product; it can only happen if an admin manually flips the toggle after being told out-of-band.

## 🟡 Organizer dashboard — UI is real, data behind it is mocked

- **Judging Form Builder** (`OrgManageJudgesPanel.tsx`): explicitly commented as a "local-only interactive demo (no backend model exists for this)". `saveForm()` flips a local flag for 2 seconds and discards everything on reload.
- **Judge invitations**: creates a `Judge` row via `api/v1/organizer/judges`, but no invite email is ever sent, and there is no judge-facing login/portal anywhere in the app to accept an invite or cast a review. `acceptedAt` is written nowhere — every invited judge is permanently stuck "Pending."
- **Payout Report export** (newly wired via `src/lib/xlsx-export.ts` in `OrgMyTicketsPanel.tsx`): the "Download Payout Report" button now works, but it's built from `TRANSACTIONS`, a **hardcoded mock array** in `orgTransactionsShared.tsx`, not the real database — organizers would download fabricated payout numbers.
- **API/Webhooks panel** (`OrgApiWebhooksPanel.tsx`): seeded from `MOCK_WEBHOOKS`, kept only in React state. No `api/v1/organizer/webhooks` route exists at all — add/remove/regenerate-secret is lost on refresh.
- **"Sent Emails" / "Invitations" tabs** (`OrgTicketSetupPanel.tsx`, `OrgJudgesStaffEmailPanel.tsx`): driven by `MOCK_SENT_EMAILS` / `MOCK_INVITATIONS` constants — not a real send log, and no evidence the "send" action calls any actual email API.
- **"Coming soon" placeholders**: Communication Center (unified inbox), Marketing/Campaign tracking, Audience Insights analytics, and several My Festival quick-action buttons on `FestivalHeader.tsx`.
- **Ad/Certificate/Laurel creators + season Reports export**: generate a plain-text `"Mock ___ file"` string instead of a real image/PDF artifact.

## 🟡 Notifications & support — still a partial delivery channel

- Email (Resend) now covers more flows than before: ticket purchase confirmation, festival submission confirmation, ticket refund confirmation, and admin broadcast "Alerts" (now sends real email, confirm-before-send). Support ticket replies, download-request approvals, and review notifications are still **in-app-notification-only** — a user who isn't actively on the site never learns about those.
- No one is notified (email or otherwise) when a new support ticket is created — admins must poll the unread-count endpoint.

## 🟢 Admin panel — mostly solid

Every admin API route consistently enforces `requireAdmin()`. Festivals, support tickets, users, transactions, dashboard stats are all real Prisma-backed CRUD with no mock data. The only real gaps here are the refund-doesn't-refund issue (above, shared with payments) and the disconnected verification-request queue (above).

## Minor / lower severity

- Two separate, independently-maintained PDF invoice builders exist (`src/lib/server/ticket-invoice-pdf.ts` server-side, `src/lib/invoice-pdf.ts` client-side) — not broken, but can drift out of sync over time.
- Silent email failures: if the confirmation email/PDF fails to send after a ticket purchase, the booking still succeeds with no user-visible warning that they never got a receipt.
- No hard-delete endpoints anywhere under `/api/v1/admin/**` — likely intentional for audit trail, but worth confirming against any GDPR/data-erasure requirement.

---

### Bottom line

The platform is **not production-ready for handling real money** — there is no functioning payment gateway anywhere; every "purchase," "donation," and "submission fee" is a database write behind a fake loading spinner. The second major theme is **workflows that collect real user input on the front end (verification documents, judging forms, webhooks, email logs) but never persist it to the backend**, leaving admins with only blind toggles and no way to see what was actually submitted.
