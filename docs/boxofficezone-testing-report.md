# স্থানীয় পরীক্ষা • BoxOfficeZone

## ব্যাচ ১২৬ (`/goal`: সব ৫টি ক্রিয়েটিভ টুলস স্টুডিও আপগ্রেড)

- ESLint (`8` ফাইল: `CanvasEditor`, `design-library`, `laurels/config/route`, `OrgLaurelCreatorPanel`, `OrgCertificateCreatorPanel`, `PosterAdCreator`, `OrgPublishResultsPanel`, `LogoButtonsGallery`): **`0 errors / 0 warnings`**।
- `tsc --noEmit`: **`exit 0`** (`34s`)।
- Unit (`scripts/boz-access.test.ts`): **`37/37` পাস** (`3.1s`, Batch 98 `LogoButtonsGallery` গার্ডসহ)।
- লাইভ Chrome (`scratch/verify-creative-tools.cjs` ও `scratch/verify-ct-final.cjs`): সব ৫টি টুল (`laurel-creator`, `certificate-creator`, `ad-creator`, `publish-results`, `submission-branding`) — `1440` Dark/Light ও `360` মোবাইল: **`overflow: -10`, `errors: []`, `svgPathLoaded: true`, `results360Overflow: -10`**। সব স্ক্রিনশট চোখে দেখে যাচাই করা হয়েছে। পূর্ণ `next build`/IT এই UI ব্যাচে পুনরায় চালানো হয়নি।

## ব্যাচ ১২৫ (Workshops হাব `.mf-wizard` ও ভিডিও/মিটিং লিংক)

- ESLint (`WorkshopProviderPanel.tsx`, `WorkshopDetailClient.tsx`): **`0 errors`** (`2` `no-img-element` warning)।
- লাইভ Chrome (`scratch/verify-workshops.cjs`, `http://localhost:3000`):
  - `1440` Dark/Light, `1920`, `768`, `360`: সবকটিতে **`overflow: -10`, `errors: []`**, ৪/৪ স্টেপার **`btnOverflow: false, textOverflow: false`**।
  - `Create Workshop` (মকড প্রোভাইডার, DB রাইট ছাড়াই, Dark ও Light): **`promoValid: true`**, **`meetingValid: true`**, **`invalidCheck: true`**।
- `tsc --noEmit`: **`exit 0`** (`33s`, `PanelLoadingState` প্রপ `title` → `label` ফিক্সের পর)। পূর্ণ `next build`/IT এই ব্যাচে পুনরায় চালানো হয়নি।

## ব্যাচ ১২৪ (Manage Tickets উইজার্ড UI ও কার্যকরী ফিক্স)

- ESLint (`OrgCreateTicketPanel.tsx`): **`0 errors / 0 warnings`**।
- `tsc --noEmit`: **`exit 0`** (`43s`)।
- লাইভ Chrome (`scratch/verify-mt.cjs`, `http://localhost:3000`):
  - `1440` Dark (`Step 1–4`), `1440` Light, `1920`, `768`, `360`: সবকটিতে **`overflow: -10`, `errors: []`**।
  - ৪/৪ স্টেপার আইটেম: **`btnOverflow: false, textOverflow: false`**।
  - `step1.statusHint` / `step2.statusHint` / `step4.statusHint`: **`"All changes saved."`** (কোনো ভুয়া dirty state নেই)।
  - Manage Festivals রিগ্রেশন (`festival-wizard.css` শেয়ার করায়): **`mfOverflow: -10, mfClips: false`**।
- ইন্টারঅ্যাকশন টেস্ট (`scratch/test-mt-interactions.cjs`): **`initialHint: "All changes saved."` → `afterAddHint: "Unsaved changes"`, `step2Warn: true`, `step4DoneAfterAdd: false`, `salesWarnVisible: true`, `activeStepAfterSaveFail: "ticket-details"`, clickable issue jump focused `#mt-cf-label-...`, `errors: []`**।
- পূর্ণ `next build`/IT এই লক্ষ্যভিত্তিক UI ব্যাচে পুনরায় চালানো হয়নি।

## ব্যাচ ১২৩ (Manage Festivals অডিট ও ৮-ধাপ উইজার্ড সংশোধন)

- Scoped ESLint (`OrgManageFestivalsPanel.tsx`, `useFestivalDraft.ts`, `FestivalStreamFields.tsx`): **`0 errors`** (`15` পুরোনো warning — `4` unused `id` ও `11` `no-img-element` `OrgManageFestivalsPanel.tsx`-এ)।
- স্ট্রিমিং ও ফরম্যাট ম্যাট্রিক্স (`scratch/test-festival-setup.ts`, Batch 123 প্রাথমিক রান): **`FESTIVAL_SETUP_MATRIX_OK`** (YouTube, Vimeo `?h=` hash, Zoom/Meet external-only, ভুল URL প্রত্যাখ্যান, Online-এ ভেন্যু ছাড়াই ও Physical-এ স্ট্রিমিং URL ছাড়াই গণনা)।
- Unit (`boz-access` + `catalog-filters`, Batch 123 প্রাথমিক রান): **`42/42` পাস** (`2.86s`)।
- লাইভ Chrome (`scratch/verify-mf-after.cjs`, চূড়ান্ত `.mf-steps` CSS ফিক্সের পর):
  - `1440` Dark (`Step 1`, `Step 2`, `Step 3`, `Step 8`): **`overflow: -10`, `errors: []`**, ৮/৮ স্টেপার **`btnOverflow: false, textOverflow: false`**, `step2.statusHint: "Draft edits stay private until you save changes."`, `hasLockPill: true` (`"Locked"`), `step8.publishDone: false`, `step6Text: "6 Submission form Optional"`, পরিচ্ছন্ন Step 3/4 সামারি।
  - `1440` Light, `1920`, `768`, `360`: সবকটিতে **`overflow: -10`, `errors: []`**।
  - ভিজ্যুয়াল স্ক্রিনশট রিভিউ: `mf-before-step{1,2,8}.png` বনাম `mf-after-step{1,2,3,8}-1440.png`, `mf-after-{light-1440,1920,768,360}.png`।
- পূর্ণ `tsc`/build/IT সর্বশেষ ব্যাচ ১১৮-তে পাস (`63/63`, `368/368`, `120/120`, `0/192`); ব্যাচ ১২৩-এ পুনরায় চালানো হয়নি।

## ব্যাচ ১১৮ (`/festivals` মডার্ন রিডিজাইন + হটফিক্স ১০৮.১ ও ব্যাচ ১০৯–১১৮ পূর্ণ CI যাচাই)

- Scoped ESLint (`FestivalCard.tsx`, `FestivalsPageClient.tsx`): **`0 errors / 0 warnings`**।
- Chrome ভিজ্যুয়াল স্ক্রিনশট (`verify-festivals-page.mjs`, Dark/Light `1440px`, Dark `360px`, ক্লোজ-আপ): **`cardCount: 17`, `firstRowHeights: [454, 454, 454]`, `badActions: 0`, `desktopOverflow: -10`, `emptyImgs: 0`, `mobileOverflow: -10`, `badActions360: 0`, `errors: []`, `FESTIVALS_PAGE_OK`**।
- Unit (৭টি ফাইল): **`63/63` পাস** (`2.83s`)।
- `tsc --noEmit`: **`TSC_EXIT=0`** (`23s`, `var/boz-118-stale-types/types/*.orig` সরানোর পর)।
- Build (`var/boz-build118.log`): **`BUILD_EXIT=0`, `368/368` পেজ** (`Compiled 81s`, `TS 2.0min`, `Static 23.6s`, `4m32s`)।
- Integration + Chrome (`var/boz-118-it.log`): **`IT_EXIT=0`, `120/120` পাস** (`PASS 1–120`, `SCREEN 360/768/1440 overflow 0`, `2m34s`)।
- পূর্ণ ESLint (`var/boz-lint118.log`): **`LINT_EXIT=0`, `0 errors, 192 warnings`** (`1m42s`, `193` থেকে ১টি কমেছে)।
- লাইভ `dev:ui` (`task-6133`, PID `4416`/`23208`, Ready `1089ms`): `/` **`200`**, `/festivals` **`200`**।

## ব্যাচ ১০৮ (আধুনিক Executive বিল/ইনভয়েস PDF ও মাল্টি-শিট আসল `.xlsx` এক্সপোর্ট)

- Unit (৭টি ফাইল): **`63/63` পাস** (`3.10s`, নতুন Batch 108 গার্ড টেস্টসহ এবং Batch 89 `csvFormulaSafe` অক্ষত)।
- Scoped ESLint (১৩টি ফাইল): **`0 errors / 1 pre-existing no-img-element warning`** (`StepReceipt.tsx:302`)।
- `tsc --noEmit`: **`TSC_EXIT=0`** (`var/boz-108-stale-types/*.orig` সরানোর পর)।
- Build (`var/boz-build108.log`): **`BUILD_EXIT=0`, `368/368` পেজ** (`Compiled 67s`, `TS 116s`, `Static 28.2s`)।
- Integration + Chrome (`var/boz-108-it.log`): **`IT_EXIT=0`, `120/120` পাস** (`PASS 98/103/118/120`, `SCREEN 360/768/1440 overflow 0`, `2m31s`)।
- পূর্ণ ESLint (`var/boz-lint108.log`): **`LINT_EXIT=0`, `0 errors, 193 warnings`** (`1m37s`)।
- ভিজ্যুয়াল PDF ও `.xlsx` রাউন্ড-ট্রিপ যাচাই: `sample-{submission,submission-inr,ticket,membership,marketing}-invoice.pdf`, `sample-report.pdf` ও `sample-report.xlsx` (`Summary` `Unique Records = 4`, `All Records`, `Submissions`, `Tickets`, `Marketing Services`, `!autofilter: A1:E5`, `'=CMD...` নিরাপদ) এবং লাইভ `GET /api/v1/submissions/cmy5qk6a200072su8r91p4qw0/invoice` (`200`, `application/pdf`, `private, no-store`, `nosniff`, `94636` bytes, `%PDF-`)।

## ব্যাচ ১০৭ (উভয় ৩৫ মিমি ফিল্মস্ট্রিপ — হোমে বড় `hero` + প্রতিটা পেজের ফুটারে সরু `footer`)

- Unit (৭টি ফাইল): **`62/62` পাস** (`3.45s`)।
- `tsc --noEmit`: **`TSC_EXIT=0`**।
- Build (`var/boz-build107.log`): **`BUILD_EXIT=0`, `368/368` পেজ** (`Compiled 75s`, `TS 116s`, `Static 24.7s`)।
- Integration + Chrome (`var/boz-107-it.log`): **`IT_EXIT=0`, `120/120` পাস** (`PASS 98/103/118/120`, `SCREEN 360/768/1440 overflow 0`)।
- পূর্ণ ESLint (`var/boz-lint107.log`): **`LINT_EXIT=0`, `0 errors, 193 warnings`**।
- লাইভ Chrome: Home (`heroReel: 1, footerReel: 1, dupIds: 0, overflow: -10`, `reelLeft: 0, reelWidth: 1430, reelHeight: 122, gapToFooter: 0`), `/tickets` (`heroReel: 0, footerReel: 1, overflow: -10`)।

## ব্যাচ ১০৬ (ফুটারের ঠিক উপরে ফুল-উইডথ সরু ৩৫ মিমি ফিল্মস্ট্রিপ — প্রতিটি পেজে)

