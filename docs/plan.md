# Festival Platform — Frontend Build Plan

**Scope:** Frontend design + light logic only. No backend/payment execution logic, no permissions engine — those are assumed to exist or be handled elsewhere.

**How to use this file:** Work through phases in order. Each phase is self-contained — complete it, verify against its checklist, then move to the next. Do not start a phase whose dependencies (noted inline) aren't resolved yet.

---

## Resolved Ambiguities (read first)

The source spec had two internal contradictions. Defaults below are assumed unless corrected:

1. **Zone naming:** "My Zone" is the final label (Organizer Zone → Festival Zone → My Zone). Festival Zone is not a separate, permanent zone.
2. **Nav structure:** Download Approvals and Manage Voting are tabs *inside* My Zone. The sidebar entries for them link directly into those tabs — there are no duplicate standalone top-level pages.

---

## Phase 0 — Foundations & Open Inputs

Blocking items. Resolve or get sign-off on these before building the phases that depend on them.

| Item | Description | Blocks |
|---|---|---|
| Confirm zone naming | Lock "My Zone" as final; confirm Festival Zone is fully retired. | Phase 1 |
| Confirm nav structure | Sidebar links go directly to My Zone sub-tabs, not duplicate pages. | Phase 1 |
| Source Reviews reference design | Section 5 of original spec says "per approved design" — get the actual mockup/reference. | Phase 4 |
| Define Ticket Summary contents | No spec given for cards/data on this dashboard — get content list or reference. | Phase 8 |
| Confirm voting vs. judging distinction | Manage Voting and Judging Form both appear — clarify if same mechanism or separate. | Phase 5 |
| Currency display rules | Confirm symbol/formatting per currency (USD, EUR, GBP, JPY, CAD, AUD, AED, KRW, INR, SGD, ZAR, BRL) — display only, no conversion logic. | Phase 3 |

---

## Phase 1 — Global Navigation & Renames

Do first — touches shared components (sidebar, header, dashboard shell) used by every later phase.

### 1.1 Renames (label only, no logic change)
- [ ] Dashboard: "Submission Sales Report" → "Submissions Report"
- [ ] Organizer Zone → Festival Zone → **My Zone** (final label)
- [ ] Articles → News
- [ ] Promote → Services
- [ ] Judges List → Judges Panel
- [ ] Ledger Transactions → Payments
- [ ] Account Setup → Payment Setup
- [ ] Email Setup → Festival Email Setup
- [ ] Project Spotlight → Featured Project (Sponsored)

### 1.2 Sidebar (left navigation)
- [ ] Add: My Festival
- [ ] Add: Download Approvals (links into My Zone tab)
- [ ] Add: Manage Voting (links into My Zone tab)
- [ ] Add: Virtual Screening / Online Screening
- [ ] Remove duplicate "Download Approved" entry — keep only one

### 1.3 My Zone page shell
Build the container with these sub-tabs (content built out in later phases):
- [ ] My Submissions
- [ ] My Festivals
- [ ] My Tickets
- [ ] Manage Online Screening
- [ ] Manage Voting
- [ ] Download Approvals
- [ ] Discount & Waiver Codes
- [ ] My Wishlist
- [ ] Manage Festivals
- [ ] Manage Tickets
- [ ] Manage Judges
- [ ] Reviews & Ratings

### 1.4 Cleanup
- [ ] Remove currency selector from top/global header menu

---

## Phase 2 — Dashboard & Profile Widgets

Shared, reusable components referenced by multiple later phases. Build once.

| Item | Description | Type |
|---|---|---|
| Total Completed Profiles/Projects widget | Reusable stat card. Place on: Festival Dashboard, Manage Profile, Manage Festival. | Component |
| Creator Dashboard → My Submissions | Add Download button with custom date range picker. | UI + light logic |
| Festival Dashboard → My Submissions | Add Request Download button, notification indicator, download action. | UI + light logic |
| Manage Profile | Add Profile Image upload field, Position/Designation text field. | UI |
| Manage Profile — role assignment | Add role selector: Admin, Jury & Judges, Administrator Manager, Accounts & Finance, Submission Manager, Ticket Manager, Purchase Manager (Design & Marketing). UI only. | UI |

---

## Phase 3 — Festival Management

*Depends on: Phase 0 currency display rules.*

| Item | Description | Type |
|---|---|---|
| Awards/Prize Amount field | Add to Manage Festival: Category, Title, Amount fields (repeatable group). | Form UI |
| Festival currency selector | Dropdown with 12 currencies. Display-only formatting. | Form UI + light logic |
| Design Services entry point | Add "Design Services" link/card to Festival Dashboard and Creator Dashboard. | UI |

---

## Phase 4 — Reviews & Ratings

*Depends on: Phase 0 reference design.*

| Item | Description | Type |
|---|---|---|
| Reviews summary header | Average Rating, Reply Rate stat display. | Component |
| Reviews list views | Tabs: All Reviews, Response Reviews. | UI |
| Filters | Star Rating filter, Search, Sorting control. | UI + light logic (client-side) |
| Review card | Per approved design, festival logo shown on each review. | Component — needs reference |
| Review CTA | "Review" button, shown only after submission status is Selected or Awarded. | UI + conditional logic |

