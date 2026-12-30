# Notification Settings — What's Remaining

Audit date: 2026-08-26. Covers `src/app/organizer-dashboard/components/OrgNotificationsPanel.tsx` and `src/app/creator-dashboard/components/NotificationsPanel.tsx`.

**Legend:** ✅ Done · 🔄 Partial · ⬜ Not Started

## Verdict

**Update 2026-08-30:** infrastructure built and the 11 toggles that had a real send-site are now preference-gated (see status tables below). Both panels now hydrate from and persist to `GET`/`PATCH /api/v1/notification-preferences`. Everything below marked ⬜ is still a dead toggle with no trigger behind it.

Original audit (2026-08-26) — both pages were **100% non-functional UI**:
- Toggling a switch only flipped local React state (`useState`) — no API call.
- "Save" only did `setSaved(true)` for 2.5s — no network request at all.
- No database model existed.
- The "Email Address for Notifications" field defaults to the login email, is editable, and now routes the gated e-mail sends (infra checklist item 5).
- `sendEmail()` (`src/lib/email.ts`) is still an always-send wrapper; per-category gating now lives at each send-site via `isNotificationCategoryEnabled`. The global admin switch (`isGatedCategoryAllowed`) is unchanged and independent.

## Infrastructure needed (blocks every item below)

- [x] ✅ `NotificationPreference` Prisma model — one row per `(userId, audience)`, `disabledCategories` JSON list (absent row = all on), `notifyEmail`, `digestFrequency`. Migration `20260830120000_add_notification_preferences`.
- [x] ✅ `GET`/`PATCH /api/v1/notification-preferences?audience=creator|organizer` — load on mount, upsert on save.
- [x] ✅ Both panels wired to the real load/save route (still local `useState`, now hydrated + persisted).
- [x] ✅ Shared helper `src/lib/notification-preferences.ts` (`isNotificationCategoryEnabled` / `…ForEmail`); `createNotification` takes an optional `category` and self-suppresses.
- [x] ✅ "Notification email" field: defaults to the account login email, editable per dashboard. Stored only when it differs from the login email (so an account-email change keeps flowing through). The gated e-mail send sites (`laurels`, `invitations`, `tickets`) now route to `getNotificationEmail()` / `resolveNotificationEmail()`. Other, non-gated e-mails still go to the login/checkout address.

## Organizer page — 20 toggles, 4 have a real event behind them

| Setting | Real send-site today | Status |
|---|---|---|
| New Project Submissions | `submissions/route.ts` (in-app) | ✅ Gated (`new_submissions`) |
| Download Request | `download-requests/[id]/route.ts` (in-app + email on approval) | ✅ Gated (`download_request`) |
| Judge Evaluation Completed | none — judge-score route has no notification call | ⬜ No trigger exists |
| Ticket Sales & Orders | `tickets/purchase/route.ts` (in-app) | ✅ Gated (`ticket_sales`) |
| Payout Confirmations | none — no `Payout` model, no disbursement event exists at all | ⬜ No trigger exists |
| Submission Status Changes | none — that route only notifies the *creator*, never the organizer | ⬜ No trigger exists |
| Deadline Reminders | none — `ticket-email-reminders.ts` is an unrelated buyer event-date reminder | ⬜ No trigger exists |
| Results Published | none — `organizer/results/route.ts` notifies only `creatorId` | ⬜ No trigger exists |
| Discount & Waiver Activity | `tickets/purchase/route.ts` + `submissions/route.ts` → `notifyDiscountCodeRedeemed` (fires on redemption) | ✅ Gated (`discount_codes`, in-app + email) |
| Account & Security Alerts | `auth.ts` session hook — new-login alert email | ✅ Gated (`system_alerts`) — login only; password-change alert still TODO |
| Organizer News & Tips | `admin/alerts` exists but is a manual admin broadcast, not preference-gated | ⬜ No trigger exists |
| Webhooks (failure alerts) | none — webhook config exists, no failure-email logic | ⬜ No trigger exists |
| Integration Update | none | ⬜ No trigger exists |
| Withdrawn Notification | none — withdraw route has no notification call | ⬜ No trigger exists |
| Featured Projects | none | ⬜ No trigger exists |
| "Now Submitting" digest | none — no digest/cron job exists anywhere | ⬜ No trigger exists |
| Testimonials Update | `reviews/route.ts` → `sendTestimonialSubmittedNotification` | ✅ Gated (`testimonials_update`, in-app + email) |
| News Update | `admin/blog-posts/route.ts` + `[id]/route.ts` → `notifyNewsPublished` (fires on first publish) | ✅ Gated (`news_update`, in-app + email, bulk) |
| Marketing Plans Update | none — no expiry-reminder job | ⬜ No trigger exists |
| System Message Update | same manual admin-broadcast mechanism as News & Tips | ⬜ No trigger exists |

