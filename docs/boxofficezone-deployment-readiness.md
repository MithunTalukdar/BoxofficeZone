# Hostinger রিলিজ প্রস্তুতি

## ব্যাচ ১১৮ (`/festivals` রিডিজাইন + ব্যাচ ১০৯–১১৮ পূর্ণ CI যাচাই)

`/festivals` পেজ ও কালেক্টিবল কার্ড রিডিজাইন (এবং Hotfix 108.1 ও UI ব্যাচ ১০৯–১১৭) একত্রে পূর্ণ CI পাইপলাইনে পাস করেছে: **`63/63`** unit, `tsc` **`exit 0`**, **`368/368`** build (`var/boz-build118.log`), **`120/120`** IT (`var/boz-118-it.log`, `SCREEN 360/768/1440 overflow 0`), ESLint **`0 errors / 192 warnings`** (`var/boz-lint118.log`)। কোনো ব্যাকএন্ড/ডাটাবেস/নিরাপত্তা পরিবর্তন নেই। প্রোডাকশন অবস্থা `BLOCKED`।

## ব্যাচ ১০৮ (Executive বিল/ইনভয়েস PDF ও মাল্টি-শিট `.xlsx` এক্সপোর্ট)

সব ৫টি ইনভয়েস PDF, চেকআউট রিসিট PDF, Creator/Organizer KPI PDF রিপোর্ট ও আসল মাল্টি-শিট `.xlsx` এক্সপোর্ট (আলাদা ক্যাটেগরি ট্যাব, `csvFormulaSafe`, `Summary` ডাবল-কাউন্ট ফিক্সসহ) সম্পন্ন ও যাচাইকৃত (`63/63` unit, `368/368` build, `120/120` IT, ESLint `0/193`, লাইভ `INV-R91P4QW0.pdf` `200`/`private, no-store`/`nosniff`)। প্রোডাকশন অবস্থা `BLOCKED`।

## ব্যাচ ১০৭ (উভয় ৩৫ মিমি ফিল্মস্ট্রিপ — হোমে `hero` + সব পেজের ফুটারে `footer`)

হোমে বড় ডুয়াল-রিল `variant="hero"` এবং প্রতিটি পেজের ফুটারে সরু `w-full` `variant="footer"` (`gapToFooter: 0`) দুটোই একসাথে সক্রিয় ও যাচাইকৃত (`62/62` unit, `368/368` build, `120/120` IT, ESLint `0/193`)। কোনো ব্যাকএন্ড/লজিক পরিবর্তন নেই। প্রোডাকশন অবস্থা `BLOCKED`।

## ব্যাচ ১০৬ (ফুটারের ঠিক উপরে ফুল-উইডথ সরু ৩৫ মিমি ফিল্মস্ট্রিপ — প্রতিটি পেজে)

`CinemaFilmstripMarquee` হোমপেজের মাঝখান থেকে সরিয়ে `Footer.tsx`-এর ঠিক উপরে এ মাথা থেকে ও মাথা (`w-full`, `gapToFooter: 0`) সরু রিবন হিসেবে যুক্ত ও যাচাইকৃত (`62/62` unit, `368/368` build, `120/120` IT, ESLint `0/193`)। কোনো ব্যাকএন্ড/লজিক পরিবর্তন নেই। প্রোডাকশন অবস্থা `BLOCKED`।

## ব্যাচ ১০৫ (৯-ব্যাচ সিনেমাটিক UI/UX আপগ্রেড — U1–U9)

`docs/boxofficezone-ui-upgrade-plan.md` অনুযায়ী ৩৫ মিমি ডুয়াল-রিল সাইড-স্ক্রোলিং ফিল্মস্ট্রিপ, হোলোগ্রাফিক কার্ড, স্পষ্ট `STANDARD`/`PRO`/`PREMIUM` ব্যাজ ও টিকেট-স্টাব নচ যুক্ত ও যাচাইকৃত (`61/61` unit, `368/368` build, `120/120` IT, ESLint `0/193`, `LIVE_BATCH_104_OK`)। কোনো ব্যাকএন্ড/লজিক পরিবর্তন নেই। প্রোডাকশন অবস্থা `BLOCKED`।

## ব্যাচ ১০৪ (Navbar কারেন্সি ড্রপডাউন অপসারণ, ডিফল্ট `USD` ও ভাষা-ভিত্তিক Auto-Sync)

Navbar থেকে অতিরিক্ত কারেন্সি ড্রপডাউন (`CurrencySwitcher`) সরানো হয়েছে, IP লোকেশন যা-ই হোক প্রথম ভিজিটে ডিফল্ট কারেন্সি সর্বদা **`USD`** নিশ্চিত করা হয়েছে এবং ১২টি ভাষার সবকটিই বিশ্বজুড়ে স্বয়ংক্রিয়ভাবে সঠিক কারেন্সিতে বদলে যাচ্ছে (`LIVE_BATCH_104_OK`)। যাচাই: `61/61` unit, `368/368` build (`var/boz-build104.log`), `120/120` IT (`var/boz-104-it.log`), ESLint `0/193` (`var/boz-lint104.log`)। প্রোডাকশন অবস্থা `BLOCKED`।

## ব্যাচ ১০৩ (ল্যাঙ্গুয়েজ ↔ কারেন্সি Auto-Sync ও ১৬-কারেন্সি সুইচার)

`CurrencyContext` + `boz_currency` কুকি + ১২টি ভাষার ডিফল্ট কারেন্সি (`USD` fallback) + Navbar ১৬-কারেন্সি পিকার + `/tickets`/`Pricing`/`Workshops`/Checkouts/Plans লাইভ কনভার্সন যুক্ত ও Chrome-এ প্রমাণিত। পেমেন্ট settlement allowlist (`12` কারেন্সি) অক্ষত। যাচাই: `61/61` unit, `368/368` build, `120/120` IT, ESLint `0/193`। প্রোডাকশন অবস্থা `BLOCKED`।

