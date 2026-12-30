# BoxOfficeZone • সম্পূর্ণ A-to-Z প্রজেক্ট অডিট (২৭ ডিসেম্বর ২০২৬)

শাখা: `work/boz-master`  
প্রজেক্ট রুট: `D:\boxofficezone-master`  
প্রকাশের অবস্থা (Release Readiness): **`BLOCKED`** *(স্থানীয়ভাবে সব কোড/বিল্ড/টেস্ট সবুজ, তবে বাইরের sandbox কী, MongoDB পাসওয়ার্ড rotate, portable ব্যাকআপ, ৪৮১ রুটের MongoDB runtime switch ও আইনি/কপি সিদ্ধান্ত বাকি)*

---

## ১. এক নজরে বর্তমান স্বাস্থ্যের প্রমাণ (সদ্য যাচাইকৃত)

| পরীক্ষা | ফলাফল | নোট |
|---|---|---|
| **Live `dev:ui` সার্ভার** | **সচল (`task-4171`)** | Next.js পোর্ট `3000` (PID `16896`), PGlite `55439` (PID `8340`), Ready `1213ms` |
| **২০টি লাইভ পেজ প্রোব** | **`20/20` `OK 200`** | `/`, `/festivals`, `/tickets`, `/projects`, `/projects/upload`, `/news`, `/workshops`, `/testimonials`, `/terms`, `/refund-request`, `/marketing`, `/music-contests`, `/photography-contests`, `/script-contests`, `/online-festival`, `/creator-dashboard`, `/organizer-dashboard`, `/judge-dashboard`, `/admin`, `/account` — কোনো runtime ত্রুটি নেই |
| **সিকিউরিটি API প্রোব** | **পাস** | `/api/v1/festivals` `200` (`16` festivals, `nosniff`), `/api/v1/admin/users` `401` (`private, no-store`, `nosniff`), `/api/v1/admin/mongodb/health` `401` (`private, no-store`, `nosniff`) |
| **Unit টেস্ট (৭টি ফাইল)** | **`57/57` পাস** | `boz-access`, `boz-email`, `boz-media`, `boz-plan`, `boz-storage`, `boz-ticket`, `catalog-filters` |
| **Archive ও Preview টেস্ট** | **`8/8` পাস (`3.66s`)** | Portable encryption, SQL type preservation, staging URI guard, preview upgrade |
| **PostgreSQL মাইগ্রেশন parity** | **পাস** | `204 migrations`, `14` নথিভুক্ত legacy অমিল |
| **MongoDB `7.0.24` Replica Set** | **`28/28` চেক পাস** | `boz-mongo-runtime` (`8/8`), `boz-mongodb-phase2` (`6/6`), `boz-mongodb-phase34` (`7/7`), `boz-mongodb-phase5` (`7/7`) — আসল `159`-collection / `903`-doc স্ন্যাপশট থেকে যাচাইকৃত |
| **TypeScript (`tsc --noEmit`)** | **`TSC_EXIT=0`** | শূন্য টাইপ এরর |
| **Production Webpack Build** | **`365/365` পেজ (`BUILD_EXIT=0`)** | লগ: `var/boz-build97.log` |
| **Integration + Chrome (`--screens`)** | **`120/120` পাস (`IT_EXIT=0`)** | `92` API/DB + `28` Chrome, `SCREEN 360/768/1440 overflow 0` (লগ: `var/boz-97-it.log`) |
| **পূর্ণ ESLint** | **`0 errors, 191 warnings`** | `99` `@next/next/no-img-element` + `88` `@typescript-eslint/no-unused-vars` + `4` `react-hooks/exhaustive-deps` (লগ: `var/boz-lint97.log`) |

---

## ২. tldraw (`67` পেজ) ও Word ফাইল (`5`টি `.docx`) অনুযায়ী কাজের হিসাব