- Unit (৭টি ফাইল): **`62/62` পাস** (`3.45s`, নতুন Batch 106 `Footer`/`page.tsx`/`CinemaFilmstripMarquee` গার্ড টেস্টসহ)।
- `tsc --noEmit`: **`TSC_EXIT=0`** (`var/boz-106-stale-types/*.orig` সরানোর পর)।
- Build (`var/boz-build106.log`): **`BUILD_EXIT=0`, `368/368` পেজ** (`Compiled 99s`, `TS 117s`, `Static 23.5s`)।
- Integration + Chrome (`var/boz-106-it.log`): **`IT_EXIT=0`, `120/120` পাস** (`PASS 98/103/118/120`, `SCREEN 360/768/1440 overflow 0`)।
- পূর্ণ ESLint (`var/boz-lint106.log`): **`LINT_EXIT=0`, `0 errors, 193 warnings`**।
- Chrome মাল্টি-পেজ ভিজ্যুয়াল মেট্রিক্স: `/` (Dark ও Light), `/tickets`, `/festivals`, `/contact` (`reelLeft: 0`, `reelWidth: 1430`, `reelHeight: 122`, `gapToFooter: 0`, `overflow: -10`) এবং `360px` মোবাইল (`reelLeft: 0`, `reelWidth: 350`, `reelHeight: 100`, `gapToFooter: 0`, `overflow: -10`)।

## ব্যাচ ১০৫ (৯-ব্যাচ সিনেমাটিক UI/UX আপগ্রেড — U1–U9)

- Unit (৭টি ফাইল): **`61/61` পাস** (`6.69s`)।
- `tsc --noEmit`: **`TSC_EXIT=0`** (`page.tsx` `String(item.id)` ফিক্সের পর)।
- Build (`var/boz-build105f.log`): **`BUILD_EXIT=0`, `368/368` পেজ** (`Compiled 58s`, `TS 104s`, `Static 24.7s`)।
- Integration + Chrome (`var/boz-105f-it.log`): **`IT_EXIT=0`, `120/120` পাস** (`PASS 98/103/118/120`, `SCREEN 360/768/1440 overflow 0`; `CinemaFilmstripMarquee` `Buy Tickets` hover overlay ও inward `.cinema-pass-perf` নচ ফিক্সের পর)।
- পূর্ণ ESLint (`var/boz-lint105f.log`): **`LINT_EXIT=0`, `0 errors, 193 warnings`**।
- লাইভ `dev:ui` (`task-5208`, PID `16500`/`13764`) + `boz-currency-live-check.mjs`: **`LIVE_BATCH_104_OK`** (`rates.detected=INR` হওয়ার পরও `NO_COOKIE → USD`, সব ১২ ভাষা সঠিক, `NAV_CURRENCY_DROPDOWN_COUNT 0`, `From $35.00 → ¥5667 → $35.00 → CN¥234.16` persisted) এবং চূড়ান্ত Dark/Light `1440px`/`360px` স্ক্রিনশট রিভিউ পাস (`overflow=-10`)।

## ব্যাচ ১০৪ (Navbar কারেন্সি ড্রপডাউন অপসারণ, ডিফল্ট `USD` ও ভাষা-ভিত্তিক Auto-Sync)

- Unit (৭টি ফাইল): **`61/61` পাস** (`3.71s`; ভারতীয় IP + কোনো কুকি নেই → `USD`, `boz_locale=ja` → `JPY`, `boz_locale=tr` → `USD`, `boz_currency=EUR` → `EUR`, এবং `Navbar.tsx`-এ `CurrencySwitcher` অনুপস্থিত)।
- Scoped ESLint: **`SCOPED_LINT_EXIT=0`** (`CurrencyContext.tsx`-এর `explicitCurrency` `useMemo` warning পরিষ্কার)।
- `tsc --noEmit`: **`TSC_EXIT=0`** (`var/boz-104-stale-types/*.orig` সরানোর পর)।
- Build (`var/boz-build104.log`): **`BUILD_EXIT=0`, `368/368` পেজ** (`Compiled 68s`, `TS 120s`, `Static 24.1s`)।
- Integration + Chrome (`var/boz-104-it.log`): **`IT_EXIT=0`, `120/120` পাস** (`PASS 98`, `PASS 103`, `SCREEN 360/768/1440 overflow 0`)।
- পূর্ণ ESLint (`var/boz-lint104.log`): **`LINT_EXIT=0`, `0 errors, 193 warnings`**।
- লাইভ API ও Chrome (`task-4913`, PID `22868`/`18676`, `LIVE_BATCH_104_OK`): কুকি ছাড়া `rates.visitor=USD`, `ctx.visitor=USD`, `ctx.display=USD`, `displayRate=1`; ১২টি ভাষাই (`en, ja, ko, zh, de, fr, es, pt-BR, ar, ms, tr, ru`) সঠিক কারেন্সিতে ম্যাপ হয়েছে; Chrome `/tickets`-এ `NAV_CURRENCY_DROPDOWN_COUNT 0`, `From $35.00` → `ja: From ¥5666` → `tr: From $35.00` → `zh: From CN¥234.10` → reload persisted (`From CN¥234.10`), `OVERFLOW_1440 -10`, `OVERFLOW_360 -10`।

## ব্যাচ ১০৩ (ল্যাঙ্গুয়েজ ↔ কারেন্সি Auto-Sync ও ১৬-কারেন্সি সুইচার)

- Unit (৭টি ফাইল): **`61/61` পাস** (`2.97s`, নতুন `language switches map to exact default currency with USD fallback, and boz_currency overrides geo IP` সহ)।
- Scoped ESLint: **`SCOPED_LINT_EXIT=0`** (`0 errors, 16 pre-existing warnings`)।
- `tsc --noEmit`: **`TSC_EXIT=0`** (`var/boz-103-stale-types/*.orig` সরানোর পর)।
- Build (`var/boz-build103.log`): **`BUILD_EXIT=0`, `368/368` পেজ** (`Compiled 89s`, `TS 113s`, `Static 24.2s`)।
- Integration + Chrome (`var/boz-103-it.log`): **`IT_EXIT=0`, `120/120` পাস** (`2m24s`, `PASS 98`/`PASS 103`/`SCREEN 360/768/1440 overflow 0`)।
- পূর্ণ ESLint (`var/boz-lint103.log`): **`LINT_EXIT=0`, `0 errors, 193 warnings`** (`1m38s`)।
- লাইভ API ও Chrome পরীক্ষা (`dev:ui` `task-4806`, PID `16232`/`11744`): `boz_currency` কুকিতে `JPY/INR/EUR/CNY/MYR/USD` সব API পাস (display-only `CNY`/`MYR`-এ `ctx.visitor=INR` নিরাপদ রেখে `ctx.display=CNY`/`MYR`); `/tickets`-এ `INR (₹3253.13)` → `ja` (`JPY ¥5666`) → manual `INR (₹3253.13)` → `tr` (`USD $35.00`) → `zh` (`CNY CN¥234.10`) → reload persisted, overflow `1440: -10`, `360: -10`।

## ব্যাচ ১০২ (`DCP`, `Help Center`, `Rent/Sale`, DB Health ও Workshop Transfer/Cancel)

- Unit (৭টি ফাইল): **`60/60` পাস** (`2.71s`)।
- Scoped ESLint: **`SCOPED_LINT_EXIT=0`** (`0 errors, 0 warnings`)।
- `tsc --noEmit`: **`TSC_EXIT=0`** (`var/boz-102-stale-types/*.orig` সরানোর পর)।
- Build (`var/boz-build102.log`): **`BUILD_EXIT=0`, `368/368` পেজ** (`Compiled 89s`, `TS 118s`, `Static 20.9s`)।
- Integration + Chrome (`var/boz-102-it.log`): **`IT_EXIT=0`, `120/120` পাস** (`2m25s`, `SCREEN 360/768/1440 overflow 0`)।
- পূর্ণ ESLint (`var/boz-lint102.log`): **`LINT_EXIT=0`, `0 errors, 193 warnings`** (`1m38s`)।
- লাইভ `dev:ui` (`task-4670`, PID `1752`/`5912`): `/`, `/dcp-required`, `/help`, `/contact`, `/help/project-media`, `/workshops` সব **`200`**; `/api/v1/{festivals,workshops,public/chatbot}` **`200`** (`nosniff`); `/api/v1/admin/{workshops,mongodb/health}` ও `/api/v1/workshops/demo/{transfer,cancel}` **`401`** (`private, no-store`, `nosniff`)।

## ব্যাচ ৯৯–১০১ (`box_office.zip` সব ৭টি ডক + Workshop মডিউল)

- Preview/Archive: **`8/8` পাস** (`5.95s`, `20261227000100_workshops_module` সহ `9`টি additive migration, rollback ও restart যাচাইকৃত)।
- Prisma Generate: **`PRISMA_EXIT=0`** (`7.8.0`, `2.01s`)।
- Unit (৭টি ফাইল): **`59/59` পাস** (`2.89s`, ব্যাচ ৯৯–১০১ নতুন গার্ড টেস্টসহ)।
- Scoped ESLint: **`SCOPED_LINT_EXIT=0`** (`0 errors, 2 no-img-element warnings`)।
- TypeScript (`tsc --noEmit`): **`TSC_EXIT=0`** (`2m6s`)।
- Build (`var/boz-build101b.log`): **`BUILD_EXIT=0`, `366/366` পেজ** (`Compiled 79s`, `TS 2.4min`, `Static 24.4s`; `var/boz-build101.log`-এর `node:crypto` client import ফিক্সড)।
- Integration + Chrome (`var/boz-101b-it.log`): **`IT_EXIT=0`, `120/120` পাস** (`2m27s`, `SCREEN 360/768/1440 overflow 0`, ২টি `/help/project-media` সিলেক্টর আপডেটকৃত)।
- পূর্ণ ESLint (`var/boz-lint101.log`): **`LINT_EXIT=0`, `0 errors, 193 warnings`** (`1m37s`)।
- লাইভ `dev:ui` (`task-4583`, PID `21912`/`19060`, `Applied 1 local preview migrations.`): `/`, `/contact`, `/help/project-media`, `/workshops`, `/workshops/verify/BOZ-CERT-FAKE` সব **`200`**; `/api/v1/festivals` ও `/api/v1/workshops` **`200`**; private workshop ও admin রুট **`401`** (`private, no-store`, `nosniff`); `POST /api/v1/public/contact` `{}` **`400`** (`private, no-store`, `nosniff`)।

## ব্যাচ ৯৮ (Points 19, 20, 21, 26 ও 46 সংশোধন)

- Unit (৭টি ফাইল): **`58/58` পাস** (`4.41s`, নতুন `"Batch 98 restores Buy Projects in Footer after Design, keeps Home Buy Projects / Spotlight CTA visible, and updates terminology"` সহ)।
- Scoped ESLint (১৭টি ফাইল): **`SCOPED_LINT_EXIT=0`** (`0 errors, 0 warnings`)।
- `tsc --noEmit`: **`TSC_EXIT=0`** (`1m50s`)।
- Isolated `next build --webpack` (`var/boz-build98.log`): **`BUILD_EXIT=0`**, **`365/365` পেজ** (`Compiled 61s`, `TS 99s`, `Static 24.1s`, `3m44s`)।
- `boz-integration.mjs --screens` (`var/boz-98-it.log`): **`IT_EXIT=0`**, **`120/120`** (`92`+`28`, `PASS 118` footer ও `PASS 120` signup buttons, `SCREEN 360/768/1440 overflow 0`, `2m27s`)।
- পূর্ণ ESLint (`var/boz-lint98.log`): **`LINT_EXIT=0`**, **`0 errors, 191 warnings`** (`1m39s`)।

## ব্যাচ ৯৭ (MongoDB Cutover Phase 5)