## ব্যাচ ১০২ (`DCP`, `Help Center`, `Rent/Sale`, Admin DB Health ও Workshop Transfer/Cancel)

`/dcp-required` (`BOZ-53` → `PARTIAL`), লাইভ DB-চালিত `/help` ও ড্যাশবোর্ড `Help Center / FAQs` (`BOZ-50` → `PARTIAL`), Creator `Rent / Sale Project` প্যানেল, Admin `AdminMongoHealthCard`, ও Workshop `transfer`/`cancel`/`Delete Draft` যুক্ত। যাচাই: `60/60` unit, `0/0` scoped ESLint, `tsc` `exit 0`, `368/368` build, `120/120` IT, ESLint `0/193`, লাইভ probe সব পাস। **`VERIFIED 6, PARTIAL 33, BLOCKED 14`**। প্রোডাকশন অবস্থা `BLOCKED`।

## ব্যাচ ৯৯–১০১ (৭টি Word ডক অডিট + Footer/Contact/Embed Guide + Workshop মডিউল)

`box_office.zip`-এর ৭টি Word ডক অডিট করে সম্পূর্ণ ৬-পৃষ্ঠার embed গাইড (`/help/project-media`), `/contact` (`POST /api/v1/public/contact`), `Footer` `public`/`dashboard` ভ্যারিয়েন্ট, এবং ১০-টেবিল `Workshop.docx` মডিউল (১২টি API, `/workshops`, `/workshops/[slug]`, `/workshops/verify/[certNumber]`, Creator/Organizer/Admin প্যানেল) যুক্ত। যাচাই: `8/8` preview/archive, `59/59` unit, `tsc` exit 0, **`366/366`** build, **`120/120`** IT, ESLint `0/193`, লাইভ probe সব পাস। **`BOZ-26`** → **`PARTIAL`** (`VERIFIED 6, PARTIAL 31, BLOCKED 16`)। প্রোডাকশন অবস্থা `BLOCKED`।

## ব্যাচ ৯৮ (Word Points 19, 21, 26 ও 46)

ফুটারে `Design`-এর পরে **`Buy Projects` (`/projects`)** যুক্ত (১২টি ভাষায়), হোমপেজে `Project Spotlight` `/api/v1/featured/projects` fallback + স্থায়ী **`Buy Projects →`** CTA চালু, এবং `LogoButtonsGallery` ও `howItWorks/en.ts`-এ `filmmaker` → `creator/submitter` পরিভাষা সংশোধন। যাচাই: `58/58` unit, scoped ESLint `0/0`, `tsc` `exit 0`, `365/365` build (`var/boz-build98.log`), `120/120` IT (`var/boz-98-it.log`), পূর্ণ ESLint (`0/191`, `var/boz-lint98.log`)। প্রোডাকশন অবস্থা `BLOCKED`।

## ব্যাচ ৯৭ (MongoDB Cutover Phase 5 Repository Core)

Phase 5 (`catalog-repo.ts` + ১১টি index) সম্পন্ন ও যাচাইকৃত (`7/7` Phase 5 + `6/6` Phase 2 Replica Set, `57/57` unit, `tsc` `exit 0`, `365/365` build, `120/120` IT, পূর্ণ ESLint `0/191`)। এখন **MongoDB Phase 0–5 repository কোর সম্পূর্ণ**। লাইভ অ্যাপ Phase 6 পাস না করা পর্যন্ত PostgreSQL 16-তেই নিরাপদ; প্রোডাকশন অবস্থা `BLOCKED` (বাইরের Atlas URI, sandbox কী, off-device ব্যাকআপ, ৪৮১ রুটের driver switch, Hostinger staging ও আইনি সিদ্ধান্ত বাকি)।

## ব্যাচ ৯৬ (MongoDB Cutover Phase 3–4 Repository Core)

MongoDB Financial Core (`checkout-repo.ts`), `ticket_order.total` ফিক্স, ১০-সিরিজ Super Admin analytics ও role-scoped Organizer/Creator summaries সম্পন্ন ও যাচাইকৃত (`7/7` Phase 3–4 + `8/8` Phase 1 Replica Set, `57/57` unit, `tsc` `exit 0`, `365/365` build, `120/120` IT, পূর্ণ ESLint `0/191`)। লাইভ অ্যাপ Phase 6 পাস না করা পর্যন্ত PostgreSQL 16-তেই নিরাপদ; প্রোডাকশন অবস্থা `BLOCKED` (বাইরের Atlas URI, sandbox কী, off-device ব্যাকআপ, ৪৮১ রুটের driver cutover, Hostinger staging ও আইনি সিদ্ধান্ত বাকি)।

## ব্যাচ ৯৫ (MongoDB Cutover Phase 2 কোর)

Root `package.json`-এ `mongodb@6.22.0` যোগ, `src/lib/mongodb/` (`decimal`, `client`, `indexes`, `auth-repo`, `finance-repo`, `admin-analytics-repo`, `index`) এবং Super Admin `/api/v1/admin/mongodb/health` রুট সম্পন্ন। যাচাই: MongoDB `7.0.24` Replica Set `6/6` (`16.18s`), `57/57` unit, `tsc` `exit 0` (`22s`), `365/365` build (`var/boz-build95.log`), `120/120` IT (`var/boz-95-it.log`), পূর্ণ ESLint (`0 errors, 191 warnings`, `var/boz-lint95.log`)। লাইভ অ্যাপ Phase 6 পাস না করা পর্যন্ত PostgreSQL 16-তেই নিরাপদ; প্রোডাকশন অবস্থা `BLOCKED`।

