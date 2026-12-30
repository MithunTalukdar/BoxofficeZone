# Platform Refund System — Implementation Plan

Status: **planning only** — nothing in this document has been implemented yet.

## 1. What this covers

A unified refund system for every kind of paid transaction on the platform:

| Transaction type | Who can request a refund/cancellation | Approval chain |
|---|---|---|
| Ticket order (a buyer's festival ticket) | Ticket buyer | Organizer → Admin → **gateway refund** |
| Submission fee / project withdrawal | Creator | Admin → **gateway refund** (if a fee was paid) |
| Membership subscription (creator or organizer plan) | Subscriber | Admin → **gateway refund** or wallet credit |
| Marketing service booking | Organizer | Admin → **gateway refund** |
| Donation | Donor-initiated via support, entered by admin | Admin → **gateway refund** |

Design services are **out of scope** for automated refunds — see §9.4.

Two distinct approval shapes are used:
- **Two-stage** (ticket orders only): buyer → organizer → admin. Matches what you described — the organizer gets first look (they know the event, no-show policy, etc.), then admin does the final money-movement approval.
- **Single-stage** (everything else): the request goes straight to admin. There's no natural "organizer" party for a membership refund, a marketing booking, or a donation, and a submission-fee refund is between the creator and the platform, not a specific organizer.

In every case, **only the admin's final approval ever calls the payment gateway.** No stage before that moves money.

## 2. Current state (why this is needed)

Everything below is already confirmed in the codebase, not assumed:

- **Ticket cancellation today stops at the organizer.** `TicketOrder.cancellationStatus` (`prisma/schema.prisma:2611-2617`) is set to `"Pending"` when a buyer requests cancellation (`src/app/api/v1/festivals/[slug]/ticket/[id]/cancel/route.ts`), and the organizer's approval (`src/app/api/v1/organizer/tickets/attendees/[id]/route.ts:113-205`) directly writes `cancelledAt`/`refundAmount`/`refundMethod` — no payment gateway is ever called, and there's no admin stage at all.
- **Membership cancellation** (`src/lib/server/membership-actions.ts:394-445`) already goes to admin (`src/app/api/v1/admin/memberships/[id]/approve-cancellation/route.ts`), and already computes a `refundAmount` — but for `paidVia: "razorpay"|"paypal"` it just writes that number onto the row. No gateway call happens. Only `paidVia: "wallet"` actually moves anything (an internal ledger debit).
- **Submission withdrawal is instant self-service with no approval and no refund at all** (`src/app/api/v1/submissions/[id]/withdraw/route.ts`) — despite the creator-facing UI (`SubmissionsPanel.tsx:1681-1682`) explicitly telling the creator their entry fee "will be refunded within 5–7 working days." This is a live UI/backend mismatch today, independent of this new plan.
- **Organizer-set "Withdrawn" status is also instant and unconditional today**, on the *other* side of the same problem: `src/app/api/v1/organizer/submissions/[id]/route.ts:11,38,57` lets an organizer PATCH `submissionStatus` straight to `"Withdrawn"` (it's just one value in the same `SUBMISSION_STATUSES` enum as `"In Consideration"`/`"Disqualified"`), which immediately updates the row and fires a creator notification (line 66-77) — no reason is captured, no confirmation gate exists beyond whatever the client UI (`OrgSubmissionsPanel.tsx`, a plain status dropdown) chooses to show, and no refund happens even if the creator paid a submission fee.
- **`Submission` has no `submissionProtection` field at all.** `PlatformSetting.submissionProtectionPct` (`prisma/schema.prisma:965`) only holds the *fee percentage* charged for the protection add-on; whether a given submission actually paid for it is never persisted per-row (unlike `TicketOrder.ticketProtection`, `prisma/schema.prisma:2620`, which is a real boolean on the order). Today there's no way to look at a `Submission` and know if it's protected.
- **The non-protected refund rate is a hardcoded constant with no admin control, and submissions have no equivalent at all.** `NON_PROTECTED_REFUND_RATE = 0.3` (`src/lib/ticket-cancellation.ts:6`) is a code constant, not an admin setting — despite `PlatformSetting` already being the pattern for every other admin-tunable percentage on the platform (`ticketFeeProPct`, `submissionFeeProPct`, `ticketProtectionPct`/`submissionProtectionPct`, `paymentProcessingPct`, `onDemandPayoutFeePct` — all `prisma/schema.prisma:920-985`). Submissions have no rate constant of any kind — an unprotected submission withdrawal has literally nothing today that says how much (if anything) gets refunded.
- **Marketing bookings and donations have no cancellation/refund flow of any kind** — no request, no approval, no field to hold refund state (donations have a `status: "Refunded"` enum value that's never set by anything).
- **No refund-issuing code exists anywhere** for either gateway. `src/lib/razorpay.ts` and `src/lib/paypal.ts` only create/verify/capture payments — there is no refund function to call today.
- **No admin "Finance → Refunds" section exists.** The closest thing, `AdminDashboardClient`'s Finance nav group (`src/app/admin/components/navConfig.tsx:406-437`), currently has `ticket-fees`, `submission-fees`, `payment-processing` — no refunds tab. A read-only `RefundsApprovalsTab.tsx` exists under Analytics, but it only reports on tickets + memberships and has no approve/reject action wired to it.
- **Payment references are already stored consistently**, which is good news: `TicketOrder`, `MembershipSubscription`, `MarketingBooking`, and `Donation` all use the identical shape — `paidVia` (`"wallet"|"razorpay"|"paypal"`) plus `razorpayOrderId`/`razorpayPaymentId`/`paypalOrderId`/`paypalCaptureId`. A single shared refund helper can key off this same shape for all four.
- **`Submission` has no payment reference fields at all** (no `paidVia`/gateway IDs) and the verified Razorpay payment ID from `submissions/razorpay/verify/route.ts` is never persisted. This has to be fixed first before a submission fee can ever be refunded through a gateway.
- **No general-purpose refund ledger exists.** `WalletAdjustment` (`prisma/schema.prisma:536-551`) is a free-form admin audit log with no link to any transaction — not currently used by any refund flow. `Payout` records (`prisma/schema.prisma:863-893+`) can already have claimed a `TicketOrder`/`Donation` via `payoutId`, and there is no existing mechanism to claw back a payout once a refund happens on something it already included.

## 3. Data model

### 3.1 New model: `RefundRequest`

Rather than bolting another set of `cancellationStatus`/`refundAmount`/`refundMethod` fields onto four different tables (the inconsistent pattern that exists today), add one polymorphic table that every transaction type funnels through. This is the single source of truth for "where is this refund in its approval chain."

```prisma
model RefundRequest {
  id                    String    @id @default(cuid())

  // What's being refunded. entityType is a closed set the app code switches
  // on (not a Prisma relation, since the target model differs) — mirrors how
  // Notification/ActivityLog already reference polymorphic targets in this
  // schema by id + a type discriminator rather than a relation.
  entityType            String    // "TicketOrder" | "Submission" | "MembershipSubscription" | "MarketingBooking" | "Donation"
  entityId              String

  // Who asked for it, and in what capacity.
  requestedById         String
  requestedByRole       String    // "buyer" | "creator" | "organizer"
  reason                String?   @db.Text

  // Snapshot of what's being refunded, taken at request time so the amount
  // shown to the organizer/admin doesn't drift if the underlying row changes.
  requestedAmount       Decimal
  currency              String
  gateway               String?   // "razorpay" | "paypal" | "wallet" | null (copied from the source row's paidVia)

  // Two-stage state machine. `organizer*` fields stay null for every
  // single-stage entity type (everything except TicketOrder).
  status                String    @default("pending_organizer")
  // "pending_organizer" | "pending_admin" | "rejected_by_organizer" |
  // "rejected_by_admin" | "processing" | "refunded" | "failed"

  organizerId           String?   // who needs to act, for TicketOrder only
  organizerDecisionAt   DateTime?
  organizerDecisionById String?
  organizerNote         String?   @db.Text

  adminDecisionAt       DateTime?
  adminDecisionById     String?
  adminNote             String?   @db.Text
  approvedAmount        Decimal?  // admin can approve a partial amount different from requestedAmount

  // Gateway call outcome.
  gatewayRefundId       String?
  gatewayRefundedAmount Decimal?
  refundedAt            DateTime?
  failureReason         String?   @db.Text

  // Set once a WalletAdjustment clawback (see §3.2) has been created for a
  // payout that already claimed the underlying transaction, so retries don't
  // double-debit the organizer.
  clawbackAdjustmentId  String?

  createdAt             DateTime  @default(now())
  updatedAt             DateTime  @updatedAt

  @@index([entityType, entityId])
  @@index([status])
  @@map("refund_request")
}
```

`approvedAmount` is also what implements "admin can choose how many percent to cut off" per request — see §3.5 for the platform-wide default the admin sets once, which `approvedAmount` starts pre-filled from and can then override for that one request.

Why one polymorphic table instead of five sets of per-model fields:
- One admin panel, one query, one status enum to reason about — "show me every pending refund" is a single `findMany` instead of five separate queries stitched together (which is exactly what `organizer/refunds/route.ts` and `RefundsApprovalsTab.tsx` already have to do today, awkwardly, across just two models).
- Adding a sixth refundable transaction type later (if design services ever get real payment fields, say) means adding a `case` to the switch, not a migration touching an unrelated model.
- Every entity's own row stays clean — `TicketOrder` keeps exactly the fields it already has for its own bookkeeping (`cancelledAt`, `refundAmount` etc. can be kept as a *denormalized mirror* updated when the `RefundRequest` resolves, purely so existing read paths like `organizer/refunds/route.ts` don't need a rewrite on day one — see §7).

### 3.2 `WalletAdjustment` gets a real link

Add one nullable field so a refund-triggered wallet debit is traceable back to its cause, instead of being an untethered manual entry:

```prisma
model WalletAdjustment {
  // ...existing fields...
  refundRequestId String?
}
```

Used when: the underlying transaction's payout already happened (`Payout.status` is `"Approved"` or `"Paid"` and the `TicketOrder`/`Donation` already has that `payoutId` set). Rather than trying to reverse a payout that may already be bank-transferred, the refund flow debits the organizer's wallet for the refunded amount via `WalletAdjustment`, and that debt is recovered from their next payout(s) — reusing the exact mechanism `creatorWalletDebt`/`organizerWalletDebt` already exists for.

### 3.3 `Submission` needs payment reference fields

Required before a submission fee can ever be refunded through a real gateway call:

```prisma
model Submission {
  // ...existing fields...
  paidVia             String?  // "razorpay" | "paypal" | "wallet"
  razorpayOrderId     String?
  razorpayPaymentId   String?
  paypalOrderId       String?
  paypalCaptureId     String?
  submissionProtection Boolean @default(false) // mirrors TicketOrder.ticketProtection — set at checkout time when the submitter paid the protection add-on (see §2)
}
```

**Done**: `src/app/api/v1/submissions/route.ts` now persists these on creation, for both gateways — `src/app/api/v1/submissions/razorpay/verify/route.ts` was already just a signature check with nothing to add; the missing PayPal side is now `src/app/api/v1/submissions/paypal/create-order/route.ts` + `.../paypal/capture/route.ts` (mirroring `marketing/bookings`'s capture flow), with `SubmissionCheckoutClient.tsx` driving real PayPal Smart Buttons via `PayPalPayButton` instead of the old no-charge fallback. Submission-fee refunds now work through either gateway.

### 3.4 `MarketingBooking` and `Donation` gain a resolved-refund mirror

Both already have the gateway reference fields needed to actually call a refund. Add just enough to reflect resolution without duplicating `RefundRequest`'s state machine:

```prisma
model MarketingBooking {
  // ...existing fields...
  refundedAt     DateTime?
  refundAmount   Decimal?
}

model Donation {
  // ...existing fields...
  refundedAt     DateTime?
  refundAmount   Decimal?
  // status already has "Refunded" — start actually setting it.
}
```

### 3.5 `PlatformSetting` gains admin-editable refund-protection cutoffs

Replaces the hardcoded `NON_PROTECTED_REFUND_RATE` in `src/lib/ticket-cancellation.ts:6` and gives submissions an equivalent that doesn't exist today. Same convention as every other admin-tunable percentage already on this model (`ticketFeeProPct`, `ticketProtectionPct`, etc. — see §2):

```prisma
model PlatformSetting {
  // ...existing fields...

  // Refund % paid out on an unprotected cancellation/withdrawal — i.e. the
  // requester did NOT pay for Ticket/Submission Protection at checkout.
  // Protected requests always get 100% (see getCancellationEligibility /
  // its Submission equivalent), so these rates only ever apply to the
  // non-protected path. Admin-editable via the Finance → Protection
  // Fees panel (a new "Refund cutoffs" card alongside the existing
  // Protection Fees pricing — see §6). Read by RefundRequest creation to
  // pre-fill requestedAmount/approvedAmount; the admin can still override
  // the cutoff per request (RefundRequest.approvedAmount, §3.1).
  ticketNonProtectedRefundPct     Decimal @default(30) @db.Decimal(5, 2)
  submissionNonProtectedRefundPct Decimal @default(0)  @db.Decimal(5, 2)
}
```

`src/lib/ticket-cancellation.ts`'s `getCancellationEligibility` stops returning a hardcoded `refundRate: NON_PROTECTED_REFUND_RATE` and instead takes the configured `ticketNonProtectedRefundPct` (via `getProtectionFeeConfig`-style read, `src/lib/server/protection-fee.ts`) as a parameter. A parallel helper for submissions (new, since none exists today — e.g. `getSubmissionWithdrawalEligibility` in the same file or a sibling) does the same thing keyed off `Submission.submissionProtection` + `submissionNonProtectedRefundPct`: protected → 100%, unprotected → the configured cutoff (default 0%, i.e. no refund unless the admin sets one).

## 4. Gateway refund functions (new — nothing like this exists today)

Both files already exist and follow a consistent hand-rolled `fetch`-based house style (no SDK dependency) — add refund functions in the same style, next to the existing `create`/`verify`/`capture` functions.

**`src/lib/razorpay.ts`** — add:
```ts
export async function refundRazorpayPayment(paymentId: string, amount: number, currency: string): Promise<{ id: string; status: string }>
```
Calls `POST https://api.razorpay.com/v1/payments/{paymentId}/refund` with the same Basic-auth as `createRazorpayOrder`, body `{ amount: toSubunits(amount) }` (reuse the existing `toSubunits` helper — Razorpay refunds are in the same subunit format as charges). Omitting `amount` entirely does a full refund; always pass it explicitly here since the admin may approve a partial amount.

**`src/lib/paypal.ts`** — add:
```ts
export async function refundPayPalCapture(captureId: string, amount: number, currency: string): Promise<{ id: string; status: string }>
```
Calls `POST https://api-m.paypal.com/v2/payments/captures/{captureId}/refund` (sandbox host swapped the same way `createPayPalOrder` already does), Bearer token via the existing `getAccessToken()`, body `{ amount: { value: amount.toFixed(2), currency_code: currency } }`.

**One shared dispatcher**, `src/lib/server/refund-gateway.ts` (new):
```ts
export async function issueGatewayRefund(params: {
  gateway: "razorpay" | "paypal" | "wallet";
  razorpayPaymentId?: string | null;
  paypalCaptureId?: string | null;
  amount: number;
  currency: string;
}): Promise<{ gatewayRefundId: string | null; refundedAmount: number }>
```
This is what the admin-approval routes actually call — it branches on `gateway`, calls the matching function above, or (for `"wallet"`) skips the gateway entirely and returns a marker for the caller to create a `WalletAdjustment` credit instead. Centralizing this in one function means every entity type's admin-approval route has identical, trivial refund-calling code — no copy-pasted branching per transaction type.

Both gateway functions should throw a typed error (`RazorpayError`/`PayPalError`, matching the existing classes in those files) on failure, which the calling route catches to set `RefundRequest.status = "failed"` + `failureReason` rather than leaving the request stuck in `"processing"`.

## 5. API routes

### 5.1 Ticket refund (two-stage)

| Route | Method | Actor | Effect |
|---|---|---|---|
| `src/app/api/v1/festivals/[slug]/ticket/[id]/cancel/route.ts` | POST | Buyer | **Modify existing route**: instead of writing `cancellationStatus` fields directly onto `TicketOrder`, create a `RefundRequest` (`entityType: "TicketOrder"`, `status: "pending_organizer"`, `organizerId` from the festival), keep the existing eligibility-window check (`getCancellationEligibility`) and organizer notification as-is. |
| `src/app/api/v1/organizer/refund-requests/[id]/route.ts` | PATCH | Organizer | **New**. Body `{ decision: "approve" \| "reject", note? }`. On approve: `status → "pending_admin"`. On reject: `status → "rejected_by_organizer"`, notify buyer. Never touches money. |
| `src/app/api/v1/admin/refund-requests/[id]/route.ts` | PATCH | Admin | **New**, shared across ALL entity types (see §5.2). Body `{ decision: "approve" \| "reject", approvedAmount?, note? }`. On approve: calls `issueGatewayRefund`, on success sets `status → "refunded"` + gateway fields + mirrors `refundedAt`/`refundAmount` onto the source `TicketOrder` row (for `organizer/refunds` read-path compatibility), sends buyer + organizer notifications/emails. On failure: `status → "failed"`. On reject: `status → "rejected_by_admin"`, notify buyer. |

### 5.2 Everything else (single-stage — membership, marketing, donation, submission)

Same shared `admin/refund-requests/[id]/route.ts` handles all of these too — the only difference is how the `RefundRequest` gets created in the first place, and there's no organizer step:

| Route | Method | Actor | Effect |
|---|---|---|---|
| `src/app/api/v1/{creator,organizer}/membership/cancel/route.ts` | Modify existing (`membership-actions.ts`'s cancellation entry point) | Subscriber | Instead of writing `cancellationStatus` inline on `MembershipSubscription`, create a `RefundRequest` with `status: "pending_admin"` directly (no organizer stage). Keep the existing `computeRefund()` proration logic to populate `requestedAmount`. |
| `src/app/api/v1/submissions/[id]/withdraw/route.ts` → renamed `withdraw-request/route.ts` | Modify existing | Creator | Creator can request withdrawal at any time from "My Submissions" — clicking **Withdraw** in `SubmissionsPanel.tsx` opens a confirmation dialog ("Are you sure you want to request withdraw?") before this route is ever called. Stop flipping `submissionStatus` to `"Withdrawn"` immediately. Instead: create a `RefundRequest` (`entityType: "Submission"`, `requestedByRole: "creator"`, `status: "pending_admin"`, `requestedAmount` = `totalPaid`, pre-filled per §3.5's protected/unprotected cutoff), notify admin. `submissionStatus` stays exactly as it is until the admin decides — this finally makes the existing "your fee will be refunded" UI copy true, instead of contradicting it. |
| `src/app/api/v1/organizer/submissions/[id]/route.ts` → `"Withdrawn"` moved to new `withdraw-request/route.ts` | Modify existing + new | Organizer | Remove `"Withdrawn"` from the values the existing PATCH can set directly (`SUBMISSION_STATUSES`/line 11, 38, 57 today let an organizer flip a submission to `"Withdrawn"` instantly with no reason and no refund — see §2). Selecting "Withdrawn" in `OrgSubmissionsPanel.tsx`'s status control instead opens a dialog requiring a **reason** (free text, stored as `RefundRequest.reason`) plus a separate "Are you sure?" confirmation, then calls the new route. That route creates a `RefundRequest` (`requestedByRole: "organizer"`, `status: "pending_admin"`) — it does **not** touch `Submission.submissionStatus` or notify the creator itself. Nothing changes on either side until admin approves; the organizer sees the request sitting as "Awaiting admin approval," same as the ticket two-stage flow's post-approval wait (§7). |
| `src/app/api/v1/organizer/marketing/bookings/[id]/cancel/route.ts` | New | Organizer | Create a `RefundRequest`, `status: "pending_admin"`. |
| `src/app/api/v1/admin/donations/[id]/refund/route.ts` | New | Admin (donations have no self-service requester — admin initiates on a donor's behalf, e.g. after a support request) | Create AND immediately resolve a `RefundRequest` in one action, since there's no separate "request" party — this is the one entity type where admin is both requester and approver. |

**Submission-specific admin approval behavior**, added to `admin/refund-requests/[id]/route.ts`'s `entityType === "Submission"` branch — this applies identically whichever side requested it (creator or organizer, §5.2's first two rows):
- Resolves the refund amount from `Submission.submissionProtection`: `true` → 100% of `totalPaid`; `false` → `PlatformSetting.submissionNonProtectedRefundPct` (§3.5), pre-filled into `approvedAmount` but still editable by the admin before confirming.
- On approve: sets `Submission.submissionStatus = "Withdrawn"` (this is the *only* code path allowed to set that value once §5.2's organizer-route change ships — direct organizer PATCH can no longer reach it), issues the gateway refund if `totalPaid > 0`, notifies **both** the creator and the organizer (whichever one didn't originate the request needs to hear about it too — e.g. the organizer requested it, so the creator is notified their submission was withdrawn and why, using the organizer's `RefundRequest.reason`).
- On reject: `submissionStatus` is untouched either way, and the *requester* (creator or organizer, per `requestedByRole`) is notified with the admin's note.

### 5.3 Admin queue endpoints

- `GET /api/v1/admin/refund-requests?status=&entityType=` — paginated list backing the new admin panel (§6). Joins in enough of the source entity (buyer/creator/organizer name, festival/plan/booking title) for the table to render without N+1 lookups — follow the same denormalize-on-read pattern `organizer/refunds/route.ts` already uses.
- `GET /api/v1/admin/dashboard/route.ts` — **modify existing** (`src/app/admin/components/AdminDashboardPanel.tsx`'s backing route) to add a `refundRequestsPending: count()` tile, following the exact pattern already used for `creatorVerifPending`/`membershipCancellationsPending` etc. This is how admins currently learn anything needs their review — there's no notification-based alternative today (see §8).

## 6. Admin UI — Finance → Refunds

- Add `refunds` to the `"Finance"` nav group in `src/app/admin/components/navConfig.tsx` (alongside `ticket-fees`, `submission-fees`, `payment-processing`).
- New `src/app/admin/components/AdminRefundsPanel.tsx`, structured like `AdminPaymentProcessingPanel.tsx`:
  - Tabs or filter chips by `entityType` (Tickets, Submissions, Memberships, Marketing, Donations) and by `status` (Pending my review, Refunded, Rejected, Failed).
  - Each row (list view): who requested it, what for (linked back to the ticket/submission/subscription/booking), amount + currency, gateway, current status, and — for tickets only — whether the organizer has already approved it (so admin can see it arrived via the two-stage path).
  - Each row's **detail/expanded view** — this is the "everything before I refund" surface you described — shows, in one place:
    - Which festival the request is against (name + link).
    - The requester's reason (`RefundRequest.reason`), and for organizer-initiated submission withdrawals, that it's specifically labeled as coming *from the organizer* vs. the creator, since the approval consequence differs (§5.2).
    - Whether the underlying request is protected — `TicketOrder.ticketProtection` or `Submission.submissionProtection` — read directly so admin doesn't have to infer it from the amount.
    - The organizer's current balance: their available (unclaimed) payout pool total and `User.organizerWalletDebt` (negative = credit owed to them, positive = they owe the platform — see §3.2's clawback mechanism), so admin can see up front whether a refund is likely to trigger a wallet debit against future payouts.
    - The requested amount vs. what the configured cutoff (§3.5) would produce, with `approvedAmount` editable inline before confirming.
  - Row action: Approve (optionally edit the amount for a partial refund) / Reject, both requiring a note.
  - A "Failed" filter specifically for refunds where the gateway call itself errored, so admins can see and retry those (retry re-calls `issueGatewayRefund` with the same `RefundRequest`, doesn't create a new one).
- New **"Refund cutoffs" card**, alongside the existing Protection Fees pricing card (wherever that's rendered today — `src/lib/server/protection-fee.ts`'s consuming panel), exposing `PlatformSetting.ticketNonProtectedRefundPct` / `submissionNonProtectedRefundPct` (§3.5) as two editable percentage fields. This is the "admin can set the protection cutoff" control — separate from the Protection Fees card, which prices the add-on itself, not what an unprotected refund pays out.
- Wire a new case in `src/app/admin/AdminDashboardClient.tsx` (`case "refunds": return <AdminRefundsPanel />`), matching every other Finance section.
- The existing read-only `RefundsApprovalsTab.tsx` under Analytics can either be retired in favor of this (it'll be redundant) or kept purely as historical reporting — call this out as a decision to make during implementation, not before.

## 7. Organizer UI changes

- `src/app/organizer-dashboard/components/OrgRefundsPanel.tsx` — extend the existing read view to also show `RefundRequest` rows the organizer has approved and are now sitting with admin, so an organizer isn't left wondering "did this go anywhere after I approved it." Since `TicketOrder`'s own `cancelledAt`/`refundAmount` get mirrored once admin resolves things (§5.1), the panel's existing display logic mostly keeps working — it just needs one more status column sourced from the linked `RefundRequest.status`.
- New: an "awaiting your review" queue for pending ticket cancellation requests, if one doesn't already surface clearly today — check `attendees/[id]/route.ts`'s current UI entry point (`RowMenu.tsx`/`RefundModal.tsx`) and whether it already lists pending requests prominently; if so this is just a copy/label update ("Awaiting admin approval" vs "Awaiting your approval").
- **Withdrawn submissions get locked on the organizer side.** Once admin approval sets `submissionStatus = "Withdrawn"` (§5.2), the organizer must not be able to access, download, or otherwise act on that submission anymore. `OrgSubmissionsPanel.tsx` already renders a distinct "Withdrawn" state visually (`prisma/schema.prisma` status enum, `OrgSubmissionsPanel.tsx:222,244,276`) but that's cosmetic only today — it doesn't block anything server-side. This plan needs an actual server-side gate, added to every organizer route that grants access to a submission's files or lets it be acted on, at minimum: `organizer/submissions/[id]/download/route.ts` (currently only checks `project.downloadPermission`), `organizer/submissions/[id]/download-request/route.ts`, `organizer/submissions/[id]/award-prize/route.ts`, and the existing `organizer/submissions/[id]/route.ts` PATCH (already partially does this for `Disqualified`/`Withdrawn` at line 38, but only for *status* fields — extend the same check to reject the whole PATCH, not just status changes, once withdrawn). Each should return `409 CONFLICT` (matching the existing convention in that PATCH route) once the submission is withdrawn.
- **Withdrawn submissions also disappear from the organizer's Download Approvals queue.** `DownloadRequest` (`prisma/schema.prisma:1283-1298`) is the separate model backing that — an organizer requests download access to a creator's project, the creator approves/denies, and `OrgDownloadApprovalsPanel.tsx` lists the outcome (list route: `src/app/api/v1/organizer/download-requests/route.ts`). That route currently does an unfiltered `findMany` for every `DownloadRequest` belonging to the organizer, with no join back to `submission.submissionStatus` at all — so a withdrawn submission's request (pending *or* already-approved) would keep showing there indefinitely. **Modify the query** to exclude rows where `submission.submissionStatus === "Withdrawn"` (`where: { organizerId, submission: { submissionStatus: { not: "Withdrawn" } } }`), and if a request was `"Pending"` at the moment the withdrawal is approved, close it out (`status → "Denied"`/`"Cancelled"`, `respondedAt` set) rather than leaving a stale pending row an organizer could still act on via `organizer/download-requests/[id]/route.ts` or its `.../download/route.ts` companion — both need the same withdrawn-submission check as the rest of this bullet's list.

## 8. Notifications & emails

`createNotification()` (`src/lib/notifications.ts:33-67`) only supports `audience: "creator" | "organizer"` — there is no admin audience, and extending it would mean threading a third role through `isGatedCategoryAllowed`/`isNotificationCategoryEnabled`, which are keyed to the creator/organizer split throughout. **Don't fight that** — admins already learn about pending work exclusively through the dashboard pending-count pattern (§5.3's `refundRequestsPending` tile), so follow that convention rather than inventing an admin notification channel.

Creator/organizer/buyer-facing notifications, however, use the existing `createNotification` calls as-is:
- Buyer files a ticket cancellation → notify organizer (already exists, keep as-is).
- Organizer approves/rejects → notify buyer.
- Admin approves (refund succeeds) → notify buyer/creator/subscriber + organizer (for tickets), with a new email template per entity type (mirror `sendVerificationDecisionEmail`'s "approved/rejected" split style from `src/lib/server/verification-emails.ts`).
- Admin rejects → notify the requester with the admin's note.
- Gateway refund fails → notify the requester ("we hit an issue, we're on it") and surface it in the admin Failed queue — don't leave them thinking it's rejected.
- New email templates needed in `src/lib/email-templates.ts` + a new `src/lib/server/refund-emails.ts` sender module, following the exact shape of `src/lib/server/download-request-emails.ts` / `verification-emails.ts` (category-gated via `isNotificationCategoryEnabled`, resolved recipient via `getNotificationEmail`).

## 9. Policy decisions to make before/during implementation

These aren't code — they're product calls this plan deliberately leaves open, because guessing wrong here is expensive to unwind later:

1. ~~**Partial refunds**~~ — **Resolved**: yes. `approvedAmount` (§3.1) lets the admin override per request, pre-filled from the protected/unprotected cutoff (§3.5) but editable before confirming.
2. ~~**Refund windows / non-refundable periods**~~ — **Partially resolved**: the non-protected cutoff percentage itself is now an admin setting for both tickets and submissions (`ticketNonProtectedRefundPct`/`submissionNonProtectedRefundPct`, §3.5), replacing the old hardcoded `NON_PROTECTED_REFUND_RATE`. Still open: the *time-window* rules (`NON_PROTECTED_WINDOW_HOURS`, `PROTECTED_WINDOW_DAYS_BEFORE_EVENT` in `ticket-cancellation.ts`) stay hardcoded for tickets, and submissions have no time-window concept at all (a submission can be withdrawn "anytime," per the stated flow) — confirm that's intentional before implementing, since it means submission protection only ever affects the *percentage*, never eligibility. Membership/marketing/donation refund policy is still open too — admin discretion only, unless told otherwise.
3. **Payout clawback timing**: if a `TicketOrder`/`Donation` was already included in a `Payout` with `status: "Paid"` (money already sent to the organizer's bank), does the wallet-debt clawback (§3.2) happen immediately at refund time, or only get netted against their *next* payout request? Recommend: immediately create the `WalletAdjustment`, but let the existing payout-computation logic (`festival-payout-tracking.ts`) naturally net it out of the next payout — don't try to reverse a payout that's already `"Paid"`.
4. **Design services**: `DesignServiceRequest` has no payment fields at all today — money for it is tracked only via manually-entered `OrganizerTransaction` rows. Bringing it into this system means first giving it real payment capture (a whole separate feature), so this plan explicitly excludes it. If a design-service refund is ever needed, it stays a fully manual admin action outside `RefundRequest`, same as today.
5. ~~**"Project withdrawal" scope**~~ — **Resolved**: no "withdraw the whole project" concept exists anywhere today — only "withdraw one submission from one festival" (`submissions/[id]/withdraw`), and that's confirmed as the intended scope: both the creator-initiated and organizer-initiated flows (§5.2) act on one `Submission` row at a time, gaining an approval gate + refund. Pulling a project from every festival at once, or off the platform entirely, is out of scope here.
6. **Currency mismatches**: `issueGatewayRefund` assumes the refund currency matches the original charge currency (required by both gateways — you cannot refund in a different currency than you charged). If any entity's `currency` field can drift from what was actually charged, that needs reconciling first.
7. **Idempotency / webhooks**: neither gateway wrapper currently listens for webhooks. A refund issued via the API can still fail asynchronously on the gateway's side after returning success. Recommend adding a minimal Razorpay/PayPal webhook receiver for refund-status events in a later phase (not blocking for v1, but flag it so a `RefundRequest` stuck in `"processing"` doesn't stay silently wrong forever).

## 10. Suggested build order (phases)

Each phase is independently shippable and testable — don't build all of this in one PR.

1. **Foundation**: `RefundRequest` model + migration, `issueGatewayRefund` + the two gateway refund functions (with unit-style manual testing against Razorpay/PayPal test-mode credentials — no UI yet).
2. **Ticket refunds end-to-end** (highest-value, most-requested path): wire the buyer-request route to create `RefundRequest`, build the organizer approve/reject route, build the admin approve/reject route with a real gateway call, build the admin panel (just the Tickets tab), extend the organizer Refunds panel. This alone closes the exact gap described at the top of this plan.
3. **Membership refunds**: swap `membership-actions.ts`'s cancellation approval to create/resolve a `RefundRequest` instead of writing fields inline; retire the now-redundant inline `cancellationStatus` fields on `MembershipSubscription` once nothing reads them directly (or keep as a mirror, matching §3's TicketOrder approach).
4. **Submission fee / project withdrawal**: add the missing `Submission` payment fields + `submissionProtection` first (§3.3), persist them at creation/verification time, add `PlatformSetting.submissionNonProtectedRefundPct` (§3.5) and its admin settings card, then build both the creator withdraw-request path and the organizer withdraw-request path (§5.2) against the same shared admin-approval branch, plus the organizer-side access lock (§7) so a withdrawn submission is actually inert, not just relabeled.
5. **Marketing bookings + donations**: add refund routes for both; donations are the simplest (admin-initiated, single action, no requester-side route needed).
6. **Polish**: admin panel's remaining tabs, failed-refund retry flow, email templates for every entity type, webhook reconciliation (§9.7) if pursued.

## 11. Files this will touch (quick reference)

New:
- `prisma/migrations/<ts>_add_refund_request/migration.sql`
- `src/lib/server/refund-gateway.ts`
- `src/lib/server/refund-emails.ts`
- `src/app/api/v1/admin/refund-requests/route.ts` (list)
- `src/app/api/v1/admin/refund-requests/[id]/route.ts` (approve/reject)
- `src/app/api/v1/organizer/refund-requests/[id]/route.ts`
- `src/app/api/v1/organizer/marketing/bookings/[id]/cancel/route.ts`
- `src/app/api/v1/admin/donations/[id]/refund/route.ts`
- `src/app/api/v1/organizer/submissions/[id]/withdraw-request/route.ts` (organizer-initiated withdrawal, §5.2)
- `src/app/admin/components/AdminRefundsPanel.tsx`

Modified:
- `prisma/schema.prisma` (`RefundRequest`, `WalletAdjustment.refundRequestId`, `Submission` payment fields, `MarketingBooking`/`Donation` refund mirror fields)
- `src/lib/razorpay.ts`, `src/lib/paypal.ts` (add refund functions)
- `src/app/api/v1/festivals/[slug]/ticket/[id]/cancel/route.ts`
- `src/app/api/v1/organizer/tickets/attendees/[id]/route.ts` (approval now advances to `pending_admin` instead of finalizing)
- `src/lib/server/membership-actions.ts` + its admin approve/reject-cancellation routes
- `src/app/api/v1/submissions/[id]/withdraw/route.ts` (renamed `withdraw-request/route.ts`, creator path)
- `src/app/api/v1/submissions/route.ts`, `src/app/api/v1/submissions/razorpay/verify/route.ts` (persist payment refs + `submissionProtection`)
- `src/app/api/v1/organizer/submissions/[id]/route.ts` (remove `"Withdrawn"` from directly-settable statuses; reject whole PATCH once withdrawn)
- `src/app/api/v1/organizer/submissions/[id]/download/route.ts`, `download-request/route.ts`, `award-prize/route.ts` (withdrawn-submission lock, §7)
- `src/app/api/v1/organizer/download-requests/route.ts`, `[id]/route.ts`, `[id]/download/route.ts` (exclude/close out withdrawn submissions, §7)
- `SubmissionsPanel.tsx` (creator "My Submissions" — withdraw-request confirmation dialog)
- `src/app/organizer-dashboard/components/OrgSubmissionsPanel.tsx` (organizer status dropdown → reason + confirm dialog for "Withdrawn")
- `src/lib/ticket-cancellation.ts` (read `ticketNonProtectedRefundPct` instead of the hardcoded constant; add a submission-withdrawal eligibility helper)
- `src/lib/server/protection-fee.ts` or its consuming panel (new "Refund cutoffs" card, §3.5/§6)
- `src/app/organizer-dashboard/components/OrgRefundsPanel.tsx`
- `src/app/api/v1/organizer/refunds/route.ts`
- `src/app/admin/components/navConfig.tsx`, `src/app/admin/AdminDashboardClient.tsx`
- `src/app/api/v1/admin/dashboard/route.ts`, `src/app/admin/components/AdminDashboardPanel.tsx` (pending-count tile)
- `src/lib/email-templates.ts`
