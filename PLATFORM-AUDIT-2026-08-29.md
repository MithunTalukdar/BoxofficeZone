# BoxOfficeZone — Platform Wiring & Dynamic‑Content Audit

**Date:** 2026‑08‑29
**Scope:** Every dashboard (Admin, Organizer, Creator), the API/DB layer, and the public
front‑end they feed (festival pages & cards, creator/submitter profiles, home).
**Goal:** catalogue what is **collected but not wired**, what is **hardcoded but should be
dynamic / admin‑configurable**, and what **admin surfaces are still missing**.

### How this was produced
Direct code reading (Manage panel state → `PUT` body → Prisma schema → `FESTIVAL_PUBLIC_INCLUDE`
→ `mapFestival` → public component), route‑by‑route. Every item in §1–§4 was verified against
current code in this pass. `pendingthings.md` (2026‑08‑02) and `REMAINING_BACKEND_WORK.md`
(2026‑07‑31) are **largely stale** — see §8 for what they list that is now actually done.

**Legend:** `🔴` blocker · `🟠` important · `🟡` polish · `🟢` later
`DEAD` = user edits something that is silently discarded · `HALF` = one leg missing ·
`STATIC` = hardcoded, should be data.

---

## 1. Festival pipeline — Manage Festival → API → DB → Public page

`OrgManageFestivalsPanel.tsx` → `PUT /api/v1/organizer/festivals/mine` → `festival` table →
`FESTIVAL_PUBLIC_INCLUDE` → `mapFestival()` → `src/app/festivals/[slug]/components/*`.

### 1.1 DEAD inputs — organizer edits it, nothing happens

| Field (Manage tab) | Evidence | Verdict |
|---|---|---|
| **Contact‑field visibility** — `contactVisibility` per‑field public/private toggles for phone, email, company, registration, address, postal, city, country | State at `OrgManageFestivalsPanel.tsx:344`, read only for the in‑panel preview (`:1092`). **Not** in the `PUT` body; **no** `festival` column; `FestivalContact.tsx:269‑281` renders phone/email/website/address with a bare `{fest.x && …}` — no visibility check. | 🟠 **DEAD.** Every contact detail the organizer types is forced public. (The *creator* profile has this exact feature fully wired via `creatorProfileBodySchema.contactVisibility` — festivals just never got it.) |
| **"Select Category"** (Additional Settings) — `selectedCategories` | State `:353`, rendered `:2720`. Never loaded, never in `PUT` body. Only **"Select Genre"** (`selectedGenres` → `festival.tags`) persists. | 🟡 **DEAD.** The category picker is a no‑op. |
| **Virtual / built‑in screening toggle** — `virtualScreening` | State `:258`, toggled by `switchMode`. Not in `PUT` body, no column. | 🟡 **DEAD** (likely superseded by `streamingPlatform` + Online Screening flow — remove it). |

### 1.2 Stored but never shown on the public page

| Field | Persisted | Public gap |
|---|---|---|
| **Per‑category eligibility** — `studentOnly`, `completionDate`, `projectOriginCity/State/Country`, `password`, `runtimeType/Value/Max`, `projectTypes` | ✅ all in `FestivalCategory` via `categorySchema` | `FestivalCategories.tsx` shows only name + description + deadline fees. Submitters can't see student‑only / runtime caps / region locks / accepted project types / password requirement before opening the submit modal. Confirm each is at least **enforced** in `SubmitToFestivalModal.tsx`; ideally surface them. 🟡 |
| **`dcpRequired`** | ✅ `festival.dcpRequired` | Not shown publicly or in the submit UI. 🟡 |
| **`companyName` / `companyRegistrationNumber`** (festival) | ✅ saved | Not rendered anywhere public. Intentional? 🟢 |
| **Festival news date** | `FestivalNews` rows | `mapFestival` hardcodes `date: ""` for every item (no date column on the model). `FestivalNews.tsx` shows source only. Add `publishedAt`. 🟡 |

### 1.3 "Academy Awards Qualifying" badge — STATIC

Festival card (`FestivalCard.tsx:289,420`), hero (`FestivalHero.tsx:257`), home showcase
(`FestivalsShowcase.tsx:212`) and the `/festivals` "Accredited" filter all key off the single
boolean `festival.isAccredited` (→ `fest.accrredited`). The label is a **hardcoded i18n
string** — a festival accredited for BAFTA / FIAPF / a custom "Palme d'Or Qualifying" badge
still shows "Academy Awards Qualifying".

`isAccredited` is set by: admin toggle (`AdminFestivalsPanel.tsx:276`), the festival editor
(`AdminFestivalDetail.tsx`), or auto on approval of a `FestivalAccreditationVerification`.