## ব্যাচ ৯৪ (MongoDB Cutover Phase 0–1)

পূর্ণ ৬-ধাপের MongoDB মাইগ্রেশন প্ল্যান (`docs/boxofficezone-mongodb-migration-plan.md`) ও যাচাইকৃত MongoDB `7.0.24` Replica-Set Core (`scripts/boz-mongo-runtime.mjs`, `8/8` পাস `13.86s`, `SCOPED_LINT_EXIT=0`) প্রস্তুত। লাইভ অ্যাপ Phase 6 পাস না করা পর্যন্ত PostgreSQL 16-তেই নিরাপদ আছে। প্রোডাকশন অবস্থা `BLOCKED` (Phase 2-এর জন্য root `mongodb` dependency অনুমোদন, rotate করা Atlas URI, sandbox কী, off-device ব্যাকআপ, Hostinger staging ও আইনি সিদ্ধান্ত বাকি)।

## ব্যাচ ৯৩

`admin-analytics` `$3` → `$2` PostgreSQL ক্র্যাশ ফিক্স, `festival-images` protocol-relative redirect রোধ, এবং অবশিষ্ট সব wallet/payout mutation (`admin/refund-requests/[id]`, `organizer/wallet/debit`, `admin/wallet/adjust`, `organizer-wallet`, `refund-decisions`, `inviteCredits`, `festival-donations`, `creator-payouts`)-এ `FOR UPDATE` + atomic `increment`/`decrement`/status claim যুক্ত। যাচাই: `57/57` unit, scoped ESLint `0/1` (pre-existing), `tsc --noEmit` `exit 0` (`1m57s`), isolated webpack build `364/364` (`var/boz-build93.log`), `120/120` API/DB+Chrome (`var/boz-93-it.log`), পূর্ণ ESLint (`0 errors, 191 warnings`, `var/boz-lint93.log`)। প্রোডাকশন অবস্থা `BLOCKED` (বাইরের sandbox, off-device ব্যাকআপ, Hostinger staging, SMS প্রোভাইডার ও আইনি/কপি সিদ্ধান্ত বাকি)।

## ব্যাচ ৯২

`marketing/bookings` ও `creator-earnings`-এ wallet `FOR UPDATE` lock + payment replay যাচাই (`409 PAYMENT_ALREADY_USED`, replay-এ auto-refund বন্ধ), `creator-earnings`-এ atomic `prizeCreditedAt: null` claim, `streaming-plan/purchase`-এ `paypalCaptureId` replay যাচাই ও `/api/cron/:path*` + `/api/auth/:path*`-এ `X-Content-Type-Options: nosniff` যুক্ত। যাচাই: `56/56` unit, scoped ESLint `0/0`, `tsc --noEmit` `exit 0` (`1m49s`), isolated webpack build `364/364` (`var/boz-build92.log`), `120/120` API/DB+Chrome (`var/boz-92-it.log`), পূর্ণ ESLint (`0 errors, 191 warnings`, `var/boz-lint92.log`)। প্রোডাকশন অবস্থা `BLOCKED` (বাইরের sandbox, off-device ব্যাকআপ, Hostinger staging, SMS প্রোভাইডার ও আইনি/কপি সিদ্ধান্ত বাকি; cross-user একই মিলিসেকেন্ডের replay রোধে DB `@@unique` replay constraint স্কিমা ব্যাচে ঐচ্ছিক ফলো-আপ হিসেবে নথিভুক্ত)।

## ব্যাচ ৯১

অবশিষ্ট ৫টি Razorpay purchase পথে (`marketing/bookings`, `creator-earnings`, `festival-donations`, `inviteCredits`, `membership-actions`) `confirmRazorpayCapture`, ১৪টি `/api/cron/*` রুটে constant-time `CRON_SECRET` যাচাই (`src/lib/server/cron-auth.ts`) ও `next.config.ts`-এ `"/api/cron/:path*"` `private, no-store` হেডার যুক্ত। যাচাই: `55/55` unit, scoped ESLint `0/0`, `tsc --noEmit` `exit 0` (`42s`), isolated webpack build `364/364` (`var/boz-build91.log`), `120/120` API/DB+Chrome (`var/boz-91-it.log`), পূর্ণ ESLint (`0 errors, 191 warnings`, `var/boz-lint91.log`)। প্রোডাকশন অবস্থা `BLOCKED` (বাইরের sandbox, off-device ব্যাকআপ, Hostinger staging, SMS প্রোভাইডার ও আইনি/কপি সিদ্ধান্ত বাকি; `Submission`/`CreatorEarning`/`MarketingBooking` payment-ID DB `@@unique` replay constraint ফলো-আপ হিসেবে নথিভুক্ত)।

## ব্যাচ ৯০ (ব্যাচ ১ স্থানীয় যাচাই ও Sandbox Preflight)

নতুন `scripts/boz-env-check.mjs` (মান প্রিন্ট না করে ব্যাচভিত্তিক কী-প্রস্তুতি যাচাই) ও সম্পূর্ণ `docs/boxofficezone-inputs.md` যুক্ত। `boz-archive`+`boz-preview` `8/8`, ১৪/১৪ cron রুট `CRON_SECRET=True`। `.env.development.local`-এ এখনো কেবল `Core` ৩টি কী আছে; `portableCount: 0` এবং Batch 2/3/4/6 কীগুলো অনুপস্থিত। `PAYPAL_ENV=sandbox` ছাড়া `src/lib/paypal.ts` ডিফল্টে `live` মোডে চলে — সতর্কতা গাইড ও স্ক্রিপ্টে যুক্ত। প্রোডাকশন অবস্থা `BLOCKED`।

## ব্যাচ ৮৯