- `node --import tsx --test scripts/boz-mongodb-phase5.test.ts` (`BypassSandbox: true`, MongoDB `7.0.24` Replica Set): **`7/7` পাস** (`16.75s`) — `listPublicFestivals` (suspended/pending গোপন + regex escape), `getVisibleProjectBySlug` (draft/private/deleted-creator), `5x` concurrent `publishFestivalInTx` (`1` ok / `4` `FESTIVAL_LIMIT_REACHED`), `submitJudgeScoreInTx` (assignment/permission/`Withdrawn` lock), `creator`/`organizer` ইনবক্স বিচ্ছিন্নতা + `5x` atomic `support_ticket.seq`, screening `suspended` kill-switch, public reviews ও `sweepOrphanedPendingVideoAssets`।
- `node --import tsx --test scripts/boz-mongodb-phase2.test.ts` (`BypassSandbox: true`): **`6/6` পাস** (`14.91s`, ১১টি নতুন index সহ idempotency পাস)।
- Unit (৭টি ফাইল): **`57/57` পাস** (`2.69s`)।
- Scoped ESLint (৪টি ফাইল): **`SCOPED_LINT_EXIT=0`** (`0 errors, 0 warnings`)।
- `tsc --noEmit`: **`TSC_EXIT=0`** (`1m51s`)।
- Isolated `next build --webpack` (`var/boz-build97.log`): **`BUILD_EXIT=0`**, **`365/365` পেজ** (`Compiled 52s`, `TS 2.1min`, `Static 20.9s`, `4m4s`)।
- `boz-integration.mjs --screens` (`var/boz-97-it.log`): **`IT_EXIT=0`**, **`120/120`** (`92`+`28`, `SCREEN 360/768/1440 overflow 0`, `2m25s`)।
- পূর্ণ ESLint (`var/boz-lint97.log`): **`LINT_EXIT=0`**, **`0 errors, 191 warnings`** (`1m36s`)।

## ব্যাচ ৯৬ (MongoDB Cutover Phase 3–4)

- `node --import tsx --test scripts/boz-mongodb-phase34.test.ts` (`BypassSandbox: true`, MongoDB `7.0.24` Replica Set): **`7/7` পাস** (`17.99s`) — টিকেট hold + expired release (`3` ok / `2` `SOLD_OUT`), submission batch claim (`1` ok / `4` `BATCH_ITEM_ALREADY_CLAIMED`), marketing booking (slot/wallet/replay `PAYMENT_ALREADY_USED`), donation (`1` ok, `-5.00`), invite credits (`1` ok, `15.00`), streaming plan replay ব্লক, refund decision (`1` ok, buyer `-25.00` / org `22.50`), organizer payout (`1` ok), platform policies (`7` → `30` days), Super Admin `overview`/`analytics suite`, ও role-scoped Organizer/Creator summaries।
- `node --test scripts/boz-mongo-runtime.test.mjs` (`BypassSandbox: true`): **`8/8` পাস** (`6.25s`, `ticket_order.total` ফিক্সের পর)।
- Unit (৭টি ফাইল): **`57/57` পাস** (`2.66s`)।
- Scoped ESLint (৫টি ফাইল): **`SCOPED_LINT_EXIT=0`** (`0 errors, 0 warnings`)।
- `tsc --noEmit`: **`TSC_EXIT=0`** (`1m53s`)।
- Isolated `next build --webpack` (`var/boz-build96.log`): **`BUILD_EXIT=0`**, **`365/365` পেজ** (`Compiled 53s`, `TS 116s`, `Static 22.2s`, `3m56s`)।
- `boz-integration.mjs --screens` (`var/boz-96-it.log`): **`IT_EXIT=0`**, **`120/120`** (`92`+`28`, `SCREEN 360/768/1440 overflow 0`, `2m32s`)।
- পূর্ণ ESLint (`var/boz-lint96.log`): **`LINT_EXIT=0`**, **`0 errors, 191 warnings`** (`1m40s`)।

## ব্যাচ ৯৫ (MongoDB Cutover Phase 2 কোর)

- `node --import tsx --test scripts/boz-mongodb-phase2.test.ts` (`BypassSandbox: true`, MongoDB `7.0.24` Replica Set): **`6/6` পাস** (`16.18s`) — `ensureCoreMongoIndexes` idempotency (`28/28` skipped on 2nd run), Better Auth `mongodbAdapter` (`2x` signup + `2x` signin + RBAC + activity log + session revoke), `5x` concurrent ticket oversell রোধ (`2` ok / `3` `SOLD_OUT`), `settleOrganizerDebtInTx` (`30.25` → `19.75` + `OUTSTANDING_BALANCE`), এবং Super Admin overview + `reconcileSuperAdminLedger` (`0` issues)।
- Unit (৭টি ফাইল): **`57/57` পাস** (`2.59s`)।
- Scoped ESLint (নতুন সব ফাইল): **`SCOPED_LINT_EXIT=0`** (`0 errors, 0 warnings`)।
- `tsc --noEmit`: **`TSC_EXIT=0`** (`22s`, `BozDoc` string `_id` টাইপিংয়ের পর)।
- Isolated `next build --webpack` (`var/boz-build95.log`): **`BUILD_EXIT=0`**, **`365/365` পেজ** (`Compiled 84s`, `TS 2.0min`, `Static 24.0s`, `4m30s`)।
- `boz-integration.mjs --screens` (`var/boz-95-it.log`): **`IT_EXIT=0`**, **`120/120`** (`92`+`28`, `SCREEN 360/768/1440 overflow 0`, `2m28s`)।
- পূর্ণ ESLint (`var/boz-lint95.log`): **`LINT_EXIT=0`**, **`0 errors, 191 warnings`** (`1m38s`)।

## ব্যাচ ৯৪ (MongoDB 7.0.24 Replica-Set Phase 1)

- `node --test scripts/boz-mongo-runtime.test.mjs` (`BypassSandbox: true`, `var/boz-mongo-tools` bin/pkg): **`8/8` পাস** (`13.86s`) — আসল `mongo-2026-12-26T11-26-30-311Z.boz` (`159` collections, `903` docs, `298` indexes) রিস্টোর করে Super Admin overview (`18` users, `16` festivals, `36` ticketTypes), idempotent cross-user replay partial unique indexes (`11000`), `10x` concurrent `Decimal128` wallet adjustments (`14.00`), mid-tx rollback, `5x` concurrent prize awards (`1` ok / `4` `ALREADY_AWARDED`), `5x` concurrent payout approve/reject (`-40.00` / `-100.00`), এবং `$dateTrunc` analytics sums (`20.00`, `5.00`) যাচাই।
- Scoped ESLint (`scripts/boz-mongo-runtime.{mjs,test.mjs}`): **`SCOPED_LINT_EXIT=0`**।
- `src/` ও `package.json` অপরিবর্তিত থাকায় আগের `57/57` unit, `364/364` build, `120/120` API/DB+Chrome ও পূর্ণ ESLint (`0 errors / 191 warnings`) কার্যকর।

## ব্যাচ ৯৩

`admin-analytics` `$3` → `$2` SQL বাগ, `festival-images` protocol-relative redirect রোধ, এবং অবশিষ্ট ৮টি ফাইলে atomic `FOR UPDATE` wallet/payout সুরক্ষা যাচাই সম্পন্ন:
- Unit (৭টি ফাইল): **৫৭/৫৭** পাস (`2.58s`, নতুন `"Batch 93 fixes analytics $2 parameter, protocol-relative redirect, and enforces atomic FOR UPDATE wallet mutations"` সহ)।
- Scoped ESLint (১১টি ফাইল): **`SCOPED_LINT_EXIT=0`** (`0 errors, 1 pre-existing warning` in `admin/refund-requests/[id]/route.ts:71`)।
- `tsc --noEmit` (`--max-old-space-size=3584`): **`TSC_EXIT=0`** (`1m57s`)।
- Isolated `next build --webpack` (`var/boz-build93.log`): **`BUILD_EXIT=0`**, **৩৬৪/৩৬৪ পেজ** (`Compiled successfully in 53s`, `Finished TypeScript in 2.0min`, `Generating static pages ... 24.0s`, `4m0s`)।
- `boz-integration.mjs --screens` (`var/boz-93-it.log`): **`IT_EXIT=0`**, **১২০/১২০** (`৯২` API/DB + `২৮` Chrome, `SCREEN 360/768/1440 overflow 0`, `2m26s`)।
- পূর্ণ ESLint (`--ignore-pattern var/** --ignore-pattern src/generated/**`, `var/boz-lint93.log`): **`LINT_EXIT=0`**, **`0 errors, 191 warnings`** (`1m39s`)।

## ব্যাচ ৯২

`marketing/bookings` ও `creator-earnings` wallet `FOR UPDATE` lock + payment replay সুরক্ষা + atomic prize claim, `streaming-plan/purchase` `paypalCaptureId` replay যাচাই, এবং `/api/cron/:path*` ও `/api/auth/:path*` `nosniff` যাচাই সম্পন্ন:
- Unit (৭টি ফাইল): **৫৬/৫৬** পাস (`2.56s`, নতুন `"Batch 92 locks wallet rows, blocks payment replay without auto-refund, atomically claims prize awards, and adds nosniff to cron/auth"` সহ)।
- Scoped ESLint (৫টি ফাইল): **`SCOPED_LINT_EXIT=0`** (`0 errors, 0 warnings`)।
- `tsc --noEmit` (`--max-old-space-size=3584`): **`TSC_EXIT=0`** (`1m49s`; অসম্পূর্ণ `.next/dev/types/*` `var/boz-92-stale-types/*.orig`-এ সরানোর পর)।
- Isolated `next build --webpack` (`var/boz-build92.log`): **`BUILD_EXIT=0`**, **৩৬৪/৩৬৪ পেজ** (`Compiled successfully in 49s`, `Finished TypeScript in 2.0min`, `Generating static pages ... 14.2s`, `4m3s`)।
- `boz-integration.mjs --screens` (`var/boz-92-it.log`): **`IT_EXIT=0`**, **১২০/১২০** (`৯২` API/DB + `২৮` Chrome, `SCREEN 360/768/1440 overflow 0`, `2m26s`)।
- পূর্ণ ESLint (`--ignore-pattern var/** --ignore-pattern src/generated/**`, `var/boz-lint92.log`): **`LINT_EXIT=0`**, **`0 errors, 191 warnings`** (`1m37s`)।

## ব্যাচ ৯১

অবশিষ্ট ৫টি Razorpay পথে `confirmRazorpayCapture`, ১৪টি `/api/cron/*` রুটে constant-time `isValidCronRequest` ও `/api/cron/:path*` `private, no-store` যাচাই সম্পন্ন:
- Unit (৭টি ফাইল): **৫৫/৫৫** পাস (`2.88s`, নতুন `"Batch 91 enforces constant-time cron auth, private cron headers, and Razorpay capture confirmation across all 5 remaining purchase paths"` সহ)।
- Scoped ESLint (২২টি ফাইল): **`SCOPED_LINT_EXIT=0`** (`0 errors, 0 warnings`)।
- `tsc --noEmit` (`--max-old-space-size=3584`): **`TSC_EXIT=0`** (`42s`)।
- Isolated `next build --webpack` (`var/boz-build91.log`): **`BUILD_EXIT=0`**, **৩৬৪/৩৬৪ পেজ** (`Compiled successfully in 59s`, `Finished TypeScript in 2.1min`, `Generating static pages ... 20.1s`, `4m14s`)।
- `boz-integration.mjs --screens` (`var/boz-91-it.log`): **`IT_EXIT=0`**, **১২০/১২০** (`৯২` API/DB + `২৮` Chrome, `SCREEN 360/768/1440 overflow 0`, `2m29s`)।
- পূর্ণ ESLint (`--ignore-pattern var/** --ignore-pattern src/generated/**`, `var/boz-lint91.log`): **`LINT_EXIT=0`**, **`0 errors, 191 warnings`** (`1m40s`)।