🟠 **Fix:** render the approved `AccreditationType` name(s) from `festival.accreditations` +
the catalog (same data the new single‑page Accreditation section already uses), or add an
`AccreditationType.cardBadgeLabel` field.

### 1.4 Dead front‑end code (not a data gap, but cleanup)

- `festival-mapper.ts` — `mapResult().attachments` is always `[]`, so the "Documents &
  Attachments" block in `FestivalResult.tsx` is permanently dead. (This is *edition press‑kit*
  attachments — different from the festival‑level Files & Attachments wired in this session.)
- `FestivalAbout.tsx:90‑104` — the whole "quick info chips" block (location, years, language,
  accreditation, verified) is commented out.

---

## 2. Creator / Submitter profile pipeline — Edit Profile → API → DB → Public

`EditProfilePanel.handleSave` → `onSave` (`CreatorDashboardClient.tsx:259`) →
`PUT /api/v1/creator/profile` (schema: `creator-profile-mapper.ts` `creatorProfileBodySchema`).

| Field the panel sends | In schema? | DB support | Verdict |
|---|---|---|---|
| **`accreditations`** — the "Recognition" editor (`accreditationItems`) | ❌ not in `creatorProfileBodySchema` | ❌ no `CreatorProfile.accreditations` relation, not in `CREATOR_PROFILE_INCLUDE` | 🟠 **DEAD both ends.** Zod strips it on save; `ProfileRecognition.tsx` reads `creator.accreditations` which is always `undefined` → renders nothing. |
| **`languages[]`** + **`showLanguagesOnBanner`** | ❌ not in schema | ❌ only a single `CreatorProfile.language` string | 🟠 **DEAD.** The languages multi‑select + banner toggle don't persist. |
| `personalDetails.*`, `education`, `news`, `gallery`, `attachments`, `socialLinks`, `contactVisibility`, `showTrackRecord`, `showAwards`, images | ✅ | ✅ | ✅ **wired** |

**Save UX:** `CreatorDashboardClient.tsx:259` does `fetch(… PUT …).catch(() => {})` — save
failures are **swallowed silently**: no error toast, no success confirmation, no spinner on
the outer handler. 🟡

---

## 3. Organizer dashboard — panels still not backed by real data

Verified mock/no‑op this pass:

| Panel | State | Detail |
|---|---|---|
| `OrgTicketSetupPanel` | 🟠 **MOCK** | `TICKET_TYPES` (`:19`) hardcoded; `MOCK_SENT_EMAILS` (`:28`), `MOCK_INVITATIONS` (`:34`) rendered at `:336` / `:487`. "Send invitation" and "Sent Emails" tabs are fake — no `Invitation` / `SentEmail` model, no email dispatch. |
| `OrgJudgesStaffEmailPanel` | 🟠 **MOCK** | `MOCK_SENT_EMAILS` (`:57`) is the "sent log". Compose UI has no real send route. (The *judges* themselves are now real — see §8.) |
| `myFestival/CommunicationCenter`, `AudienceInsights`, `MarketingSummary`, `FestivalHeader` quick actions | 🟡 **"Coming soon"** | Placeholder panels. |
| Creative tools — `OrgAdCreatorPanel`, `OrgCertificateCreatorPanel`, `OrgLaurelCreatorPanel`, `OrgReportsPanel` export | 🟡 | Produce a `"Mock ___ file"` string / `createObjectURL` preview instead of a real PNG/PDF. |

Verified **REAL** this pass (contrary to the old docs): verification flows (creator/organizer/
venue/accreditation) with admin queues, **judge system** (`/judge-dashboard`, `JudgingForm`
model, `/api/v1/organizer/judging-form`, invite‑login emails, score submission), **webhooks**
(`/api/v1/organizer/webhooks`, shared `WebhooksPanel`), **streaming plans**
(`/api/v1/organizer/streaming-plan[/purchase]`), **transactions & payouts**
(`useOrganizerTransactions` → `/api/v1/organizer/transactions`; payout periods computed from
real data by `buildPayouts(transactions, …)`).

---

## 4. Creator dashboard — panels still not backed by real data

| Panel | State | Detail |
|---|---|---|
| `PayoutsPanel` | 🔴 **MOCK** | `buildPayouts()` (param‑less overload, `transactionsShared.tsx:346‑348`) iterates the hardcoded `TRANSACTIONS` array. `AVAILABLE_YEARS` (`:505`) too. Creator payout amounts / history / withdraw projections are **fabricated**. (Contrast: the organizer `buildPayouts(transactions, …)` overload is real.) |
| `ApiWebhooksPanel` | ✅ real | Uses shared `WebhooksPanel` + `/api/v1/creator/webhooks`. |
| `TransactionsPanel` | ✅ real | `/api/v1/creator/transactions`. |
| `AdCreatorPanel`, `LaurelsPanel`, `ReportsPanel` export | 🟡 | Mock artifact strings / `createObjectURL`. |