## Creator page — 22 toggles, 7 have a real event behind them

| Setting | Real send-site today | Status |
|---|---|---|
| Submission Status Updates | `organizer/submissions/[id]/route.ts` (in-app) | ✅ Gated (`submission_status`) |
| Laurels & Awards | `organizer/laurels/route.ts` (in-app + email) | ✅ Gated (`laurels`, in-app + email) |
| Results & Certificates | `organizer/results/route.ts` (in-app) | ✅ Gated (`results`) |
| Ticket Purchases | `booking-confirmation.ts` (email) | ✅ Gated (`tickets`) — matched by buyer e-mail; guests always get the receipt |
| Invitation to Submit | `invitation-emails.ts` → `sendInvitationToSubmit` | ✅ Gated (`invitations`, in-app + email) |
| Project Updates | none | ⬜ No trigger exists |
| Marketing & Promotions | manual admin broadcast only | ⬜ No trigger exists |
| Account Activity | `auth.ts` session hook — new-login alert email | ✅ Gated (`account`) — login only; password-change alert still TODO |
| Featured Festivals | none | ⬜ No trigger exists |
| Judging Status Updates | none — same judge-score route, no notification | ⬜ No trigger exists |
| Wishlist & Recommendations | none | ⬜ No trigger exists |
| Marketing Invitations | none found | ⬜ No trigger exists |
| Festival Reviews | none | ⬜ No trigger exists |
| "This Week in Festivals" digest | none — no digest job exists | ⬜ No trigger exists |
| Cart Reminders | `cart-reminders.ts` → `runCartAbandonmentSweep` (hourly, SubmissionCartItem mirror of the localStorage cart) | ✅ Gated (`cart_abandonment`, in-app + email) |
| New Features & Launches | none | ⬜ No trigger exists |
| Review Replies | none | ⬜ No trigger exists |
| News Updates | `admin/blog-posts/route.ts` + `[id]/route.ts` → `notifyNewsPublished` (fires on first publish) | ✅ Gated (`news`, in-app + email, bulk) |
| Marketing Plans Update | none | ⬜ No trigger exists |
| Download Requests | `organizer/submissions/[id]/download-request` + withdraw (in-app) | ✅ Gated (`download_requests`) |
| System Messages | manual admin broadcast only | ⬜ No trigger exists |
| Webhooks Update | none | ⬜ No trigger exists |
| Integration Update | none | ⬜ No trigger exists |

## Suggested order of attack

1. ~~Build the infrastructure checklist~~ — done (2026-08-30).
2. ~~Gate the 7 toggles that already have a real send-site~~ — done (2026-08-30).
3. Decide, per remaining dead toggle: build the real trigger, or remove the toggle. Candidates worth building first if wanted: Payout Confirmations, Deadline Reminders, Results Published (to organizer), Account & Security Alerts, Withdrawn Notification.
4. Everything else (digests, webhook-failure alerts, cart reminders, plan-expiry reminders) are independent build-outs — tackle one at a time.
5. ~~Decide the fate of the "notification email" field~~ — done (2026-08-30): defaults to login email, editable, routed through for the gated sends.