## ব্যাচ ৯০ (ব্যাচ ১ স্থানীয় যাচাই ও Sandbox Preflight)

- Archive ও Preview (`scripts/boz-archive.test.mjs`, `scripts/boz-preview.test.mjs`): **৮/৮** পাস (`4.77s`)।
- `node scripts/boz-mongo.mjs inspect` (দুটি আর্কাইভ): `current` (`159` / `903` / `298` / `2`) এবং `legacy` (`159` / `28` / `298` / `2`) অক্ষত।
- `node scripts/boz-env-check.mjs` (বাস্তব `.env.development.local`): `Core` ready, `localEncryptedCount: 13`, `portableCount: 0`, `hasMongoStagingEnvFile: false`, Batch 2/3/4/6 সব `missing`।
- `scripts/boz-env-check.mjs` synthetic নিরাপত্তা পরীক্ষা: **কোনো secret লিক হয়নি** এবং ৩টি সতর্কতা (`PAYPAL_ENV`, `rzp_test_`, নন-`localhost` Google callback) সঠিকভাবে চালু হয়েছে।
- ১৪টি `/api/cron/*` রুট স্ক্যান: **১৪/১৪** `CRON_SECRET=True`।

## ব্যাচ ৮৯

Invoice stored HTML/XSS, CSV/XLS formula injection, `GalleryMediaSection` `dangerouslySetInnerHTML`, `OrgDashboardPanel` `ledgerSym` ও ৫টি unused `eslint-disable` যাচাই সম্পন্ন:
- Unit (৭টি ফাইল): **৫৪/৫৪** পাস (`3.10s`, নতুন `csvFormulaSafe` ও `toCsv` functional test সহ)।
- Scoped ESLint (১২টি ফাইল): **`SCOPED_LINT_OK`** (`0 errors, 12 warnings`)।
- `tsc --noEmit` (`--max-old-space-size=3584`): **`TSC_EXIT=0`**।
- Isolated `next build --webpack` (`var/boz-build89.log`): **`BUILD_EXIT=0`**, **৩৬৪/৩৬৪ পেজ** (`Compiled successfully in 59s`, `Finished TypeScript in 112s`, `Generating static pages ... 21.8s`, `3m55s`)।
- `boz-integration.mjs --screens` (`var/boz-89-it.log`): **`IT_EXIT=0`**, **১২০/১২০** (`৯২` API/DB + `২৮` Chrome, `SCREEN 360/768/1440 overflow 0`, `2m25s`)।
- পূর্ণ ESLint (`--ignore-pattern var/** --ignore-pattern src/generated/**`, `var/boz-lint89.log`): **`LINT_EXIT=0`**, **`0 errors, 191 warnings`** (`1m37s`; ১৯৭ থেকে ১৯১-এ নেমেছে, ০ autofixable)।

## ব্যাচ ৮৮

সমস্ত নন-প্রিফিক্সড প্রাইভেট API-তে `private, no-store` এবং `/uploads/*` SVG XSS স্যান্ডবক্স যাচাই সম্পন্ন:
- Unit (৭টি ফাইল): **৫৩/৫৩** পাস (`2.97s`, নতুন `"Batch 88 protects all non-prefixed private API namespaces with private no-store and sandboxes uploads"` সহ)।
- Scoped ESLint (৩টি ফাইল): **`SCOPED_LINT_OK`** (`0 errors`)।
- `tsc --noEmit` (`--max-old-space-size=3584`): **`TSC_EXIT=0`** (`1m43s`; মাঝপথে বন্ধ হওয়া `dev:ui`-এর অসম্পূর্ণ `.next/dev/types/*` `var/boz-88-stale-types/*.orig`-এ সরানোর পর)।
- Isolated `next build --webpack` (`var/boz-build88.log`): **`BUILD_EXIT=0`**, **৩৬৪/৩৬৪ পেজ** (`Compiled successfully in 52s`, `Finished TypeScript in 102s`, `Generating static pages ... 21.2s`, `3m36s`)।
- `boz-integration.mjs --screens`: প্রথম রান (`var/boz-88-it.log`)-এ `checkout-otp/verify`-এর পুরোনো exact-match `"no-store"` assert নতুন `"private, no-store"`-এর সাথে মেলেনি → আপডেট ও `projects/me` হেডার চেক যোগের পর **`var/boz-88b-it.log`**: **`IT_EXIT=0`**, **১২০/১২০** (`৯২` API/DB + `২৮` Chrome, `SCREEN 360/768/1440 overflow 0`, `2m29s`)।
- পূর্ণ ESLint (`--ignore-pattern var/** --ignore-pattern src/generated/**`, `var/boz-lint88.log`): **`LINT_EXIT=0`**, **`0 errors, 197 warnings`** (`1m38s`)।

## ব্যাচ ৮৭

Judge ড্যাশবোর্ড stale-form বাগ, Account Roles ও MyProjects error/retry যাচাই সম্পন্ন:
- Unit (৭টি ফাইল): **৫২/৫২** পাস (`3.24s`, নতুন `"Batch 87 judge dashboard, score form, account roles, and my projects guard errors and stale forms"` সহ)।
- Scoped ESLint (৫টি ফাইল): **`0 errors, 10 warnings`** (`19s`; `JudgeScoreFormPanel` ও `MyProjectsPanel`-এর ২টি `exhaustive-deps` ওয়ার্নিং নির্মূল)।
- `tsc --noEmit` (`--max-old-space-size=3584`): **`TSC_EXIT=0`** (`15s`)।
- Isolated `next build --webpack` (`var/boz-build87.log`): **`BUILD_EXIT=0`**, **৩৬৪/৩৬৪ পেজ** (`Compiled successfully in 54s`, `Finished TypeScript in 105s`, `Generating static pages ... 19.3s`, `3m39s`)।
- `boz-integration.mjs --screens` (`var/boz-87-it.log`): **`IT_EXIT=0`**, **১২০/১২০** (`৯২` API/DB + `২৮` Chrome, `SCREEN 360/768/1440 overflow 0`, `2m22s`)।
- পূর্ণ ESLint (`--ignore-pattern var/** --ignore-pattern src/generated/**`, `var/boz-lint87.log`): **`LINT_EXIT=0`**, **`0 errors, 197 warnings`** (`1m35s`; ১৯৯ থেকে ১৯৭-এ নেমেছে)।

## ব্যাচ ৮৬

কোর organizer ledger FX fail-closed (`expenses`, `transactions`, `on-demand-payout`, `admin/refund-requests`, `payouts.ts`), `useOrganizerTransactions` error/Retry এবং দুই Support প্যানেলে `alert()` নির্মূল যাচাই সম্পন্ন:
- Unit (৭টি ফাইল): **৫১/৫১** পাস (`2.55s`, নতুন `"Batch 86 core organizer ledgers fail closed on missing FX rates and support panels avoid alert()"` সহ)।
- Scoped ESLint (১৫টি ফাইল): **`0 errors, 0 warnings`** (`18s`)।
- `tsc --noEmit` (`--max-old-space-size=3584`): **`TSC_EXIT=0`** (`24s`; `admin/refund-requests` `Awaited<ReturnType<...>>` টাইপ সংশোধনের পর)।
- Isolated `next build --webpack` (`var/boz-build86.log`): **`BUILD_EXIT=0`**, **৩৬৪/৩৬৪ পেজ** (`Compiled successfully in 79s`, `Finished TypeScript in 115s`, `Generating static pages ... 22.1s`, `4m16s`)।
- `boz-integration.mjs --screens` (`var/boz-86-it.log`): **`IT_EXIT=0`**, **১২০/১২০** (`৯২` API/DB + `২৮` Chrome, `SCREEN 360/768/1440 overflow 0`, `2m22s`)।
- পূর্ণ ESLint (`--ignore-pattern var/** --ignore-pattern src/generated/**`, `var/boz-lint86.log`): **`LINT_EXIT=0`**, **`0 errors, 199 warnings`** (`1m35s`)।

## ব্যাচ ৮৫

Wishlists revert-on-failure, accounts setup ও notification data-loss গার্ড, judging variants error এবং `SubmissionsPanel` বাস্তব CSV/Excel/PDF export যাচাই সম্পন্ন:
- Unit (৭টি ফাইল): **৫০/৫০** পাস (`3.11s`, নতুন `"Batch 85 wishlists, accounts setup, notifications, judging variants, and submissions export guard errors"` সহ)।
- Scoped ESLint (৮টি ফাইল): **`0 errors, 1 warning`** (`20s`)।
- `tsc --noEmit` (`--max-old-space-size=3584`): **`TSC_EXIT=0`** (`16s`)।
- Isolated `next build --webpack` (`var/boz-build85.log`): **`BUILD_EXIT=0`**, **৩৬৪/৩৬৪ পেজ** (`Compiled successfully in 60s`, `Finished TypeScript in 100s`, `Generating static pages ... 22.8s`, `3m41s`)।
- `boz-integration.mjs --screens` (`var/boz-85-it.log`): **`IT_EXIT=0`**, **১২০/১২০** (`৯২` API/DB + `২৮` Chrome, `SCREEN 360/768/1440 overflow 0`, `2m22s`)।
- পূর্ণ ESLint (`--ignore-pattern var/** --ignore-pattern src/generated/**`, `var/boz-lint85.log`): **`LINT_EXIT=0`**, **`0 errors, 199 warnings`** (`1m36s`)।

## ব্যাচ ৮৪

ফিনান্স, পেআউট, পেমেন্ট-সেটআপ data-loss গার্ড, রিপোর্ট, মার্কেটিং ও হোম-সার্চ error/retry সংশোধন যাচাই সম্পন্ন:
- Unit (৭টি ফাইল): **৪৯/৪৯** পাস (`2.71s`, নতুন `"Batch 84 finance, payout, payment-setup, marketing, and home-search panels guard errors and prevent blank-overwrite"` সহ)।
- Scoped ESLint (৯টি ফাইল): **`0 errors, 0 warnings`** (`17s`)।
- `tsc --noEmit` (`--max-old-space-size=3584`): **`TSC_EXIT=0`** (`16s`)।
- Isolated `next build --webpack` (`var/boz-build84.log`): **`BUILD_EXIT=0`**, **৩৬৪/৩৬৪ পেজ** (`Compiled successfully in 60s`, `Finished TypeScript in 2.5min`, `Generating static pages ... 24.2s`, `4m43s`)।
- `boz-integration.mjs --screens` (`var/boz-84-it.log`): **`IT_EXIT=0`**, **১২০/১২০** (`৯২` API/DB + `২৮` Chrome, `SCREEN 360/768/1440 overflow 0`, `2m30s`)।
- পূর্ণ ESLint (`--ignore-pattern var/** --ignore-pattern src/generated/**`, `var/boz-lint84.log`): **`LINT_EXIT=0`**, **`0 errors, 199 warnings`** (`1m40s`)।

## ব্যাচ ৮৩