`attendees/invoice.ts` stored HTML/XSS escape, ৩টি CSV/XLS exporter-এ formula injection সুরক্ষা, `GalleryMediaSection` `dangerouslySetInnerHTML` অপসারণ এবং `OrgDashboardPanel` `ledgerSym` + ৫টি unused `eslint-disable` সংশোধন সম্পন্ন। যাচাই: `54/54` unit, `tsc --noEmit` `exit 0`, isolated webpack build `364/364` (`var/boz-build89.log`), `120/120` API/DB+Chrome (`var/boz-89-it.log`), পূর্ণ ESLint (`0 errors, 191 warnings`, `var/boz-lint89.log`)। প্রোডাকশন অবস্থা অপরিবর্তিত (`BLOCKED` — বাইরের sandbox, off-device ব্যাকআপ, Hostinger staging, SMS প্রোভাইডার ও আইনি/কপি সিদ্ধান্ত বাকি)।

## ব্যাচ ৮৮

`next.config.ts`-এ অবশিষ্ট ৩০টি প্রাইভেট/পেমেন্ট/টোকেন API পথে `Cache-Control: private, no-store` এবং `/uploads/[...path]/route.ts`-এ `nosniff` + SVG `CSP sandbox` যুক্ত। যাচাই: `53/53` unit, `tsc --noEmit` `exit 0`, isolated webpack build `364/364` (`var/boz-build88.log`), `120/120` API/DB+Chrome (`var/boz-88b-it.log`), পূর্ণ ESLint (`0 errors, 197 warnings`, `var/boz-lint88.log`)। প্রোডাকশন অবস্থা অপরিবর্তিত (`BLOCKED` — বাইরের sandbox, off-device ব্যাকআপ, Hostinger staging, SMS প্রোভাইডার ও আইনি/কপি সিদ্ধান্ত বাকি)।

## ব্যাচ ৮৭

`JudgeDashboardClient`, `JudgeScoreFormPanel` (`[submission.id]` stale-form বাগ + `catch`/revert), `AccountRolesClient` এবং `MyProjectsPanel` (missing `.catch()` + `loadError`/Retry) সংশোধন সম্পন্ন। যাচাই: `52/52` unit, `tsc --noEmit` `exit 0`, isolated webpack build `364/364` (`var/boz-build87.log`), `120/120` API/DB+Chrome (`var/boz-87-it.log`), পূর্ণ ESLint (`0 errors, 197 warnings`, `var/boz-lint87.log`)। প্রোডাকশন অবস্থা অপরিবর্তিত (`BLOCKED` — বাইরের sandbox, off-device ব্যাকআপ, Hostinger staging, SMS প্রোভাইডার ও আইনি/কপি সিদ্ধান্ত বাকি)।

## ব্যাচ ৮৬

কোর organizer `expenses`, `transactions`, `on-demand-payout`, `admin/refund-requests` ও `payouts.ts`-এ নীরব `?? 1` FX fallback বন্ধ করে `503 RATE_UNAVAILABLE` + `private, no-store` চালু; `OrgTransactionsPanel`, `OrgReportsPanel`, `OrgFinanceOverviewPanel`, `OrgPayoutsPanel`-এ স্পষ্ট error + Retry এবং দুই Support প্যানেলে `alert()` সরিয়ে `replyError` যুক্ত। যাচাই: `51/51` unit, `tsc --noEmit` `exit 0`, isolated webpack build `364/364` (`var/boz-build86.log`), `120/120` API/DB+Chrome (`var/boz-86-it.log`), পূর্ণ ESLint (`0 errors, 199 warnings`, `var/boz-lint86.log`)। প্রোডাকশন অবস্থা অপরিবর্তিত (`BLOCKED` — বাইরের sandbox, off-device ব্যাকআপ, Hostinger staging, SMS প্রোভাইডার ও আইনি/কপি সিদ্ধান্ত বাকি)।

## ব্যাচ ৮৫

`WishlistPanel`/`OrgWishlistPanel` revert-on-failure, `OrgAccountsSetupPanel`/`OrgNotificationsPanel`/`NotificationsPanel` ফাঁকা-ফর্ম overwrite রোধ ও `saveError`, `OrgManageJudgesPanel` variant error এবং `SubmissionsPanel` বাস্তব CSV/Excel/PDF ডাউনলোড সম্পন্ন। যাচাই: `50/50` unit, `tsc --noEmit` `exit 0`, isolated webpack build `364/364` (`var/boz-build85.log`), `120/120` API/DB+Chrome (`var/boz-85-it.log`), পূর্ণ ESLint (`0 errors, 199 warnings`, `var/boz-lint85.log`)। প্রোডাকশন অবস্থা অপরিবর্তিত (`BLOCKED` — বাইরের sandbox, off-device ব্যাকআপ, Hostinger staging, SMS প্রোভাইডার ও আইনি/কপি সিদ্ধান্ত বাকি)।

## ব্যাচ ৮৪

Organizer রিফান্ড/খরচ/ফিনান্স ওভারভিউ/পেআউট প্যানেল, Creator পেমেন্ট-সেটআপ (ফাঁকা ফর্মে overwrite রোধ), রিপোর্ট, মার্কেটিং ও Admin Home search-এ স্পষ্ট error + Retry ও `window.alert` অপসারণ সম্পন্ন। যাচাই: `49/49` unit, `tsc --noEmit` `exit 0`, isolated webpack build `364/364` (`var/boz-build84.log`), `120/120` API/DB+Chrome (`var/boz-84-it.log`), পূর্ণ ESLint (`0 errors, 199 warnings`, `var/boz-lint84.log`)। প্রোডাকশন অবস্থা অপরিবর্তিত (`BLOCKED` — বাইরের sandbox, off-device ব্যাকআপ, Hostinger staging, SMS প্রোভাইডার ও আইনি/কপি সিদ্ধান্ত বাকি)।