Verified **REAL**: `DashboardPanel`, `MyProjectsPanel`, `CreateProjectPanel`, `SubmissionsPanel`,
`ReviewsPanel`, `ResultsPanel`, `DownloadRequestsPanel`, `WishlistPanel`, `EditProfilePanel`
(bar §2), `AccountSettingsPanel`, `NotificationsPanel`, `WithdrawPanel` (`/api/v1/creator/wallet`),
`UpgradePanel`, `SupportPanel`, verification.

---

## 5. Should be **dynamic / admin‑configurable** (currently hardcoded)

| Thing | Where hardcoded | Why it needs admin control |
|---|---|---|
| 🟠 **Event Type taxonomy** — types → scoped Categories → Genres | `EventType`/`EventTypeCategory`/`EventTypeGenre` seeded directly in DB. `api/v1/event-types/route.ts` comment: *"Will become editable from the super admin panel once that exists."* | Drives every festival's Event Types, Categories, Genres. **No admin CRUD panel.** |
| 🟠 **Accreditation card/hero badge label** | i18n "Academy Awards Qualifying" | Should reflect the actual approved accreditation type (§1.3). Add `AccreditationType.cardBadgeLabel`. |
| 🟡 **Ticket type presets** | `OrgTicketSetupPanel` `TICKET_TYPES` | Organizers can't define named ticket tiers as data. |
| 🟡 **Transactional email copy** | `src/lib/email-templates.ts` (inline HTML) | Every subject/body wording change is a deploy. No admin editor. |
| 🟡 **Ticket Protection fee %** (5%) | duplicated client + server constant | Should be an admin setting (and it is **displayed but never collected** — see §6). |
| 🟡 **Currency list / format** | `"USD ($)"`‑style strings in `currency.ts` + `<select>` | Adding a currency = code change. Move to a catalog or shared constant + admin on/off. |
| 🟡 **Platform commission default** | `festival.commissionRate` is per‑festival, but the default/fallback lives in code | Expose a global default in admin Pricing. |
| 🟢 **Auto‑badge date thresholds** (NEW/OPEN/SOON/CLOSED) | `festival-badge.ts` | Fine as code; could be a setting. |

**Already dynamic (good):** accreditation types, review criteria, category & blog pages, news,
testimonials, partners, brand carousel, social media, design & marketing catalogs, membership
plans + pricing + coupons + plan comparison + auto‑membership + gift membership, streaming‑plan
pricing, homepage content, featured dashboard content, dashboard banners, sponsorship slots,
invite‑credit pricing.

---

## 6. Missing **admin surfaces / backend models**

| Missing | Impact | Priority |
|---|---|---|
| **Event Type / Category / Genre editor** | Taxonomy un‑editable without DB access. | 🟠 |
| **Real payout ledger for creators** (`Payout` model + `/api/v1/creator/payouts` from real `Transaction`s) | Creator payouts/withdraw are fabricated (`§4`). Organizer side computes from real data but also has no persisted `Payout` records / admin payout‑run screen. | 🔴 |
| **Refund execution** | Admin "Refunded" ticket status and organizer cancellation approval only flip a DB field — **no gateway refund call** (`admin/tickets/route.ts`, `organizer/tickets/attendees/[id]/route.ts`). | 🔴 |
| **Ticket invitation / comp‑ticket system** (`Invitation` model + email + redemption) | `OrgTicketSetupPanel` "Send invitation" is faked. | 🟡 |
| **Transactional email log** (`SentEmail` model) | No audit; "Sent Emails" tabs in `OrgTicketSetupPanel` / `OrgJudgesStaffEmailPanel` are mock. | 🟡 |
| **Organizer Communication Center** (unified inbox: support + submitter + attendee) | "Coming soon". | 🟢 |
| **Audience Insights / campaign analytics** | "Coming soon". | 🟢 |
| **Real creative‑tool export** (Ad/Certificate/Laurel/Poster → PNG/PDF) | Mock text files. | 🟢 |

---

## 7. Payments & security — re‑verify before launch

_(From `pendingthings.md`; not re‑verified line‑by‑line this pass — confirm against code.)_

- 🔴 **Refunds don't refund** (see §6).
- 🔴 **No idempotency** on `POST /api/v1/tickets/purchase` and `/api/v1/festivals/donate` — a
  retried request duplicates paid orders and double‑counts discount‑code use.
- 🔴 **Checkout email‑OTP not enforced server‑side** — purchase schema has no OTP/token field;
  the OTP screen can be bypassed by posting directly.
