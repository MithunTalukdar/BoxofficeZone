# BoxOfficeZone • ত্রুটি ও ঝুঁকি

## ব্যাচ ১২৬ • `CanvasEditor` ফ্রেম অবস্থান, `laurels/config` সেভ ত্রুটি, SVG XML এস্কেপিং ও Dark-mode কনট্রাস্ট সংশোধন

- **সংশোধিত**: (১) `CanvasEditor.tsx`-এর `applyFrame()`-এ `originX: "left", originY: "top"` না থাকায় Fabric.js-এ পোস্টার বর্ডার ক্যানভাসের মাঝখান দিয়ে কেটে যাচ্ছিল — ঠিক করা হয়েছে। (২) `laurels/config/route.ts`-এ ৯টি `laurelType`-এর মধ্যে ৪টি (`Selected`, `Award/Prize Winner`, `Quarter-Finalist`, `Honourable Mention`) সেভ করলে `400` আসত — সব ৯টি + `customColor`/`customBg`/`bold`/`italic` যুক্ত করা হয়েছে। (৩) লরেল SVG-তে `&` অক্ষরে XML ভাঙত — `escapeXml()` যুক্ত। (৪) Dark-mode গ্লোবাল CSS-এ `bg-white` লরেল থাম্বনেইল ও হালকা সার্টিফিকেট সোয়াচ অস্পষ্ট হচ্ছিল — ইনলাইন `style` দিয়ে স্থায়ী সমাধান। (৫) `360px` মোবাইলে `Publish Results` KPI লেবেল আইকনে ঠেকছিল — `truncate` ও `hidden sm:block` আইকন ফিক্স।
- **যাচাই**: ESLint `0/0`, `tsc --noEmit` `exit 0`, `boz-access.test.ts` `37/37`, Chrome সব ৫টি টুল `overflow: -10`, `errors: []`।

## ব্যাচ ১২৪ • Manage Tickets-এ `canSellPaid`, ভুয়া visibility/discount, Save জাম্প ও নেস্টেড বাটন সংশোধন

- **সংশোধিত**: (১) Standard প্ল্যানে `addTicket()` ভুল করে `paid` তৈরি করত — এখন `canSellPaid ? "paid" : "free"`। (২) Step 4-এর `Ticket Page Visibility` API-তে সেভ হতো না এবং `Discount Codes` হার্ডকোড `0` ছিল — এখন আসল `festival.visibility` ও `/api/v1/organizer/discount-codes` থেকে লোড হয়। (৩) অন্য ট্যাবে থাকা অবস্থায় `Save Changes` ব্যর্থ হলে ইউজারকে সেই টিকিট/ফিল্ডে নিয়ে যেত না — এখন অটো-জাম্প ও ফোকাস করে। (৪) `salesEnd <= salesStart` লাইভ যাচাই, খালি `ticketUrl`-এ `Copy` নিষ্ক্রিয়, নেস্টেড `<button>`/`<span onClick>` অপসারণ, ভেন্যু ড্রপডাউন `z-30`, এবং `attendeeInfo` স্ক্র্যাচপ্যাডের স্পষ্ট নোট। (৫) React Compiler ESLint-এর `preserve-manual-memoization` ও `set-state-in-effect` এরর `reloadKey` প্যাটার্নে সমাধান (`0/0`)।
- **যাচাই**: ESLint `0/0`, Chrome `verify-mt.cjs` ও `test-mt-interactions.cjs` সব পাস (`errors: []`)।

## ব্যাচ ১২৩ • Manage Festivals-এ ভুয়া `"Unsaved changes"`, অস্পষ্ট ফরম্যাট লক, স্টেপার ক্লিপিং ও ভুল `Review` চেকমার্ক সংশোধন

- **মূল কারণ শনাক্ত**: (১) `BOZ Preview Showcase 2026` প্রকাশিত (`editionPublished: true`) হওয়ায় `Online Event` সুরক্ষা-লক করা ছিল, কিন্তু কার্ডের ভেতরে স্পষ্ট `LOCKED` ব্যাজ ছিল না। (২) `useFestivalDraft.ts`-এ `fieldsSnapshot`-এ `step` ঢুকে থাকায় কেবল ধাপ বদলালেই ভুয়া `"Unsaved changes"` ও অপ্রয়োজনীয় অটোসেভ হতো। (৩) `.mf-steps button span` সব `<span>`-কে `24×24` গোলক করায় লেবেল ক্লিপ ও `Optional` লম্বালম্বি ভেঙে যাচ্ছিল। (৪) `Step 8` চারটি ত্রুটি থাকা সত্ত্বেও `mf-done` চেকমার্ক দেখাত এবং Step 3/4 সামারিতে `· ·` / `–` আসত।
- **সংশোধিত**: `useFestivalDraft.ts`, `FestivalStreamFields.tsx`, `OrgManageFestivalsPanel.tsx`, ও `festival-wizard.css` (বিস্তারিত `docs/manage-festival-report.md`)।
- **যাচাই**: Scoped ESLint `0 errors` (`15` পুরোনো warning), Chrome (`1440` Dark/Light, `1920`, `768`, `360`): `btnOverflow: false, textOverflow: false`, `hasLockPill: true`, `statusHint: "Draft edits stay private until you save changes."`, `publishDone: false`, `overflow: -10`, `errors: []`।

## ব্যাচ ১২১ • এক্সেল `.xlsx` এক্সপোর্টে বর্ডার/লাইন, কালার ব্যানার ও প্রপার টেবিল ফরম্যাটিং যুক্ত

- **কারণ শনাক্ত**: SheetJS Community (`xlsx`) সব সেল স্টাইল, বর্ডার ও রঙ বাদ দিয়ে ফাইল লিখত — ফলে Excel-এ `Summary` ও ডেটা ট্যাবগুলো একেবারে সাদামাটা, লাইনহীন ও ওভারফ্লো হয়ে দেখাত।
- **সংশোধিত**: নতুন কোনো প্যাকেজ ছাড়াই বিদ্যমান `jszip` দিয়ে `src/lib/xlsx-export.ts`-এ নেটিভ ECMA-376 `xl/styles.xml` ও ওয়ার্কশিট স্টাইল যুক্ত করা হয়েছে — Obsidian/Violet মার্জড ব্যানার, প্রতিটি সেলে স্পষ্ট `#CBD5E1` বর্ডার, জেব্রা স্ট্রাইপ, স্ট্যাটাস কালার (`Paid`/`Pending`/`Refunded`), ডান-অ্যালাইনড টাকার কলাম, বোল্ড Total ফুটার, ফ্রিজ হেডার, ট্যাব কালার ও landscape প্রিন্ট সেটআপ (`csvFormulaSafe` অক্ষত)।
- **যাচাই**: Scoped ESLint `0/0`, `boz-access.test.ts` **`37/37` পাস**, XML/SheetJS রাউন্ড-ট্রিপ (`stylesValid: true`, `orderValid: true`, `formulaNeutralized: true`, `allRecordsTotalRow: 135.5`) এবং ভিজ্যুয়াল প্রিভিউ স্ক্রিনশট রিভিউ পাস।

## হটফিক্স ১১৯.১ • `Festival Lifetime History` ড্রপডাউনে `(0, 0)`-এ ফাঁকা `500 × 690` গ্লাস পপ-আপ সংশোধন

- **কারণ শনাক্ত**: `src/app/identity.css`-এ `.help-launcher + .fixed` সিলেক্টরটি বেশি প্রশস্ত ছিল — ফলে `OrgDashboardPanel.tsx`-এর `createPortal(..., document.body)` দিয়ে মাউন্ট হওয়া স্বচ্ছ backdrop (`<div className="fixed inset-0 z-[60]" />`) ঠিক `.help-launcher`-এর পরে বসায় সেটিকে ফাঁকা `500 × 690` ফ্রস্টেড চ্যাট বক্সে পরিণত করছিল।
- **সংশোধিত**: `src/app/identity.css`-এর সব ২২টি `.help-launcher + .fixed` সিলেক্টর সরাসরি **`#festival-assistant`**-এ সীমাবদ্ধ করা হয়েছে — এখন কোনো পোর্টাল করা ড্রপডাউন বা মোডালেই আর এই সংঘর্ষ হবে না।
- **যাচাই**: লাইভ Chrome (`Dark 1440`, স্ক্রিনশট রিভিউ): `backdrop: { w: 1430, h: 900, bg: "rgba(0, 0, 0, 0)", bf: "none", bw: "0px" }`, `chat: { w: 500, h: 426, bf: "blur(28px) saturate(1.4)" }`, `errors: []`।

## হটফিক্স ১১৮.১ • লোকাল লগইনে `INVALID_ORIGIN`, `127.0.0.1` HMR ও ড্যাশবোর্ড রিডাইরেক্ট সংশোধন