## ব্যাচ ৮৩

`organizer/refunds` ও `organizer/tickets` API-তে নীরব `?? 1` FX fallback বন্ধ, `set-password` ও `archive-and-reset`-এ কাঁচা `err.message` লিক বন্ধ, এবং ৭টি Creator/Organizer UI প্যানেলে false-success, silent-delete ও missing-error সংশোধন সম্পন্ন। যাচাই: `48/48` unit, `tsc --noEmit` `exit 0`, isolated webpack build `364/364` (`var/boz-build83.log`), `120/120` API/DB+Chrome (`var/boz-83-it.log`), পূর্ণ ESLint (`0 errors, 199 warnings`, `var/boz-lint83.log`)। প্রোডাকশন অবস্থা অপরিবর্তিত (`BLOCKED` — বাইরের sandbox, off-device ব্যাকআপ, Hostinger staging, SMS প্রোভাইডার ও আইনি/কপি সিদ্ধান্ত বাকি)।

## ব্যাচ ৮২

অবশিষ্ট ৫টি Admin, ২টি Organizer ও ৫টি Creator অর্থ/ফলাফল/রিভিউ প্যানেলে স্পষ্ট error + Retry ও revert-on-failure যুক্ত হয়েছে। যাচাই: `47/47` unit, `tsc --noEmit` `exit 0`, isolated webpack build `364/364` (`var/boz-build82.log`), `120/120` API/DB+Chrome (`var/boz-82-it.log`), পূর্ণ ESLint (`0 errors, 200 warnings`, `var/boz-lint82.log`)। প্রোডাকশন অবস্থা অপরিবর্তিত (`BLOCKED` — বাইরের sandbox, off-device ব্যাকআপ, Hostinger staging, SMS প্রোভাইডার ও আইনি/কপি সিদ্ধান্ত বাকি)।

## ব্যাচ ৮১

পুরো Admin ড্যাশবোর্ডের অবশিষ্ট ২৯টি `SkeletonList` + `fetch(` প্যানেলে স্পষ্ট `loadError`/`detailError`/`actionError`, `Retry` এবং optimistic revert-on-failure যুক্ত হয়েছে (স্ক্যানে অবশিষ্ট ফাঁক `0`)। যাচাই: `46/46` unit, `tsc --noEmit` `exit 0`, isolated webpack build `364/364` (`var/boz-build81.log`), `120/120` API/DB+Chrome (`var/boz-81b-it.log`; প্রথম রানে transient PGlite `25P02`), পূর্ণ ESLint (`0 errors, 200 warnings`, `var/boz-lint81.log`)। প্রোডাকশন অবস্থা অপরিবর্তিত (`BLOCKED`)।

## ব্যাচ ৮০

৬টি উচ্চ-ট্রাফিক Admin প্যানেলে (`AdminPayoutsPanel`, `AdminCreatorPayoutsPanel`, `AdminRefundsPanel`, `AdminFestivalsPanel`, `AdminSubmissionsPanel`, `AdminDonationsPanel`) নীরব খালি তালিকা, stuck `<SkeletonList />` ও নীরব mutation/bulk ব্যর্থতা দূর করে স্পষ্ট `loadError`/`detailError`/`actionError` ও Retry যুক্ত হয়েছে। যাচাই: `8/8` preview/archive, `45/45` unit, `tsc --noEmit` `exit 0`, isolated webpack build `364/364` (`var/boz-build80.log`), `120/120` API/DB+Chrome (`var/boz-80-it.log`), পূর্ণ ESLint (`0 errors, 200 warnings`, `var/boz-lint80.log`)। প্রোডাকশন অবস্থা অপরিবর্তিত (`BLOCKED`)।

## ব্যাচ ৭৯

`next.config.ts` `headers()`-এর মাধ্যমে `/api/v1/:path*`-এ `X-Content-Type-Options: nosniff` এবং `/api/v1/{admin,organizer,creator,judge,account}/:path*` ও `/api/auth/:path*`-এ গ্লোবাল `Cache-Control: private, no-store` যুক্ত হয়েছে (পাবলিক ক্যাটালগ ক্যাশিং অক্ষত)। `AdminWalletPanel`, `AdminUsersPanel` ও `AdminTicketsPanel`-এ স্পষ্ট error + Retry ও `PATCH` error যুক্ত। যাচাই: `44/44` unit, `tsc --noEmit` `exit 0`, isolated webpack build `364/364` (`var/boz-build79.log`), `120/120` API/DB+Chrome (`var/boz-79-it.log`), পূর্ণ ESLint (`0 errors, 200 warnings`, `var/boz-lint79.log`)। প্রোডাকশন অবস্থা অপরিবর্তিত (`BLOCKED` — বাইরের sandbox, off-device ব্যাকআপ, Hostinger staging, SMS প্রোভাইডার ও আইনি/কপি সিদ্ধান্ত বাকি)।

## ব্যাচ ৭৮

সব ৫টি invoice PDF ও ২টি `transactions` রুটে `Cache-Control: private, no-store` (PDF-এ `X-Content-Type-Options: nosniff` সহ) যুক্ত এবং `festivals/mine`-এ স্পষ্ট `EVENT_TYPE_LIMIT_REACHED`। যাচাই: `44/44` unit, `tsc --noEmit` `exit 0`, isolated webpack build `364/364` (`var/boz-build78b.log`), `120/120` API/DB+Chrome (`var/boz-78b-it.log`), পূর্ণ ESLint (`0 errors, 200 warnings`, `var/boz-lint78b.log`)। প্রোডাকশন অবস্থা অপরিবর্তিত (`BLOCKED`)।

## ব্যাচ ৭৭

