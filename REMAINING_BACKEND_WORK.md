# Remaining Backend Work — Full Codebase Audit

_Generated 2026-07-31. This is a point-in-time audit, not a live status page — re-verify against the code before acting on it if much time has passed._

## Purpose

A scan of every dashboard (Organizer, Creator, Admin) and every public-facing page to find UI that **looks** finished but isn't backed by a real database/API — hardcoded arrays standing in for data, `localStorage` standing in for a server, or buttons/forms with no handler at all. Nothing was changed — this is documentation only.

## How to read this

Each component is tagged:
- **REAL** — fetches/writes through a genuine `/api/v1/...` route backed by Prisma.
- **PARTIAL** — some of the panel is real, some is still mock/localStorage/no-op.
- **MOCK** — the whole panel is hardcoded data and/or client-only state; nothing persists server-side.
- **STATIC-CONTENT-OK** — legitimately just marketing/informational copy; not a gap.

---

## 1. Admin Dashboard (`src/app/admin/**`)

**Status: fully real.** Every panel fetches from and writes to a genuine `/api/v1/admin/...` route backed by Prisma — no mock data or no-op buttons found anywhere in this section.

| Component | Status |
|---|---|
| AdminDashboardPanel | REAL |
| AdminUsersPanel | REAL |
| AdminFestivalsPanel | REAL |
| AdminTicketsPanel | REAL |
| AdminTransactionsPanel | REAL |
| AdminDesignServicesPanel | REAL |
| AdminMembershipsPanel | REAL |
| AdminWalletPanel | REAL |
| AdminSupportPanel | REAL |
| AdminAlertsPanel | REAL* |

\* **Alerts caveat**: real DB-backed in-app notifications (`prisma.notification`), but there's no email/SMS provider wired up — the panel itself discloses this. If real email/SMS alerts are wanted, `POST /api/v1/admin/alerts` needs a provider integration (Resend, already used elsewhere in this codebase for other emails, would be the natural fit) alongside the existing notification write.

---

## 2. Organizer Dashboard (`src/app/organizer-dashboard/components/**`)

### Fully Real
OrgDashboardPanel, OrgUpgradePanel/OrgUpgradeCheckoutPanel, OrgMyFestivalsPanel, OrgManageFestivalsPanel, OrgCreateTicketPanel/OrgManageTicketsPanel, OrgManageAttendeesPanel, OrgMyTicketsPanel, OrgBoxOfficePanel, OrgManageJudgesPanel, OrgSubmissionsPanel, OrgManageVotingPanel, OrgPublishResultsPanel, OrgReviewsPanel, OrgDownloadApprovalsPanel, OrgOnlineScreeningPanel, OrgWishlistPanel, OrgEditProfilePanel, OrgDiscountWaiverPanel, OrgSupportPanel, OrgDesignServicesPanel.

### Partially Real
| Component | Gap | What's needed |
|---|---|---|
| OrgPayoutsPanel | Wallet-debt figure is now real (`/api/v1/organizer/membership`); the payout history/amounts themselves still come from the hardcoded `TRANSACTIONS` array in `orgTransactionsShared.tsx` | Real `Transaction`/`Payout` model + `/api/v1/organizer/payouts` route |
| BuyStreamingPlanModal | Wallet debit is now real (`POST /api/v1/organizer/wallet/debit`); the plan record itself still persists to `localStorage` via `orgStreamingPlanShared.ts`, not a DB row | `StreamingPlanPurchase` Prisma model + `/api/v1/organizer/streaming-plan` route |
| OrgTicketSetupPanel | Ticket types are hardcoded (`TICKET_TYPES`); "send invitation" emails are fully faked (`MOCK_SENT_EMAILS`) | `Invitation`/`SentEmail` model + `/api/v1/organizer/ticket-invitations` route with real email dispatch |

### Fully Mock / No Backend
| Component | What's needed |
|---|---|
| OrgAccountsSetupPanel | `PayoutAccount`/`OrganizerBillingSettings` model + `/api/v1/organizer/payout-settings` |
| OrgAddTransactionPanel | `Transaction` model + `/api/v1/organizer/transactions` POST |
| OrgTransactionsPanel | Same `Transaction` model, GET (list/filter/export) |
| OrgApiWebhooksPanel | `Webhook` model + CRUD route + real event dispatch |
| OrgIntegrationPanel | `Integration` model + route with real OAuth/API-key storage |
| OrgReportsPanel | `/api/v1/organizer/reports` that aggregates real DB data server-side (currently generates a fake file client-side) |
| OrgMarketingPanel | `MarketingService`/`MarketingOrder` model + route (mirror the already-real OrgDesignServicesPanel pattern) |
| OrgSubmissionBrandingPanel | `SubmissionBrandingConfig` model + save route, if choices should persist |
| OrgFestivalEmailPanel | Email-send API + `SentEmail` log |
| OrgJudgesStaffEmailPanel | Real judges/staff recipient source + email-send/log API |
| OrgLaurelCreatorPanel | Real project list source; email-send route if "send to filmmakers" should work |
| OrgAdCreatorPanel | Real asset generation/save (currently a client-side text-file stand-in) |
| OrgCertificateCreatorPanel | Data source + save/download-to-server logic |
| OrgNotificationsPanel | `NotificationPreferences` model + route |