- **কারণ শনাক্ত**: `var/ui-postgres`-এ ৫টি `@preview.local.test` অ্যাকাউন্টই সচল ছিল, কিন্তু `src/lib/auth.ts`-এর `trustedOrigins`-এ `http://127.0.0.1:*` ও `http://[::1]:*` না থাকায় **`403 Invalid origin`** দেখাত এবং `next.config.ts`-এ `allowedDevOrigins`-এ `127.0.0.1` না থাকায় HMR WebSocket ও `Sign In` মোডাল আটকে যেত। এছাড়া ব্যাকটিক (`` ` ``) বা পাসওয়ার্ডে অতিরিক্ত স্পেসসহ কপি করলে **`400 Invalid email` / `401 Invalid email or password`** আসত।
- **সংশোধিত**: `src/lib/auth.ts` (dev-only `trustedOrigins`-এ `127.0.0.1:*`, `[::1]:*`, `192.168.0.159:*` এবং `hooks.before`-এ ইমেইল trim; প্রোডাকশন অপরিবর্তিত), `next.config.ts` (`allowedDevOrigins`-এ `localhost`, `127.0.0.1`, `::1`), এবং `src/components/AuthModal.tsx` (`isAdmin && !hasOrganizerAccount` → `/admin`, `hasJudgeAccess && !hasOrganizerAccount` → `/judge-dashboard`)।
- **যাচাই**: Scoped ESLint `0 errors`, `boz-access.test.ts` **`37/37` পাস**, এবং রিস্টার্টকৃত `dev:ui`-এ API ও রিয়েল Chrome **`6/6` পাস** (`127.0.0.1` ও `localhost`-এ সব ৫টি রোল সরাসরি সঠিক ড্যাশবোর্ডে ঢুকেছে)।

## ব্যাচ ১১৮ • `/festivals` কার্ডে ব্যাজ ওভারল্যাপ, তারিখ ট্রাংকেশন, ডাবল-রো CTA ও অব্যবহৃত import সংশোধন

- **সংশোধিত**: তির্যক `SPONSORED` রিবন `PREMIUM` ব্যাজের ওপর পড়ে যাচ্ছিল — টপ-লেফট ফ্লেক্স সারিতে আলাদা গোল্ড ফয়েল পিল করে সংঘর্ষ দূর করা হয়েছে।
- **সংশোধিত**: `Event Date: Mar 8, 2027 - Mar 11, 20...` ট্রাংকেশন ও `Submit Now` + `View Festival` ২ সারিতে ভেঙে যাওয়া — স্ট্যাকড ফ্রস্টেড টাইমলাইন বক্স ও টাইট সিঙ্গেল-রো `cinema-pass-perf` বাটনে ফিক্স (`firstRowHeights: [454, 454, 454]`, `badActions: 0`, `badActions360: 0`)।
- **সংশোধিত**: `FestivalsPageClient.tsx`-এ অব্যবহৃত `PanelSkeleton` import warning সরিয়ে পূর্ণ ESLint warning `193` → **`192`** (`0 errors`) এবং `var/boz-118-stale-types/types/*.orig` রিনেম করে `TSC_EXIT=0` নিশ্চিত।
- **যাচাই**: Hotfix 108.1 ও ব্যাচ ১০৯–১১৮ একত্রে **`63/63`** unit, **`368/368`** build, **`120/120`** IT ও ESLint **`0/192`** পাস।

## হটফিক্স ১০৮.১ • প্রজেক্ট ও ক্রিয়েটর পেজে ফাঁকা `src=""` Console Error সংশোধন

- **সংশোধিত**: পোস্টার/প্রোফাইল/ব্যানার ছবি না থাকলে `/projects/boz-preview-short-film` এবং `/creators/boz-preview-creator` পেজে React `An empty string ("") was passed to the src attribute` এরর আসছিল।
- **পরিবর্তিত ফাইল**: `src/app/projects/[slug]/components/ProjectPageClient.tsx`, `src/app/projects/[slug]/page.tsx`, `src/app/projects/components/{AdvancedFilterSidebar,SponsoredGrid}.tsx`, এবং `src/app/creators/[username]/components/{ProfileHero,ProjectCard,ProfileGallery}.tsx`।
- **যাচাই**: Scoped ESLint **`0 errors`** (`12` + `5` পুরোনো warning) এবং লাইভ Chrome (`/projects/boz-preview-short-film` ও `/creators/boz-preview-creator`, creator লগইন): উভয়েই **`totalImgs: 30`, `emptyImgCount: 0`, `CONSOLE_ERRORS: []`**। (এই ছোট হটফিক্সে পূর্ণ build/IT পুনরায় চালানো হয়নি।)

## ব্যাচ ১০৮ • পুরোনো ফ্ল্যাট ইনভয়েস অ্যালাইনমেন্ট, ভুয়া HTML `.xls` ও `Summary` ডাবল-কাউন্ট সংশোধন

- **সংশোধিত**: পুরোনো `submission-invoice-pdf.ts`-এ `didParseCell` না থাকায় `Amount` হেডার মিসঅ্যালাইন হতো এবং WinAnsi-বহির্ভূত `₹`/`₩`/`د.إ` চিহ্ন ভাঙা বক্স হিসেবে রেন্ডার হতো — `pdf-invoice-theme.ts`-এ `didParseCell` ও `pdfSafeSymbol()` দিয়ে স্থায়ীভাবে সমাধান করা হয়েছে।
- **সংশোধিত**: Creator ও Organizer ড্যাশবোর্ডে আসল `.xlsx`-এর বদলে HTML `<table>` স্ট্রিং `.xls` নামে ডাউনলোড হতো — `xlsx-export.ts` দিয়ে আসল মাল্টি-শিট `.xlsx` (`Summary` + `All Records` + আলাদা ক্যাটেগরি/টাইপ/স্ট্যাটাস ট্যাব, `!cols`, `!autofilter`, `csvFormulaSafe`) চালু করা হয়েছে।
- **সংশোধিত**: `Summary` ট্যাবে `All Records` ও স্প্লিট ট্যাবগুলো যোগ হয়ে ডাবল-কাউন্ট হওয়ার ঝুঁকি `summaryTotalRows` / `"Unique Records (All Records tab)"` দিয়ে সমাধান করা হয়েছে এবং `StepReceipt.tsx`-এর ৮টি অব্যবহৃত কনস্ট্যান্ট সরানো হয়েছে।
- **সংশোধিত**: `var/boz-108-stale-types/*.ts` ফাইলগুলো `.orig`-এ রিনেম করে `TSC_EXIT=0` নিশ্চিত।

## ব্যাচ ১০৭ • উভয় ফিল্মস্ট্রিপে SVG gradient ID সংঘর্ষ প্রতিরোধ

- কোনো নতুন বাগ নেই; হোমপেজে `variant="hero"` এবং `variant="footer"` একসাথে থাকায় SVG gradient ID (`boz-reel-grad-${variant}-${l|r}`) আলাদা করে `dupIds: 0` নিশ্চিত করা হয়েছে।

## ব্যাচ ১০৬ • ফুটার-উপরি সরু ফুল-উইডথ ৩৫ মিমি ফিল্মস্ট্রিপ ফ্ল্যাশ-ফিট পলিশ

- কোনো নতুন বাগ পাওয়া যায়নি; প্রথম রানেই `62/62` unit, `tsc` `exit 0`, `368/368` build, `120/120` IT ও ESLint `0/193` পাস।
- ভিজ্যুয়াল স্ক্রিনশটে ফিল্মস্ট্রিপের নিচের `12px` padding সরিয়ে `pt-3 pb-0` ও `.boz-footer-reel + .site-footer { margin-top: 0 }` দিয়ে `gapToFooter: 0` নিশ্চিত করা হয়েছে।

## ব্যাচ ১০৫ • UI স্ক্রিনশট রিভিউ ও ইন্টিগ্রেশন বাগ সংশোধন

- **সংশোধিত**: Light Mode-এ গাঢ় ছবির ওপর `PREMIUM`/`PRO` ব্যাজ কম স্পষ্ট ছিল — high-contrast frosted pill ব্যাকগ্রাউন্ড দিয়ে Light/Dark উভয় মোডে স্পষ্ট করা হয়েছে।
- **সংশোধিত**: `showcase.css`-এর পুরোনো `.flex-wrap > [title]` `!important` override সরিয়ে `FestivalsShowcase`-এ সোনালি `PREMIUM` ও ভায়োলেট `PRO` পার্থক্য চালু করা হয়েছে।
- **সংশোধিত**: `/tickets` ও `/festivals` সাইডবারে `Inside`/`Before` ড্রপডাউন ক্লিপিং (`w-1/3` → `w-[88px] shrink-0`) ও `360px` মোবাইল রিল অনুপাত ঠিক করা হয়েছে।
- **সংশোধিত**: `page.tsx` `String(item.id)` TS টাইপ, `CinemaFilmstripMarquee` `hasTickets` চেকআউট লিংক + `Buy Tickets` hover overlay (`boz-integration.mjs:1947`), এবং `.cinema-pass-perf` inward `8×16` নচ (`boz-integration.mjs:1976` `scrollWidth === clientWidth`) সমাধান করা হয়েছে।

## ব্যাচ ১০৪ • Navbar কারেন্সি সিলেক্ট অপসারণ ও ডিফল্ট `INR` → `USD` সংশোধন

- **সংশোধিত**: `Navbar.tsx` (desktop logged-in, desktop guest ও mobile) থেকে `CurrencySwitcher` ড্রপডাউন সরানো হয়েছে; ভাষা সিলেক্ট করলে প্রতিটি অপশনের ব্যাজসহ অটোমেটিক কারেন্সি বদলে যায়।
- **সংশোধিত**: আগে কোনো কুকি না থাকলে ভারতীয় IP থেকে `INR` ডিফল্ট হিসেবে দেখাত; এখন `CurrencyContext.tsx`, `layout.tsx`, `geo-currency.ts` ও `/api/v1/currency/rates` সর্বদা গ্লোবাল ডিফল্ট **`USD`** দেয়।
- **সংশোধিত**: `CurrencyContext.tsx`-এর `explicitCurrency` `useMemo` warning দূর করা হয়েছে এবং stale `.next/dev/types/*` (`var/boz-104-stale-types/*.orig`) সরিয়ে `tsc` পাস।

## ব্যাচ ১০৩ • ল্যাঙ্গুয়েজ পরিবর্তনে কারেন্সি না বদলানো ও `/tickets` স্থির মূল্য সংশোধন

- **সংশোধিত**: `LanguageContext.setLocale()` এখন স্বয়ংক্রিয়ভাবে `boz_currency` কুকি আপডেট করে ও `boz:currency-change` ইভেন্ট পাঠায় (`ja→JPY`, `ko→KRW`, `zh→CNY`, `ms→MYR`, `de/fr/es→EUR`, `pt-BR→BRL`, `ar→AED`, `en/tr/ru→USD`)।
- **সংশোধিত**: `/api/v1/currency/{rates,context}` এখন IP-জিওলোকেশনের আগে `boz_currency` কুকিকে প্রাধান্য দেয় (১২টি settlement কারেন্সির নিরাপত্তা অক্ষত রেখে `displayCurrency`/`displayRate`-এ ১৬টি কারেন্সিই দেয়)।
- **সংশোধিত**: `BuyandSellCard.tsx` (`/tickets`), `Pricing.tsx`, `Workshops` ও `useFeeConverter.ts`-এ লাইভ কনভার্সন যুক্ত এবং Navbar-এ ১৬টি কারেন্সির পিকার (`INR India` সহ) যোগ।

## ব্যাচ ১০২ • `Help Center`, `DCP Required`, `Rent/Sale`, DB Health ও Workshop Ticket Ops

- **সংশোধিত**: ফুটারে অনুপস্থিত `DCP` (`/dcp-required`) এবং লাইভ DB-ভিত্তিক `/help` (`Help Center / FAQ`) যুক্ত; Creator ও Organizer উভয় ড্যাশবোর্ডে `Help Center / FAQs` ও Creator-এ `Rent / Sale Project` যুক্ত।
- **সংশোধিত**: Workshop-এ `allowTransfer`-ভিত্তিক ticket transfer, atomic `updateMany` cancellation/refund-request ও draft মুছে ফেলার সুবিধা যুক্ত।
- **সংশোধিত**: stale `.next/dev/types/routes.d.ts` (`TS1128`) `var/boz-102-stale-types/*.orig`-এ সরিয়ে `TSC_EXIT=0` নিশ্চিত।

## ব্যাচ ৯৯–১০১ • `node:crypto` ক্লায়েন্ট বান্ডেল, `toCsv` ও `Workshop`/Footer গ্যাপ সংশোধন

- **সংশোধিত (`var/boz-build101.log`)**: `src/lib/workshops/constants.ts`-এ `import crypto from "node:crypto"` থাকায় webpack client build ব্যর্থ হয়েছিল — ৪টি ID/slug জেনারেটর server-only `src/lib/workshops/server.ts`-এ সরিয়ে `BUILD_EXIT=0` (`366/366`) নিশ্চিত করা হয়েছে।
- **সংশোধিত (`react-hooks/set-state-in-effect`)**: ৪টি নতুন Workshop UI কম্পোনেন্টে `setTimeout(..., 0)` দিয়ে ESLint **`0 errors`** করা হয়েছে।
- **সংশোধিত (`attendance/route.ts`)**: `csvFormulaSafe` raw join-এর বদলে কোট-সেফ `toCsv(...)` ব্যবহার করা হয়েছে।
- **সংশোধিত (`channels.ts` ও `requireChannelPermission`)**: `workshops` চ্যানেল RBAC-এ যুক্ত করা হয়েছে যাতে Super Admin/Role permission matrix-এ সঠিকভাবে নিয়ন্ত্রিত হয়।
- **সংশোধিত (`Footer.tsx`, `/contact`, `/help/project-media`)**: `Outside and inside Platform Footer.docx` এবং `Troubleshooting Vimeo and YouTube Embeds.docx`-এর সব অনুপস্থিত রিনেম, ২-লাইন ড্যাশবোর্ড ফুটার, `Who I am` কন্ট্যাক্ট ফর্ম ও ৬-পৃষ্ঠার গাইড যুক্ত।

## ব্যাচ ৯৮ • হোমপেজে অদৃশ্য Buy Projects / Project Spotlight ও ফুটারে অনুপস্থিত লিংক সংশোধন

- **সংশোধিত (Point 26)**: `Footer.tsx`-এ `Design`-এর পরে **`Buy Projects` (`/projects`)** লিংকটি অনুপস্থিত ছিল — ১২টি ভাষাসহ যুক্ত করা হয়েছে।
- **সংশোধিত (Points 19 ও 21)**: লাইভ DB-তে কোনো public/pinned প্রজেক্ট না থাকায় `Projects.tsx` `null` রিটার্ন করে পুরো সেকশন লুকিয়ে ফেলত এবং কোনো `/projects` CTA-ও ছিল না — এখন `/api/v1/featured/projects` fallback ও স্পষ্ট **`Buy Projects →`** CTA সর্বদা প্রদর্শিত হয় (ভুয়া কার্ড ছাড়াই)।
- **সংশোধিত (Point 46)**: `LogoButtonsGallery.tsx:278` ও `howItWorks/en.ts:40`-এ অবশিষ্ট `"filmmaker(s)"` পরিভাষা সংশোধন।

## ব্যাচ ৯৭ • MongoDB Phase 5 Repository কোর যাচাইকৃত

- কোনো নতুন বাগ পাওয়া যায়নি; Phase 5 (`listPublicFestivals`, `getVisibleProjectBySlug`, `publishFestivalInTx`, `submitJudgeScoreInTx`, `notification` inbox isolation, atomic `support_ticket.seq`, screening kill-switch, public reviews ও stale pending video cleanup) প্রথম রানেই **`7/7` পাস**। ১১টি নতুন index যুক্ত করার পর Phase 2 idempotency টেস্ট-ও **`6/6` পাস**।

## ব্যাচ ৯৬ • `ticket_order.totalPrice` → `total` স্কিমা অমিল ও `TicketType.soldCount` যাচাই

- **বাস্তব স্কিমা বাগ ধরা ও সমাধান**: `prisma/schema.prisma:3341` অনুযায়ী `TicketOrder`-এর কলামের নাম `total` (আগে `admin-analytics-repo.ts` ও `boz-mongo-runtime.mjs`-এ `totalPrice` লেখা ছিল, ফলে আসল অর্ডার revenue `$0.00` দেখাত)। দুটো ফাইলেই `total` করা হয়েছে।
- **সঠিক Inventory মডেলিং**: `TicketType`-এ `soldCount` SQL কলাম নেই — তাই `checkout-repo.ts`-এর `computeTicketAvailabilityInTx()` আসল `ticket_order` (`quantity - refundedQuantity`) + unexpired `ticket_hold` যোগফল থেকে প্রাপ্য আসন গণনা করে (`3` ok / `2` `SOLD_OUT`)।

## ব্যাচ ৯৫ • Better Auth `mongodbAdapter` বনাম Legacy `sql_0` Unique Index (`E11000 { id: null }`) সংশোধন

- **বাস্তব বাগ ধরা ও সমাধান**: `boz-mongo.mjs`-এর রিস্টোরকৃত স্ন্যাপশটে `{ id: 1 }` non-partial unique index (`sql_0`) ছিল; অথচ Better Auth-এর `mongodbAdapter` insert-এ `_id` লেখে ও `id` বাদ দেয় — ফলে দ্বিতীয় signup/session insert-এ **`E11000 dup key: { id: null }`** হতো। `src/lib/mongodb/indexes.ts`-এর `relaxLegacyIdIndex()` ৫টি auth কালেকশনে (`user`, `session`, `account`, `verification`, `two_factor`) partial unique index (`{ id: { $type: "string" } }`) চালু করে সমাধান করেছে (`6/6` পাস)।
- **টাইপিং সমাধান**: `mongodb` ড্রাইভারের ডিফল্ট `ObjectId` টাইপের বদলে string `_id` (`BozDoc`) ব্যবহার করে `src/lib/mongodb/*`-এর সব TS ত্রুটি পরিষ্কার (`TSC_EXIT=0`)।

## ব্যাচ ৯৪ • MongoDB Replica-Set Index Conflict ধরা ও সংশোধন

- **প্রথম রানে ধরা ও সংশোধিত**: `ensurePaymentReplayIndexes()` আসল রিস্টোর করা স্ন্যাপশটে বিদ্যমান `sql_*` partial unique index-এর সাথে `code 85` (`Index already exists with a different name`) সংঘর্ষে পড়েছিল — এখন `listIndexes()` পরীক্ষা করে বিদ্যমান unique index এড়িয়ে কেবল অনুপস্থিতগুলো (`submission`, `creator_earning`, `marketing_booking`, `organizer_streaming_plan`) তৈরি করে (`8/8` পাস)।
- **নথিভুক্ত**: `Prisma ORM 7`-এ MongoDB সাপোর্ট নেই; তাই Phase 2 থেকে Native `mongodb` driver + Better Auth `mongodbAdapter` দিয়ে পোর্ট করা হবে।

## ব্যাচ ৯৩ • Admin Analytics `$3` SQL ক্র্যাশ, Open Redirect ও Wallet/Payout Race Condition নির্মূল

- **সংশোধিত (লাইভ PostgreSQL ক্র্যাশ)**: `src/lib/admin-analytics/shared.ts` `bucketedAgg()`-এ `toClause` ছিল `< $3` অথচ প্যারামিটার ছিল কেবল `[$1, $2]` — এখন `< $2`।
- **সংশোধিত (Open Redirect)**: `src/app/api/v1/festival-images/[id]/[kind]/route.ts`-এ `//evil.com` জাতীয় protocol-relative redirect রোধ (`value.startsWith("/") && !value.startsWith("//")`)।
- **সংশোধিত (গুরুতর অর্থনৈতিক race condition)**: `admin/refund-requests/[id]`, `organizer/wallet/debit`, `admin/wallet/adjust`, `organizer-wallet`, `refund-decisions`, `inviteCredits`, `festival-donations` ও `creator-payouts` (`approve`/`reject` double-debit ও double-refund রোধে atomic `updateMany` claim সহ) — সবগুলোতে `SELECT id FROM "user" ... FOR UPDATE` ও atomic `increment`/`decrement` চালু।

## ব্যাচ ৯২ • Wallet double-spend, Payment replay ও Double prize-award সুরক্ষা

- **সংশোধিত (গুরুতর অর্থনৈতিক বাগ — `marketing/bookings`)**: আগে `$transaction`-এ `"user"` row `FOR UPDATE` lock ও payment replay যাচাই ছিল না; এখন দুটোই যুক্ত এবং `PAYMENT_ALREADY_USED` সরাসরি `auto-refund` ব্লকের আগে `409` ফেরত দেয়।
- **সংশোধিত (গুরুতর অর্থনৈতিক বাগ — `creator-earnings`)**: আগে `prizeCreditedAt` কেবল `$transaction`-এর বাইরে যাচাই হতো, ফলে সমসাময়িক দুটি POST-এ creator wallet double-credit হতে পারত; সাথে `"user"` `FOR UPDATE` lock ও payment replay যাচাইও ছিল না। এখন তিনটিই সমাধান (`updateMany` atomic claimসহ)।
- **সংশোধিত**: `streaming-plan/purchase`-এ PayPal replay যাচাইয়ে `paypalCaptureId` যোগ এবং `next.config.ts`-এ `/api/cron/:path*` ও `/api/auth/:path*`-এ `X-Content-Type-Options: nosniff` যুক্ত।
- **অবশিষ্ট ঐচ্ছিক স্কিমা ফলো-আপ**: দুই ভিন্ন ইউজার একই মিলিসেকেন্ডে একই `razorpayPaymentId`/`paypalCaptureId` পাঠালে তা DB-স্তরে ঠেকাতে `Submission`, `CreatorEarning` ও `MarketingBooking`-এ `@@unique` replay constraint (স্কিমা অনুমোদন সাপেক্ষে)।

## ব্যাচ ৯১ • ৫টি Razorpay পথে capture যাচাই অনুপস্থিতি ও Cron Auth timing-attack সুরক্ষা

- **সংশোধিত (গুরুতর পেমেন্ট নিরাপত্তা)**: `marketing/bookings`, `creator-earnings`, `festival-donations`, `inviteCredits` ও `membership-actions` আগে কেবল HMAC signature (`assertRazorpayPayment`) যাচাই করত, Razorpay সার্ভার থেকে প্রকৃত `captured` স্ট্যাটাস/অঙ্ক যাচাই করত না — এখন সব ৫টি পথেই `confirmRazorpayCapture(...)` চালু (মোট ৮/৮ Razorpay purchase পথ কভার)।
- **সংশোধিত (Cron Auth ও ক্যাশ হেডার)**: ১৪টি `/api/cron/*` রুটে সরল string তুলনার বদলে SHA-256 + `crypto.timingSafeEqual`-ভিত্তিক `isValidCronRequest(request)` (`src/lib/server/cron-auth.ts`) এবং `next.config.ts`-এ `"/api/cron/:path*"` `Cache-Control: private, no-store` যুক্ত।
- **নতুন চিহ্নিত ফলো-আপ (স্কিমা অপরিবর্তিত)**: `Submission`, `CreatorEarning` ও `MarketingBooking` মডেলে এখনো `paypalCaptureId`/`razorpayPaymentId`-এ DB-level `@@unique` replay constraint নেই (`festival-donations`, `inviteCredits`, `membership-actions` ও `tickets`-এ আছে) — পরবর্তী স্কিমা ব্যাচে যোগ করা নিরাপদ হবে।

## ব্যাচ ৯০ • `PAYPAL_ENV` ডিফল্ট সতর্কতা ও Sandbox Preflight গ্যাপ চিহ্নিত

- **নিরাপত্তা পর্যবেক্ষণ**: `src/lib/paypal.ts:4`-এ `PAYPAL_ENV !== "sandbox"` হলেই `live` (`api-m.paypal.com`) ব্যবহৃত হয়। লোকাল sandbox পরীক্ষার সময় `PAYPAL_ENV=sandbox` অবশ্যই সেট করতে হবে (`scripts/boz-env-check.mjs` ও `docs/boxofficezone-inputs.md`-এ সতর্কতা যুক্ত; প্রোডাকশন আচরণ অপরিবর্তিত)।
- **ব্লকার**: `.env.development.local`-এ PayPal, Razorpay, Bunny, Google, Resend ও `CRON_SECRET` অনুপস্থিত এবং `var/backups/`-এ `portableCount: 0`।

## ব্যাচ ৮৯ • Invoice stored HTML/XSS, CSV/XLS formula injection ও লিন্ট পরিষ্কার

- **সংশোধিত (গুরুতর XSS)**: `src/app/organizer-dashboard/components/attendees/invoice.ts` আগে `buyerName`, `buyerEmail`, `ticketTypeName` ইত্যাদি user input সরাসরি `blob:` `text/html` ইনভয়েসে বসাত — এখন প্রতিটি ফিল্ড `escapeHtml()` দিয়ে সুরক্ষিত।
- **সংশোধিত (CSV/XLS Formula Injection)**: `src/lib/csv.ts`, `creator-dashboard/components/transactionsShared.tsx` ও `organizer-dashboard/components/orgTransactionsShared.tsx`-এ নতুন `csvFormulaSafe()` যুক্ত (`-$12.50` / `-25.00` অক্ষত রেখে ফর্মুলা payload নিষ্ক্রিয়)।
- **সংশোধিত**: `GalleryMediaSection.tsx` থেকে অপ্রয়োজনীয় `dangerouslySetInnerHTML` অপসারণ, `OrgDashboardPanel.tsx` `revChart` `ledgerSym` dependency যোগ ও ৫টি unused `eslint-disable` অপসারণ (১৯৭ → **১৯১ warnings**, ০ autofixable)।

## ব্যাচ ৮৮ • নন-প্রিফিক্সড প্রাইভেট API ক্যাশ গার্ড ও `/uploads/*` SVG XSS স্যান্ডবক্স

- **সংশোধিত (নিরাপত্তা/গোপনীয়তা)**: ব্যাচ ৮৭-এর লাইভ প্রোবে `/api/v1/projects/me`-এ `private, no-store` অনুপস্থিত পাওয়া গিয়েছিল; অডিটে আরও ২৯টি নন-প্রিফিক্সড ব্যক্তিগত/টোকেন/পেমেন্ট পথ (`submissions`, `tickets`, `wishlist`, `notifications`, `reviews/me`, `support`, `download-requests`, `dashboard-access`, `project-images`, `marketing/bookings`, `webhooks`, `festivals/:slug/ticket|vote|screening-access|watch-playlist`, `festivals/donate`, `public/check-email|project-otp|quick-project|refund-request|video-status`) `next.config.ts`-এ যুক্ত করা হয়েছে।
- **সংশোধিত (Stored XSS প্রতিরোধ)**: `src/app/uploads/[...path]/route.ts`-এ `.svg` ফাইল পরিবেশনের সময় `X-Content-Type-Options: nosniff` ও `Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'; sandbox` অনুপস্থিত ছিল — `media/[file]/route.ts`-এর মতোই এখন স্যান্ডবক্সড।
- **টেস্ট আপডেট**: `scripts/boz-integration.mjs:199`-এর `"no-store"` assertion `"private, no-store"`-এ উন্নীত এবং `projects/me` হেডার যাচাই যুক্ত।

## ব্যাচ ৮৭ • Judge stale-form বাগ, Account Roles ও MyProjects unhandled rejection সংশোধন

- **সংশোধিত (বাস্তব stale-data বাগ)**: `JudgeScoreFormPanel.tsx`-এর `useEffect` dependency-তে `[submission.id]` না থাকায় সাবমিশন বদলালে আগের জাজিং ফর্ম দেখাতে পারত; সাথে `handleSave`, `changeSelectionStatus`, `changeSubmissionStatus`-এ `catch`/revert এবং `formError` + `Retry` যুক্ত।
- **সংশোধিত (Unhandled rejection/নীরব ব্যর্থতা)**: `MyProjectsPanel.tsx`-এ `/api/v1/projects/me` fetch-এ কোনো `.catch()` বা `!res.ok` ছিল না — এখন `loadError` + `Retry`; `JudgeDashboardClient.tsx` ও `AccountRolesClient.tsx`-এ `loadError` + `Retry` এবং `AccountRolesClient`-এ `switchError`।
- **লিন্ট**: ২টি `exhaustive-deps` ওয়ার্নিং নির্মূল (মোট ১৯৯ → **১৯৭ warnings**)।
- **দ্রষ্টব্য**: `CheckoutClient.tsx` ও `SubmissionCheckoutClient.tsx`-এর rate/protection fallback কেবল display-only (অর্ডারের চূড়ান্ত হিসাব সার্ভারে পুনরায় নির্ধারিত হয়), তাই ইচ্ছাকৃতভাবে অপরিবর্তিত।

## ব্যাচ ৮৬ • কোর Organizer লেজার/ব্যালান্স FX Fail-Closed ও Support `alert()` নির্মূল

- **সংশোধিত (গুরুতর অর্থনৈতিক ঝুঁকি)**: `src/lib/server/organizer-expenses.ts` ও `src/lib/server/organizer-transactions.ts` (যা `on-demand-payout`, `admin/refund-requests`, `payouts.ts` `approvePayout` ও পুরো Organizer ফিনান্স ড্যাশবোর্ডে ব্যবহৃত হয়) আগে বিনিময় হার না পেলে নীরবে `?? 1` ব্যবহার করে INR/EUR অঙ্ককে USD হিসেবে ধরত। এখন উভয়েই fail-closed error ছোড়ে এবং সংশ্লিষ্ট ৪টি API রুট `503 RATE_UNAVAILABLE` + `Cache-Control: private, no-store` দেয়।
- **সংশোধিত (UI)**: `useOrganizerTransactions()` এখন `!res.ok`/`catch` ধরে `loadError` ও `reload` দেয় (`OrgTransactionsPanel`, `OrgReportsPanel`, `OrgFinanceOverviewPanel`, `OrgPayoutsPanel`-এ যুক্ত); `SupportPanel` ও `OrgSupportPanel`-এ `alert()` সরিয়ে inline `replyError`।
- **যাচাইকৃত নিরাপদ**: স্ক্যানে `src/app/api/v1/**`-এ unguarded `await req.json()` = `0`, `admin/admins/route.ts` ইতিমধ্যেই `admin-login.ts`-এ `logActivity` করে, এবং `festival-currency.ts` কেবল display-only।
- **অবশিষ্ট**: স্থানীয়ভাবে সমাধানযোগ্য সব অর্থনৈতিক FX fail-closed (`?? 1`) ও প্রধান ড্যাশবোর্ড error/data-loss ফাঁক সম্পন্ন। বাকি কাজ বাহ্যিক credentials/sandbox, Hostinger staging, off-device ব্যাকআপ, MongoDB adapter migration, SMS প্রোভাইডার ও আইনি/কপি সিদ্ধান্তের ওপর নির্ভরশীল।

## ব্যাচ ৮৫ • Wishlist revert, Accounts/Notification data-loss গার্ড ও বাস্তব Submissions Export

- **সংশোধিত (Data-Loss গার্ড)**: `OrgAccountsSetupPanel.tsx`-এ `GET /api/v1/organizer/payout-settings` ব্যর্থ হলে `"Loading…"` আটকে থাকত ও Save সক্রিয় থাকায় পুরোনো PayPal/ব্যাংক/UPI মুছে যাওয়ার ঝুঁকি ছিল; `OrgNotificationsPanel.tsx` ও `NotificationsPanel.tsx`-এ `GET` বা `PATCH` ব্যর্থতা নীরব থাকত। এখন তিনটিতে `loadError` + `Retry`, Save নিষ্ক্রিয় ও `saveError`।
- **সংশোধিত (বাস্তব Export)**: `SubmissionsPanel.tsx`-এর ভুয়া `alert("Exported submissions list...")` সরিয়ে `transactionsShared.ts`-এর `exportCsv`/`exportXls`/`exportPdf` দিয়ে বাস্তব তারিখ-ভিত্তিক ডাউনলোড ও inline `exportError` যুক্ত।
- **সংশোধিত (Optimistic Revert)**: `WishlistPanel.tsx` (`loadError`+Retry সহ) ও `OrgWishlistPanel.tsx`-এর সব create/delete/add/remove/favorite mutation-এ `actionError` ও revert-on-failure এবং `OrgManageJudgesPanel.tsx`-এ variants লোড error।
- **অবশিষ্ট**: স্থানীয়ভাবে সমাধানযোগ্য প্রধান ড্যাশবোর্ড error/data-loss ও false-success ফাঁকগুলো সম্পন্ন। বাকি কাজ বাহ্যিক credentials/sandbox, Hostinger staging, off-device ব্যাকআপ, MongoDB adapter migration, SMS প্রোভাইডার ও আইনি/কপি সিদ্ধান্তের ওপর নির্ভরশীল।

## ব্যাচ ৮৪ • ফিনান্স/পেআউট/পেমেন্ট-সেটআপ data-loss গার্ড ও মার্কেটিং/হোম-সার্চ error/retry সংশোধন

- **সংশোধিত (Data-Loss গার্ড)**: `PaymentSetupPanel.tsx`-এ `GET /api/v1/creator/payout-settings` ব্যর্থ হলে ফাঁকা ফর্ম দেখাত এবং Save ক্লিক করলে পুরোনো PayPal/ব্যাংক/UPI মুছে যাওয়ার ঝুঁকি ছিল; এখন `loadError` + `Retry` এবং লোড ব্যর্থ অবস্থায় Save নিষ্ক্রিয়।
- **সংশোধিত (অর্থ ও রিফান্ড UI)**: `OrgRefundsPanel` (Batch 83-এর `503 RATE_UNAVAILABLE` সহ), `OrgExpensesPanel`, `OrgFinanceOverviewPanel`, `OrgPayoutsPanel` ও `ReportsPanel`-এ ব্যর্থ API লোডে ভুয়া `$0` বা খালি রিপোর্টের বদলে স্পষ্ট `loadError` + `Retry`।
- **সংশোধিত**: `MarketingServicesPanel` (`window.alert` অপসারণ, inline `actionError`/`actionNotice`, `loadBookings()` রিফ্রেশ ও `catch`) এবং `AdminHomeManagementPanel` Add picker `searchError`।
- **পরবর্তী প্রার্থী (Batch 85)**: `WishlistPanel` / `OrgWishlistPanel` optimistic revert-on-failure, `SubmissionsPanel`-এর stub export modal alert, এবং বাকি `organizer`/`creator` সেকেন্ডারি প্যানেল (`OrgManageJudgesPanel`, `OrgNotificationsPanel`, `NotificationsPanel`, `OrgAccountsSetupPanel`, `OrgDiscountWaiverPanel`, `AccountSettingsPanel`)।

## ব্যাচ ৮৩ • FX fail-closed refunds/tickets, error-message লিক ও false-success UI সংশোধন

- **সংশোধিত (FX/নিরাপত্তা)**: `organizer/refunds/route.ts`-এ অনুপস্থিত বিনিময় হারে নীরব `1:1` রূপান্তর (INR রিফান্ড USD হিসেবে দেখানোর ঝুঁকি) বন্ধ করে `503 RATE_UNAVAILABLE` + `private, no-store` চালু; `organizer/tickets/route.ts`-এ `usdRate` nullable এবং `OrgMyTicketsPanel`-এ rate না থাকলে USD-তে প্রদর্শন ও CSV export; `account/set-password` ও `organizer/festivals/archive-and-reset`-এ কাঁচা `err.message` লিক বন্ধ।
- **সংশোধিত (UI)**: `SubmissionsPanel`-এ ব্যর্থ রিভিউ POST-এর পরও ভুয়া `"Thanks! ... has been submitted."` alert বন্ধ (inline `reviewError`, `loadError`+Retry ও archive revert); `TicketsPanel`, `ReviewsPanel`, `OrgDownloadApprovalsPanel` ও `OrgOnlineScreeningPanel`-এ স্পষ্ট `loadError`+Retry ও revert-on-failure; `OrgOnlineScreeningPanel` `copyLink` error; `ResultsPanel.tsx:776` `alt=""`।
- **পরবর্তী প্রার্থী (Batch 84)**: `OrgRefundsPanel`, `OrgFinanceOverviewPanel`, `OrgExpensesPanel`, `OrgPayoutsPanel`, `ReportsPanel`, `PaymentSetupPanel`, `MarketingServicesPanel`, `WishlistPanel`, `OrgWishlistPanel` ও `AdminHomeManagementPanel` search error (এবং `SubmissionsPanel`-এর stub export modal alert)।

## ব্যাচ ৮২ • অবশিষ্ট Admin, Organizer ও Creator অর্থ/ফলাফল/রিভিউ প্যানেলে নীরব ব্যর্থতা নির্মূল

- **সংশোধিত**: `AdminAlertsPanel`, `AdminFeaturedContentPanel`, `AdminReviewCriteriaPanel`, `AdminSupportPanel` (`detailError` + `Back to tickets`, `alert()` অপসারণ), `AdminWalletPanel` (`HistoryRows` error+Retry), `InviteCreditCheckoutPanel` (`plansError`+Retry), `OrgReviewsPanel`, `LaurelsPanel`, `PayoutsPanel`, `ResultsPanel`, `TransactionsPanel` ও `WithdrawPanel` — সবগুলোতে `!r.ok`/`catch` → স্পষ্ট error + `Retry` এবং optimistic revert-on-failure যুক্ত।
- **নোট**: `.next/dev/types/routes.d.ts` অসম্পূর্ণ ছিল (আগের `dev:ui` মাঝপথে বন্ধ হওয়ায়) — `var/boz-82-stale-types/*.orig`-এ সরিয়ে পরিষ্কার করা হয়েছে।
- **অবশিষ্ট**: স্থানীয়ভাবে সমাধানযোগ্য ড্যাশবোর্ড silent-error ও stuck-skeleton ফাঁকগুলো এখন সম্পূর্ণ পরিষ্কার। অবশিষ্ট সব কাজ বাইরের credentials/sandbox, Hostinger staging, off-device ব্যাকআপ, MongoDB adapter migration, SMS প্রোভাইডার ও আইনি/কপি সিদ্ধান্তের ওপর নির্ভরশীল।

## ব্যাচ ৮১ • অবশিষ্ট সব ২৯টি `SkeletonList` Admin প্যানেলে নীরব ব্যর্থতা ও stuck skeleton সম্পূর্ণ নির্মূল

- **সংশোধিত**: `AdminDashboardPanel`, `AdminActivityLogsPanel`, `AdminAdminLogsPanel`, `AdminFeedbackPanel`, `AdminInviteCreditPurchasesPanel`, `AdminDeadlineWaiversPanel`, `AdminUrlChangeRequestsPanel`, `AdminAutoMembershipPanel`, `AdminMembershipCouponsPanel`, `AdminCartSuggestionsPanel`, `AdminDashboardBannersPanel`, `AdminCreatorsPanel`, `AdminMembershipsPanel`, `AdminMarketingRequestsPanel`, `AdminVerificationsPanel`, `AdminSponsorshipsPanel`, `AdminRolesPanel`, `AdminAccreditationTypesPanel`, `AdminBrandLogosPanel`, `AdminCategoryPagesPanel`, `AdminChatbotPanel`, `AdminDesignCatalogPanel`, `AdminDesignServicesPanel`, `AdminEventTaxonomyPanel`, `AdminNewsPanel`, `AdminPartnersPanel`, `AdminProjectTaxonomyPanel`, `AdminSocialMediaPanel` ও `AdminTestimonialsPanel` — সবগুলোতে `!r.ok`/`catch` → স্পষ্ট `loadError` + `Retry`, `detailError` + `Back to Creators` (`AdminCreatorsPanel`), `actionError` ও optimistic revert-on-failure (`remove`/`move`/`toggle`/`add`/`saveEdit`) এবং `AdminDesignCatalogPanel`-এ `alert()` অপসারণ।
- **পরিচিত staging যাচাই**: ব্যাচ ৮১-এর প্রথম ইন্টিগ্রেশন রান (`var/boz-81-it.log`)-এ `cart-suggestions drop check`-এ transient PGlite `25P02` এসেছিল; পুনঃরান (`var/boz-81b-it.log`) `120/120` পাস। আসল PostgreSQL staging-এ এই concurrency/rollback পাথ যাচাই বাকি।

## ব্যাচ ৮০ • ৬টি উচ্চ-ট্রাফিক Admin প্যানেলে stuck skeleton ও নীরব ব্যর্থতা সংশোধন

- **সংশোধিত**: `AdminPayoutsPanel` ও `AdminCreatorPayoutsPanel`-এ `usePanelRequest`-এর `failed` না ধরায় তালিকা ব্যর্থ হলে নীরবে `"No payouts found."` / `"No withdrawal requests found."` এবং মোডাল (`OrganizerPayoutModal` / `CreatorPayoutModal`) ব্যর্থ হলে অনন্ত `<SkeletonList />` দেখা যেত; `bulk` ও `generate*` ব্যর্থতা নীরব থাকত। এখন সবগুলোই স্পষ্ট error + Retry, `TextModal` inline error এবং `bulk` আংশিক ব্যর্থতায় সঠিক `failedItems[0]?.message` দেখায়।
- **সংশোধিত**: `AdminFestivalsPanel`-এ তালিকা লোড, `openFestival` ডিটেইল মোড/স্ক্রিন (আগে stuck `<SkeletonList />` ছিল) ও `patch()` ব্যর্থতা এখন স্পষ্ট `loadError`/`detailError` + Retry/`Back to Festivals` ও `actionError` দেখায়।
- **সংশোধিত**: `AdminRefundsPanel`, `AdminSubmissionsPanel` ও `AdminDonationsPanel`-এ `!r.ok`/network ব্যর্থতা এখন খালি তালিকার বদলে `loadError` + Retry দেখায়; `AdminDonationsPanel`-এর `window.alert` ও missing `catch` দূর করে inline `actionError` দেওয়া হয়েছে।
- **পরবর্তী প্রার্থী**: স্ক্যান অনুযায়ী আরও ২৯টি কম-ট্রাফিক Admin প্যানেলে `SkeletonList` + `fetch(` থাকলেও স্পষ্ট `loadError`/`Retry`/`failed` নেই।

## ব্যাচ ৭৯ • গ্লোবাল প্রাইভেট API ক্যাশ গার্ড ও ৩টি Admin ফিনান্স/ইউজার প্যানেলের নীরব ব্যর্থতা সংশোধন

- **সংশোধিত (`BOZ-05`/`BOZ-15`/নিরাপত্তা)**: ১০৭টি admin ও ২২টি organizer রুটে আলাদাভাবে `Cache-Control` না থাকায় `next.config.ts`-এ গ্লোবাল `headers()` যোগ করা হয়েছে — `/api/v1/{admin,organizer,creator,judge,account}/:path*` ও `/api/auth/:path*` এখন `Cache-Control: private, no-store` এবং `/api/v1/:path*` `X-Content-Type-Options: nosniff` পাঠায়।
- **সংশোধিত**: `AdminWalletPanel`, `AdminUsersPanel` ও `AdminTicketsPanel` আগে `403`/`500`/network error হলে নীরবে `"No users found."` / `"No ticket orders found."` দেখাত; এখন স্পষ্ট error + Retry এবং `PATCH` ব্যর্থ হলে inline error দেখায়।
- **অবশিষ্ট**: বাইরের sandbox/staging/off-device ব্যাকআপ, MongoDB adapter cutover, SMS প্রোভাইডার ও আইনি/কপি সিদ্ধান্ত।

## ব্যাচ ৭৮ • Invoice PDF ক্যাশিং/টিম বিচ্ছিন্নতা, silent event-type truncation ও Admin stuck skeleton সংশোধন

- **সংশোধিত (`BOZ-15`)**: সব ৫টি invoice PDF রুটে `Cache-Control: private, no-store` ও `X-Content-Type-Options: nosniff` যোগ করা হয়েছে, `marketing/bookings/[id]/invoice`-এ টিম সদস্যদের জন্য `role: "creator"` + `userId: creatorId` সীমা এবং দুই `transactions` রুটে `private, no-store`।
- **সংশোধিত (`BOZ-52`)**: `organizer/festivals/mine`-এ silent `.slice(0, 1)` / `.slice(0, 3)` সরিয়ে deduplication ও স্পষ্ট `403 EVENT_TYPE_LIMIT_REACHED` চালু করা হয়েছে।
- **সংশোধিত**: `AdminVideoStoragePanel` (QuotaCard + overview/list error+Retry, React `set-state-in-effect` ও `exhaustive-deps` ফিক্স) এবং `AdminMarketingCatalogPanel` (লোড ব্যর্থ হলে খালি তালিকা দেখানোর বদলে Retry, currency/delete inline error)।
- **অবশিষ্ট**: কেবল বাহ্যিক sandbox/staging/off-device ব্যাকআপ, SMS প্রোভাইডার, MongoDB cutover এবং আইনি/কপি সিদ্ধান্তগুলো।

## ব্যাচ ৭৭ • কোটা TOCTOU রেস, ওয়ালেট ডেট ওভাররাইট, Razorpay capture যাচাই ও purge নিরাপত্তা

- **সংশোধিত (`BOZ-33`)**: `freeUpOnDelete: true` মোডে `getCreatorStorageQuota()` আগে unattached `VideoAsset` গণনা করত না এবং `creator/video-upload` লক ছাড়া কোটা যাচাই করত — সমসাময়িক একাধিক আপলোডে কোটা ছাড়ানোর সুযোগ ছিল। এখন `project-pending` রিজার্ভেশন + `FOR UPDATE` লক + ১৫ মিনিটের stale cleanup।
- **সংশোধিত (`BOZ-51`)**: `organizer/festivals/mine` এখন `$transaction`-এর ভেতরে `user` row `FOR UPDATE` লক করে publish কোটা পুনঃযাচাই করে।
- **সংশোধিত (`BOZ-32`)**: `organizer/streaming-plan/purchase` আগে `existingDebt` লেনদেনের বাইরে পড়ে ওভাররাইট করত এবং `confirmRazorpayCapture`/replay গার্ড ছাড়া কাজ করত; এখন সবই সুরক্ষিত।
- **সংশোধিত (`BOZ-39`)**: `runAccountPurgeSweep()` ডিলিটের আগে `isAdmin`, ওয়ালেট ডেট ও সক্রিয় উৎসব পুনঃযাচাই করে।
- **সংশোধিত**: `AdminInviteCreditsPanel` ও `AdminPlanComparisonPanel`-এ stuck skeleton দূর করে স্পষ্ট error + Retry।
- **অবশিষ্ট**: কেবল বাহ্যিক sandbox/staging/off-device ব্যাকআপ, SMS প্রোভাইডার নির্বাচন/ইন্টিগ্রেশন, MongoDB adapter cutover এবং আইনি/কপি সিদ্ধান্তগুলো।

## ব্যাচ ৭৬ • প্রাইসিং ড্রিফট, হার্ডকোডেড রিফান্ড/ডিলিশন নীতি ও stuck Admin skeleton সংশোধন

- **সংশোধিত (`BOZ-48`)**: সুপার অ্যাডমিন `MembershipPricing` (`role: "creator"`) বদলালেও বান্ডেলড submission upgrade checkout/cart/মোডাল পুরোনো `MEMBERSHIP_UPGRADE_PRICE` ব্যবহার করত; এখন সব ৬টি সার্ভার ও ক্লায়েন্ট ফাইল লাইভ `getMembershipPricing("creator")` / `useCreatorUpgradePrices()` পড়ে।
- **সংশোধিত (`BOZ-29`/`BOZ-39`/`BOZ-44`)**: `ticket-cancellation.ts`-এর `24h` window, `7d` protected window, `5%` processing fee ও `account-deletion.ts`-এর `7d` grace period এখন `PlatformSetting`-এ সুপার অ্যাডমিন-সম্পাদনাযোগ্য (ডিফল্ট অপরিবর্তিত)।
- **সংশোধিত**: `AdminPricingPanel`, `AdminProtectionFeePanel`, `AdminFeeSettingsPanel` ও `AdminPaymentProcessingPanel`-এ GET ব্যর্থ হলে `<SkeletonList />`-এ আটকে থাকার ত্রুটি দূর করে স্পষ্ট error + Retry যোগ করা হয়েছে।
- **সংশোধিত**: `admin/pricing/{membership,streaming-plan}` `DELETE` রিসেট হ্যান্ডলারে `pricing: delete` পারমিশন এবং ৮টি নতুন `ACTIVITY_ACTIONS` অডিট অ্যাকশন যোগ হয়েছে।
- **অবশিষ্ট**: বাইরের provider sandbox (Google OAuth, Bunny Storage/Stream, PayPal/Razorpay, Resend), SMS provider নির্বাচন/ইন্টিগ্রেশন, off-device portable ব্যাকআপ ও MongoDB staging/adapter cutover, Hostinger staging এবং যেসব কপি/লেআউট সিদ্ধান্ত কোড-নিয়ন্ত্রিত নয় (Accreditation কার্ডের ছবি, DCP কপি, legal terms তারিখ, legacy no-role admin)।

## ব্যাচ ৭৫ • Pro সাবস্ক্রিপশন অমিল সংশোধন ও তাজা ব্যাকআপ/MongoDB রিহার্সাল

- **সংশোধিত**: `src/lib/membership-pricing.ts`-এ hardcoded `Pro: 12, Premium: 24` সরিয়ে `PLAN_PRICING.pro.monthly` (`14.99`) ও `PLAN_PRICING.premium.monthly` (`39.99`) যুক্ত করা হয়েছে, ফলে submission checkout, cart, `SubmitToFestivalModal`, PayPal/Razorpay create-order ও `submissions/route.ts` এখন Upgrade প্যানেলের সাথেই মেলে।
- **সংশোধিত**: `src/lib/server/membership-actions.ts`-এর `getMembershipStatus()` সক্রিয় `MembershipSubscription` না থাকলে `user[membershipField(role)]`-এ fallback করে (`requireOrganizerProAccess` ও UI-র মধ্যে পূর্ববর্তী অমিল দূর)। `scripts/boz-integration.mjs` থেকে `mockProMembership` সরিয়ে আসল DB মান দিয়ে যাচাই করা হয়েছে।
- **সংশোধিত/নতুন টুল**: `scripts/boz-mongo.mjs`-এ PII-মুক্ত `inspect` কমান্ড যোগ হয়েছে।
- **অবশিষ্ট খোলা ঝুঁকি**: MongoDB live staging import ও অ্যাপ repository/Prisma adapter cutover এখনও হয়নি (অ্যাপ PostgreSQL-এ আছে); ব্যাকআপ দুটি এই একই Windows মেশিনে DPAPI-বদ্ধ (off-device portable পাসফ্রেজ কপি মালিককে তৈরি করতে হবে); বাইরের provider sandbox (Google OAuth, Bunny Storage/Stream, PayPal/Razorpay, Resend) ও SMS provider নির্বাচন বাকি; PGlite-এর transient `25P02` real PostgreSQL staging-এ যাচাই বাকি।

## ব্যাচ ৭৪ • Role Editing Read-Only, Ticket Settings Card ও Pre-Tx FX Check

- **সংশোধিত**: `OrgRoleManagementPanel.tsx`-এ `canManageRoles` যোগ করে টিম সদস্যদের জন্য `+ Create Role`, Edit, Delete ও `RoleMatrix` radio/save নিষ্ক্রিয় করা হয়েছে (`"Role editing: owner only"`)।
- **সংশোধিত**: `OrgMyTicketsPanel.tsx`-এ `!canEditEmailSettings` হলে `"Settings"` (auto email) কার্ড লুকিয়ে ৪-কলাম গ্রিড দেখানো হয়।
- **সংশোধিত**: `src/app/api/v1/submissions/route.ts`-এ DB transaction ও পেমেন্ট capture-এর আগেই `preFetchedUsdRate` যাচাই করে `503 RATE_UNAVAILABLE` দেওয়া হয় (`tx`-এর ভেতরের `?? 1` সরানো হয়েছে)।
- **অবশিষ্ট খোলা ঝুঁকি**: বাইরের provider sandbox, live OAuth/SMS/SMTP/Bunny, real PostgreSQL concurrency (PGlite-এর transient `25P02` staging-এ যাচাই বাকি), `getMembershipStatus` (`MembershipSubscription`) বনাম `requireOrganizerProAccess` (`user.organizerMembership`) একত্রীকরণ এবং মালিকের পরস্পরবিরোধী বাণিজ্যিক নীতিগুলো।

## ব্যাচ ৭৩ • Dead Owner-Only Sidebar Links ও Spurious 403 Fetch সংশোধন

- **সংশোধিত**: `navPermissionMap.ts`-এ `edit-profile` (`profile`), `accounts-setup` (`payout-settings`), `ticket-setup` (`ticket-emails/*`) ও `judges-staff-email` (`team-emails/*`) `ownerOnly` করা হয়েছে — টিম সদস্যরা আর ৪টি dead `403` পেজ সাইডবারে দেখেন না।
- **সংশোধিত**: `OrgEditProfilePanel.tsx` আগে ব্যর্থ `PUT`-কেও `"Saved"` ও স্থানীয় `setUser` দেখাত এবং `GET` ত্রুটি চেক করত না; এখন স্পষ্ট `403`/error + Retry ও save error দেখায়।
- **সংশোধিত**: `OrgDashboardPanel`, `OrgManageFestivalsPanel` (`verification`) ও `OrgMyTicketsPanel` (`ticket-email-settings`) এখন টিম সদস্যদের জন্য অপ্রয়োজনীয় background `403` fetch বন্ধ করে (`OrgMyTicketsPanel`-এ ব্যর্থ PATCH revert + error)।
- **ব্যাচ ৭৪-এর জন্য**: `OrgRoleManagementPanel`-এ non-owner সদস্যের জন্য `+ Create Role`/Edit/Delete/matrix Save নিষ্ক্রিয় করা, `OrgMyTicketsPanel`-এ `!canEditEmailSettings` হলে `email` ট্যাব লুকানো, এবং `submissions/route.ts:435`-এ transaction-এর আগে FX হার যাচাই।

## ব্যাচ ৭২ • Payout/Refund FX Fail-Closed ও Creative Read-Only UX

- **সংশোধিত (বড় অর্থনৈতিক ঝুঁকি)**: `src/lib/server/payouts.ts` (`usdRateMap` ও `toUsd`) এবং `src/app/api/v1/admin/refund-requests/[id]/route.ts` (`clawbackUsdRate`) থেকে `?? 1` fallback সরিয়ে fail-closed `503 RATE_UNAVAILABLE` করা হয়েছে (রিফান্ড গেটওয়ে কলের আগেই যাচাই)।
- **সংশোধিত**: `marketing/upgrade-quote/route.ts` creator টিম সদস্যের `role=organizer` অনুরোধ `403` দেয়। `OrgLaurelCreatorPanel`, `OrgCertificateCreatorPanel`, `PosterAdCreator` ও `OrgAdCreatorPanel`-এ `canManage` read-only ব্যানার ও disabled save/send/toggle চালু হয়েছে।
- **ব্যাচ ৭৩-এর জন্য চিহ্নিত (বাস্তব ৪টি dead owner-only সাইডবার লিংক ও ২টি background `403` fetch)**: `navPermissionMap.ts`-এ `edit-profile` (`profile`), `accounts-setup` (`payout-settings`), `ticket-setup` (`ticket-emails/*`) ও `judges-staff-email` (`team-emails/*`) owner-only করতে হবে; `OrgEditProfilePanel.tsx`-এ `!res.ok` চেক নেই (ব্যর্থ হলেও `"Saved"` দেখায়); `OrgDashboardPanel.tsx:111` ও `OrgManageFestivalsPanel.tsx:756` team সদস্যের জন্যও `verification` fetch করে।

## ব্যাচ ৭১ • Screening Access, Signed-Media Caching ও FX Fail-Closed

- **সংশোধিত**: `festivals/[slug]/screening-access/route.ts`-এ `status: "Confirmed"` ছাড়া refunded/cancelled টোকেন reopen হতো এবং `bookingRef` দাবিতে TOCTOU race ছিল — এখন উভয়ই ঠিক (`updateMany` + `status: "Confirmed"` + `private, no-store`)।
- **সংশোধিত**: `watch-playlist/[playlistId]`, `organizer/download-requests` ও `organizer/submissions`-এ `Cache-Control: private, no-store` যোগ হয়েছে।
- **সংশোধিত (বড় অর্থনৈতিক ঝুঁকি)**: `festival-donations.ts`, `donate/paypal/create-order`, `creator-earnings.ts`, `marketing-checkout.ts` ও `membership-actions.ts`-এ FX API ব্যর্থ হলে `?? 1` দিয়ে `1:1` অঙ্কে চার্জ/ক্রেডিট হওয়ার ঝুঁকি বন্ধ করে `503 RATE_UNAVAILABLE` করা হয়েছে। `DashboardPanel.tsx:1621`-এ missing `alt` ঠিক হয়েছে (ESLint ২০১ warning)।
- **পর্যবেক্ষণ**: `cart-suggestions` rollback টেস্টে একক-সংযোগ PGlite-এ দুবার transient `25P02` দেখা গিয়েছিল (`ALTER TABLE` ও rollback timing), পরে API-only `৮৯/৮৯` ও পূর্ণ `--screens` `১১৬/১১৬` পাস করেছে; staging PostgreSQL-এ যাচাই জরুরি।
- **ব্যাচ ৭২-এর জন্য চিহ্নিত**: `src/lib/server/payouts.ts:77` (`usdRateMap`) এবং `src/app/api/v1/admin/refund-requests/[id]/route.ts:110` (`clawbackUsdRate`)-এ এখনও `?? 1` fallback আছে; `marketing/upgrade-quote/route.ts`-এ creator team সদস্যের জন্য `role=organizer` গার্ড ও creative প্যানেলগুলোর `canManage`/error UX বাকি।

## ব্যাচ ৭০ • ওয়ালেট নিরাপত্তা, মুদ্রা গার্ড ও টিম ভিউয়ার UI

- **নিরাপত্তা সংশোধন**: `organizer/submissions/[id]/award-prize/route.ts` আগে `requireOrganizerAccess("submissions", "manage")` ব্যবহার করায় টিম সদস্য owner-এর `organizerWalletDebt` খরচ করতে পারতেন (`award-prize/*/create-order` owner-only থাকা সত্ত্বেও)। এখন `award-prize` POST owner-only (`requireOrganizer()`)।
- **মুদ্রা সংশোধন**: `src/lib/server/creator-earnings.ts`-এর PayPal যাচাই শাখায় `currency === "USD"` শর্ত না থাকায় non-USD পুরস্কারের ক্ষেত্রে USD ওয়ালেট ক্রেডিট বাদ পড়ার ঝুঁকি ছিল; এখন শর্তটি যোগ করা হয়েছে।
- **UI/অনুমতি সংশোধন**: `navPermissionMap.ts`-এ `wishlist` `ownerOnly` করা হয়েছে, `OrgWishlistPanel` ও `OrgManageVotingPanel`-এ `403`/error + Retry ও read-only state (`canManage`) যোগ করা হয়েছে, `FestivalHeader`-এর read-only `Publish`/`Add Category`/`Add Venue` এবং `OrgFestivalHistoryPanel`-এর non-owner backup download প্রতিশ্রুতি সংশোধিত হয়েছে, আর দুই ড্যাশবোর্ডে `sticky-note` ও organizer `profile` fetch কেবল owner-এর জন্য সীমিত। `judge/submissions/route.ts`-এ `Cache-Control: private, no-store` যোগ হয়েছে।
- **ব্যাচ ৭১-এর জন্য চিহ্নিত নতুন ত্রুটিসমূহ**:
  1. `festivals/[slug]/screening-access/route.ts`: `accessToken` reopen পথ `status: "Confirmed"` যাচাই করে না এবং প্রথম `bookingRef` ব্যবহারে compare-and-set `updateMany` নেই (TOCTOU race)।
  2. `festivals/[slug]/watch-playlist/[playlistId]/route.ts`, `organizer/download-requests/route.ts` ও `organizer/submissions/route.ts`-এ `Cache-Control: private, no-store` অনুপস্থিত।
  3. `src/lib/server/festival-donations.ts`-এ exchange-rate না পেলে `?? 1` fallback দিয়ে `1:1` অঙ্কে পেমেন্ট চার্জের ঝুঁকি (`creator-earnings.ts` লাইন ১৪৩-এও একই নোট)।
  4. `getMembershipStatus` `MembershipSubscription` পড়ে আর `requireOrganizerProAccess` `user.organizerMembership` পড়ে — দুটির উৎস মেলানো প্রয়োজন।
  5. `creator-dashboard/components/DashboardPanel.tsx:1621`-এ `alt` attribute অনুপস্থিত।

## ব্যাচ ৬৯ • Creative Tools, Voting, Next 16 Route Exports ও UI পলিশ

- `laurels`, `laurels/config`, `ads/config`, `certificates/config`, `certificates/rules` এবং `voting` রুটগুলোতে `requireOrganizerProOrAbove()` ব্যবহার করায় টিম সদস্যরা owner-এর Pro/Premium প্ল্যান থাকলেও কাজ করতে পারতেন না এবং `laurels` GET-এ `creatorEmail` সবার কাছে যেত। এখন `requireOrganizerProAccess(area, level)` দিয়ে owner প্ল্যান + রোল যাচাই, `Cache-Control: private, no-store` ও non-owner-দের জন্য `creatorEmail` বাদ দেওয়া হয়েছে।
- `next build --webpack`-এ Next.js 16-এর ৪টি অবৈধ route export ধরা পড়ে (`describeEntity` → `src/lib/server/refund-entity.ts`, `getOnlineFestival` → `src/lib/server/online-festival.ts`, `announcementStatus` ও `CERTIFIABLE_STATUSES` থেকে `export` সরানো হয়েছে)।
- ব্যাচ ৬৮ স্ক্রিনশটে পাওয়া `View Plans` কার্ড, `Edit Festival` লেবেল ও `Tickets & Finance` ট্যাব লেবেল সংশোধিত এবং `.hub-content`-এ `pb-28` যোগ করা হয়েছে।
- রিফ্রেশড `history-viewer-1440.png`-এ চিহ্নিত ছোট বাকি UI কাজ (ব্যাচ ৭০): read-only ভিউয়ারের `QUICK ACTIONS`-এ `Publish`, `+ Add Category`, `Add Venue` এখনও দেখা যায় (`manage-festivals` দেখার অধিকার থাকায়); `Festival History` উপশিরোনামে non-owner-দের জন্যও `"download the full backup..."` লেখা থাকে; আর unscrolled ১৪৪০×৯৬০-এ ভাসমান `Festival Chat` পিল নিচের ডান কোণায় থাকে (নিচে স্ক্রল করলে `pb-28` দিয়ে জায়গা ফাঁকা হয়)।

## ব্যাচ ৬৮ • Festival History, Overview ও Mine

- আগে `festivals/archives`, `overview` ও `mine` GET শুধু মালিকের জন্য ছিল এবং `archives` সব কলাম (`backupFilename`, `organizerId`, `festivalId`, রাজস্ব, `backupSizeBytes`) ফেরত দিত। এখন `requireOrganizerAccess` + `isOwner` দিয়ে অনুমতি অনুযায়ী প্রজেকশন দেওয়া হয়, `backupFilename` বাদ পড়েছে, `backupSizeBytes` ও ZIP ডাউনলোড মালিকের জন্য সীমিত, এবং `OrgDashboardPanel` মোবাইলে hardcoded `$`-এর বদলে `festSym` ব্যবহার করে।
- `OrgFestivalHistoryPanel` ও `OrgMyFestivalsPanel` আগে ব্যর্থ/৪০৩ উত্তরকে খালি অবস্থা হিসেবে দেখাত; এখন স্পষ্ট ত্রুটি ও Retry দেখায়। `OrgManageFestivalsPanel` non-owner সদস্যদের জন্য Read-only বার্তা দেখায় এবং Save নিষ্ক্রিয় করে (`PUT /mine` owner-only)।
- স্ক্রিনশট পর্যবেক্ষণে পাওয়া ছোট বাকি UI কাজ: ১৪৪০×৯৬০-এ unscrolled অবস্থায় নিচের ডানে ভাসমান `Festival Chat · AI Agent` লঞ্চার প্রথম কার্ডের ডান কোণা ঢাকে; team viewer-এর সাইডবারে owner-only `View Plans` কার্ড এবং `FestivalHeader`-এর দ্রুত বোতাম/`Tickets & Finance` ট্যাব লেবেল এখনও দেখা যায় (ক্লিক করলে সার্ভার/প্যানেল বাধা দেয়)।

## ব্যাচ ৬৭ • ফলাফল প্রকাশ ও অনুমতি

আগে PATCH ব্যর্থ হলেও প্যানেল স্থানীয়ভাবে Published এবং Draft অদলবদল করত। এখন সার্ভারের নিশ্চিত অবস্থাই দেখায়। শুধু দেখার অনুমতিতে সম্পাদনা বা প্রকাশ করা যায় না। screening ও results-এর সেটিং একসঙ্গে পাঠালে প্রত্যেকটির জন্য manage লাগবে। টিম সদস্যের নিজস্ব প্ল্যান দিয়ে অন্যের উৎসবে প্রকাশ করা যায় না।

## ব্যাচ ৬৬ • মিডিয়া ও টিম প্রাইভেসি

প্ল্যান দেখার সময় টিম সদস্যের কাছে ব্যক্তিগত বিলিং তথ্য যায় না। দুই download route একই মালিকানা পরীক্ষা ব্যবহার করে। স্ক্রিনিংয়ের একই ভিডিও বারবার পাঠিয়ে ক্রম নষ্ট করা বন্ধ হয়েছে। মুছে ফেলার আগে মালিক ও উদ্দেশ্য পরীক্ষা হয়। পুরো playlist সরানোর সময় কোনো একটি ফাইল ব্যর্থ হলে ইতিমধ্যে সরানো ফাইলগুলোর অবস্থা পরীক্ষা করে পুনরায় চেষ্টা করতে হবে।

## ব্যাচ ৬৫ • BOZ-47

টিম নির্বাচন করা থাকলেও কয়েকটি পুরোনো রুট সেশন থেকে ব্যক্তিগত organizer ID নিত। একই ব্যক্তির নিজের ও অন্যের অ্যাকাউন্টে কাজ করার অধিকার থাকলে ভুল উৎসবে কাজ হওয়ার ঝুঁকি ছিল। ২২টি রুটে নির্বাচিত উৎসবের মালিকের ID ব্যবহৃত হচ্ছে। সাবমিশন, রিভিউ, ticketing ও finance-এ পড়া এবং সম্পাদনা আলাদাভাবে যাচাই হয়। Billing ব্যক্তিগত অ্যাকাউন্টেই সীমিত। নিজস্ব ID ব্যবহার করা পুরোনো owner-only রুটগুলো এখন টিম নির্বাচন থাকলে ৪০৩ দেয়। বাকি প্রত্যেক delegated module-এর নিজস্ব অধিকার মেলানো এখনও চলছে।

## ব্যাচ ৬০–৬৪

সংশোধিত • Google সেটিং অনুপস্থিত হলে সহায়ক বার্তা, অপ্রকাশ্য উৎসবের wishlist থেকে তথ্য ফাঁস, প্রকাশ্য ফোল্ডারে নতুন প্রজেক্ট ছবি সংরক্ষণ। ছবি সংযুক্ত থাকলে মুছতে পারে না। পুরোনো ফাইল স্থানান্তর, অসমাপ্ত image-removing রেকর্ড ও সমসাময়িক quota পরীক্ষা এখনও বাকি।

[মূল ৫৩টি অনুরোধ](boxofficezone-remaining-requirements.md) এবং [বোর্ডের প্রতিবেদন](boxofficezone-status.md#নকশা-ও-কার্যকারিতা) আলাদা। নিচে কোডে দেখা সমস্যা, পুনরুৎপাদন ও পরীক্ষার পরিধি নথিভুক্ত। চালানোর নির্দেশ [পরীক্ষা প্রতিবেদনে](boxofficezone-testing-report.md)।

| ক্ষেত্র | আগের আচরণ ও পরীক্ষা | পরিবর্তন ও প্রমাণ | অবস্থা |
|---|---|---|---|
| PostgreSQL | প্রথম ১৯৯ SQL চালিয়ে datamodel-এর সঙ্গে ৮১ অমিল | নতুন SQL এবং scripts/boz-migrations.mjs দিয়ে ২০২ migration, পুরোনো সারি অক্ষত, [১৪টি রক্ষিত পার্থক্য](boxofficezone-database-migration-report.md) | VERIFIED স্থানীয় |
| Dashboard | ১২৬ lint error, কয়েকটি panel-এ আগের request নতুন filter-এর ওপর লিখতে পারত | src/hooks/usePanelRequest.ts, typed callback ও URL থেকে section। পূর্ণ lint-এ আর ত্রুটি নেই। panel-ভিত্তিক দ্রুত filter পরিবর্তনের পূর্ণ পরীক্ষা বাকি | PARTIAL |
| BOZ-38, 47 | আরেক workspace-এর জমা দেওয়া project-এর অবস্থা duplicate preflight-এ প্রকাশ পেত | src/app/api/v1/submissions/check-duplicates/route.ts-এ creator ও manage scope। guest, owner ও অন্য account দিয়ে যাচাই | VERIFIED স্থানীয় |
| BOZ-17 | টিকিটের provider order ও নির্বাচিত cart মেলানোর স্থায়ী প্রমাণ ছিল না | src/lib/server/ticket-checkout.ts, ticket_checkout। দুই fixture-এ পরিবর্তিত ক্রেতা প্রত্যাখ্যান ও replay-তে আগের reference | VERIFIED স্থানীয় |
| BOZ-23, 31 | শেষ আসনে একাধিক অনুরোধ ও একই ধরন দুই লাইনে দিলে মজুতের ঝুঁকি | tickets/purchase-এ lock, পুনর্গণনা, একবার claim। একই সময় ২০১ ও ৪০৯, ডুপ্লিকেট লাইন ৪০০ | VERIFIED স্থানীয় |
| O18 | পুনরায় ভোটে আগের পছন্দ বদলানো যেত | festivals/[slug]/vote/[ticketId]-এ প্রথম নির্বাচন স্থায়ী, দ্বিতীয়বার ৪০৯। সম্পূর্ণ ফেরতে ৪০৩ | VERIFIED স্থানীয় |
| F12 | কেবল ব্রাউজারে timer, OTP যাচাইয়ের প্রমাণ ক্রয়ে লাগত না। ভুল slug-এ অন্য উৎসব দেখা যেত | TicketHold, checkout-otp/verify, checkout/page ও CheckoutClient। মেয়াদ, পরিচয়, নতুন বুকিং ও release পাস। slug fallback কোডে পর্যালোচিত | PARTIAL |
| BOZ-15 / 17 | fixed coupon শতাংশে বদলাত, রসিদে ভগ্নাংশ হারাত ও PDF-এ platform fee দেখা যেত না | ticket-summary, StepPayment ও StepReceipt-এ উৎসের দাম, সংরক্ষিত মুদ্রা, মোট ও rate। ৩টি নতুন unit পাস। সব PDF-এর হিসাবের ভিজুয়াল মিল বাকি | PARTIAL |
| A05 | একই সময়ে দুটি addition সর্বোচ্চ সীমা পেরোতে পারত। end date আগে হলেও PATCH হতো | home_slot_capacity lock, transaction ও audit। পূর্ণ তালিকা ৪০৯, আংশিক বিপরীত window ৪০০, সঠিক সময়েই public card পাস | VERIFIED স্থানীয় |

## ব্যাচ ৪২–৪৩ • কোডে ধরা সমস্যা

- কাউন্টারে নতুন এন্ট্রি বা সংখ্যা বাড়ালে অনলাইন সংরক্ষণ উপেক্ষা করা সম্ভব ছিল। attendee edit ও delete-এ checkout থেকে আসা রেকর্ড আলাদা ছিল না। একই ticket type lock ও পরিমাণ যাচাই ব্যবহার করা হয়েছে। আগের archive ও restore সুবিধা আছে।
- নতুন manual order-এ অনলাইন ফি ও USD default প্রযোজ্য হচ্ছিল। বর্তমান festival currency, source এবং শূন্য platform fee রাখা হয়েছে। কোনো পুরোনো আর্থিক রেকর্ড পুনর্লিখন হয়নি।
- পূর্বের payout selection উৎস আলাদা করত। পরবর্তী link ধাপে ID তালিকার উৎস ও মালিক নতুন করে মেলাত না। এখন পুরো তালিকা মেলাতে না পারলে কোনো একটি লাইনও link হয় না।
- টিকিট ও সাবমিশন override আগে audit লেখার বাইরে সংরক্ষিত হতো। আলাদা ক্ষেত্র, পুরোনো ও নতুন মান এখন একই database transaction-এ লেখা হয়। দশমিকের precision storage-এর সঙ্গে মেলে।

ব্যাচ ৪৪-এ সংশ্লিষ্ট নিয়ন্ত্রণের প্রমাণ [স্থানীয় পরীক্ষার ফল](boxofficezone-testing-report.md)-এ আছে। বক্স অফিসে ৩টি manual বিক্রয়, ২টি অনলাইন paid checkout, ১টি আগের বিনামূল্যের checkout এবং পুরোনো refunded টিকিট নিয়ে পরীক্ষা। কমিশন ও পেআউটের হারগুলো কাঙ্ক্ষিত ব্যবসায়িক মূল্য হিসেবে নির্ধারণ করা হয়নি।

## খোলা ঝুঁকি

- বাস্তব provider capture সম্পন্ন হওয়ার পর স্থানীয় লেনদেন ব্যর্থ বা মেয়াদ শেষ হলে অর্থ ও আসন মিলিয়ে দেখা প্রয়োজন। একই আসনে ভিন্ন order ID-র সমসাময়িক বাহ্যিক capture, পুরোনো অর্ডার ও আংশিক refund staging-এ reconciliation ছাড়া release করা যাবে না।
- পুরোনো প্রোফাইলের বহিরাগত মিডিয়া লিংক প্রত্যাহার, ইমেইল সরবরাহ, অতিথির বাতিল লিংক, OTP প্রচেষ্টা সীমা এবং scheduled job-এর পুনরুদ্ধার আলাদা যাচাই দরকার। স্থানীয় fixture দিয়ে তৃতীয় পক্ষের সাফল্য দাবি করা হয়নি।
- দল, প্ল্যান, judge ও admin-এর যাচাইকৃত route-এর বাইরে প্রতিটি resource এবং object-level permission-এর পূর্ণ পরীক্ষা বাকি। মূল নথির user report-কে স্বয়ংক্রিয়ভাবে পুনরুৎপাদিত ত্রুটি ধরা হয়নি।

ব্যাচ ৪৬-এ তিনটি ভিন্ন preview parser এক করা হয়েছে। Vimeo-র গোপন অংশ হারানো, অননুমোদিত ইনপুট সরাসরি খোলা এবং সাইন ব্যর্থ হলে অসীম অপেক্ষার পথ সংশোধন হয়েছে। বাস্তব provider অনুমতি এখনও নির্ভরতা।

ব্যাচ ৪৭-এ একই নামের প্রাপক, একাধিক উৎসবের ফলাফল মিশে যাওয়া, opt-out সত্ত্বেও sent গণনা, raw নাম থেকে ভুল markup, refund-এর খালি তারিখ ও ব্যর্থ সেভে সফল বার্তা সংশোধন। টেমপ্লেটের rich HTML-এর পূর্ণ server-side sanitization এবং ডেলিভারি-পরবর্তী retry যাচাই এখনও বাকি।

ব্যাচ ৪৯-এ ছয় মুদ্রার সীমা ও স্থির ২৫% সাশ্রয়ের পরিবর্তে প্রকৃত plan pricing থেকে হিসাব যুক্ত হয়েছে। অনুপস্থিত ও মেয়াদোত্তীর্ণ হারে USD। ব্যাচ ৫০-এ project password-এর plain storage, browser draft, creator/admin save response ও গোপন screener মুছে যাওয়ার পথ সংশোধন হয়েছে। আগের plaintext রেকর্ড সফল যাচাই না হওয়া পর্যন্ত থাকবে। স্থানীয় image upload-এর ownership, সুরক্ষিত delivery এবং external media expiry এখনও খোলা ঝুঁকি।

## ব্যাচ ৫১–৫৫

- ৩৬০ পিক্সেলে ক্রেডিটের লেখা সরু হয়ে যেত। বোতাম আলাদা সারিতে। উৎসবের বদলে নমুনা নাম এবং একই নামের টিম সদস্যের ভুল প্রিভিউ সংশোধন হয়েছে।
- সরাসরি জমার শেষ ধাপে ইমেইল যাচাই বাদ পড়ত। একবার ব্যবহারযোগ্য প্রমাণ এবং সীমিত সংখ্যক যাচাই যোগ করা হয়েছে।
- শুধু স্থানীয় ছবির ঠিকানা দিয়ে ফাইল সরানো যেত। নতুন ছবিতে workspace বা গেস্ট প্রমাণ দরকার। পুরোনো ফাইল যাচাই না করে সরানো হয় না।
- প্রজেক্টের ভিডিও সংরক্ষণে মালিকানা ও মাপ পরীক্ষা এবং পুনরাবৃত্ত delete-এ দ্বিগুণ কোটা ফেরত রোধ যোগ হয়েছে। অন্য অ্যাকাউন্টের ভিডিও সরানোর ঝুঁকি থাকায় Admin-এর ক্ষেত্রেও প্রজেক্টের মালিক যাচাই হয়।

## ব্যাচ ৫৬–৫৭

কার্ডে দুইটি পরস্পরবিরোধী বোতাম, featured API-তে স্থগিত উৎসব, শেষ হয়ে যাওয়া সাবমিশনের সুপারিশ এবং admin log ব্যর্থ হলেও কার্টের সেটিং বদলে যাওয়া সংশোধন করা হয়েছে। প্রথম পূর্ণ Chrome রানে ফিডব্যাক ডায়ালগ ইনবক্স আটকে দিয়েছিল। অফার ডায়ালগও খোলা থাকলে পরীক্ষায় তার নিজস্ব Close বোতাম ব্যবহার করা হয়।

## ব্যাচ ৫৮

অতিথি checkout-এ যাচাইয়ের সীমা ছিল না। কোড ও মেইল ব্যর্থতার লগের ঝুঁকি কমাতে দুই প্রবাহের জন্য একই যাচাই মডিউল। মেইল ব্যর্থ হলে একই রেকর্ডের পাঠানোর সীমা সরিয়ে পুনরায় চাওয়ার সুযোগ রাখা হয়েছে।

## ব্যাচ ৫৯ • স্থানীয় UI ডেটাবেস

পুরোনো UI ডেটাবেসে home_slot_capacity, ticket_hold ও showInFooter অনুপস্থিত থাকায় GET /api/v1/festivals, /api/v1/home/projects, /api/v1/home/spotlight, /api/v1/public/social-links ৫০০ দিত। সাতটি স্থানীয় মাইগ্রেশনের পর চারটিই ২০০। চলমান listener-এ প্রয়োজনীয় schema অনুপস্থিত থাকলে এখন সূচনাতেই নির্দেশনা পাওয়া যায়।