---

## Phase 5 — Judges, Employees & Email Setup

*Depends on: Phase 0 voting/judging distinction.*

| Item | Description | Type |
|---|---|---|
| Judges Panel section | Rename + rebuild list view (was Judges List). | UI |
| Insights & Summary | Stat overview section for judges area. | Component |
| Judging Form | Form builder/view for judge scoring. | Form UI |
| Judges & Employees email setup | Dedicated setup screens: Subject, Email Body, Project Assignment. | Form UI |
| Invitation email templates | Template editor UI for: Judging Manager, Administration Manager, Accounts & Finance Manager, Submission Manager, Ticket Manager, Purchase Manager (Design & Marketing). | Form UI |
| Email template list/filter | Tabs: All, Jury & Judges, Administrator Managers, Accountants & Finance, Submission Managers, Ticket Managers, Purchase Managers (Design & Marketing). | UI |
| Individual judge email view | Per-judge email screen scoped to their assigned projects. | UI + light logic |
| Festival Email Setup section | Rename from Email Setup; add Ticket Email Setup and Judges Email Setup as sibling tabs. | UI |

---

## Phase 6 — Finance & Payments

Frontend/layout focus only — monetary calculations and payout execution are assumed backend-provided.

| Item | Description | Type |
|---|---|---|
| Finance menu | Reports, Add Transactions, Payment Setup (renamed). | Nav + UI |
| Payments table | Renamed from Ledger Transactions. Add Search, Export, Payouts tab. | UI + light logic |
| Transaction filter | Add "Awards/Prize Amount" filter option. | UI |
| Payment Setup sections | Rename/build: Payment Links, Payout Preferences, Pricing Settings. | UI |
| Payout options display | Monthly Payouts (within 7 days/month), On-Demand Payouts (once/month, any time), Festival End Balance Payout (one-time, after submissions close). | UI (display + selectable) |
| Payout policy display | Show monthly cadence, $100 minimum payout amount. | UI |
| Payout section balances | Consolidate: Total Available Balance, Pending Balance, Refund Balance. | Component |
| Payout section removals | Remove: Withdrawal Method, Withdrawal History, Payout Frequency. | Cleanup |

---

## Phase 7 — Reports

Rename existing report views/labels. Assumes underlying data/export logic already exists.

- [ ] All Transactions Report
- [ ] All Submissions Report
- [ ] All Tickets Report
- [ ] All Marketing Services Report
- [ ] All Design Services Report
- [ ] All Membership Plans Report
- [ ] All Payouts Report
- [ ] All Withdrawn Report

---

## Phase 8 — Ticketing

*Ticket Summary depends on: Phase 0 content spec.*

| Item | Description | Type |
|---|---|---|
| Manage Tickets additions | Add: Attendees list, Check-in Attendees flow, Email Attendees action. | UI + light logic |
| My Tickets sections | Build: Insights & Summary, Ticket Orders, Ticket Types, Ticket Sales, Ticket Payouts. | UI |
| Ticket Summary dashboard | New dashboard — blocked until content spec is provided. | Component — blocked |

---

## Phase 9 — Frontend Pages & Submission Flow

| Item | Description | Type |
|---|---|---|
| Event Prospectus page | New standalone page design. | Page |
| Online Festival page | One new page. | Page |
| Frontend festival display | Show exactly two festivals on the frontend. | UI |
| Cart icon behavior | Hide cart icon in header after a creator has submitted to festivals. | Light logic |
| Checkout & Cart pages | Complete/finish these existing pages. | Page |
| Submit Now flow | Clicking Submit Now opens festival category selection dialog directly. | UI + logic |
| Category filtering | Dialog shows only categories available for the selected festival. | Light logic |
| Project selection | Allow creator to choose which project to submit within the flow. | UI + logic |

---

## Phase 10 — Deadlines & Support

| Item | Description | Type |
|---|---|---|
| Deadline display logic | In My Submissions, show Final Deadline or Last Deadline depending on the creator's submission date relative to festival dates. | Light logic |
| Support attachment limits | Enforce max 3 images per ticket, max 2MB per image, with client-side validation messaging. | UI + light logic |

---

## Suggested Build Order

```
Phase 0 (inputs)
  → Phase 1 (nav/shell)
  → Phase 2 (shared widgets)
  → Phases 3–5 (festival mgmt / reviews / judges — can parallelize)
  → Phases 6–7 (finance / reports — can parallelize)
  → Phase 8 (ticketing)
  → Phase 9 (frontend pages / submission flow)
  → Phase 10 (deadlines / support polish)
```

Phase 1 builds the shell every other phase plugs into. Phase 2 builds components referenced later. Phases 3–8 are largely independent once Phase 1–2 land, so they can be split across parallel work. Phase 9–10 are lower-risk polish, best done last.