FX fail-closed refunds/tickets, error-message hardening এবং Creator/Organizer false-success ও silent-mutation সংশোধন যাচাই সম্পন্ন:
- Unit (৭টি ফাইল): **৪৮/৪৮** পাস (`2.99s`, নতুন `"Batch 83 enforces FX fail-closed refunds, safe errors, and honest UI mutation feedback"` সহ)।
- Scoped ESLint (`task-2898` → ৪টি `set-state-in-effect` ঠিক করার পর `task-2915`): **`SCOPED_LINT_OK`** (`0 errors`)।
- `tsc --noEmit` (`--max-old-space-size=3584`): **`TSC_EXIT=0`** (`1m51s`)।
- Isolated `next build --webpack` (`var/boz-build83.log`): **`BUILD_EXIT=0`**, **৩৬৪/৩৬৪ পেজ** (`Compiled successfully in 60s`, `Finished TypeScript in 97s`, `Generating static pages ... 22.9s`, `3m40s`)।
- `boz-integration.mjs --screens` (`var/boz-83-it.log`): **`IT_EXIT=0`**, **১২০/১২০** (`৯২` API/DB + `২৮` Chrome, `SCREEN 360/768/1440 overflow 0`, `2m21s`)।
- পূর্ণ ESLint (`--ignore-pattern var/** --ignore-pattern src/generated/**`, `var/boz-lint83.log`): **`LINT_EXIT=0`**, **`0 errors, 199 warnings`** (`1m33s`; `ResultsPanel.tsx:776` `alt=""` ঠিক করায় ২০০ থেকে ১৯৯-এ নেমেছে)।

## ব্যাচ ৮২

অবশিষ্ট Admin, Organizer ও Creator প্যানেলের error/retry/revert-on-failure সংশোধন যাচাই সম্পন্ন:
- Unit (৭টি ফাইল): **৪৭/৪৭** পাস (`2.82s`, নতুন `"remaining Admin, Organizer, and Creator panels expose explicit errors and Retry"` সহ)।
- পূর্ণ ESLint (`--ignore-pattern var/** --ignore-pattern src/generated/**`, `var/boz-lint82.log`): **`LINT_EXIT=0`**, **`0 errors, 200 warnings`** (`1m41s`)।
- `tsc --noEmit` (`--max-old-space-size=3584`): **`exit 0`** (`1m49s`; পুরোনো `.next/dev/types` `var/boz-82-stale-types/*.orig`-এ সরানোর পর পরিষ্কার)।
- Isolated `next build --webpack` (`var/boz-build82.log`): **`BUILD_EXIT=0`**, **৩৬৪/৩৬৪ পেজ** (`Compiled successfully in 58s`, `Finished TypeScript in 109s`, `Generating static pages ... 23.5s`, `3m50s`)।
- `boz-integration.mjs --screens` (`var/boz-82-it.log`): **`IT_EXIT=0`**, **১২০/১২০** (`৯২` API/DB + `২৮` Chrome, `SCREEN 360/768/1440 overflow 0`, `2m28s`)।

## ব্যাচ ৮১

অবশিষ্ট সব ২৯টি `SkeletonList` Admin প্যানেলের error/retry/revert-on-failure সংশোধন যাচাই সম্পন্ন:
- Unit (৭টি ফাইল): **৪৬/৪৬** পাস (`2.92s`, নতুন `"all remaining 29 SkeletonList Admin panels expose loadError and Retry"` সহ); স্ক্যানে বাকি শূন্যটি গ্যাপ।
- পূর্ণ ESLint (`--ignore-pattern var/** --ignore-pattern src/generated/**`, `var/boz-lint81.log`): **`LINT_EXIT=0`**, **`0 errors, 200 warnings`** (`1m37s`)।
- `tsc --noEmit` (`--max-old-space-size=3584`): **`exit 0`** (`17s`)।
- Isolated `next build --webpack` (`var/boz-build81.log`): **`BUILD_EXIT=0`**, **৩৬৪/৩৬৪ পেজ** (`Compiled successfully in 62s`, `Finished TypeScript in 99s`, `Generating static pages ... 22.7s`, `3m42s`)।
- `boz-integration.mjs --screens` (`var/boz-81b-it.log`): **`IT_EXIT=0`**, **১২০/১২০** (`৯২` API/DB + `২৮` Chrome, `SCREEN 360/768/1440 overflow 0`, `2m22s`)। উল্লেখ্য: প্রথম রান `var/boz-81-it.log`-এ `cart-suggestions drop check`-এ পরিচিত transient PGlite `25P02` এসেছিল, যা বাস্তব PostgreSQL staging-এ যাচাই তালিকাভুক্ত।

## ব্যাচ ৮০

৬টি উচ্চ-ট্রাফিক Admin প্যানেলের error/retry/mutation-failure সংশোধন যাচাই সম্পন্ন:
- Archive ও Preview (`boz-archive`, `boz-preview`): **৮/৮** পাস।
- Unit (৭টি ফাইল): **৪৫/৪৫** পাস (`2.61s`, নতুন `"high-traffic admin panels surface load, detail, and mutation failures with Retry"` সহ)।
- Scoped ESLint (৭টি পরিবর্তিত ফাইল): `0 errors, 0 warnings` (`exit 0`)।
- `tsc --noEmit` (`--max-old-space-size=3584`): **`exit 0`** (`1m32s`)।
- Isolated `next build --webpack` (`var/boz-build80.log`): **`BUILD_EXIT=0`**, **৩৬৪/৩৬৪ পেজ** (`Compiled successfully in 53s`, `Finished TypeScript in 106s`, `Generating static pages ... 19.6s`, `3m39s`)।
- `boz-integration.mjs --screens` (`var/boz-80-it.log`): **`IT_EXIT=0`**, **১২০/১২০** (`৯২` API/DB + `২৮` Chrome, `SCREEN 360/768/1440 overflow 0`, `2m22s`)।
- পূর্ণ ESLint (`--ignore-pattern var/** --ignore-pattern src/generated/**`, `var/boz-lint80.log`): **`LINT_EXIT=0`**, **`0 errors, 200 warnings`** (`1m30s`)।

## ব্যাচ ৭৯

গ্লোবাল প্রাইভেট API হেডার (`next.config.ts`) ও Admin Wallet/Users/Tickets error+retry যাচাই সম্পন্ন:
- Unit (৭টি ফাইল): **৪৪/৪৪** পাস (`next.config.ts` হেডার নিয়ম যাচাইসহ)।
- `tsc --noEmit`: **`exit 0`**।
- Isolated `next build --webpack` (`var/boz-build79.log`): **৩৬৪/৩৬৪ পেজ** (`Compiled successfully in 48s`, `Finished TypeScript in 96s`, `Generating static pages ... 19.9s`)।
- `boz-integration.mjs --screens` (`var/boz-79-it.log`): **১২০/১২০** (`৯২` API/DB + `২৮` Chrome, `admin/users` ও `organizer/transactions`-এ লাইভ `Cache-Control: private, no-store` ও `X-Content-Type-Options: nosniff` যাচাইকৃত, `SCREEN 360/768/1440 overflow 0`)।
- পূর্ণ ESLint (`var/boz-lint79.log`): **`0 errors, 200 warnings`** (`exit 0`)।

## ব্যাচ ৭৮

ইনভয়েস PDF গোপনীয়তা, ইভেন্ট-টাইপ সীমা ও Admin error/retry যাচাই সম্পন্ন:
- Unit (৭টি ফাইল): **৪৪/৪৪** পাস (`3.01s`, নতুন `"invoice PDFs, transactions ledgers, and event-type caps enforce privacy headers and explicit errors"` সহ)।
- `tsc --noEmit`: **`exit 0`** (`AdminVideoStoragePanel.tsx` ফিক্সের পর পুনরায় `exit 0`)।
- Isolated `next build --webpack` (`var/boz-build78b.log`): **`BUILD_EXIT=0`**, **৩৬৪/৩৬৪ পেজ** (`Compiled successfully in 51s`, `Finished TypeScript in 100s`, `3m28s`)।
- `boz-integration.mjs --screens` (`var/boz-78b-it.log`): **১২০/১২০** (`৯২` API/DB + `২৮` Chrome, `2m17s`, `PASS 44`-এ ৪টি PDF-এ `private, no-store` + `nosniff` ও দুই `transactions` রুটে `private, no-store`, `SCREEN 360/768/1440 overflow 0`)।
- পূর্ণ ESLint (`var/boz-lint78b.log`): **`0 errors, 200 warnings`** (`exit 0`, `1m50s`; `AdminVideoStoragePanel.tsx`-এর ২টি `set-state-in-effect` error ও ১টি `exhaustive-deps` warning ঠিক করার পর পরিষ্কার)।

## ব্যাচ ৭৭

সমসাময়িক রেস-কন্ডিশন, পেমেন্ট replay ও purge নিরাপত্তা কঠোরকরণ যাচাই সম্পন্ন:
- Unit (৭টি ফাইল): **৪৩/৪৩** পাস (`2.68s`, নতুন `"storage quota, festival publish limit, streaming purchase, and account purge enforce locks and rechecks"` সহ)।
- `tsc --noEmit`: **`exit 0`** (`1m41s` unit+tsc)।
- Isolated `next build --webpack` (`var/boz-build77.log`): **`BUILD_EXIT=0`**, **৩৬৪/৩৬৪ পেজ** (`Compiled successfully in 57s`, `Finished TypeScript in 96s`, `3m33s`)।
- `boz-integration.mjs --screens` (`var/boz-77-it.log`): **১২০/১২০** (`৯২` API/DB + `২৮` Chrome, `2m21s`, নতুন `PASS 25` concurrent streaming-plan wallet `[201, 409]` ও `PASS 57` concurrent video quota `[201, 409]` সহ, `SCREEN 360/768/1440 overflow 0`)।
- পূর্ণ ESLint (`var/boz-lint77.log`): **`0 errors, 200 warnings`** (`exit 0`, `1m30s`)।

## ব্যাচ ৭৬

সুপার অ্যাডমিন বাণিজ্যিক নীতি ও প্রাইসিং কন্ট্রোল সেন্টারের পূর্ণাঙ্গ যাচাই সম্পন্ন:
- `prisma generate`: Prisma Client `7.8.0` (`1.83s`)।
- `boz-preview.test.mjs`: **৫/৫** পাস (`4.58s`, নতুন `20261226000100_commercial_policy_controls` rollback ও restart সহ)।
- `boz-migrations.mjs --report`: **২০৪ migration, ১৪ নির্দিষ্ট পার্থক্য**, `PASS` (`exit 0`, কোনো নতুন স্কিমা drift নেই)।
- Unit (৭টি ফাইল): **৪২/৪২** পাস (`2.33s`, নতুন `"Super Admin commercial policies, dynamic refund math, and live upgrade pricing"` সহ; `DELETE` রুটে `pricing: delete` পারমিশন ঠিক করার পর `admin handlers` চেক সবুজ)।
- `tsc --noEmit`: **`exit 0`** (`48s`, `src/lib/activity-log.ts`-এ ৮টি নতুন অ্যাকশন যোগ করার পর)।
- Isolated `next build --webpack` (`var/boz-build76.log`): **`BUILD_EXIT=0`**, **৩৬৪/৩৬৪ পেজ** (`Compiled successfully in 67s`, `Finished TypeScript in 101s`, `3m49s`)।
- `boz-integration.mjs --screens` (`var/boz-76-it.log`): **১১৮/১১৮** (`৯০` API/DB + `২৮` Chrome, `2m20s`, `PASS 24` সুপার অ্যাডমিন নীতি/ওভাররাইড/রিসেট/অডিট লগ এবং `PASS 108` `Pricing & Policies` তিন প্রস্থ + টিকিট API লাইভ `policy`, `SCREEN 360/768/1440 overflow 0`)।
- পূর্ণ ESLint (`var/boz-lint76.log`): **`0 errors, 200 warnings`** (`exit 0`, `1m29s`)।
- নতুন স্ক্রিনশট: `docs/boz-evidence/admin-pricing-policies-1440.png` (মোট ৫৮টি PNG)।

## ব্যাচ ৭৫