সমসাময়িক আপলোড কোটা, ফেস্টিভ্যাল publish সীমা, `streaming-plan` ওয়ালেট/Razorpay capture/replay ও account purge নিরাপত্তা শক্তিশালী করা হয়েছে। যাচাই: `43/43` unit, `tsc --noEmit` `exit 0`, isolated webpack build `364/364` (`var/boz-build77.log`), `120/120` API/DB+Chrome (`var/boz-77-it.log`), পূর্ণ ESLint (`0 errors, 200 warnings`, `var/boz-lint77.log`)। প্রোডাকশন অবস্থা অপরিবর্তিত (`BLOCKED` — বাইরের sandbox, staging ও মালিকের বাকি সিদ্ধান্তগুলো অপেক্ষমাণ)।

## ব্যাচ ৭৬

সুপার অ্যাডমিন বাণিজ্যিক নীতি ও প্রাইসিং কন্ট্রোল সেন্টার সম্পন্ন (`20261226000100_commercial_policy_controls` additive migration, `/api/v1/admin/policies` `requireSuperAdmin()` + `private, no-store`, অডিট লগ ও reset-to-default)। যাচাই: `5/5` preview, `204` migration (`14` অমিল), `42/42` unit, `tsc --noEmit` `exit 0`, isolated webpack build `364/364` (`BUILD_EXIT=0`, `var/boz-build76.log`), `118/118` API/DB+Chrome (`var/boz-76-it.log`), পূর্ণ ESLint (`0 errors, 200 warnings`, `var/boz-lint76.log`)। প্রোডাকশন অবস্থা অপরিবর্তিত (`BLOCKED` — বাইরের sandbox, off-device ব্যাকআপ, MongoDB staging/adapter ও Hostinger staging বাকি)।

## ব্যাচ ৭৫

Pro/Premium মূল্য ও সদস্যপদ স্থিতি একত্রীকরণ এবং তাজা এনক্রিপ্টেড ব্যাকআপ + MongoDB 7.0.24 রিহার্সাল সম্পন্ন (`physical-2026-12-25T20-10-18-508Z.boz`, `preview-2026-12-25T20-11-20-357Z.boz`, `mongo-2026-12-25T20-12-25-245Z.boz`)। যাচাই: ৮/৮ preview/archive, ৪১/৪১ unit, isolated webpack build ৩৬৩/৩৬৩ (`BUILD_EXIT=0`, `var/boz-build75.log`), ১১৬/১১৬ API/DB+Chrome (`var/boz-75-it.log`), পূর্ণ ESLint (০ error, ২০১ warning, `var/boz-lint75.log`)। প্রোডাকশন অবস্থা অপরিবর্তিত (`BLOCKED` — off-device portable ব্যাকআপ, রিমোট MongoDB staging/adapter সিদ্ধান্ত, provider sandbox ও বাণিজ্যিক নীতি বাকি)।

## ব্যাচ ৭৪

`submissions/route.ts`-এ capture/transaction-এর আগেই FX হার যাচাই হয় (`503 RATE_UNAVAILABLE`)। চূড়ান্ত যাচাই: ৮/৮ preview/archive, ৪০/৪০ unit, ২০৩ migration (১৪ নির্দিষ্ট legacy অমিল), `tsc --noEmit` exit 0, isolated webpack build ৩৬৩/৩৬৩ (`BUILD_EXIT=0`, `var/boz-build74.log`), ১১৬/১১৬ API/DB+Chrome (`var/boz-74-it.log`), পূর্ণ ESLint (০ error, ২০১ warning, `var/boz-lint74.log`)। প্রোডাকশন অবস্থা অপরিবর্তিত (`BLOCKED` — staging, provider sandbox, backup restore ও মালিকের নীতি সিদ্ধান্ত বাকি)।

## ব্যাচ ৭৩

`edit-profile`, `accounts-setup`, `ticket-setup` ও `judges-staff-email` টিম সেশনের জন্য অবরুদ্ধ করা হয়েছে এবং `verification` / `ticket-email-settings` background `403` fetch বন্ধ হয়েছে। প্রোডাকশন বিল্ড: isolated `next build --webpack` ৩৬৩/৩৬৩ (`BUILD_EXIT=0`, `var/boz-build73.log`)। রিলিজ অবস্থা অপরিবর্তিত (`BLOCKED`)।

## ব্যাচ ৭২

`payouts.ts` (এবং `admin/payouts/{[id],generate}`) ও `admin/refund-requests/[id]` এখন FX অনুপলব্ধ হলে `503 RATE_UNAVAILABLE` দেয়; `webhooks/{paypal,razorpay}` স্বাক্ষর না থাকলে বা secret অনুপস্থিত থাকলে fail-closed নিশ্চিত। প্রোডাকশন বিল্ড: isolated `next build --webpack` ৩৬৩/৩৬৩ (`BUILD_EXIT=0`, `var/boz-build72.log`)। রিলিজ অবস্থা অপরিবর্তিত (`BLOCKED`)।

## ব্যাচ ৭১

`screening-access`, `watch-playlist/[playlistId]`, `organizer/download-requests` ও `organizer/submissions`-এ `Cache-Control: private, no-store` যোগ হয়েছে। `screening-access` এখন atomic claim ও `Confirmed` শর্ত যাচাই করে। donation, prize, marketing checkout ও membership এখন FX অনুপলব্ধ হলে `503 RATE_UNAVAILABLE` দেয়। প্রোডাকশন বিল্ড: isolated `next build --webpack` ৩৬৩/৩৬৩ (`BUILD_EXIT=0`, `var/boz-build71.log`)। রিলিজ অবস্থা অপরিবর্তিত (`BLOCKED`)।

## ব্যাচ ৭০

