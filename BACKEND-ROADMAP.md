# BoxOfficeZone Backend Roadmap

Snapshot as of 2026-07-16 (branch `backend`). This tracks what's real vs. mock across both dashboards and proposes the next increments, following the same phase-by-phase pattern used throughout this build (schema → mapper → API → frontend wiring → seed → live verification).

## Status Summary

| Dashboard | Real | Mock | Total |
|---|---|---|---|
| Creator | 13 | 10 | 23 |
| Organizer | 10 | 15 | 25 |

## Completed Phases (1–14)

1. Organizer core ops — Festivals, Submissions, Judges, Publish Results
2. Tickets & Discounts (organizer side) — TicketType/TicketOrder/DiscountCode models
3. Creator submission flow — Submit to Festival, My Submissions
4. Public festival pages — `/festivals`, `/festivals/[slug]`, homepage carousels
5. Full project creation wizard — CreateProjectPanel, MyProjectsPanel
6. Buyer ticket checkout — real `/festivals/checkout` flow, guest orders
7. Creator + organizer profile editing — EditProfilePanel, OrgEditProfilePanel, public `/creators/[username]`
8. Real notifications system — AlertsPanel, Navbar bell, sidebar badges
9. Results + Laurels panels (creator)
10. Wishlist — favorites + custom lists, wired to public `/festivals` browse page too
11. Reviews — creator write flow + organizer reply/hide flow
12. Download Requests — organizer request button + creator approve/deny/revoke
13. Real "My Tickets" (creator attendee view) — reads real `TicketOrder` via guest-checkout email match
14. Real Dashboard stats + 4 detail tabs (creator) — zero new schema, pure aggregation of existing endpoints
15. Organizer Wishlist — `OrganizerFavorite`/`OrgCustomList`/`OrgCustomListProject` models, mirroring Phase 10's creator wishlist shape but for `Project`s instead of `Festival`s. Also added a public `GET /api/v1/projects` listing endpoint (didn't exist before) and wired real `isFavorite`/`onFavToggle` props into `ProjectCard` (it only had local `initialFav` state before, same gap `FestivalCard` had pre-Phase-10). Widened the mock `Project.id` type to `number | string` so DB-backed cuid ids can flow through the same card/type as the mock catalogue, matching how `Festival.id` was already typed.

## What's Real Today

**Creator (13/23):** CreateProjectPanel, MyProjectsPanel, SubmissionsPanel, SubmitToFestivalPanel, EditProfilePanel, AlertsPanel, ResultsPanel, LaurelsPanel, WishlistPanel, ReviewsPanel, DownloadRequestsPanel, TicketsPanel, DashboardPanel *(stats grid + 4 tabs only — see below)*

**Organizer (10/25):** OrgManageFestivalsPanel, OrgSubmissionsPanel, OrgManageJudgesPanel, OrgPublishResultsPanel, OrgMyTicketsPanel, OrgCreateTicketPanel *(OrgManageTicketsPanel is just a wrapper around this — same panel)*, OrgDiscountWaiverPanel, OrgEditProfilePanel, OrgReviewsPanel, OrgWishlistPanel

## Remaining Work, by Effort Tier

### Decorative by design — leave as-is, no backend planned
No email/SMS infra exists in this app, so preference-toggle pages stay local-state-only (same precedent since Phase 1):
- `NotificationsPanel.tsx` (creator), `OrgNotificationsPanel.tsx` (organizer) — email preference toggles
- `OrgDesignServicesPanel.tsx`, `OrgUpgradePanel.tsx` / `UpgradePanel.tsx` — service catalogs / subscription selectors, no real payment or conversion backend
- `OrgIntegrationPanel.tsx` — third-party analytics (GA4/Meta Pixel) connect/disconnect, nothing to persist without a real integration
- `OrgSubmissionBrandingPanel.tsx` — embed-code generator + brand-kit downloads, static asset catalog
- `AdCreatorPanel.tsx` / `OrgAdCreatorPanel.tsx` — canvas-based poster/ad designer, client-side only
- `ReportsPanel.tsx` / `OrgReportsPanel.tsx` — CSV/PDF export tools, no export target format exists to build against yet