---

## 3. Creator Dashboard (`src/app/creator-dashboard/components/**`)

### Fully Real
CreateProjectPanel, SubmitToFestivalPanel, MyProjectsPanel, SubmissionsPanel, ResultsPanel, LaurelsPanel, ReviewsPanel, WishlistPanel, DownloadRequestsPanel, SupportPanel, AlertsPanel, TicketsPanel, DesignServicesPanel, UpgradePanel/UpgradeCheckoutPanel, GalleryMediaSection.

### Partially Real
| Component | Gap | What's needed |
|---|---|---|
| CreatorDashboardClient | Keeps a parallel `localStorage` "verified" flag alongside the real `isVerified` field | Drop the localStorage flag, read only from the real field |
| EditProfilePanel | Profile save is real; verification status is localStorage-only | Real verification request/approval endpoint |
| AccountSettingsPanel | Password/2FA/recovery-email are real; "Send Invite" (team member) and "Confirm Delete" (account) buttons have **no handler at all** | `/api/v1/creator/team-invites` route; real account-deletion route |
| DashboardPanel | Stat tiles are real; "Recommended Festivals," announcements ticker, promo carousel, partner strip are hardcoded | `/api/v1/festivals/recommended`, an announcements/news feed API, admin-configurable promo content |
| WithdrawPanel | Membership wallet-debt figure is now real (`/api/v1/creator/membership`); balance/history is still the mock `TRANSACTIONS` array, and "Request Withdrawal" only updates local state | `Payout`/`WithdrawalRequest` model + `/api/v1/creator/payouts` |

### Fully Mock / No Backend
| Component | What's needed |
|---|---|
| TransactionsPanel | `Transaction` model + `/api/v1/creator/transactions` |
| PayoutsPanel | `Payout` model + `/api/v1/creator/payouts` |
| ReportsPanel | Real export endpoint (currently a fake progress bar + static link) |
| ApiWebhooksPanel | `ApiKey`/`Webhook` models + routes, real key generation |
| IntegrationPanel | `Integration` model + route |
| NotificationsPanel | `NotificationPreference` model + route |
| PaymentSetupPanel | `PayoutMethod`/`PaymentLink` model + route + real provider OAuth |
| MarketingPanel | Mirror DesignServicesPanel's real request flow + `CampaignHistory` model |
| AdCreatorPanel | Real image generation/save (currently a named "Export Simulation Overlay") |

---

## 4. Public-Facing Pages

### Fully Real
`/festivals`, `/festivals/[slug]`, `/creators/[username]`, `/projects/[slug]`, `/cart`, Navbar, homepage `FestivalsShowcase` + `FestivalLogos`.

### Partially Real
| Page | Gap |
|---|---|
| `/projects` (listing) | Entire listing/filter/sponsored-grid UI runs on a hardcoded ~1,800-line array in `src/lib/data.ts`; the detail page (`/projects/[slug]`) is real Prisma but there's no public search/list API behind it |
| Homepage | Hero/FestivalsShowcase/FestivalLogos real; `Testimonials.tsx` and `Projects.tsx` ("Featured Events") are hardcoded; `Partners.tsx` shows fake placeholder brand logos |

### Fully Mock / Non-Functional
| Page | What's needed |
|---|---|
| `/buy-and-sell` | Entire marketplace (listings, filters, deals popup/coupons) runs on `src/lib/data.ts` mock data — needs a real listings/deals API |
| `/testimonials` | Hardcoded quotes and fabricated stats ("98% Creator Satisfaction", "12,000+ Active Events") — needs a real testimonials/reviews table + computed stats endpoint |

### Static Content (no backend needed)
`/how-it-works`, `/event-prospectus`, `/online-festival` — legitimate static explainer pages.

Two worth double-checking even though they're "static by design":
- `/creative-services` — "Start Your Design" and final CTA are dead `href="#"` links, not a lead-capture form. Confirm this is intentional (offline/manual service) rather than a forgotten form.
- `/marketing` (Grow With BOZ) — the "Live Dashboard" widget ticks numbers up via `setInterval(Math.random...)`, purely cosmetic. Could be mistaken for a real live-stats feed; consider labeling it as illustrative or wiring it to real aggregate platform stats.

---

## Summary: what a real backend build-out would need, roughly in priority order

1. **A real transactions/payouts ledger** — one `Transaction` model would unblock OrgTransactionsPanel, OrgAddTransactionPanel, OrgPayoutsPanel, OrgAccountsSetupPanel, TransactionsPanel, PayoutsPanel, WithdrawPanel, PaymentSetupPanel all at once, since they're all rendering variations of the same fake data today.
2. **Public projects/marketplace search** — `/projects` and `/buy-and-sell` need a real listing API; currently 100% of both pages come from a single hardcoded data file.
3. **Email-send infrastructure for organizer tools** — OrgFestivalEmailPanel, OrgJudgesStaffEmailPanel, OrgLaurelCreatorPanel's "send to filmmakers" all need a shared send+log capability; could be one reusable service.
4. **Everything else** (webhooks, integrations, notification preferences, reports, marketing services, ad/certificate creators, testimonials) are smaller, independent build-outs that can be tackled one at a time using the existing real panels (e.g. OrgDesignServicesPanel, AdminMembershipsPanel) as the pattern to copy.