`judge/submissions/route.ts`-এ `Cache-Control: private, no-store` যোগ হয়েছে; `award-prize` POST owner-only করা হয়েছে। প্রোডাকশন বিল্ড sandbox-এর ভেতরে isolated `next build --webpack` দিয়ে ৩৬৩/৩৬৩ পেজ (`BUILD_EXIT=0`, `var/boz-build70.log`) যাচাই হয়েছে। রিলিজ অবস্থা অপরিবর্তিত (`BLOCKED`)।

## ব্যাচ ৬৯

`laurels`, `laurels/config`, `ads/config`, `certificates/config`, `certificates/rules` এবং `voting`-এ `Cache-Control: private, no-store` যোগ হয়েছে। Next.js 16-এর ৪টি অবৈধ route export আলাদা মডিউলে সরানো বা unexport করা হয়েছে (`refund-entity.ts`, `online-festival.ts`, `announcementStatus`, `CERTIFIABLE_STATUSES`)। কম ফ্রি RAM-এর Windows মেশিনে Turbopack native Rust OOM (`BUILD_EXIT=3221226505`) হওয়ায় sandbox-এর ভেতরেই isolated `next build --webpack` চালিয়ে ৩৬৩/৩৬৩ পেজ বিল্ড (`BUILD_EXIT=0`, `var/boz-build69.log`) নিশ্চিত করা হয়েছে। প্রোডাকশন অবস্থা অপরিবর্তিত (`BLOCKED`)।

## ব্যাচ ৬৮

`festivals/archives`, `archives/[id]/download`, `overview` ও `mine`-এ `Cache-Control: private, no-store` (এবং ZIP-এ `X-Content-Type-Options: nosniff`) যোগ হয়েছে। Windows sandbox-এ Turbopack NTFS junction (`os error 80`) আটকে যেতে পারে; তাই isolated build-এ empty `.next/node_modules` পরিষ্কার করে বাইরে চালাতে হয়েছে। প্রোডাকশন অবস্থা অপরিবর্তিত (`BLOCKED`)।

## ব্যাচ ৬৫–৬৭

পুরোনো ডেভ সার্ভারের .next/dev/types অসম্পূর্ণ থাকলে আগে ডেভ সার্ভারের অবস্থা পরীক্ষা করুন। তৈরি হওয়া পুরোনো ফাইলের ব্যাকআপে .orig প্রত্যয় রাখুন যাতে TypeScript প্রকল্পে সেটি ধরা না পড়ে। উৎস ফাইল বা tsconfig-এর যাচাই শিথিল করবেন না। প্রোডাকশন গেট অপরিবর্তিত। স্থানীয় fixture দিয়ে দল, বিলিং, প্রকাশ ও স্টোরেজ দেখা হয়েছে।

## ব্যাচ ৬০–৬৪

[পরীক্ষার সেটিং](boxofficezone-inputs.md) ও [স্থানীয় ব্যাকআপ](boxofficezone-recovery.md) দেখুন। বিজ্ঞপ্তি, Google সম্মতি, ব্যক্তিগত Bunny zone, স্টোরেজ স্থায়িত্ব ও প্রকৃত ডেটাবেস বদল এখনও পরীক্ষাধীন। সার্ভার স্টার্টআপে MongoDB import চালাবেন না।

**BLOCKED**। এখানে কোনো release, DNS পরিবর্তন বা deployment করা হয়নি। বাস্তবে production-এ নেওয়ার আলাদা নির্দেশ এলে প্রকল্পের DEPLOY.md প্রযোজ্য।

1. **বিল্ড ও উৎস**। এই কপির Git ইতিহাস নেই। অনুমোদিত snapshot থেকে আলাদা staging revision তৈরি ও dependency lock যাচাই দরকার। var, local credentials, ব্যক্তিগত media, generated build ও synthetic fixture production artifact-এ যাবে না। ব্যবহৃত runtime-এ Node, Prisma 7-এর compatible engine/adapter, PostgreSQL ও sharp যাচাই করতে হবে।
2. **বিচ্ছিন্নতা**। Hostinger staging-এর জন্য পৃথক database ও storage volume, আলাদা session signing material, callback origin, TLS, process supervisor এবং secret store। মেইলের sink, sandbox provider, outbound allowlist, scheduled job একক worker এবং initial dry run। staging-এও লাইভ credentials বা ডেটা নয়। private media বা authenticated response CDN cache করা যাবে না।
3. **ব্যাকআপ পরীক্ষা**। একই version-এর ফাঁকা PostgreSQL-এ synthetic dump ও media snapshot restore। migration ledger এবং checksums, table count, FK, orphan, row totals, creator/organizer ownership, login/reset ও media access আগে-পরে মিলাতে হবে। charge currency অনুযায়ী আলাদাভাবে gross, discount, tax, refund ও payout মেলাতে হবে। backup restore সফল না হলে cutover বন্ধ।
4. **Schema**। [মাইগ্রেশন রিপোর্ট](boxofficezone-database-migration-report.md) ও ১৪টি retained definition মিলিয়ে divergence থাকলে staging থামাতে হবে। কোনো applied SQL edit বা reset নয়। 00500-এর আগের contact visibility ও 00600-এর আগের outstanding order চিহ্নিত করতে হবে। নতুন বুকিং শুরুর আগে pending capture মেলাতে হবে। নতুন order routes-এ buyer email, সক্রিয় hold ও slot বাধ্যতামূলক হওয়ায় পুরোনো client একযোগে সরানোর পরিকল্পনা প্রয়োজন।
5. **পরীক্ষা**। guest, team member, revoked member, judge ও superadmin। বন্ধ ফিচারের direct URL ও API। ব্যর্থ capture, duplicate callback, শেষ আসন ও refund, job retry, ভোট। mail sink ও payment sandbox-এ delivery/confirmation independently যাচাই। ৩৬০, ৭৬৮ ও ১৪৪০ প্রস্থে দুই থিম, focus ও keyboard।
6. **পর্যবেক্ষণ**। ব্যক্তিগত তথ্য ছাড়া request ID, error rate, latency, 401/403, transaction wait, orphan payment, stock mismatch, job backlog, notification retry, storage capacity। অনুমোদিত threshold স্থির না হওয়া পর্যন্ত অস্বাভাবিকতা ম্যানুয়ালি তদন্ত। দ্বৈত charge, অপ্রত্যাশিত access বা ledger mismatch হলে নতুন write ও worker স্থগিত।
7. **Rollback**। পুরোনো build ও সামঞ্জস্যপূর্ণ schema কপি নিয়ে rehearsal। নতুন write-সহ log সংরক্ষণ করে প্রথমে previous compatible application চালানো, reconciliation প্রয়োজন হলে পৃথক restore যাচাই শেষে switch। পুরোনো snapshot দিয়ে নতুন booking, vote বা ledger overwrite করা যাবে না। session, callback, queue ও inventory পুনরায় যাচাই। recovery time ও recovery point পরীক্ষায় মেপে নথিভুক্ত করা বাকি।