- **tldraw বোর্ড (`var/boz-boards/`)**: মোট **`67`টি JSON + `72`টি PNG** (`A01–A14` Admin: `14`, `C01–C12` Creator: `12`, `F01–F12` Frontend: `12`, `O01–O29` Organizer: `29`)।
- **Word ডকুমেন্ট (`D:\box office\`)**: ৫টি `.docx` ফাইলই বিদ্যমান (`Creator & Festival Dashboard left Side Menus.docx`, `Festival Subscription and super admin dashboard.docx`, `Important For BoxOfficeZone.docx`, `Project Submission Aggrement.docx`, `Troubleshooting Vimeo and YouTube Embeds.docx`)।
  - *নোট*: স্যান্ডবক্স `D:\box office\*.docx` সরাসরি পড়তে দেয়নি (`UnauthorizedAccessException`), কিন্তু সেগুলোর মূল লেখা আগেই `BoxOfficeZone-Master.md`-এর `Source appendix` (লাইন `555–1096`) অংশে যুক্ত আছে এবং সেটার ওপর ভিত্তি করেই কাজ করা হয়েছে। **`D:\box office\boxofficezone dotenv.txt`** নিরাপত্তার স্বার্থে খোলা হয়নি — এটি গোপন রাখুন।
- **৫৩টি মূল `BOZ` দাবির হিসাব** (`docs/boxofficezone-remaining-requirements.md`):
  - **`VERIFIED`: `6`টি** — `BOZ-03` (ফুটারে ইভেন্ট ধরন টগল), `BOZ-07` (কাউন্টার/Box Office পেআউট থেকে বাদ), `BOZ-18` (হোম News অপসারণ ও নির্বাচিত রিভিউ), `BOZ-23` (বিক্রিযোগ্য হলে `Buy Ticket`, নয়তো `View Festival`), `BOZ-30` (চার উৎসের দুই ইনবক্স), `BOZ-43` (আলাদা টিকেট ও সাবমিশন কমিশন override)।
  - **`PARTIAL`: `30`টি** — কোড/UI/নিরাপত্তা/মক যাচাই সম্পন্ন, কিন্তু বাস্তব sandbox, লাইভ মুদ্রা/কপি সিদ্ধান্ত বা MongoDB runtime cutover বাকি (`BOZ-04, 06, 08, 10, 12, 15, 17, 20, 21, 24, 28, 29, 31, 32, 33, 34, 35, 36, 38, 39, 40, 41, 42, 45, 46, 47, 48, 49, 51, 52`)।
  - **`BLOCKED`: `17`টি** — মালিকের কপি/আইনি/ডোমেইন/প্রোভাইডার অনুমোদন ছাড়া শেষ করা যায় না:
    - `BOZ-01` (প্রকাশের স্বীকৃতি মেইল + টেস্ট ইনবক্স)
    - `BOZ-02` ও `BOZ-19` (প্রজেক্ট বিক্রি/ভাড়ার চুক্তি ও দুই পক্ষের সম্মতি)
    - `BOZ-05` ও `BOZ-37` (আন্তর্জাতিক CDN cache ও Hostinger স্থায়ী ইমেজ স্টোরেজ)
    - `BOZ-09` (চেকআউটে অনুদানের ফি/ফেরতের নীতি)
    - `BOZ-11` ও `BOZ-50` (AI FAQ/প্রোভাইডার ও চূড়ান্ত Help Center কপি)
    - `BOZ-13` (ইমেইল ফুটারের আসল লোগো, ঠিকানা ও সাপোর্ট ইমেইল)
    - `BOZ-14` (কর ইনভয়েস ও রসিদের আইনি ফরম্যাট)
    - `BOZ-16` (Analytics CSV/XLSX/PDF মোট মেলানোর চূড়ান্ত রিকনসিলিয়েশন)
    - `BOZ-22` (কোন নির্দিষ্ট কার্ড থেকে Accreditation লেখা সরবে)
    - `BOZ-25` (ফুটারের নীতি ও চুক্তির চূড়ান্ত লেখা/তারিখ)
    - `BOZ-26` (অনলাইন Workshop বুকিং ও ফুটারে Buy Projects)
    - `BOZ-27` (DNS ও সাপোর্ট mailbox সেটআপ)
    - `BOZ-44` (কমিশন ভিত্তি, `3% + 0.30` মুদ্রা ও রাউন্ডিং নীতি)
    - `BOZ-53` (DCP নির্দেশিকার অনুমোদিত কপি ও মেনুর অবস্থান)
  - **`NOT STARTED`: `0`টি**।
- **সংযোজনী (Appendix)**: `25`টি Creator addendum (`C01–C25`) ও `523`টি `S1–S4` মেনু/কন্ট্রোল এন্ট্রি `docs/boxofficezone-status.md`-এ তালিকাভুক্ত আছে। সেগুলোর চেকবক্স `[ ]` রাখা হয়েছে কারণ প্রতিটি এন্ট্রি লাইভ sandbox/মালিকের কপি অনুমোদনের আগে চূড়ান্ত `[x]` করা হয়নি।

---

## ৩. বাগ ও নিরাপত্তা অডিটের ফলাফল

**যা ইতিমধ্যেই ধরা পড়েছে ও স্থায়ীভাবে ঠিক হয়েছে (ব্যাচ ৬৮–৯৭):**
- **পেমেন্ট ও ওয়ালেট**: `8/8` Razorpay purchase পথে `confirmRazorpayCapture`, সব অর্থনৈতিক পথে `?? 1` FX fallback বন্ধ করে `503 RATE_UNAVAILABLE`, সব `creatorWalletDebt`/`organizerWalletDebt` mutation-এ `FOR UPDATE` + atomic `increment`/`decrement`, `marketing/bookings` ও `creator-earnings`-এ replay গার্ড (`409 PAYMENT_ALREADY_USED`), এবং `approveCreatorPayout`/`rejectCreatorPayout`-এ atomic status claim।
- **নিরাপত্তা ও XSS**: ১৪টি `/api/cron/*` রুটে constant-time `CRON_SECRET`, `/api/v1/*` + `/api/cron/*` + `/api/auth/*`-এ `nosniff`, ৩০+ ব্যক্তিগত API পথে `private, no-store`, `/uploads/*` SVG CSP sandbox, `attendees/invoice.ts` HTML escaping, CSV/XLS formula injection সুরক্ষা, ও `festival-images` protocol-relative open-redirect রোধ।
- **বাস্তব ক্র্যাশ ও UI**: `admin-analytics/shared.ts` `$3` → `$2` SQL parameter ক্র্যাশ ফিক্স, `JudgeScoreFormPanel` stale-form ফিক্স, `SubmissionsPanel` বাস্তব CSV/XLS/PDF এক্সপোর্ট, সব `SkeletonList` Admin প্যানেল ও Creator/Organizer অর্থ প্যানেলে স্পষ্ট `loadError` + `Retry` + data-loss গার্ড।
- **MongoDB কোর (Phase 0–5)**: `ticket_order.totalPrice` → `total` স্কিমা ফিক্স, `TicketType` আসল `ticket_order + ticket_hold` availability হিসাব, এবং Better Auth `mongodbAdapter`-এর `E11000 { id: null }` index সংঘর্ষ ফিক্স (`relaxLegacyIdIndex`)।

**৪টি অবশিষ্ট `react-hooks/exhaustive-deps` ওয়ার্নিংয়ের পর্যবেক্ষণ (কোনোটিই ক্র্যাশ বাগ নয়):**
1. `src/app/creators/[username]/components/ProfileNav.tsx:53` — `[activeIds.join(",")]` (ইচ্ছাকৃত primitive key, নিরাপদ)।
2. `src/app/creators/[username]/components/ProfilePageClient.tsx:86` — static `TABS` (নিরাপদ)।
3. `src/app/festivals/[slug]/components/FestivalPageClient.tsx:130` — static `TABS` (নিরাপদ)।
4. `src/app/organizer-dashboard/components/OrgManageFestivalsPanel.tsx:1093` — mount-only `useEffect(..., [])`-এ `if (!membership) setVisibility("unlisted")` (নতুন উৎসব খোলার সময় কেবল প্রযোজ্য; `membership` প্রপ দেরিতে এলে রি-রান হয় না — ছোট পর্যবেক্ষণ)।

---

## ৪. এখনো যা বাকি আছে (আপনার করণীয় চেকলিস্ট)

### ক) জরুরি নিরাপত্তা ও ব্যাকআপ (Batch 1)
- [ ] আগে চ্যাটে শেয়ার করা **MongoDB Atlas পাসওয়ার্ড rotate** করুন।
- [ ] নতুন URI লোকাল `.env.mongodb.local` / `.env.development.local`-এ (`MONGODB_URI` + `MONGODB_DB_NAME`) রাখুন — **চ্যাটে পেস্ট করবেন না**।
- [ ] `var/backups/`-এ `13`টি লোকাল এনক্রিপ্টেড ব্যাকআপ আছে, কিন্তু **`portableCount: 0`** — ২০+ অক্ষরের passphrase দিয়ে off-device portable ব্যাকআপ নিন (`docs/boxofficezone-recovery.md`)।

### খ) Sandbox কীসমূহ (`.env.development.local` — `node scripts/boz-env-check.mjs` অনুযায়ী)
- **প্রস্তুত**: `Core` (`DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`)।
- **অনুপস্থিত**:
  - **Batch 2 (PayPal Sandbox)**: `PAYPAL_ENV=sandbox` (**বাধ্যতামূলক!** না দিলে `live` মোডে চলে), `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET`, `NEXT_PUBLIC_PAYPAL_CLIENT_ID`, `PAYPAL_WEBHOOK_ID`।
  - **Batch 2 (Razorpay Test Mode)**: `RAZORPAY_KEY_ID` (`rzp_test_...`), `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`।
  - **Batch 3 (Bunny Storage)**: `BUNNY_STORAGE_ZONE`, `BUNNY_STORAGE_HOST`, `BUNNY_STORAGE_ACCESS_KEY`।
  - **Batch 3 (Bunny Stream)**: `BUNNY_STREAM_LIBRARY_ID`, `BUNNY_STREAM_API_KEY`, `BUNNY_STREAM_TOKEN_AUTH_KEY`, `BUNNY_STREAM_CDN_HOSTNAME`।
  - **Batch 4 (Google OAuth & Resend)**: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `NEXT_PUBLIC_APP_URL`।
  - **Batch 6 (Cron ও Analytics)**: `CRON_SECRET`, `NEXT_PUBLIC_GA_MEASUREMENT_ID` (ঐচ্ছিক)।
  - **SMS প্রোভাইডার**: Twilio / MSG91 / AWS SNS-এর মধ্যে নির্বাচন (এখনো কোডে adapter নেই)।

### গ) কোড পর্যায়ের শেষ ধাপ (MongoDB Phase 6 Runtime Cutover)
- লাইভ অ্যাপটি এখনো **PostgreSQL 16**-এ নিরাপদভাবে চলছে (`src/lib/mongodb/*` Phase 0–5 repository কোর সম্পূর্ণ ও যাচাইকৃত)।
- Atlas URI + Sandbox কী বসানোর পর **`481`টি API রুটকে `BOZ_DB_DRIVER=mongodb` runtime switch-এ যুক্ত**, dual-read shadow parity, final freeze import, copied session/reset token expire এবং rollback rehearsal সম্পন্ন করতে হবে।

### ঘ) নীতি ও কপি সিদ্ধান্ত (`docs/boxofficezone-pending-decisions.md`)
- `BOZ-02/19` (বিক্রি/ভাড়ার চুক্তি), `BOZ-09` (অনুদান ফি), `BOZ-11/50` (AI ও FAQ), `BOZ-13/27` (ইমেইল ঠিকানা/DNS), `BOZ-14/44` (কর ইনভয়েস, কমিশন ভিত্তি ও রাউন্ডিং), `BOZ-22` (Accreditation কার্ড), `BOZ-25` (আইনি চুক্তির তারিখ/কপি), `BOZ-26` (Workshop বুকিং), `BOZ-53` (DCP কপি) এবং legacy no-role admin নীতি।

---

## ৫. এখনই প্রজেক্ট চালিয়ে দেখতে চাইলে

- `dev:ui` ইতিমধ্যেই **`http://localhost:3000`**-এ চালু আছে (`20/20` রুট `OK 200`, কোনো runtime ক্র্যাশ নেই)।
- UI, ড্যাশবোর্ড, কার্ট/ফর্ম, সুপার অ্যাডমিন প্রাইসিং/পলিসি, রোল পারমিশন ও লোকাল ডেটা সম্পূর্ণভাবে দেখা ও টেস্ট করা যাবে।
- কেবল বাস্তব **PayPal/Razorpay পেমেন্ট**, **Google লগইন**, **Resend ইমেইল**, **Bunny ভিডিও/ফাইল আপলোড** ও **লাইভ MongoDB Atlas সুইচ** — ওপরের কীগুলো বসানো ও Phase 6 শেষ না হওয়া পর্যন্ত চলবে না।