পূর্ণাঙ্গ স্থানীয় যাচাই ও ব্যাকআপ/MongoDB রিহার্সাল সম্পন্ন:
- `boz-preview` ও `boz-archive`: **৮/৮** পাস (`4.69s`)।
- Unit (৭টি ফাইল): **৪১/৪১** পাস (নতুন `"bundled upgrade fees stay synchronized with PLAN_PRICING and getMembershipStatus aligns with User plan"` সহ)।
- `boz-migrations.mjs --report`: ব্যাচ ৭৪-এর ২০৩ migration, ১৪ নির্দিষ্ট পার্থক্য, `exit 0` অপরিবর্তিত (নতুন স্কিমা পরিবর্তন নেই)।
- `tsc --noEmit`: **`exit 0`** (`scripts/boz-access.test.ts`-এর দুটি `.ts` এক্সটেনশনযুক্ত dynamic import সরিয়ে `TS5097` ঠিক করা হয়েছে; `boz-access.test.ts` ১৬/১৬ ও scoped ESLint পুনরায় পাস)।
- তাজা এনক্রিপ্টেড ব্যাকআপ ও MongoDB 7.0.24 readback: `physical-2026-12-25T20-10-18-508Z.boz` (১,৭৫৮ ফাইল), `preview-2026-12-25T20-11-20-357Z.boz` (১৫৯ টেবিল, ৯০৩ সারি, ১৭৭ FK, ২ sequence, ০ upload), `mongo-2026-12-25T20-12-25-245Z.boz` (১৫৯ collection, ৯০৩ নথি, ২৯৮ index, ২ sequence); `node scripts/boz-mongo.mjs inspect` দিয়ে PII-মুক্ত গণনা নিশ্চিত।
- Isolated `next build --webpack` (`var/boz-build75.log`): **`BUILD_EXIT=0`**, **৩৬৩/৩৬৩ পেজ** (`Compiled successfully in 54s`, `Finished TypeScript in 102s`, `3m36s`)।
- `boz-integration.mjs --screens` (`var/boz-75-it.log`): **১১৬/১১৬** (`৮৯` API/DB + `২৭` Chrome, `2m7s`, `SCREEN 360/768/1440 overflow 0`, কোনো `mockProMembership` ছাড়াই আসল DB `user.organizerMembership: "pro"` দিয়ে `manage-voting` পাস)।
- পূর্ণ ESLint (`var/boz-lint75.log`): **`0 errors, 201 warnings`** (`exit 0`, `1m33s`)।

## ব্যাচ ৭৪

চূড়ান্ত পূর্ণাঙ্গ স্থানীয় যাচাই সম্পন্ন:
- `boz-preview` ও `boz-archive`: **৮/৮** পাস (`6.8s`)।
- Unit (৭টি ফাইল): **৪০/৪০** পাস (`5.6s`)।
- `boz-migrations.mjs --report`: **২০৩ migration, ১৪ নির্দিষ্ট পার্থক্য**, `PASS` (`exit 0`)।
- `tsc --noEmit`: **`exit 0`**।
- Isolated `next build --webpack` (`var/boz-build74.log`): **`BUILD_EXIT=0`**, **৩৬৩/৩৬৩ পেজ** (`Compiled successfully in 60s`, `Finished TypeScript in 93s`)।
- `boz-integration.mjs --screens` (`var/boz-74-it.log`): **১১৬/১১৬** (`৮৯` API/DB + `২৭` Chrome, `PASS 99`-এ `role-management` `"Role editing: owner only"` ও hidden `+ Create Role` সহ)।
- পূর্ণ ESLint (`var/boz-lint74.log`): **`0 errors, 201 warnings`** (`exit 0`)।

## ব্যাচ ৭৩

৮৯টি API/ডেটাবেস ও ২৭টি Chrome ধাপ মিলিয়ে **১১৬/১১৬** পাস (`var/boz-73-it.log`)। `PASS 99`-এ `settings/finance/ticketing/team: manage` টিম সদস্যের জন্যও সরাসরি `/organizer-dashboard?section=` লিংকে `wishlist`, `edit-profile`, `accounts-setup`, `ticket-setup` ও `judges-staff-email` ৫টিই `"You don't have access to this page in this workspace."` দেখায়।

ব্যাচ ৭৩-এ ৪০/৪০ unit (২.৮ সেকেন্ড), `tsc --noEmit` exit 0, isolated webpack production build ৩৬৩/৩৬৩ (`Compiled successfully in 56s`, `Finished TypeScript in 100s`, `BUILD_EXIT=0`, `var/boz-build73.log`) এবং পূর্ণ ESLint (০ error, ২০১ warning, `var/boz-lint73.log`) পাস।

## ব্যাচ ৭২

৮৯টি API/ডেটাবেস ও ২৭টি Chrome ধাপ মিলিয়ে **১১৬/১১৬** পাস (`var/boz-72-it.log`)। `PASS 99`-এ এখন `creative: view` সদস্যের জন্য `laurel-creator`, `certificate-creator` ও `ad-creator` তিন প্যানেলেই `"Read-only access"` ব্যানার ও disabled `Save Template` বোতাম Chrome-এ যাচাই হয়েছে।

ব্যাচ ৭২-এ ৪০/৪০ unit (২.২ সেকেন্ড), `tsc --noEmit` exit 0, isolated webpack production build ৩৬৩/৩৬৩ (`Compiled successfully in 54s`, `Finished TypeScript in 95s`, `BUILD_EXIT=0`, `var/boz-build72.log`) এবং পূর্ণ ESLint (০ error, ২০১ warning, `var/boz-lint72.log`) পাস।

## ব্যাচ ৭১

৮৯টি API/ডেটাবেস ও ২৭টি Chrome ধাপ মিলিয়ে **১১৬/১১৬** পাস (`var/boz-71-it.log`)। নতুন ধাপ:
- `PASS 61`: `festivals/[slug]/screening-access`-এ একই `bookingRef` দিয়ে দুটি সমসাময়িক অনুরোধে ঠিক একটি ২০১ ও একটি ৪০৯ (`Cache-Control: private, no-store`), `Confirmed` টোকেনে reopen ২০০, টিকিট `Refunded` হওয়ার পর একই টোকেনে ৪০১, এবং `organizer/download-requests` ও `organizer/submissions`-এ `Cache-Control: private, no-store`। (উল্লেখ্য: `cart-suggestions` rollback ধাপে PGlite-এ দুবার transient `25P02` দেখা গিয়েছিল; পরে API-only `৮৯/৮৯` ও পূর্ণ `--screens` `১১৬/১১৬` দুটোই exit 0-এ পাস করেছে।)

ব্যাচ ৭১-এ ৪০/৪০ unit (২.৫ সেকেন্ড), `tsc --noEmit` exit 0, isolated webpack production build ৩৬৩/৩৬৩ (`Compiled successfully in 58s`, `Finished TypeScript in 96s`, `BUILD_EXIT=0`, `var/boz-build71.log`) এবং পূর্ণ ESLint (০ error, ২০১ warning, `var/boz-lint71.log`) পাস।

## ব্যাচ ৭০

৮৮টি API/ডেটাবেস ও ২৭টি Chrome ধাপ মিলিয়ে **১১৫/১১৫** পাস (`var/boz-70-it.log`)। সম্প্রসারিত ধাপগুলো:
- `PASS 64`: `submissions: manage` সদস্যের জন্য `award-prize` POST (`paidVia: "wallet"`), `wishlist` GET ও `sticky-note` GET সরাসরি ৪০৩।
- `PASS 98`: Chrome ১৪৪০ পিক্সেলে `festivals: view` সদস্যের কাছে `Publish`/`Add Category`/`Add Venue` (`QUICK ACTIONS` কার্ড) ও `My Wishlist` লুকানো, `"Full backup downloads are available to the workspace owner only."` দৃশ্যমান, `dashboard`-এ `Sticky Note` ও `Create Ticket`/`Invite Judge`/`View Reports` লুকানো, সরাসরি `wishlist` লিংক অবরুদ্ধ, আর owner-এর `pro` প্ল্যান মক করে `judges: view` সদস্যের `manage-voting`-এ `"Read-only access"` ও disabled `Save Voting Window` যাচাই হয়েছে।

ব্যাচ ৭০-এ ৩৯/৩৯ unit (২.৯ সেকেন্ড), `tsc --noEmit` exit 0, isolated webpack production build ৩৬৩/৩৬৩ (`Compiled successfully in 66s`, `Finished TypeScript in 95s`, `BUILD_EXIT=0`, `var/boz-build70.log`) এবং পূর্ণ ESLint (০ error, ২০২ warning, `var/boz-lint70.log`) পাস।

## ব্যাচ ৬৯

৮৮টি API/ডেটাবেস ও ২৭টি Chrome ধাপ মিলিয়ে **১১৫/১১৫** পাস (`var/boz-69-it.log`)। নতুন ও পরিবর্তিত ধাপগুলো:
- `PASS 64`: `laurels`, `laurels/config`, `ads/config`, `certificates/config`, `certificates/rules` ও `voting`-এ অতিথি (৪০১), অনুমতিহীন সদস্য (৪০৩), `view` সদস্যের GET ২০০ ও non-owner-এর জন্য `creatorEmail` লুকানো, `view` write ৪০৩, owner `pro` প্ল্যানে `manage` write, owner `free` downgrade-এ ৪০৩, এবং owner-only `roles` POST/`payout-settings`/`invites`/`verification` ৪০৩।
- `PASS 98` (আগের `PASS 97`): Chrome ১৪৪০ পিক্সেলে `festivals: view` সদস্যের কাছে `View Plans` কার্ড লুকানো, `Edit Festival`-এর বদলে `Festival Settings`, অননুমোদিত Quick Actions লুকানো, `Tickets & Finance`-এর বদলে `Tickets`, `Reports`/রাজস্ব/ব্যাকআপ ডাউনলোড লুকানো (`Backup download: owner only`), আর মালিকের কাছে সব দৃশ্যমান।

ব্যাচ ৬৯-এ ৩৮/৩৮ unit (২.৩ সেকেন্ড), isolated webpack production build ৩৬৩/৩৬৩ (`Compiled successfully in 49s`, `Finished TypeScript in 95s`, `BUILD_EXIT=0`, `var/boz-build69.log`) এবং পূর্ণ ESLint (০ error, ২০২ warning, `var/boz-lint69.log`) পাস। স্কিমা, preview ও archive ফাইল পরিবর্তিত না হওয়ায় ৮/৮ preview/archive ও ২০৩ migration (১৪ পরিচিত পার্থক্য) ব্যাচ ৬৮-এর ফল থেকে অপরিবর্তিত।

## ব্যাচ ৬৮

৮৭টি API/ডেটাবেস ও ২৭টি Chrome ধাপ মিলিয়ে ১১৪/১১৪ পাস (`var/boz-68-it.log`)। নতুন ধাপগুলো:
- `PASS 63`: `festivals/archives`, `archives/[id]/download`, `overview` ও `mine`-এ অতিথি (৪০১), ভুল/বহির্ভূত সদস্য (৪০৩/৪০৪), শুধু `submissions`, শুধু `festivals`, শুধু `ticketing`, শুধু `finance`, `festivals+finance manage` (ডাউনলোড ও `PUT /mine` ৪০৩), dual-account owner টিম কুকিতে ৪০৩, প্রত্যাহার করা সদস্যের তাৎক্ষণিক ৪০৩ এবং মালিকের ZIP বাইট, `Cache-Control: private, no-store`, `X-Content-Type-Options: nosniff` ও `password` হ্যান্ডলিং।
- `PASS 97`: Chrome ১৪৪০ পিক্সেলে `festivals: view` সদস্যের কাছে `Reports` ট্যাব, রাজস্বের টাইল, ব্যাকআপের আকার ও `Download Backup` লিংক লুকানো (`Backup download: owner only`), আর মালিকের কাছে সব দেখা যায়।