- 🟠 **Submission checkout amount is client‑computed** (tickets/donations/membership are
  server‑priced; submissions aren't).
- 🟠 **Ticket Protection fee (5%)** displayed & added to totals but never collected.
- 🟠 OTP uses `Math.random()` not a CSPRNG; no brute‑force lockout on verify (despite
  `TwoFactor.failedVerificationCount`/`lockedUntil` fields); resend throttle is soft per‑email,
  no per‑IP.
- 🟠 Booking‑reference lookup (`festivals/[slug]/screening-access`) — no rate‑limit/lockout.
- 🟡 No `middleware.ts` — RBAC is per‑route (`requireAdmin`/`requireOrganizer`/`requireJudge`).
  Consistent today, no structural backstop.
- 🟡 Email verification not required to use an account.
- 🟡 Two independent invoice‑PDF builders (`server/ticket-invoice-pdf.ts`, `invoice-pdf.ts`) can drift.
- 🟡 Silent email failure after ticket purchase — booking succeeds, buyer gets no receipt, no warning.

---

## 8. Corrections to the old audit docs (now actually done)

`pendingthings.md` / `REMAINING_BACKEND_WORK.md` still list these as gaps — they are **fixed**:

- **Verification workflows** (creator identity, organizer identity, venue, accreditation) —
  real, DB‑backed, with admin review queues (`/api/v1/admin/verifications/*`,
  `AdminVerificationsPanel`).
- **Judge system** — `JudgingForm` model, `/api/v1/organizer/judging-form`, judge portal
  (`/judge-dashboard`, `requireJudge`), invite‑login emails, score submission. The old
  "no backend model / no judge portal / judges stuck Pending" is obsolete.
- **Organizer & creator webhooks** — real routes + shared `WebhooksPanel`.
- **Streaming‑plan purchase** — real `/api/v1/organizer/streaming-plan[/purchase]` + admin pricing.
- **Organizer transactions & payouts** — real `/api/v1/organizer/transactions`; payouts
  computed from real data (recent commits fixed currency/inflated‑balance bugs).
- **Razorpay** — real test‑mode gateway for tickets, donations, membership, invite credits.

Still true from those docs: refunds‑don't‑refund, no idempotency, decorative checkout OTP,
`OrgTicketSetupPanel` invitation/email mocks, `OrgJudgesStaffEmailPanel` sent‑email mock,
creative‑tool mock exports, creator PayoutsPanel mock.

---

## 9. Fixed in the 2026‑08‑29 session (context)

- **Festival Accreditation section** on the single page — `festival.accreditations` + catalog
  now fetched, mapped, rendered (`FestivalAccreditation.tsx`, gated on `isAccredited`).
- **Files & Attachments** — `festival.attachments` now fetched + rendered as a sidebar card
  under News (`FestivalAttachments.tsx`); heading is the organizer‑editable `attachmentsLabel`
  (new column, migration `20260829150000`).
- **Event Prospective** — new `prospective*` columns (migration `20260829140000`); wired
  Manage → API → DB → a stat section under Awards & Prizes.
- **Organizer avatars** — write path added (`staffSchema.image` + PUT persistence + optional
  per‑row photo uploader). Front end already rendered `org.image`.
- **Rules / Awards section blurb** — custom `rulesDescription` / `awardsDescription` now
  *replace* the static text instead of stacking below it.

---

## 10. Prioritized backlog

### 🔴 Before real launch
1. Refund execution (real gateway refund calls).
2. Idempotency keys on `purchase` / `donate`.
3. Server‑enforced checkout OTP; server‑price submission checkout.
4. Real creator payout ledger (`Payout` model + `/api/v1/creator/payouts` from real transactions).

### 🟠 Flow completeness
5. Festival **contact‑visibility** — column + `PUT` field + enforcement in `FestivalContact.tsx`.
6. **Event Type / Category / Genre** admin editor.
7. Accreditation badge label driven by the real approved accreditation type (cards + hero).
8. Wire the festival "Select Category" input, or delete it + `virtualScreening`.
9. OTP CSPRNG + brute‑force lockout; rate‑limit the booking‑ref lookup.

### 🟡 Data integrity / polish
10. Creator profile: add `accreditations` + `languages[]` to schema + route (currently dropped).
11. Surface per‑category eligibility on the public categories section (and verify submit‑modal enforcement).
12. `Invitation` + `SentEmail` models (kill the `OrgTicketSetupPanel` / `OrgJudgesStaffEmailPanel` mocks).
13. Festival news `publishedAt`; stop swallowing profile save errors; sponsor logo upload → data URI (not `createObjectURL`).
14. Real PNG/PDF export for the creative tools & season reports.

### 🟢 Later
15. Communication Center, Audience Insights, campaign analytics.
16. `middleware.ts` RBAC backstop; unify the two invoice‑PDF builders.
17. Admin editor for transactional email copy; currency catalog; global commission default.
