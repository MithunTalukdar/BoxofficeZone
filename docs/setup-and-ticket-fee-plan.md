# Organizer "Setup" + Membership-Based Ticket Fee — Work Plan

Status: **Phase 1 (ticket fee), Phase 3 (admin Finance), Phase 5 (submission fee), Phase 6
(payment processing + real Finance Report card) implemented.** Phase 2 (Setup rename/payout)
and Phase 4 (creator finance) pending.
Last updated: 2026-08-31

## Phase 6 — DONE (payment processing + real "Finance Report" dashboard card)

Migration `20260831140000_add_payment_processing`.

- **Payment-processing fee**: `PlatformSetting.paymentProcessingEnabled` (true),
  `paymentProcessingPct` (3), `paymentProcessingFlat` (0.30). A pass-through processor cost on
  every paid transaction (ticket order + submission), **on top of** the BoxOfficeZone fee,
  borne by the organizer. Charged as **pct% of the amount + a flat $/transaction** (not
  pct+flat as a single rate). Not stored per record — derived from transaction amount + count
  at read time (`src/lib/server/payment-processing.ts`: `getPaymentProcessingConfig`,
  `setPaymentProcessingConfig`, `computeProcessingFee` — returns 0 when disabled).
- **Admin**: new **"Payment Processing"** item under the Finance nav group
  (`AdminPaymentProcessingPanel`, `GET/PUT /api/v1/admin/finance/payment-processing`, channel
  `payment-processing`, action `admin.finance_payment_processing_update`). A master **on/off
  toggle** (default ON; OFF = free, inputs disabled) plus the % and flat inputs.
- **Organizer dashboard** (`OrgDashboardPanel`): the "Submissions Report" mini card is now
  **"Finance Report"** and fully real — driven by `useOrganizerTransactions` + the processing
  config, scoped to a rolling six-month window (the date filter now computes real
  `{from,to}` ranges). Rows: Total Revenue, **"BoxOfficeZone"** (label only, + amount — no
  fixed %), **Payment Processing** (real, tooltip shows the live rate + txn count), Net Payout
  = revenue − BOZ − processing. "View" navigates to Reports.
- The **Revenue Overview** curve below it is now real too — six monthly buckets of submission
  revenue / ticket revenue / net payout for the selected window, dynamic Y-axis. All the
  hardcoded `REVENUE_*` mock arrays were deleted.