ব্যাচ ৬৮-এ ৩৭/৩৭ unit, ৮/৮ preview ও archive, ২০৩ migration (১৪ পরিচিত পার্থক্য), TypeScript exit 0, ৩৬৩/৩৬৩ পেজের isolated Turbopack build (`var/boz-build68.log`) এবং পূর্ণ ESLint (০ error, ২০২ warning, `var/boz-lint68.log`) পাস।

## ব্যাচ ৬৭

৮৬টি API/ডেটাবেস ও ২৬টি Chrome ধাপ মিলিয়ে ১১২/১১২ পাস। প্রকাশের সময়সীমা, একাধিক সেটিংয়ের অধিকার, প্ল্যান, সার্ভারের প্রত্যাখ্যানের পরে Draft অবস্থা, লোড ব্যর্থ হলে পুনরায় চেষ্টা ও প্রত্যাহার দেখা হয়েছে। Chrome-এ পরীক্ষামূলক Pro প্ল্যান দেখানো হয়েছিল। API পরীক্ষায় আলাদা করে workspace owner-এর প্ল্যান ও downgrade যাচাই হয়েছে। পূর্ণ ESLint-এ ১,৪৩৭টি ফাইল, ত্রুটি ০, সতর্কতা ২০২। TypeScript, ৩৬ unit ও ৩৬৩ পেজের বিল্ড পাস।

## ব্যাচ ৬৬

৮৫ API ও ডেটাবেস পরীক্ষা, ২৫ Chrome, ৩৬ unit, TypeScript ও ৩৬৩ পেজের বিল্ড পাস। সংশ্লিষ্ট ১৫টি ফাইলের lint-এ ০ ত্রুটি ও সতর্কতা। স্ক্রিনিংয়ের ভূমিকা, প্লেলিস্টে অনন্য ক্রম, স্টোরেজ কোটা এবং অনুমোদিত ব্যক্তিগত WebP ডাউনলোড স্থানীয় fixture-এ যাচাই হয়েছে।

ব্যাচ ৩০-এ ১৪ unit এবং ৫০ যৌথ ধাপ। ব্যাচ ৩৬-এ TypeScript, ১৪ unit, ৫৫ যৌথ ধাপ ও ৩৬১ স্থির পেজের বিল্ড পাস। প্রতিটি যৌথ ধাপে একাধিক assertion থাকতে পারে। একই ধাপ একাধিকবার গোনা হয়নি।

| পরীক্ষা | নির্দেশ | সর্বশেষ রেকর্ড |
|---|---|---|
| Schema ও পুরোনো ডেটা | `node scripts/boz-migrations.mjs --report` | ব্যাচ ৭৬ (অপরিবর্তিত), ২০৪ migration, ১৪টি নির্দিষ্ট অমিল, exit 0 |
| TypeScript | `node --max-old-space-size=4896 node_modules/typescript/bin/tsc --noEmit --pretty false` | ব্যাচ ৭৮, exit 0 |
| Unit | `node --import tsx --test scripts/boz-access.test.ts scripts/catalog-filters.test.ts scripts/boz-ticket.test.ts scripts/boz-media.test.ts scripts/boz-email.test.ts scripts/boz-plan.test.ts scripts/boz-storage.test.ts` | ব্যাচ ৭৮, ৪৪/৪৪, সব পাস |
| Preview ও archive | `node --test scripts/boz-preview.test.mjs scripts/boz-archive.test.mjs` | ব্যাচ ৭৬, preview ৫/৫ (archive ব্যাচ ৭৫-এ ৩/৩ অপরিবর্তিত) |
| ESLint | `npm.cmd run lint -- --ignore-pattern "var/**" --ignore-pattern "src/generated/**"` | ব্যাচ ৩০-এ ১২৬ error ও ২০৭ warning। ব্যাচ ৭৮-এ ০ error ও ২০০ warning। |
| Production build | `node node_modules/next/dist/bin/next build --webpack` (isolated env) | ব্যাচ ৭৮, ৩৬৪/৩৬৪ (webpack, isolated env), exit 0 |
| API, DB, Chrome | `node --import tsx scripts/boz-integration.mjs --screens` | ব্যাচ ৭৮, ১২০/১২০ (`৯২` API/DB + `২৮` Chrome), exit 0 |

## ব্যাচ ৬৫

৮২টি API ও ডেটাবেস ধাপ এবং ২৫টি Chrome ধাপ পাস। নির্বাচিত টিমে দেখা, সম্পাদনা, ভুল টিম, অধিকার পরিবর্তন, ব্যক্তিগত অ্যাকাউন্টে ফিরে না যাওয়া, বুকমার্ক করা প্যানেল ও ফোকাসে সদস্যপদ পুনরায় দেখা পরীক্ষা হয়েছে। নতুন পরিত্যক্ত ছবি অপসারণ, OTP-পরবর্তী মালিকানা ও পুরোনো রসিদ প্রত্যাখ্যানও পাস। প্রথম বিল্ডে generated dev types অসম্পূর্ণ ছিল। বন্ধ সার্ভারের কপি var/boz-65-stale-types ফোল্ডারে .orig হিসেবে রাখার পর TypeScript এবং পুনরায় build পাস।

## ব্যাচ ৬০–৬৪

- লোকাল LAN-এ পুনরায় চালুর পর /tickets ও হোমপেজ ২০০। চারটি পাবলিক API ২০০। ১৬টি উৎসব, ১২টি টিকিট-সুবিধাসহ। ৩৯০, ৭৮০ ও ১২৮০ পিক্সেলে ১২টি লিংক, ৫০০ বা অনুভূমিক overflow নেই। অতিথির wishlist ৪০১ স্বাভাবিক।
- `node --test scripts/boz-preview.test.mjs scripts/boz-archive.test.mjs` ৮/৮। দুটি SQL কপি পুনরুদ্ধার ও দুটি স্থানীয় MongoDB import যাচাই করা হয়েছে। ৬টি আর্কাইভের প্রতিটির দুই জায়গায় বাইট মিলে গেছে। [সীমা ও পদ্ধতি](boxofficezone-recovery.md)।
- ৭৮ API/DB ও ২৪ Chrome ধাপ পাস। নতুন Google পরীক্ষায় Google-এ না গিয়েই callback, state ও PKCE মিলেছে। অনুপস্থিত সেটিংয়ে dev সার্ভার ৫০৩ পাঠায়। Bunny Storage fixture-এ WebP লেখা, পড়া, মালিকানা, অনুমতির মেয়াদ, ভুল স্বাক্ষর ও cleanup পরীক্ষা হয়েছে। উইশলিস্টে উৎসব স্থগিত, অপ্রকাশ্য ও পুনঃপ্রকাশের ফল মিলেছে।
- ডেভ সার্ভারসহ প্রথম বিল্ডে মেমরি কম পড়েছিল। লোকাল Next প্রক্রিয়া থামিয়ে পরিষ্কার পরিবেশে পুনরায় বিল্ডে ৩৬৩/৩৬৩ পাস। রিলিজ বা লাইভ provider পরীক্ষা হয়নি।

## ব্যাচ ৫৮

৭৪টি API/DB এবং ২৪টি Chrome ধাপ পাস। [শেয়ার করা যাচাই মডিউল](../src/lib/server/email-otp.ts) ব্যবহার করে [checkout](../src/app/api/v1/tickets/checkout-otp/verify/route.ts) এবং [দ্রুত প্রজেক্ট জমা](../src/app/api/v1/public/project-otp/verify/route.ts) একই ইমেইলে আলাদা কোড রাখে। ভুল উদ্দেশ্য, অক্ষর, পাঁচবার ভুল, ৩০ সেকেন্ডের মধ্যে আবার পাঠানো, ডেলিভারি ব্যর্থতা ও পুরোনো কোড প্রত্যাখ্যান পাস। সঠিক প্রমাণের cookie path ও no-store পরীক্ষা পাস। আসল SMS বা মেইল ডেলিভারি বাকি।

## ব্যাচ ৫৩–৫৭

৭৩টি API/DB ধাপ ও ২৪টি Chrome ধাপ পাস। পুরোনো চালনায় নির্ধারিত সময়ে খোলা ফিডব্যাক ডায়ালগ ইনবক্সের বাটন আটকে দিয়েছিল। পুনরায় পরীক্ষায় স্বয়ংক্রিয় ডায়ালগ নিজস্ব Close বোতাম দিয়ে বন্ধ করে একই ইনবক্স ব্যর্থতা এবং retry যাচাই হয়েছে। উৎসব কার্ডের ছবি নেওয়ার আগে লক্ষ্য বোতামে Playwright-এর trial click চালানো হয়েছে।

- BOZ-10, BOZ-38। ভুল ও মেয়াদোত্তীর্ণ কোড, পাঁচ প্রচেষ্টার সীমা, পুনরায় কোড পাঠানো, মেইল ব্যর্থতার পর retry, অন্য ইমেইল, পুনর্ব্যবহার এবং যাচাইকৃত অ্যাকাউন্টে খসড়া হস্তান্তর।
- BOZ-35, BOZ-36। অকার্যকর ছবির ডেটা প্রত্যাখ্যান, সঠিক মালিক বা গেস্টের প্রমাণ দিয়ে মুছে ফেলা। [স্থানীয় provider](../scripts/boz-provider-fixture.cjs)-এ ticket তৈরি ব্যর্থ, শূন্য বা ব্যর্থ আপলোডে একবার কোটা ফেরত, একযোগে দুই অনুরোধ, অসচল provider-এ রেকর্ড অক্ষত ও সংযুক্ত ভিডিও সংরক্ষণ। Stream ও Storage সেবায় বাস্তব অনুরোধ হয়নি।
- C09 / Creator Cart। [কার্ট](../src/app/cart/CartClient.tsx), [পাবলিক API](../src/app/api/v1/festivals/cart-suggestions/route.ts) ও [অ্যাডমিন API](../src/app/api/v1/admin/cart-suggestions/route.ts)। manual নির্বাচনে duplicate ও অজানা ID বাদ, লগ লেখা ব্যর্থ হলে পূর্বের সেটিং অক্ষত। auto এবং বন্ধ করার পরীক্ষা, প্রজেক্ট নেওয়ার সময়সীমা, কভার, লোগো, তারিখ, Submit এবং টিকিটের বোতাম তিন প্রস্থে পাস। [প্রমাণ](boz-evidence/cart-card-768.png)। কৃত্রিম উৎসবে একই স্থানীয় ছবি কভার ও লোগো হিসেবে ব্যবহৃত হয়েছে।

## ব্যাচ ৪৯–৫২

৬৫টি API/DB ও ২২টি Chrome ধাপ পাস। দুই ড্যাশবোর্ডে বিলিং, বিনিময় হারের ব্যর্থতা, ১৬টি মুদ্রা ও তিন প্রস্থ। প্রজেক্টের পাসওয়ার্ড পরিবর্তন এবং পুরোনো রেকর্ডে hash, গোপন URL সংরক্ষণ, দ্রুত জমায় ভুল ইমেইল, মেয়াদ ও পুনর্ব্যবহার। উৎসবের টেমপ্লেট, টিকিটের ব্র্যান্ডিং ও একই নামের সদস্য নির্বাচন।

## ব্যাচ ৪৬–৪৮

৬০টি API/DB এবং ১৯টি Chrome ধাপ। ডেমো, সীমিত ফাইল, খারাপ লিংক, Vimeo suffix ও গাইড। ফলাফলের মেইলে view, manage, অন্য আয়োজক, দ্বিতীয় উৎসব, স্থগিত সদস্য, opt-out ও ব্যর্থ save-এর পর retry। বাইরের মিডিয়া ও বাস্তব মেইল পাঠানো বন্ধ। [ডেটাবেস মহড়া](boxofficezone-database-migration-report.md) চারটি ধাপ আলাদা।