### Small — quick wins, mostly reuse of data that's already real
- **`DashboardPanel.tsx` remaining sections** (creator): partner festival logo grid (swap stale numeric-id `festivalData` lookup for real `isOnHome` festivals — same fix Wishlist got in Phase 10), "My Tickets Overview" widget (reuse `/api/v1/tickets/me` from Phase 13). Both trivial reuses, deferred by user's Phase 14 scope choice.
- **`OrgDashboardPanel.tsx`** (organizer) — mirror of Phase 14: likely has its own stats grid derivable from real `Submission`/`TicketOrder`/`Judge` counts. Not yet audited in as much depth as the creator one — expect similar "bigger than it looks" risk, budget a scoping pass before committing to "small."
- **`OrgCertificateCreatorPanel.tsx`** — certificate designer with trigger rules; could tie its "who gets one" logic to real `Submission.hasCertificate`, but the certificate *image* itself stays a design mockup (no image-generation infra).

### Medium — genuinely new features, need new schema + CRUD
- **Payments/Payouts**: `AccountsSetupPanel.tsx` (creator) + `OrgAccountsSetupPanel.tsx` (organizer) — transaction ledgers, payout preferences. No `Payment`/`Payout` model exists; this is the biggest structural gap on both sides and would need its own scoping conversation (real payment gateway is explicitly out of scope per every prior phase — likely means "recorded ledger only," similar to how ticket fees are handled).
- **API Keys / Webhooks**: `ApiWebhooksPanel.tsx` (creator) + `OrgApiWebhooksPanel.tsx` (organizer) — needs `ApiKey`/`Webhook` models + real key generation/rotation, and an actual webhook-delivery mechanism (or an honest "no delivery infra" scope-down, matching the email-preference precedent).
- **Marketing campaigns**: `MarketingPanel.tsx` (creator) + `OrgMarketingPanel.tsx` (organizer) — service catalog + purchase/campaign history; would need a `Campaign`/`Order` model, likely paired with the Payments work above since these are "purchased" services.
- **Support tickets**: `SupportPanel.tsx` (creator) + `OrgSupportPanel.tsx` (organizer) — a real `SupportTicket` model + thread/reply CRUD would follow the exact same shape as Phase 11's Reviews (creator writes, someone replies) — genuinely tractable, no blockers.
- **Account Settings**: `AccountSettingsPanel.tsx` (creator) — password change, team invites, account delete. Password change could hook into better-auth's existing credential flow; team invites are bigger, no team/org model exists.
- **Festival email templates**: `OrgFestivalEmailPanel.tsx`, `OrgTicketSetupPanel.tsx` (email templates + custom sender + attendee invites) — blocked on the same "no email-sending infra" wall as Notifications; templates could be *stored* for real, but "sending" stays fake unless email infra is added.
- **Laurel Creator**: `OrgLaurelCreatorPanel.tsx` — badge designer + email distribution; the "which submissions qualify" list could pull from real `Submission.selectionStatus` (same query Phase 8's results-publish flow already uses), but distribution-by-email hits the same email-infra wall.

## Suggested Next Phases

1. **Phase 16 — Organizer Dashboard stats** (mirror of Phase 14). Needs its own research pass first — audit flagged it "small" but Phase 14 showed that label can hide real complexity; scope it the same way (read the whole file, split stats-grid-derivable-from-real-data vs. decorative-marketing-content before committing).
2. **Phase 17 — Support tickets** (creator + organizer). Cleanest remaining "medium" item — same write/reply shape as Reviews (Phase 11), no infra blockers, no ambiguous scope decisions needed.
3. **Phase 18 — Payments/Payouts ledger**. Biggest gap on both dashboards; needs an explicit scoping conversation up front (what counts as "real" without an actual payment gateway — likely a recorded ledger of amounts already known from `Submission.totalPaid` / `TicketOrder.total`, not a new money-movement feature).
4. **Remaining quick wins** — creator Dashboard's partner-logo grid + tickets-overview widget (trivial, just deferred), Certificate Creator's real-data trigger rules.

## Open Questions for the Next Session

- Should the **Submission Geography world map** (creator Dashboard) and **Personalized Recommendations** (fake match%) get their own phases, or stay decorative long-term? Both were explicitly deferred in Phase 14 pending a scope decision.
- Is **email/SMS delivery** ever in scope for this app? Several medium-effort items (Festival Email templates, Ticket Setup invites, Laurel Creator distribution, both Notifications panels) are blocked purely on this — a single decision here would unblock or permanently retire ~5 panels at once.
- What should "real" mean for **Payments/Payouts** without an actual payment gateway? Worth deciding before Phase 17 rather than mid-implementation.