মূল ১৯৯টির পরে migration ২০০–২০৩ ক্রমে প্রয়োগের মহড়া প্রয়োজন। checkout ও home management-এর পুরোনো client কপি invalidate করতে হবে। পুরোনো checkout এবং সক্রিয় সংরক্ষণের সময় আলাদা করে rollout window পরিকল্পনা করতে হবে। লগ, analytics ও cache-এ checkout proof বা holdId রাখা যাবে না। মালিকের অনুমোদন ছাড়া প্রকৃত সাইটে কোনো পদক্ষেপ নয়।

PostgreSQL থেকে MongoDB স্থানান্তর এই release-এর অংশ নয়। আগে সমান্তরাল কপিতে সম্পর্ক, uniqueness, Decimal, transaction, backup ও reverse migration-এর প্রমাণ প্রয়োজন।

## কাউন্টার ও কমিশন যাচাই

প্রকাশের আগে আগের manual order-এ currency, platformFeeAmount, source ও payoutId read-only reconciliation। পরস্পরবিরোধী রেকর্ড review queue-তে। নতুন checkout-এর ক্ষেত্রে gross, discount, protection, fee এবং organizerNet মিলিয়ে দেখতে হবে। payout header তৈরির পর link বিফল হলে header আলাদা করে মিলিয়ে তারপর retry। test database-এ অনুমোদন ও পেমেন্টের আগের অবস্থা থেকে restore rehearsal করতে হবে। কোনো পুরোনো আর্থিক এন্ট্রি স্বয়ংক্রিয়ভাবে পরিবর্তনের অনুমোদন নেই।

## ব্যাচ ৪৬–৪৭

ডেমো ও পূর্ণ ফাইলের আলাদা অনুমতি, বহিরাগত প্লেয়ারের নীতি, সাইন ব্যর্থতা, browser preview ও টেমপ্লেটের প্রাপক বিচ্ছিন্নতা staging-এ যাচাই বাকি। সক্রিয় mail provider দিয়ে পুনরায় চালানোর আগে sender ও test mailbox আলাদাভাবে অনুমোদিত হতে হবে। কোনো credential বা বাস্তব প্রাপক test fixture-এ ব্যবহার করা হয়নি।

## ব্যাচ ৪৮–৫০

অস্থায়ী MongoDB-র সরঞ্জাম কেবল পরীক্ষার জন্য। অ্যাপের PostgreSQL সংযোগ অক্ষুণ্ণ। প্ল্যানের হার প্রদর্শনের জন্য, ছয়টি নির্ধারিত দাম ও payment provider-এর সক্ষমতা আলাদা সিদ্ধান্ত। মুদ্রার মানকে লেনদেনের প্রমাণ হিসেবে গ্রহণ করা যাবে না।

প্রজেক্টের নতুন পাসওয়ার্ডে version tag সহ Better Auth hash রাখা হয়। পুরোনো রেকর্ড সঠিক পাসওয়ার্ড ব্যবহারের পর বদলাবে। এই ফরম্যাট না বোঝা পুরোনো server পুনঃস্থাপন করলে সেই রেকর্ড খুলবে না। তাই release ও rollback উভয় সংস্করণেই পুরোনো ও নতুন ফরম্যাট পড়ার ব্যবস্থা পরীক্ষা করতে হবে। এখনও খোলা হয়নি এমন পুরোনো রেকর্ডের এককালীন রূপান্তরের সিদ্ধান্ত বাকি। স্বতন্ত্র media provider-এর expiry ও অনুমতি আলাদা।

## ব্যাচ ৫১–৫৫

প্রকাশের আগে কোডের নতুন ফরম্যাটে পরিবর্তনের সময় পুরোনো কোড পুনরায় চাওয়ার নির্দেশ দিন। HTTPS-এ HttpOnly cookie যাচাই, একই অ্যাকাউন্টে সমান্তরাল অনুরোধ, পৃথক Storage ও Stream পরীক্ষা এবং setup mail গ্রহণ বাকি। পুরোনো কেবল ঠিকানাভিত্তিক আপলোডের তালিকা মিলিয়ে নিন। বর্তমান স্থানীয় ছবির URL প্রকাশ্য, ব্যক্তিগত মিডিয়ার জন্য ব্যবহারযোগ্য নয়।

ব্যাচ ৫৮-এর পরে নতুন প্রজেক্ট ও টিকিট checkout দুটিতেই পুরোনো কোডের মেয়াদ বা নতুন কোড আবার চাওয়ার বিষয়টি বিবেচ্য। উভয় ক্ষেত্রে আলাদা cookie path ও পরীক্ষামূলক মেইলবক্সে প্রকৃত ডেলিভারি মিলিয়ে নিতে হবে।