- `/api/v1/organizer/pricing` now also returns `paymentProcessing: { pct, flat }`.
- **Backfill** `20260831150000_backfill_platform_fees`: retro-set `platformFeePct` /
  `platformFeeAmount` / `organizerNet` on every pre-existing paid `ticket_order` and
  `submission` (they were left at 0 by the earlier schema migrations, which made the
  organizer's "BoxOfficeZone" line show ~$0 next to a live-computed payment-processing line).
  Uses per-organizer override → festival tier default → hardcoded fallback. Idempotent
  (guards `total/totalPaid > 0 AND platformFeeAmount = 0`), no-op on fresh installs. After
  it: seed ticket gross ≈ $1.46M → BoxOfficeZone ≈ $102k (~7%); 0 paid rows left at 0 fee.

## Phase 5 — DONE (submission fee — BoxOfficeZone cut of paid submissions)

Migration `20260831130000_add_submission_fee`. Mirrors the ticket fee, with two differences:
the fee is **always borne by the organizer** (no absorb toggle, no creator surcharge), and
"Standard can't charge submission fees" was **already enforced** (mine route forces category
fees empty for free-plan hosts; UI already locks the inputs) — no new gating needed.

- **Schema**: `PlatformSetting.submissionFeeProPct` (12) / `submissionFeePremiumPct` (10);
  `User.organizerSubmissionFeePct` (nullable override); `Submission.platformFeePct` /
  `platformFeeAmount` / `organizerNet`.
- **`src/lib/server/submission-fee.ts`**: `SUBMISSION_FEE_DEFAULTS {free:0,pro:12,premium:10}`,
  `resolveSubmissionFeePct`, `getFestivalSubmissionFeePct`, `setSubmissionFeeDefaults`.
- **`api/v1/submissions/route.ts`**: computes + persists the fee on the created submission;
  **also now settles organizer wallet debt from the submission net** via
  `settleOrganizerDebtFromRevenue` (this path never did before — `organizer-wallet.ts`'s own
  doc says it should).
- **Organizer money views**: `organizer/transactions` submission rows carry `platformFee` /
  `platformFeePct` / `netAmount` + a "BoxOfficeZone N%" line; `getPayoutSummary` uses the real
  submission fee; `festivals/overview` financials use real submission fees (the flat 5%
  estimate for the submission portion is gone).
- **Admin**: new **"Submission Fees"** nav item under the Finance group. The ticket + submission
  admin panels were refactored into a shared `AdminFeeSettingsPanel` (generic) with thin
  `AdminTicketFeesPanel` / `AdminSubmissionFeesPanel` wrappers. Routes:
  `GET/PUT /api/v1/admin/finance/submission-fee` and `…/organizer-submission-overrides`.
  Channel `submission-fees` (group "Finance"). Activity action
  `admin.finance_submission_fee_update` (+ shared `admin.finance_organizer_fee_override`).
- **Setup → Pricing Settings** now shows two card grids (Ticket Fee + Submission Fee) via the
  extended `GET /api/v1/organizer/pricing`.
- **`planFeatureDefaults.ts`**: "Submission Commission" → "Submission Fee (BoxOfficeZone)",
  "Ticket Commission" → "Ticket Fee (BoxOfficeZone)".

**Behavior changes to be aware of:**
1. Submissions now settle organizer Pay-Later wallet debt (net of fee) — they didn't before.
2. Historical paid submissions carry `platformFeeAmount = 0` (backfilled), so the organizer's
   payout "BoxOfficeZone fee" line and available-balance math no longer apply the old flat 5%
   placeholder to them — net payout for past submissions goes up slightly. Going forward the
   real 12% / 10% applies.

## Phase 3 — DONE (admin Finance section)

- New admin nav group **"Finance"** → item **"Ticket Fees"** (`id: "ticket-fees"`) in
  `navConfig.tsx`, `channels.ts` (group "Finance"), `types.ts`, `AdminDashboardClient.tsx` case,
  `src/app/admin/components/AdminTicketFeesPanel.tsx`. Channel-permission gated
  (`requireChannelPermission("ticket-fees", …)`); its own group in the admin-roles grid.
  API stays under the `/api/v1/admin/finance/…` namespace so the coming **Submission Fees**
  item can add sibling routes there.
- **Ticket Fee by Plan**: edit Pro % / Premium % → `PlatformSetting.ticketFeeProPct/PremiumPct`
  via `GET/PUT /api/v1/admin/finance/ticket-fee`. Standard shown as "Free" (not editable).
- **Per-Organizer Ticket Fee**: search organizer accounts, set/clear a custom %
  (`User.organizerTicketFeePct`) via `GET/PUT /api/v1/admin/finance/organizer-overrides`
  (`?q=` search; no-arg GET lists the accounts that currently have an override). Shows tier
  default + effective rate per row. Standard-tier organizers are blocked from an override
  (can't sell paid tickets).
- `setTicketFeeDefaults` added to `src/lib/server/ticket-fee.ts`.
- Activity-log actions `admin.finance_ticket_fee_update` / `admin.finance_organizer_fee_override`
  added to `src/lib/activity-log.ts`.

The Phase 1 "deferred — needs admin Finance panel" items are now covered.

## Phase 1 — DONE (organizer ticket-selling side)

Migration `20260831120000_add_ticket_fee` applied. What was built:

- **Schema**: `PlatformSetting.ticketFeeProPct` (7) / `ticketFeePremiumPct` (5);
  `User.organizerTicketFeePct` (nullable per-organizer override); `TicketOrder.platformFeePct` /
  `platformFeeAmount` / `organizerNet` / `feePassedToBuyer`.
- **`src/lib/server/ticket-fee.ts`** (new): `TICKET_FEE_DEFAULTS`, `normalizePlanTier`,
  `resolveTicketFeePct`, `getFestivalTicketFeePct`. Tier source = `Festival.membership`.
- **`ticket-pricing.ts`**: computes a per-line `TicketFeeLine[]` breakdown + `platformFee`
  (buyer-paid portion, i.e. non-absorbed lines) + `feePct`; `convertGrandTotal` scales them.
- **Checkout**: `ticket-mapper.ts` (`TicketOption.absorbFees` + `feePct`), public
  `festivals/[slug]/tickets` route passes `feePct`, `CheckoutClient.TicketTier` + `StepTickets`
  carry it, `StepPayment` / `StepReceipt` show a "BoxOfficeZone N%" line when passed on.
- **`tickets/purchase/route.ts`**: persists the 4 fee fields per order; settles organizer wallet
  debt from **net** (sum of `organizerNet`), not gross.
- **Box office** `organizer/tickets/attendees` POST: same fee snapshot on manual/door sales.
- **Manage Tickets** (`OrgCreateTicketPanel` + `tickets/types` route): Standard tier → "Paid"
  option locked with upgrade nudge, server returns 403 `PAID_TICKETS_REQUIRE_UPGRADE`; absorb
  toggle relabelled "Absorb the BoxOfficeZone fee" with the live % in the helper text.
- **Organizer money views**: `organizer/transactions` ticket rows carry `platformFee` /
  `platformFeePct` / `netAmount` + a "BoxOfficeZone N%" line item; `OrgTransactionsPanel` shows
  "BoxOfficeZone N% −$x · net $y" under the amount; `getPayoutSummary` / `buildPayouts` /
  `OrgFinanceOverviewPanel` use the **real** ticket fee (flat 5% estimate still used for
  submissions until Phase 3); `festivals/overview` financials use real ticket fees.
- **Setup → Pricing Settings tab** (`OrgAccountsSetupPanel`): 3 read-only tier cards
  (Standard Free / Pro 7% / Premium 5%), current plan highlighted, via new
  `GET /api/v1/organizer/pricing`. (Rename of the *tab/section* wording done here; the wider
  Setup rename — parts a/b/d — is still Phase 2.)
- No user-facing string uses the word "commission" (renamed existing organizer labels too).

**Deferred out of Phase 1** (needs the admin Finance panel — Phase 3): admin UI to edit the
Pro/Premium tier rates and to set `User.organizerTicketFeePct` per organizer. Until then the
defaults (7 / 5) are what's live and there's no override UI. Also: refunds don't yet reverse the
recorded fee; submission-fee side still a flat estimate.

---
## Original plan (below) — Phases 2–4 still apply

---

## Global rules for this whole body of work

- **Never use the word "commission" in any user-facing text.** Say **"BoxOfficeZone"** followed by the
  percentage / fee, e.g. "BoxOfficeZone 7%", "BoxOfficeZone fee". Internal code identifiers
  (`commissionRate`, etc.) are fine.
- Do the work **one area at a time**: festival **organizer** side first (ticket selling), then admin
  Finance area, then creator finance. Do NOT build creator + organizer together.
- This is a customized Next.js (v16) — read `node_modules/next/dist/docs/` before writing Next-specific code.
- Prisma 7. Migrations live in `prisma/migrations/<timestamp>_<name>/migration.sql` (hand-written SQL,
  see `20260830130000_add_festival_year_limits` for format).

---

## The full client brief (festival organizer dashboard)

### Setup section (was "Payment Setup")
a. **Rename "Payment Setup" → "Setup"** — nav item `src/app/organizer-dashboard/components/navConfig.tsx:315`
   and heading `src/app/organizer-dashboard/components/OrgAccountsSetupPanel.tsx:20`.

b. **Payout Preferences tab** — keep the current design, change ONLY the "Payout Frequency" dropdown
   (`OrgAccountsSetupPanel.tsx:49-53`) to these 3 options:
   1. Monthly Payouts — "Within 7 days every month"
   2. On-Demand Payouts — "Once a month, at any time"
   3. Festival End Balance Payouts — "One-time, after submission closes"
   And replace the "Payout Policy" text block (`OrgAccountsSetupPanel.tsx:120-123`) with:
   > "All payouts are requested to be processed within 7 working days of each month. Payouts will be
   > processed with a minimum balance of $100."

c. **"Commission Settings" → "Pricing Settings"** — tab label already says "Pricing Settings"
   (`OrgAccountsSetupPanel.tsx:29`) but the inner `<h2>` still says "Commission Tier Structures"
   (`OrgAccountsSetupPanel.tsx:163`). Rename it, and replace the 2-card structure with **3 membership
   tiers: Standard, Pro, Premium**, each showing its ticket fee (0% / 7% / 5%).

d. **Remove "Payout Options" card** from the Payouts section
   (`src/app/organizer-dashboard/components/OrgPayoutsPanel.tsx:190-208`) — the payout-mode choice now
   lives in Setup → Payout Preferences.

### Ticket fee (the part we start with)
- Ticket fee is driven by the organizer's membership tier:
  - **Standard (no membership): cannot create paid tickets at all** — Free tickets only.
  - **Pro: BoxOfficeZone 7%**
  - **Premium: BoxOfficeZone 5%**
- The existing per-ticket **"Absorb BoxOfficeZone fees"** toggle must become functional:
  - **Absorb** → buyer pays face value; organizer's payout = price − BoxOfficeZone %.
  - **Pass on** → buyer pays price + BoxOfficeZone %; organizer keeps full face value.
- **Admin overrides** (built in the admin Finance phase, not now):
  - Global default per tier (edit the 7% / 5%).
  - Per **individual organizer** (custom % on one organizer's account). **No per-festival override.**
- New **admin "Finance" nav section** — will hold ticket + submission fee settings, plus (TBD with
  client) creator finance and organizer finance. Client has NOT yet said exactly what else goes there.

---

## Current state of the code (as found)

| Piece | State |
|---|---|
| Paid ticket checkout | **No BoxOfficeZone fee applied at all today.** Only optional 5% "Ticket Protection" add-on. |
| `TicketType.absorbFees` (`prisma/schema.prisma:2227`) | Saved from Manage Tickets UI, but **no code reads it**. |
| Organizer tier | `User.organizerMembership` ("free"/"pro"/"premium"); denormalized onto `Festival.membership` (admin can also grant per-festival). Use `Festival.membership` as the tier source (consistent with submission fees). |
| `src/lib/planFeatureDefaults.ts:24` | Already documents intent: Ticket fee — Standard "Free", Pro "7%", Premium "5%". Just a display table; not enforced. Also line 19: Submission fee — Standard Free, Pro 12%, Premium 10%. |
| `Festival.commissionRate` (`schema.prisma:1372`) + `src/lib/admin-shared.ts` | Nullable per-festival %, default 10, used ONLY in admin analytics for submission commission. Not tickets. |
| Admin "Pricing" panel (`src/app/admin/components/AdminPricingPanel.tsx`) | Membership prices, streaming plan prices, festival-creation limits. No fee settings. |
| Checkout money chokepoint | `src/lib/server/ticket-pricing.ts` — `computeTicketGrandTotal` / `computeCheckoutTotals`. Used by purchase route AND both gateway create-order routes. Single place to add the fee server-side. |
| Client checkout math (must mirror) | `src/app/festivals/checkout/components/StepPayment.tsx:143-147` and `StepReceipt.tsx:409-413`. |
| Purchase + payout | `src/app/api/v1/tickets/purchase/route.ts` — creates `TicketOrder` rows, calls `settleOrganizerDebtFromRevenue(tx, festival.organizerId, bookingTotal*usdRate)` (`src/lib/server/organizer-wallet.ts`). Uses **gross** today. |
| Organizer ledger | `src/app/api/v1/organizer/transactions/route.ts` — `ticketTxns` from `TicketOrder.total` (gross). |
| Organizer overview financials | `src/app/api/v1/organizer/festivals/overview/route.ts:298` — flat `totalRealRevenue * 0.05` platform-fee estimate. |
| Public ticket data → checkout | `src/app/api/v1/festivals/[slug]/tickets/route.ts` + `src/lib/ticket-mapper.ts` (`mapTicketTypesToConfig`, `TicketOption` type). `absorbFees` is NOT currently carried to the client. |
| Manage Tickets UI | `src/app/organizer-dashboard/components/OrgCreateTicketPanel.tsx` — `TICKET_TYPES` (line 32) only has paid/free; absorb toggle at line 823-829 ("Absorb Boxofficezone fees"). Save/load API: `src/app/api/v1/organizer/tickets/types/route.ts` (`absorbFees` schema line 52). |

---

## Phase 1 — Organizer ticket-selling side (DO THIS FIRST)

### 1. Schema + migration
- `PlatformSetting`: add `ticketFeeProPct Decimal @default(7) @db.Decimal(5,2)`,
  `ticketFeePremiumPct Decimal @default(5) @db.Decimal(5,2)`. (Standard is always 0, not stored.)
- `User`: add `organizerTicketFeePct Decimal? @db.Decimal(5,2)` (null = use tier default).
- `TicketOrder`: add `platformFeePct Decimal @default(0) @db.Decimal(5,2)`,
  `platformFeeAmount Decimal @default(0) @db.Decimal(10,2)`,
  `organizerNet Decimal @default(0) @db.Decimal(10,2)`.
- Write `prisma/migrations/<ts>_add_ticket_fee/migration.sql` by hand; run `npx prisma generate`.

### 2. `src/lib/server/ticket-fee.ts` (new)
- `export const TICKET_FEE_DEFAULTS = { free: 0, pro: 7, premium: 5 }` (Standard = free).
- `resolveTicketFeePct({ festivalMembership, organizerOverride, settings }): number`
  - if `organizerOverride != null` → that.
  - else `free` → 0, `pro` → `settings.ticketFeeProPct`, `premium` → `settings.ticketFeePremiumPct`.
- Helper to load: fetch `PlatformSetting` singleton + festival's `membership` + organizer's
  `organizerTicketFeePct`.

### 3. `src/lib/server/ticket-pricing.ts`
- In `computeTicketGrandTotal`, when building each line, also read `ticketType.absorbFees` and the
  resolved `feePct` for the festival.
- New `platformFee` accumulator: for each line where `absorbFees === false`, add
  `round(linePrice * feePct / 100)`. (linePrice = `Number(ticketType.price) * t.quantity` minus its
  share of discount — keep it simple: apply fee on post-discount line value, match however discount is
  currently apportioned.)
- `grandTotal = basePrice - discount + platformFee + (protection ? protectionFee : 0)`.
- Return `platformFee` and `feePct` alongside existing fields. Thread through `convertGrandTotal`
  (multiply by rate) and `computeCheckoutTotals`.

### 4. Checkout UI + public data
- `src/app/api/v1/festivals/[slug]/tickets/route.ts` + `src/lib/ticket-mapper.ts`: add `absorbFees:
  boolean` and `feePct: number` to `RawTicketType` / `TicketOption`.
- `CheckoutClient` `SelectedTicket`: carry `absorbFees` + `feePct`.
- `StepPayment.tsx` + `StepReceipt.tsx`: replicate the server math. When cart has any passed-on ticket,
  render a line: `BoxOfficeZone {feePct}%  +{symbol}{fee}`. Absorbed tickets add nothing to buyer total.
- Keep it consistent so a PayPal/Razorpay order amount == shown total (server is source of truth).

### 5. `src/app/api/v1/tickets/purchase/route.ts`
- After `computeCheckoutTotals`, compute per-line fee + net (or return per-line breakdown from
  ticket-pricing helper — cleaner).
- Persist `platformFeePct`, `platformFeeAmount`, `organizerNet` on each `ticketOrder.create`.
- `bookingTotal` fed to `settleOrganizerDebtFromRevenue` → use **sum of `organizerNet`**, not gross.
  - Net = absorb ? (line − fee) : line. (Pass-on: buyer paid line+fee, organizer gets line.)

### 6. Manage Tickets — `OrgCreateTicketPanel.tsx` + `organizer/tickets/types/route.ts`
- Need the festival's tier in the panel. `GET /api/v1/organizer/tickets/types` (or `festivals/mine`)
  should return `membership` + effective `ticketFeePct`.
- If tier is Standard/free: render the "Paid" option in `TICKET_TYPES` as a **locked card** — greyed,
  lock icon, "Upgrade to Pro to sell paid tickets" (link to upgrade). Force `type` to "free".
- Server `PUT`: reject any ticket with `type === "paid"` when the festival's tier is free →
  400 with a clear message.
- Absorb toggle (line 823-829): relabel helper text using the live pct:
  - on:  "BoxOfficeZone {pct}% — you cover it, buyer pays face value"
  - off: "BoxOfficeZone {pct}% — passed to the buyer at checkout"
  - Also rename the toggle title from "Absorb Boxofficezone fees" → "Absorb BoxOfficeZone fee".

### 7. Organizer money views
- `organizer/transactions/route.ts` `ticketTxns`: keep `amount` as gross, but add line items —
  `{ label: "BoxOfficeZone {pct}%", amount: -fee }` and show net. (Check `orgTransactionsShared.tsx`
  consumer + payout math `buildPayouts` / `getPayoutSummary` — they may need net.)
- `organizer/festivals/overview/route.ts:298`: replace `totalRealRevenue * 0.05` for the ticket
  portion with the real sum of `TicketOrder.platformFeeAmount`. (Submission portion unchanged for now.)

### 8. Setup panel "Pricing Settings" tab (part c above)
- `OrgAccountsSetupPanel.tsx:161-188`: 3 read-only tier cards (Standard 0% / Pro 7% / Premium 5%),
  highlight the organizer's current tier. Pull rates from the same settings source.

---

## Phase 2 — Setup section cleanup (parts a, b, d) — after Phase 1
Small, mostly copy/label changes. See client brief above. `OrgAccountsSetupPanel.tsx`,
`navConfig.tsx`, `OrgPayoutsPanel.tsx`. Payout-frequency selection may need a real persisted field on
`OrganizerProfile` (check if the current dropdown persists anywhere — likely it does not yet).

## Phase 3 — Admin "Finance" section — after Phase 2
- New nav entry in `src/app/admin/components/navConfig.tsx` + panel + `types.ts` id.
- Settings: edit `ticketFeeProPct` / `ticketFeePremiumPct` (+ submission fee equivalents),
  and a per-organizer override list writing `User.organizerTicketFeePct`.
- API: `/api/v1/admin/finance/...` (or extend `/api/v1/admin/pricing`).
- Decide with client what else moves under Finance (creator finance, organizer finance, relocate
  existing Pricing panel?). **Open question — not answered yet.**

## Phase 4 — Creator finance — after Phase 3
Not scoped yet. Creator earnings/withdrawals/platform-fee-on-payouts live in
`src/lib/server/creator-earnings.ts` (`PLATFORM_FEE_RATE`), `src/app/creator-dashboard/components/WithdrawPanel.tsx`,
`src/app/api/v1/creator/wallet/route.ts`.

---

## Open questions for the client
1. Admin "Finance" section — besides ticket/submission fee settings, what else goes there now?
   (creator finance / organizer finance / move existing Pricing panel / just fees for now)
2. Submission fee %: `planFeatureDefaults` says Pro 12% / Premium 10%, but `admin-shared.ts` default
   is 10% and `Festival.commissionRate` is a flat per-festival field. Reconcile when we do submissions.
3. Does "Standard cannot create paid tickets" also mean the `planFeatureDefaults.ts:23` row
   "Ticket Selling: standard Yes" should change to "Free only"?