## VERIFIED মূল চাহিদার প্রমাণ

ছয় ক্ষেত্রেই উপরের API, DB, Chrome কমান্ড ও [পরীক্ষা স্ক্রিপ্ট](../scripts/boz-integration.mjs) প্রযোজ্য। UI-এর প্রমাণ [আলাদা সূচিতে](boxofficezone-ui-audit.md)।

| ID | গ্রহণযোগ্যতা ও বাস্তব ফল | সংশ্লিষ্ট পরিবর্তিত ফাইল | সীমা |
|---|---|---|---|
| BOZ-03 | অ্যাডমিন category বন্ধ করলে footer link সরে। পুনরায় চালু করলে তথ্য অক্ষত। অননুমোদিত edit প্রত্যাখ্যান, পুরোনো link default পরীক্ষা পাস | src/components/Footer.tsx, src/app/admin/components/AdminCategoryPagesPanel.tsx, src/app/api/v1/admin/category-pages/[slug]/route.ts, src/app/api/v1/public/social-links/route.ts | তিন প্রস্থে DOM যাচাই। footer-এর স্বতন্ত্র screenshot সংরক্ষিত হয়নি |
| BOZ-18 | Home-এ নির্বাচিত testimonial আসে। LatestNews বাদ। project news ও অন্য route অক্ষত। home assertion ও তিন প্রস্থে review পাস | src/app/page.tsx, src/components/Testimonials.tsx | [মোবাইল](boz-evidence/stories-360.png)। সব ভাষায় হাতে কপি যাচাই বাকি |
| BOZ-30 | দুই audience, চার উৎস, পৃথক unread, read all ও ব্যক্তিগত dismiss, ব্যর্থ write-এর পর retry পাস | src/app/creator-dashboard/components/AlertsPanel.tsx, src/lib/notifications.ts, src/app/api/v1/notifications/route.ts | [মোবাইল](boz-evidence/inbox-360.png)। বাস্তব মেইল ও push delivery এই পরীক্ষার বাইরে |
| BOZ-07 | তিন ধরনের counter entry, checkout hold-এর সময় কাউন্টার ৪০৯। মাসিক, festival_end, on_demand দাবি ও link-এ শুধু দুটি যোগ্য checkout। manual ইতিহাসে দেখা যায়। পুনরাবৃত্ত claim প্রত্যাখ্যান, release পরীক্ষা পাস | src/lib/server/payouts.ts, src/app/api/v1/organizer/tickets/attendees/route.ts ও [id]/route.ts, src/app/organizer-dashboard/components/OrgBoxOfficePanel.tsx, scripts/boz-integration.mjs | [মোবাইল](boz-evidence/counter-360.png)। বাস্তব অর্থ পাঠানো হয়নি। পুরোনো ledger ও crash recovery-র পরীক্ষা বাকি |
| BOZ-23 | বিক্রির সময়, সময়সীমা পেরোনো, শেষ আসন, সক্রিয় hold, ফেরত, archive ও suspension পরীক্ষায় প্রত্যাশিত ফল। Chrome-এ Buy Tickets ও View Festival পরস্পর পৃথক, Submit অক্ষত। | src/lib/server/card-availability.ts, src/components/FestivalLogos.tsx, src/components/FestivalSpotlight.tsx, src/app/festivals/components/FestivalCard.tsx, src/app/festivals/components/SponsoredGrid.tsx, src/app/tickets/components/BuyandSellCard.tsx, src/app/creator-dashboard/components/DashboardPanel.tsx, src/app/cart/CartClient.tsx, src/app/api/v1/creator/recommendations/route.ts, src/app/api/v1/featured/festivals/route.ts, src/app/api/v1/festivals/cart-suggestions/route.ts, scripts/boz-integration.mjs | [কেনা](boz-evidence/actions-buy-360.png), [দেখা](boz-evidence/actions-view-360.png), [কার্ট](boz-evidence/cart-card-360.png)। ডেটা লোডের সময় সিদ্ধান্ত, checkout-এ আবার যাচাই। ড্যাশবোর্ডের সুপারিশের API পরীক্ষা হয়েছে। |
| BOZ-43 | সঠিক চ্যানেল ছাড়া ৪০৩। দুই ধরনের হারে আলাদা কৃত্রিম মান, audit ব্যর্থতায় rollback, পাঁচটি সফল log, পুরোনো অর্ডারে হার অক্ষত। দুই admin form ও API-তে effective মান মেলে | src/app/api/v1/admin/finance/organizer-overrides/route.ts, src/app/api/v1/admin/finance/organizer-submission-overrides/route.ts, scripts/boz-integration.mjs | [টিকিট](boz-evidence/ticket-fees-360.png) ও [সাবমিশন](boz-evidence/submission-fees-360.png)। নতুন ক্রয়ে সেভের পরপরই কার্যকর। ভবিষ্যৎ তারিখে প্রয়োগ, অনুমোদিত বাণিজ্যিক হার ও বাস্তব settlement বাইরে |

## ব্যাচ ৪৪ • আরও ৯টি ধাপ

৫৭ API/DB, ১৫ browser। O13-এর ফিল্টার, CSV, archive, restore। BOZ-49 ticket coupon নির্দিষ্ট অঙ্ক, audience, ব্যবহার শেষ, মেয়াদ শেষ ও paused অবস্থা দুই স্তরে যাচাই। BOZ-47-এ organizer দলের view, manage ও revoked member। counter order-এর পরিমাণ বাড়িয়ে শেষ আসন অতিক্রমে ৪০৯। একই sale-এ checkout edit ও delete প্রত্যাখ্যান।

## ব্যাচ ৪১ • নতুন ধাপ

৫০ API ও ডেটাবেস ধাপ এবং ১৩ browser ধাপ। হোমপেজ সীমা সম্পাদনায় সাধারণ view-only ভূমিকা ৪০৩, পূর্ণ তালিকা ৪০৯, কমাতে গেলে ৪০৯, অবৈধ reorder ৪০৯, সময়ের উল্টো সীমা ৪০০, পরিবর্তনের দুটি audit row। ক্রিয়েটরের নিজের তালিকায় ticket, submission, marketing ও membership-এর চারটি attachment-এ PDF signature ও আকার পরীক্ষা। অন্য ব্যবহারকারী ৪০৪, guest ৪০১। organizer ও সব team role এখনও যাচাই হয়নি।

বুকিংয়ে OTP একবার ব্যবহার, অন্য ঠিকানা প্রত্যাখ্যান, একই মেয়াদ, তালিকায় ০ ও মেয়াদ শেষে ১, বাতিল hold, সমসাময়িক শেষ আসনে একবার সাফল্য, provider fixture-এর সংরক্ষিত অঙ্ক, rate ও currency-র সঙ্গে নতুন ও পুনরাবৃত্ত confirmation হুবহু মিলেছে। নতুন unit-এ নির্দিষ্ট অঙ্ক, দশমিক, সর্বোচ্চ discount ও fee rounding। ৩৬০ প্রস্থে বুকিং থেকে receipt পাস। [ছবি](boxofficezone-ui-audit.md)।

## পরীক্ষার সীমানা

- অস্থায়ী local origin, কৃত্রিম account এবং মেমরির PGlite। Playwright Core ও স্থানীয় Chrome প্রয়োজন। বাহ্যিক browser request বন্ধ। লগইন, reset, role, অনুমতি প্রত্যাহার, workspace, private URL, judge, submission, একই অনুরোধ পুনরায় পাঠানো, প্রচার, result, download, design ও টিকিট পরীক্ষা।
- scripts/boz-provider-fixture.cjs-এর response দিয়ে PayPal, Razorpay ও Bunny Stream-এর আচরণ স্থানীয়ভাবে যাচাই। provider sandbox, webhook delivery, OAuth, SMS, CDN, live email, বাস্তব restore ও একাধিক স্বাধীন PostgreSQL connection-এর race পরীক্ষা বাকি। isolated build-এ production credentials ব্যবহার হয়নি।

## ব্যাচ ৫৯ • স্থানীয় UI ডেটাবেস

node --test scripts/boz-preview.test.mjs পাস ৫/৫। node --import tsx scripts/boz-integration.mjs পাস ৭৫/৭৫, creator wishlist ২০০ ও guest ৪০১ সহ। পরিবর্তিত চারটি স্ক্রিপ্টের ESLint পাস। চালু LAN dev server-এ Chrome দিয়ে ৩৬০, ৮৫০ ও ১৪৪০ প্রস্থে ১২টি টিকিট লিংক যাচাই হয়েছে। ব্যাচ ৫৮-এর বিল্ড ও পূর্ণ Chrome পরীক্ষার ফল উপরে।

## ব্যাচ ১২৭ • Manage Profile ও তিনটি Email Setup Studio

ESLint (৬টি ফাইল): `0 errors / 0 warnings`; `tsc --noEmit`: `exit 0` (`22s` ফাইনাল পলিশের পর); `scripts/boz-access.test.ts`: `37/37 pass` (`3.6s`)। লাইভ Chrome (`verify-profile-emails.cjs` + `verify-pe-polish.cjs`, কোনো DB write ছাড়াই) `1440px` Dark/Light ও `360px` Dark-এ সব ৪টি প্যানেল: `overflow: -10`, `errors: []`, `orgChipPresent: true`, `orgFocused: true`, `livePassUpdated: true`, `dirtyPillVisible: true`, `singularContactFound: true`। (পূর্ণ `next build`/IT এই UI ব্যাচে পুনরায় চালানো হয়নি।)

## ব্যাচ ১২৮ • Account Settings ও অফিসিয়াল ইমেইল সিস্টেম

ESLint (৪টি ফাইল): `0 errors / 0 warnings`; `tsc --noEmit`: `exit 0`; `boz-email.test.ts` + `boz-access.test.ts`: `41/41 pass`। রেন্ডার করা ৬টি অফিসিয়াল ইমেইল (`otp`, `ticket-booking`, `membership`, `certificate`, `broadcast` @ `760px` ও `ticket-booking` @ `390px`): সবগুলোতে `overflow: 0`। লাইভ Chrome `Account Settings` (`Organizer` `1440px` Dark/Light ও `360px` Dark) পরিষ্কার। *(নোট: রান চলাকালে dev server বন্ধ হওয়ায় `Creator` রুটে `ERR_CONNECTION_REFUSED` আসে — একই শেয়ার্ড কম্পোনেন্ট ব্যবহার করে।)*

## ব্যাচ ১২৯ • MongoDB Phase 6 Runtime Switch & Cutover

- ESLint (৭টি ফাইল): **`0 errors / 0 warnings`**; `tsc --noEmit`: **`exit 0`** (`25s`, stale `.next/dev/types` `var/boz-129-stale-types/types/*.orig`-এ সরানো)।
- `scripts/boz-mongodb-phase6.test.ts` (আসল MongoDB `7.0.24` Replica Set): **`7/7 pass` (`30.1s`)** — ১৭০ মডেল, CRUD/nested relations/`_count`/`Decimal128`/`P2002`/`P2025`/`aggregate`/`groupBy`, callback + batch `$transaction` rollback, সব `63` raw SQL প্যাটার্ন + Cascade delete, Better Auth `signUpEmail`→`signInEmail`→session, ৫-ওয়ে কনকারেন্ট `FOR UPDATE` oversell race (`1` winner), এবং `$queryRawUnsafe` `bucketedAgg`।
- `boz-access.test.ts` + `boz-email.test.ts`: **`41/41 pass`**।
- *(লাইভ Atlas URI, Sandbox keys ও `497`-রুটের পূর্ণ runtime parity চেক বাকি।)*
