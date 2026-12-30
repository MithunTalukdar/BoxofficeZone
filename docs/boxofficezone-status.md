# BoxOfficeZone • ২৫ ডিসেম্বর ২০২৬

শাখা `work/boz-master`। এই কপিতে আগের Git ইতিহাস ছিল না।

## অগ্রগতি • ব্যাচ ১২৬ (`/goal`: ৫টি ক্রিয়েটিভ টুলসের ফিউচারিস্টিক স্টুডিও আপগ্রেড + ৭টি নতুন লরেল + ৮টি সার্টিফিকেট টেমপ্লেট + ৮টি পোস্টার প্রিসেট) • ৩০ ডিসেম্বর ২০২৬

- **`public/laurel-designs/8.svg`–`14.svg`** ও **`src/lib/creative/design-library.ts`**: ৭টি নতুন ভেক্টর লরেল (`Regal Olive`, `Grand Starlight`, `Royal Double`, `Art Deco`, `Minimal Arc`, `35mm Cinema`, `Crown Crest`), ৯টি মেটালিক ফিনিশ, ৬টি এমবসড সিল, ৮টি অফিশিয়াল সার্টিফিকেট টেমপ্লেট, ৯টি অ্যাওয়ার্ড প্রিসেট ও ৮টি পোস্টার/অ্যাড প্রিসেট।
- **৫টি টুলস আপগ্রেড**: `OrgLaurelCreatorPanel.tsx` (+ `laurels/config/route.ts` additive persistence + XML escape fix), `OrgCertificateCreatorPanel.tsx`, `PosterAdCreator.tsx` (+ `CanvasEditor.tsx` `applyFrame` `originX/originY` বর্ডার ফিক্স), `OrgPublishResultsPanel.tsx`, এবং `LogoButtonsGallery.tsx` (`boz-access.test.ts:772` অক্ষত)।
- **যাচাই**: ESLint (`8` ফাইল) **`0/0`**, `tsc --noEmit` **`exit 0`**, `boz-access.test.ts` **`37/37`**, লাইভ Chrome (সব ৫টি টুল, Dark/Light `1440px` ও `360px` মোবাইল): **`overflow: -10`, `errors: []`, `results360Overflow: -10`**।

## অগ্রগতি • ব্যাচ ১২৫ (Workshops হাব — `.mf-wizard` UI + স্মার্ট ভিডিও/মিটিং লিংক ও Edit ফ্লো) • ৩০ ডিসেম্বর ২০২৬

- **`src/components/workshops/WorkshopProviderPanel.tsx` ও `WorkshopDetailClient.tsx`** (Organizer ও Creator উভয় হাবেই কার্যকর; কোনো API বা Prisma স্কিমা পরিবর্তন ছাড়াই):
  - Manage Festivals ও Manage Tickets-এর একই `.mf-wizard` শেল, স্ট্যাটাস ব্যাজ, `Provider readiness · X%` প্রগ্রেস বার, বাম ৪-অংশ `.mf-steps` নেভিগেশন (`My Workshops`, `Create / Edit Workshop`, `Participants & Certs`, `Provider Profile`), মোবাইল `<select>`, `PanelLoadingState` ও Dark/Light থিম চালু।
  - **স্মার্ট ভিডিও ও মিটিং URL পিকার (`MediaLinkField`)**: `promoMediaUrl` (*Public* প্রোমো/ট্রেইলার ভিডিও) ও `meetingLink` (*Attendees only* — পাবলিকে কখনো দেখায় না) — উভয়েই `@/lib/festival-setup`-এর `resolveStream`, অটো-প্রোভাইডার ডিটেকশন (`YouTube`, `Vimeo`, `Zoom`, `Google Meet`, `External link`), লাইভ ভ্যালিডেশন ব্যাজ, `Test video preview` iframe ও `/help/project-media` গাইড লিংক। সাথে ঐচ্ছিক `coverImage` প্রিভিউ ও বিদ্যমান ওয়ার্কশপ **Edit** ফ্লো (`GET/PATCH /api/v1/workshops/[slug]/manage`) যুক্ত।
  - **পাবলিক `/workshops/[slug]` পেজ**: বৈধ `promoMediaUrl` থাকলে নিরাপদ `Preview Video` এম্বেড বা `Watch Video ↗` দেখায় (প্রাইভেট `meetingLink` সম্পূর্ণ সুরক্ষিত)।
- **যাচাই**: ESLint **`0 errors`** (`2` `no-img-element` warning), Chrome `verify-workshops.cjs` (`1440` Dark/Light, `Create Workshop` ভিডিও-URL টেস্ট DB রাইট ছাড়াই, `1920`, `768`, `360`): **`overflow: -10`, `errors: []`, ৪/৪ স্টেপার `btnOverflow: false, textOverflow: false`, `promoValid: true`, `meetingValid: true`, `invalidCheck: true`**।

## অগ্রগতি • ব্যাচ ১২৪ (Manage Tickets — Manage Festivals-এর মতো উইজার্ড UI ও কার্যকরী ফিক্স) • ৩০ ডিসেম্বর ২০২৬

- **`src/app/organizer-dashboard/components/OrgCreateTicketPanel.tsx` ও `festival-wizard.css`** (কোনো API বা Prisma স্কিমা পরিবর্তন ছাড়াই):
  - Manage Festivals-এর একই `.mf-wizard` শেল, টপ স্ট্যাটাস ব্যাজ (`Public`/`Private`/`Draft`), `Ticket configuration · X%` প্রগ্রেস বার, বামপাশের ৪-ধাপ `.mf-steps` স্টেপার (`Festival details`, `Ticket details`, `Custom form`, `Publish` — চেকমার্ক, অ্যাম্বার ওয়ার্নিং নম্বর, `Optional` সাব-লেবেল), মোবাইল `<select>` ড্রপডাউন, ও `.mf-actions` ফুটার চালু।
  - **কার্যকরী ও বাগ ফিক্স**: Standard প্ল্যানে `addTicket()` এখন `free` তৈরি করে (`canSellPaid` যাচাই); `buildSnapshot` থেকে `tab` আলাদা থাকায় ভুয়া `Unsaved changes` নেই; `salesEnd <= salesStart` / খালি নাম / খালি কাস্টম প্রশ্নসহ লাইভ যাচাই ও Step 4-এ ক্লিকেবল `.mf-list` লিংক (Save ব্যর্থ হলে অটো-জাম্প); Step 4-এ ভুয়া লোকাল visibility কার্ড বদলে আসল synced `festival.visibility` + `Manage in Manage Festivals ↗` এবং `/api/v1/organizer/discount-codes` থেকে আসল active ticket discount সংখ্যা; নেস্টেড `<button>` ফিক্স, ভেন্যু ড্রপডাউন `z-30`, ও মোবাইল `.mf-url-bar` / `.mf-grid` রেসপন্সিভ ফিক্স।
- **যাচাই**: ESLint **`0 errors / 0 warnings`**, Chrome `verify-mt.cjs` (`1440` Dark `Step 1–4`, `1440` Light, `1920`, `768`, `360`): **`overflow: -10`, `errors: []`, ৪/৪ স্টেপার `btnOverflow: false, textOverflow: false`, Manage Festivals রিগ্রেশন `mfOverflow: -10, mfClips: false`**। ইন্টারঅ্যাকশন টেস্ট `test-mt-interactions.cjs`: সব পাস (`errors: []`)।

## অগ্রগতি • ব্যাচ ১২৩ (Manage Festivals পূর্ণ অডিট ও উইজার্ড সংশোধন — Objectives 1 & 2) • ২৯ ডিসেম্বর ২০২৬

- **Objective 1 উত্তর**: **`NO`** (BOZ ট্র্যাকার অপরিবর্তিত: `VERIFIED 6`, `PARTIAL 33`, `BLOCKED 14`, `NOT STARTED 0`; রিলিজ `BLOCKED`)। বিস্তারিত: [manage-festival-audit.md](manage-festival-audit.md) ও [manage-festival-report.md](manage-festival-report.md)।
- **মূল কারণ ও কোড ফিক্স** (`OrgManageFestivalsPanel.tsx`, `useFestivalDraft.ts`, `FestivalStreamFields.tsx`, `festival-wizard.css`, `.env.example`, `docs/manage-festival-external-setup.md`):
  - `Online Event` নিষ্ক্রিয় থাকার কারণ ছিল প্রকাশিত ইভেন্টের (`editionPublished: true`) সুরক্ষা লক — আগে কার্ডের ভেতরে কোনো `LOCKED` ব্যাজ ছিল না। সব ১০টি Event Type সচল।
  - `useFestivalDraft.ts`: `fieldsSnapshot` থেকে `step` আলাদা করায় শুধু স্টেপ ঘোরালে ভুয়া `"Unsaved changes"` / অটোসেভ হয় না।
  - `FestivalStreamFields.tsx`: লাইভ URL যাচাই পিল, প্লেসহোল্ডার ও `/help/project-media` YouTube/Vimeo এম্বেড গাইড লিংক।
  - `OrgManageFestivalsPanel.tsx` ও `festival-wizard.css`: Event Type কাউন্ট পিল (`1 selected`), `switchMode` Step 2-এ রাখা, `LOCKED` পিল, ৬-অপশন `mf-provider-grid` (`Bunny Stream`, `YouTube`, `Vimeo`, `Zoom`, `Google Meet`, `External link`), Step 8 `publishDone` চেকমার্ক শর্তসাপেক্ষ করা, অ্যাম্বার স্টেপ ব্যাজ (`3`, `4`, `7`), পরিচ্ছন্ন Step 3/4 সামারি, ও `.mf-step-text` / `.mf-step-opt` (`Optional` নিচে, জিরো ক্লিপিং)।
  - **ডাটাবেস পরিবর্তন**: নেই।
- **যাচাই**: Scoped ESLint **`0 errors`** (`15` পুরোনো warning), `test-festival-setup.ts` **`FESTIVAL_SETUP_MATRIX_OK`** ও unit **`42/42`** (আগের Batch 123 রানে), এবং চূড়ান্ত CSS ফিক্সের পর লাইভ Chrome (`1440` Dark `Step 1/2/3/8`, `1440` Light, `1920`, `768`, `360`): **`overflow: -10`, `errors: []`, ৮টি স্টেপারেই `btnOverflow: false, textOverflow: false`**। (পূর্ণ `tsc`/build/IT সর্বশেষ ব্যাচ ১১৮-তে পাস — ব্যাচ ১২৩-এ পুনরায় চালানো হয়নি।)

## অগ্রগতি • ব্যাচ ১১৮ (`/festivals` পেজ ও কালেক্টিবল কার্ড মডার্ন রিডিজাইন + ব্যাচ ১০৯–১১৮ পূর্ণ CI যাচাই) • ২৯ ডিসেম্বর ২০২৬

- **`src/app/festivals/components/{FestivalCard,FestivalsPageClient,FilterBar,AdvancedFilterSidebar,PromoCard}.tsx` ও `src/app/discovery.css`** (সব API, DB ফিল্টার, `useBuyTicketGuard`/`useSubmitProjectGuard`, Point 22 `Academy Awards Qualify`, ডিফল্ট `USD` কারেন্সি auto-sync, ডুয়াল ৩৫ মিমি ফিল্মস্ট্রিপ ও Footer লিংক অক্ষত):
  - **`FestivalCard`**: তির্যক `SPONSORED` রিবনের ওভারল্যাপ সরিয়ে টপ-লেফটে পরিষ্কার গোল্ড ফয়েল পিল (`MembershipBadge`, `NEW` ও টপ-রাইট `Verified`-এর পাশে), **`Cormorant Garamond`** `fest-card-title` (`min-h-[2.6rem]`), **স্ট্যাকড ফ্রস্টেড টাইমলাইন বক্স** (সম্পূর্ণ `EVENT DATE` ও `LAST DEADLINE` + ইনলাইন অ্যাম্বার `● X days left` পিল — কোনো `"20..."` ট্রাংকেশন নেই), এবং কম্প্যাক্ট সিঙ্গেল-রো `cinema-pass-perf` CTA বার (`Submit Now`, `Buy Tickets`/`View Festival`, Heart — `1440px` ও `360px` উভয়েই এক লাইনে)।
  - **Hero, FilterBar, Sidebar ও PromoCard**: `Explore Festival Zones` হিরো ব্যানার (আন্ডারলাইন বিম, `No Sign-Up Required` লাইভ পিল, গ্লোয়িং সার্চ, অব্যবহৃত `PanelSkeleton` warning অপসারণ), ফ্রস্টেড `FilterBar` ডক, গ্রেডিয়েন্ট স্লাইডার ও গ্লোয়িং থাম্বসহ `AdvancedFilterSidebar` (`w-[88px] shrink-0` অক্ষত), এবং `cinema-card-holo` `PromoCard`।
- **ভিজ্যুয়াল ও পূর্ণ CI যাচাই (Hotfix 108.1 + ব্যাচ ১০৯–১১৮ একত্রে)**: Chrome (`Dark 1440`, `Light 1440`, `Dark 360`, কার্ড ক্লোজ-আপ): `cardCount: 17`, `firstRowHeights: [454, 454, 454]` (`499` থেকে কম), `badActions: 0`, `badActions360: 0`, `desktopOverflow: -10`, `mobileOverflow: -10`, `emptyImgs: 0`, `errors: []`। Scoped ESLint **`0/0`**, unit **`63/63`** (`2.83s`), `tsc` **`exit 0`** (`23s`), build **`368/368`** (`var/boz-build118.log`), IT **`120/120`** (`var/boz-118-it.log`, `SCREEN 360/768/1440 overflow 0`), পূর্ণ ESLint **`0 errors / 192 warnings`** (`193` থেকে কম, `var/boz-lint118.log`)। `dev:ui` সচল (`task-6133`, PID `4416`/`23208`, `/` ও `/festivals` `200`)। BOZ ম্যাট্রিক্স অপরিবর্তিত (`VERIFIED 6, PARTIAL 33, BLOCKED 14`; রিলিজ `BLOCKED`)।

## অগ্রগতি • ব্যাচ ১১৭ (মডার্ন এক্সিকিউটিভ মাল্টি-কলাম গ্লাস `Footer` রিডিজাইন) • ২৯ ডিসেম্বর ২০২৬

- **`src/components/Footer.tsx` ও `src/app/identity.css`** (ফুটার-উপরি সরু ৩৫ মিমি ফিল্মস্ট্রিপ `gapToFooter: 0`, `dashboard` ভ্যারিয়েন্ট, এবং ব্যাচ ৯৮/৯৯/১০২/১০৭-এর সব লিংক/ক্রম অক্ষত): বামে **`Brand Showcase`** গ্লাস কার্ড (লোগো, ট্যাগলাইন, **`Find Festivals →`** / **`Contact`** পিল, ফ্রস্টেড **`Support Desk`** — IST সময় ও `support@boxofficezone.com`, ও সোশ্যাল/কুইক-লিংক ডক) এবং ডানে ৩-কলাম **`EXPLORE`**, **`SUPPORT`**, **`POLICIES`** গ্লাস ডিরেক্টরি (`Cinzel` হেডার ও গ্লোয়িং hover ডট)। নিচে কপিরাইট + `support@boxofficezone.com` + **`↑ Top`** পিল এবং হালকা **`BoxOfficeZone`** ওয়াটারমার্ক।
- **যাচাই**: Scoped ESLint **`0 errors / 0 warnings`**, `boz-access.test.ts` **`37/37` পাস**, লাইভ Chrome (`Dark 1440`, `Light 1440`, `Dark 360`): **`gapToFooter: 0`, `reelLeft: 0`, `desktopOverflow: -10`, `mobileOverflow: -10`** (দ্বিতীয় রানে ফুটার-বহির্ভূত Hero `<input>`-এ `caret-color: transparent` hydration warning দেখা গেছে, ফুটারে `0` error)। (পূর্ণ `tsc`/build/IT পুনরায় চালানো হয়নি।)

## অগ্রগতি • ব্যাচ ১১৬ (`FestivalLogos` ব্যালান্সড গ্লাস ফেস্টিভ্যাল গ্যালারি) • ২৯ ডিসেম্বর ২০২৬

- **`src/components/FestivalLogos.tsx`** (সব `useBuyTicketGuard`, `hasTickets` চেকআউট লিংক ও `Explore All Festivals` রুট অক্ষত): পুরোনো ৬+৪ খালি স্লটসহ সাদামাটা বর্গাকার গ্রিডের জায়গায় ডাইনামিক ব্যালান্সড গ্রিড (`balancedColsClass`: ১০টি ফেস্টিভ্যালে নিখুঁত **`5×2`**), সেন্টার্ড লাইভ-ডট হেডার, `cinema-card-holo` গ্লাস শেল, প্রতিটা কার্ডে **`MembershipBadge`** (`PREMIUM`/`PRO`) ও স্ট্যাটাস পিল (`OPEN`/`NEW`/`SOON`), **`Cormorant Garamond`** নাম ও লোকেশন ক্যাপশন, hover-এ **`Buy Tickets →`** / **`View Festival →`** ওভারলে, এবং গ্লোয়িং **`Explore All Festivals →`** পিল যুক্ত।
- **যাচাই**: Scoped ESLint **`0 errors / 0 warnings`**, লাইভ Chrome (`Dark 1440`, `Light 1440`, `Dark 360`): **`desktopOverflow: -10`, `mobileOverflow: -10`, `errors: []`**। (পূর্ণ `tsc`/build/IT পুনরায় চালানো হয়নি।)

## অগ্রগতি • ব্যাচ ১১৫ (`CTABanner` গ্র্যান্ড প্রিমিয়ার গ্লাস আপগ্রেড) • ২৯ ডিসেম্বর ২০২৬

- **`src/components/CTABanner.tsx`** (সব `PASS 120` বাটন ও লেখা অপরিবর্তিত): Hero ও `FestivalSpotlight`-এর সাথে মিল রেখে গ্লোয়িং **`● READY TO BEGIN?`** পিল, **`Your story deserves`** + ***`the world's best stage.`*** ইটালিক অরোরা ও আন্ডারলাইন বিম, লেফট-রেইল সাবটাইটেল, টপ/বটম iridescent hairline, অ্যাম্বিয়েন্ট স্পটলাইট অর্বস, এবং ফ্লোটিং ফ্রস্টেড অ্যাকশন ডক (`Join as a Creator / Submitter` প্রাইমারি হ্যালো পিল, সায়ান-ভায়োলেট রিম **`Join as a Festival Organizer`** পিল, ডিভাইডার ও পিল **`Share Feedback`**)।
- **যাচাই**: Scoped ESLint **`0 errors`** (`1` পুরোনো warning), লাইভ Chrome (`Dark 1440`, `Light 1440`, `Dark 360`): **`desktopOverflow: -10`, `mobileOverflow: -10`, `errors: []`**। (পূর্ণ `tsc`/build/IT পুনরায় চালানো হয়নি।)

## অগ্রগতি • ব্যাচ ১১৪ (`FestivalSpotlight` সিনেমাটিক গ্লাস শোকেস আপগ্রেড) • ২৯ ডিসেম্বর ২০২৬

- **`src/components/FestivalSpotlight.tsx`** (কোনো ডেটা/লিংক/Point 22 পরিবর্তন ছাড়াই): Hero-এর সাথে মিল রেখে **`Featured This Week`**-এ গ্লোয়িং আন্ডারলাইন বিম, একীভূত `cinema-card-holo` গ্লাস শেল (`items-stretch` সমান উচ্চতার মিডিয়া স্টেজ ও ইনফো কার্ড — কোনো ফাঁকা জায়গা নেই), ফ্লোটিং `FESTIVAL SPOTLIGHT` ও লোকেশন পিল, `Cormorant Garamond` বটম বার ও `SPOTLIGHT` ব্যাজ, ফ্রেমড লোগো, `FILM FESTIVAL` মাইক্রো-পিল, লেফট-রেইল বর্ণনা, ফ্রস্টেড টাইমলাইন বক্স, ট্রফি/গ্লোব স্ট্যাট চিপস (আসল DB মানসহ), এবং স্পষ্ট CTA হাইয়ারার্কি (উজ্জ্বল **`Buy Ticket`** ও ফ্রস্টেড সায়ান-ভায়োলেট **`→ Submit Now`**)।
- **যাচাই**: Scoped ESLint **`0 errors / 0 warnings`**, লাইভ Chrome (`Dark 1440`, `Light 1440`, `Dark 360`): **`desktopOverflow: -10`, `mobileOverflow: -10`, `errors: []`**। (পূর্ণ `tsc`/build/IT পুনরায় চালানো হয়নি।)

## অগ্রগতি • ব্যাচ ১১৩ (হোম Hero-এর আকর্ষণীয় অরোরা রিডিজাইন — `Find your next stage.`) • ২৯ ডিসেম্বর ২০২৬

- **`src/components/Hero.tsx` ও `src/app/discovery.css`** (কোনো লেখা/লিংক/i18n পরিবর্তন ছাড়াই): লাইভ রাডার-পিং `stage-kicker` পিল, **`Find your`** মেটালিক সাদা + ***`next stage.`*** প্রবাহমান ইটালিক অরোরা গ্রেডিয়েন্ট ও গ্লোয়িং আন্ডারলাইন বিম, গ্রেডিয়েন্ট লেফট-রেইল সাবটাইটেল, ব্রিদিং **`Explore Festivals →`** হ্যালো, সায়ান-গ্লো **`Buy Tickets`** বাটন, ডুপ্লিকেট CSS override ফিক্স এবং মোবাইলে (`<=760px`) নিখুঁত সেন্টার অ্যালাইনমেন্ট। `prefers-reduced-motion` অক্ষত।
- **যাচাই**: Scoped ESLint **`0 errors / 0 warnings`**, লাইভ Chrome (`Dark 1440`, `Light 1440`, `Dark 360`): **`desktopOverflow: -10`, `mobileOverflow: -10`, `errors: []`**। (পূর্ণ `tsc`/build/IT পুনরায় চালানো হয়নি।)

## অগ্রগতি • ব্যাচ ১১২ (পুরো ওয়েবসাইটে লাক্সারি সিনেমা টাইপোগ্রাফি — `Cormorant Garamond` ও `Cinzel`) • ২৯ ডিসেম্বর ২০২৬

- **সমস্যা শনাক্ত ও সমাধান**: আগে `--font-serif` আসলে সাধারণ `Manrope Variable` sans-serif-এ ম্যাপ করা ছিল, যদিও `@fontsource/cormorant-garamond` এবং `@fontsource/cinzel` লোকালি ইনস্টল ছিল। `src/app/layout.tsx`, `src/app/identity.css`, `src/app/discovery.css` ও `src/app/globals.css`-এ লোকাল লাক্সারি ফন্ট যুক্ত করা হয়েছে (কোনো বাহ্যিক CDN ছাড়াই):
  - সব `font-serif` হেডিং ও Hero **`Find your next stage.`** এখন **`Cormorant Garamond`** বোল্ড এডিটোরিয়াল সেরিফে।
  - `.text-gradient` অংশগুলো (*`the world's best stage.`*, *`succeed as a creator`*, *`working professionals.`*) **সিল্কি ইটালিক** violet → orchid → cyan অরোরা গ্রেডিয়েন্টে (`padding-inline` ফিক্সসহ, কোনো অক্ষর কাটে না)।
  - `.section-label` (`WHY BOXOFFICEZONE`, `READY TO BEGIN?`, `WORKSHOPS`) এখন **`Cinzel`** ফেস্টিভ্যাল-ক্রেস্ট ফন্টে।
  - বডি ও UI-তে **`Inter Variable` / `Manrope Variable`** অপটিক্যাল স্মুথিং (`antialiased`, `optimizeLegibility`, OpenType features, `text-wrap: pretty`) চালু; ড্যাশবোর্ড/টেবিল পরিষ্কার ও পঠনযোগ্য রাখা হয়েছে।
- **যাচাই**: Scoped ESLint **`0 errors / 0 warnings`**, লাইভ Chrome (Hero, Features, CTABanner Dark/Light, `/workshops` ও `360px` মোবাইল স্ক্রিনশট রিভিউ পাস): সব ৫টি ফন্ট `loaded`, **`overflow: -10`, `errors: []`**। (পূর্ণ `tsc`/build/IT পুনরায় চালানো হয়নি।)

## অগ্রগতি • ব্যাচ ১১১ (প্রতিটা পাবলিক পেজের হেডিং ও ক্যাপশনে গ্লোবাল সিনেমাটিক স্ক্রল-রিভিল) • ২৮ ডিসেম্বর ২০২৬

- **`GlobalCinematicCaptions.tsx` + `layout.tsx` (`{children}`-এর পরে মাউন্ট)**: আলাদা আলাদা পেজে কোড না লিখে একটি কেন্দ্রীয় কন্ট্রোলার দিয়ে প্রতিটা পাবলিক ও কন্টেন্ট পেজের (`h1`, `h2`, `.section-label`, `.cine-caption`) শিরোনামে ফ্ল্যাশি ফোকাস-পুল, violet/fuchsia/cyan `text-shadow` ফ্ল্যাশ বার্স্ট, গ্রেডিয়েন্ট শিমার ও স্ক্রল-রিপ্লে অ্যানিমেশন চালু করা হয়েছে (`60ms` post-hydration defer থাকায় কোনো hydration mismatch হয় না)। `admin`, `creator/organizer/judge dashboard`, `login`, `nav`, `footer`, `table`, `form`, `dialog` ও মার্কি নিরাপদে বাদ রাখা হয়েছে এবং `prefers-reduced-motion` অক্ষত।
- **যাচাই**: Scoped ESLint **`0 errors / 0 warnings`**, লাইভ Chrome (৮টি রুট + লগইন করা `/creator-dashboard` `cineReady: false` + `360px` মোবাইল): **`hiddenInView: 0`, `overflow: -10`, `GLOBAL_CINE_ERRORS: []`**। (পূর্ণ `tsc`/build/IT পুনরায় চালানো হয়নি।)

## অগ্রগতি • ব্যাচ ১১০ (হোমপেজের সব হেডিং ও ক্যাপশনে ফ্ল্যাশি সিনেমাটিক স্ক্রল-রিভিল) • ২৮ ডিসেম্বর ২০২৬

- **`.cine-reveal` সিনেমাটিক টাইটেল-কার্ড অ্যানিমেশন** (`src/app/globals.css`, `src/components/LandingPageClient.tsx`): স্ক্রল করে ঢুকলেই radial violet/fuchsia/cyan ফ্ল্যাশ বার্স্ট, `cine-kicker` লেটার-স্পেসিং স্ন্যাপ, `cine-title` অপটিক্যাল ফোকাস-পুল (`blur` + `scale`), `text-gradient`-এ ডায়াগোনাল শিমার ফ্ল্যাশ, ও `cine-sub` স্ট্যাগার্ড এন্ট্রান্স — এবং স্ক্রল করে দূরে গিয়ে ফিরলে আবার রিপ্লে হয়। `prefers-reduced-motion: reduce`-এ সম্পূর্ণ স্থির ও দৃশ্যমান (`opacity: 1`)।
- **যুক্ত সেকশন (৭টি)**: `Features` (`WHY BOXOFFICEZONE`), `FestivalsShowcase`, `FestivalSpotlight`, `Partners`, `Projects`, `Testimonials`, `CTABanner`।
- **যাচাই**: Scoped ESLint **`0 errors`** (`1` পুরোনো warning), লাইভ Chrome (`Light` ও `Dark` mid-flash ও settled স্ক্রিনশট রিভিউ পাস): `resetAfterTop: false`, `overflow: -10`, `errors: []`, `REDUCED_MOTION_OPACITY: 1`। (পূর্ণ `tsc`/build/IT পুনরায় চালানো হয়নি।)

## অগ্রগতি • ব্যাচ ১০৯ (হোমে আধুনিক সাইড-স্ক্রোলিং `Our Partners` মার্কি) • ২৮ ডিসেম্বর ২০২৬

- **`Our Partners` পুনরুদ্ধার ও মডার্ন রিডিজাইন** (`src/components/Partners.tsx`, `src/components/PartnersMarquee.tsx`, `src/lib/partners-server.ts`, `src/app/globals.css`): `partner` টেবিলে `0` রো থাকায় আগে `Partners.tsx` `null` রিটার্ন করত (`showPartnersSection: true` থাকা সত্ত্বেও)। এখন DB পার্টনার থাকলে সেগুলোই দেখাবে, নাহলে আপনার ছবির ৬টি মিডিয়া পার্টনার লোগো (`UKBULLETINS`, `bollywood insider`, `THE RISING Founder`, `PRIME BULLETINS`, `Daily Viewer`, `HINDUSTANMETRO`) ডার্ক ও লাইট উভয় মোডে গ্লাস কার্ডসহ নিরবচ্ছিন্ন সাইড-স্ক্রোলিং মার্কিতে (`pause-on-hover` ও `prefers-reduced-motion` সহ) দেখাবে।
- **যাচাই**: Scoped ESLint **`0 errors / 0 warnings`**, লাইভ Chrome (`Dark 1440`, `Light 1440`, `Dark 360`): **`moved: true`, `overflow: -10`, `emptyImgs: 0`, `errors: []`**। (পূর্ণ `tsc`/build/IT পুনরায় চালানো হয়নি।)

## অগ্রগতি • ব্যাচ ১০৮ (আধুনিক Executive বিল/ইনভয়েস PDF ও মাল্টি-শিট আসল `.xlsx` এক্সপোর্ট) • ২৭ ডিসেম্বর ২০২৬

- **`src/lib/pdf-invoice-theme.ts` (নতুন ডিজাইন ইঞ্জিন)**: মালিকের পাঠানো পুরোনো `INV-R91P4QW0.pdf`-এর জায়গায় obsidian ব্যানার + violet→magenta→cyan রিবন, লোগো, ল্যাভেন্ডার হিরো কার্ড ও স্ট্যাটাস পিল, ৪-কলাম রেফারেন্স স্ট্রিপ, ২-কলাম পার্টি কার্ড, bordered zebra-striped `autoTable` (সঠিক `didParseCell` অ্যালাইনমেন্ট), নোট বক্স + গাঢ় Total কার্ড, `Page X of Y` ফুটার, WinAnsi-safe কারেন্সি প্রিফিক্স (`INR `, `KRW `, `CNY `, `AED `, `TRY `, `RUB `), এবং KPI কার্ডসহ landscape `renderExecutiveReportPdf` যুক্ত।
- **সব ৫টি ইনভয়েস বিল্ডার + চেকআউট + API আপগ্রেড**: `submission`, `ticket`, `membership`, `marketing`, `invoice-pdf.ts`, `StepReceipt.tsx` (৮টি অব্যবহৃত পুরোনো রঙের কনস্ট্যান্ট সরানো) এবং `api/v1/submissions/[id]/invoice/route.ts` (`festival.location`, `organizer.name`, `categoryFees`, `currencyCode`)।
- **আসল মাল্টি-শিট `.xlsx` (`xlsx-export.ts`, `transactionsShared.tsx`, `orgTransactionsShared.tsx`, `ReportsPanel.tsx`)**: ভুয়া HTML `.xls` সরিয়ে `Summary` কভার ট্যাব + `All Records` + স্বয়ংক্রিয় ক্যাটেগরি/টাইপ/স্ট্যাটাস ট্যাব, `csvFormulaSafe`, auto-fitted `!cols`, `!autofilter`, এবং `summaryTotalRows` দিয়ে `Summary` ডাবল-কাউন্ট বাগ ফিক্স।
- **যাচাই**: `63/63` unit (`3.10s`), `tsc` `exit 0`, build **`368/368`** (`var/boz-build108.log`), IT **`120/120`** (`var/boz-108-it.log`, `SCREEN 360/768/1440 overflow 0`), ESLint **`0/193`** (`var/boz-lint108.log`), ৬টি স্যাম্পল PDF + `sample-report.xlsx` + লাইভ `GET /api/v1/submissions/cmy5qk6a200072su8r91p4qw0/invoice` (`200`, `application/pdf`, `private, no-store`, `nosniff`, `94636` bytes) চোখে দেখে যাচাইকৃত। `dev:ui` সচল (PID `17200`/`3748`)। BOZ ম্যাট্রিক্স অপরিবর্তিত (`VERIFIED 6, PARTIAL 33, BLOCKED 14`; রিলিজ `BLOCKED`)।

## অগ্রগতি • ব্যাচ ১০৭ (উভয় ৩৫ মিমি ফিল্মস্ট্রিপ সক্রিয় — হোমে বড় `hero` ও প্রতিটা পেজের ফুটারে সরু `footer`) • ২৭ ডিসেম্বর ২০২৬

- **`CinemaFilmstripMarquee.tsx` (`variant="hero" | "footer"`)**: ফুটারের সরু ফুল-উইডথ ফিল্মস্ট্রিপ (`variant="footer"`, `gapToFooter: 0`, প্রতিটা পেজে) অক্ষত রেখেই হোমপেজের (`page.tsx`) Hero-এর ঠিক নিচে আগের বড় সেন্টার্ড ডুয়াল-রিল ফিল্মস্ট্রিপ (`variant="hero"`) পুনরায় যুক্ত করা হয়েছে। উভয়ের SVG gradient ID আলাদা (`boz-reel-grad-${variant}-*`) থাকায় `dupIds: 0`।
- **যাচাই**: `62/62` unit (`3.45s`), `tsc` `exit 0`, build **`368/368`** (`var/boz-build107.log`), IT **`120/120`** (`var/boz-107-it.log`, `PASS 98/103/118/120`, `SCREEN 360/768/1440 overflow 0`), ESLint **`0/193`** (`var/boz-lint107.log`)। লাইভ Chrome: Home (`heroReel: 1, footerReel: 1, dupIds: 0, gapToFooter: 0, overflow: -10`), `/tickets` (`heroReel: 0, footerReel: 1, overflow: -10`)। BOZ ম্যাট্রিক্স অপরিবর্তিত (`VERIFIED 6, PARTIAL 33, BLOCKED 14`; রিলিজ `BLOCKED`)।

## অগ্রগতি • ব্যাচ ১০৬ (ফুটারের ঠিক উপরে ফুল-উইডথ সরু ৩৫ মিমি ফিল্মস্ট্রিপ — প্রতিটি পেজে) • ২৭ ডিসেম্বর ২০২৬

- **`CinemaFilmstripMarquee.tsx` স্থানান্তর ও ফুল-ব্লিড রিডিজাইন**: হোমপেজের মাঝখান থেকে সরিয়ে সরাসরি **`Footer.tsx`-এর ঠিক উপরে** `w-full` (এ মাথা থেকে ও মাথা, `reelLeft: 0`, `gapToFooter: 0`) সরু রিবন (`122px` ডেস্কটপ / `100px` মোবাইল) হিসেবে যুক্ত করা হয়েছে।
- **প্রতিটি পেজে স্বয়ংক্রিয়ভাবে সক্রিয়**: `page.tsx` SSR-এর মাধ্যমে সরাসরি `<Footer initialReelFestivals={reelFestivals} />` পাঠায়, আর অন্য সব পেজ (`/tickets`, `/festivals`, `/workshops`, `/projects`, `/contact`, `/help`, `/dcp-required`, ড্যাশবোর্ড ইত্যাদি) একবার শেয়ার্ড module-cache দিয়ে `/api/v1/festivals` থেকে আসল ডেটা লোড করে। `hasTickets` চেকআউট লিংক, `Buy Tickets` hover overlay ও `prefers-reduced-motion` অক্ষত।
- **যাচাই**: `62/62` unit (`3.45s`, নতুন Batch 106 গার্ড টেস্টসহ), `tsc` `exit 0`, build **`368/368`** (`var/boz-build106.log`), IT **`120/120`** (`var/boz-106-it.log`, `PASS 98/103/118/120`, `SCREEN 360/768/1440 overflow 0`), ESLint **`0/193`** (`var/boz-lint106.log`)। Dark/Light `/`, `/tickets`, `/festivals`, `/contact` ও `360px` স্ক্রিনশট রিভিউ পাস (`gapToFooter: 0`, `overflow=-10`)। BOZ ম্যাট্রিক্স অপরিবর্তিত (`VERIFIED 6, PARTIAL 33, BLOCKED 14`; রিলিজ `BLOCKED`)।

## অগ্রগতি • ব্যাচ ১০৫ (৯-ব্যাচ ফিউচারিস্টিক ও সিনেমাটিক UI/UX আপগ্রেড — U1–U9) • ২৭ ডিসেম্বর ২০২৬

- **`docs/boxofficezone-ui-upgrade-plan.md` তৈরি ও সম্পূর্ণ বাস্তবায়ন** (কোনো API, DB স্কিমা, Auth, কারেন্সি লজিক, ফুটার লিংক, পয়েন্ট ২২ `academyQualify` বা মূল লেখা অপরিবর্তিত রেখে):
  - **U1 (`MembershipBadge.tsx`, `globals.css`)**: স্পষ্ট **`STANDARD`** (`showStandard`), **`PRO`** (ভায়োলেট-সায়ান), এবং **`PREMIUM`** (সোনালি ফয়েল) ব্যাজ, `cinema-card-holo`, ভিতরের `8×16` টিকেট-স্টাব নচ (`.cinema-pass-perf`) ও `prefers-reduced-motion: reduce`।
  - **U2 (`CinemaFilmstripMarquee.tsx`, `page.tsx`)**: মালিকের রেফারেন্স ছবির আদলে ডুয়াল-রিল ৩৫ মিমি সাইড-স্ক্রোলিং ফিল্মস্ট্রিপ (বাম ভায়োলেট-সায়ান রিল + ডান গোল্ড-সিলভার রিল, স্প্রকেট-হোল, লরেল ও লাইভ ফেস্টিভ্যাল স্টিল, `hasTickets` হলে `/festivals/checkout?slug=...` + `Buy Tickets` hover overlay)।
  - **U3–U8**: Hero, `OrganizerBanner` স্ট্যাট কার্ড, `FestivalsShowcase`, `FestivalSpotlight`, `Projects`, `Features`, `Testimonials`, `Partners`, `FestivalLogos`, `CTABanner`, `/tickets` (`BuyandSellCard`, `PromoCard`), `/festivals` (`FestivalCard`), `/workshops` (`WorkshopsDirectoryClient`), `/help` (`HelpCenterClient`) আপগ্রেড এবং দুই সাইডবারের `Inside`/`Before` ফিল্টার ক্লিপিং ফিক্স।
- **যাচাই**: `61/61` unit (`6.69s`), `tsc` `exit 0`, build **`368/368`** (`var/boz-build105f.log`), IT **`120/120`** (`var/boz-105f-it.log`, `PASS 98/103/118/120`, `SCREEN 360/768/1440 overflow 0`), ESLint **`0/193`** (`var/boz-lint105f.log`), লাইভ `dev:ui` (`task-5208`, PID `16500`/`13764`, `LIVE_BATCH_104_OK` — `rates.detected=INR` হওয়ার পরও ডিফল্ট **`USD`**), Dark/Light ও `360px` স্ক্রিনশট রিভিউ সম্পন্ন (`overflow=-10`)।
- **লোকাল প্রিভিউ লগইন**: শুধুই `var/ui-postgres`-এ ৫টি `@preview.local.test` টেস্ট অ্যাকাউন্ট তৈরি ও `200`/`403` RBAC যাচাইকৃত। BOZ ম্যাট্রিক্স অপরিবর্তিত (`VERIFIED 6, PARTIAL 33, BLOCKED 14`; রিলিজ `BLOCKED`)।

## অগ্রগতি • ব্যাচ ১০৪ (Navbar কারেন্সি ড্রপডাউন অপসারণ, গ্লোবাল ডিফল্ট `USD` ও ভাষা-ভিত্তিক Auto-Sync) • ২৭ ডিসেম্বর ২০২৬

- **মালিকের নির্দেশ অনুযায়ী পরিবর্তন**:
  - `src/components/Navbar.tsx`: ডেস্কটপ (logged-in ও guest) এবং মোবাইল মেনু থেকে আলাদা `CurrencySwitcher` ড্রপডাউন সম্পূর্ণ সরিয়ে দেওয়া হয়েছে; কেবল পরিচ্ছন্ন Language পিকার রাখা হয়েছে (প্রতিটি ভাষার পাশে ছোট কারেন্সি ব্যাজসহ, যেমন `日本語 · JPY`, `中文 · CNY`, `English · USD`)।
  - গ্লোবাল ডিফল্ট **`USD`** (`src/context/CurrencyContext.tsx`, `src/app/layout.tsx`, `src/lib/server/geo-currency.ts`, `src/app/api/v1/currency/rates/route.ts`): কোনো কুকি না থাকলে IP লোকেশন যা-ই হোক (ভারতসহ) ডিফল্ট কারেন্সি সর্বদা **`USD`** থাকবে (`INR` নয়)। ভাষা পরিবর্তন করলেই বিশ্বজুড়ে যেকোনো লোকেশন থেকে `en/tr/ru→USD`, `de/fr/es→EUR`, `zh→CNY`, `ar→AED`, `pt-BR→BRL`, `ja→JPY`, `ko→KRW`, `ms→MYR` হিসেবে সব মূল্য স্বয়ংক্রিয়ভাবে বদলে যাবে। `CurrencyContext.tsx`-এর `useMemo` warning-ও পরিষ্কার করা হয়েছে। `isSupportedCurrency` (১২ settlement কারেন্সি) অক্ষত।
  - `src/components/CurrencySwitcher.tsx` আপাতত অব্যবহৃত অবস্থায় আছে (কোনো ইমপোর্ট নেই)।
- **যাচাই**: `61/61` unit (`3.71s`), scoped ESLint `0 errors`, `tsc --noEmit` `exit 0` (`var/boz-104-stale-types/*.orig` সরানোর পর), build **`368/368` পেজ** (`Compiled 68s`, `TS 120s`, `Static 24.1s`, `var/boz-build104.log`), IT **`120/120`** (`var/boz-104-it.log`, `PASS 98`/`103`/`SCREEN 360/768/1440 overflow 0`), পূর্ণ ESLint **`0 errors / 193 warnings`** (`var/boz-lint104.log`)।
- **লাইভ API + Chrome (`task-4913`, PID `22868`/`18676`, `LIVE_BATCH_104_OK`)**: কুকি ছাড়াই `rates.visitor=USD`, `ctx.display=USD`, `displayRate=1`; ১২টি ভাষার API ম্যাট্রিক্স সব পাস; Chrome `/tickets`-এ `NAV_CURRENCY_DROPDOWN_COUNT 0`, `INIT_PRICES ["From $35.00"]`, `JA_PRICES ["From ¥5666"]`, `TR_PRICES ["From $35.00"]`, `ZH_PRICES ["From CN¥234.10"]`, reload persisted, `OVERFLOW_1440 -10`, `OVERFLOW_360 -10`। BOZ ম্যাট্রিক্স অপরিবর্তিত (`VERIFIED 6, PARTIAL 33, BLOCKED 14`; রিলিজ `BLOCKED`)।

## অগ্রগতি • ব্যাচ ১০৩ (ল্যাঙ্গুয়েজ ↔ কারেন্সি Auto-Sync ও ১৬-কারেন্সি সুইচার) • ২৭ ডিসেম্বর ২০২৬

- **সমস্যা শনাক্ত ও সমাধান**: আগে `LanguageContext` ল্যাঙ্গুয়েজ বদলালে কারেন্সি বদলাত না, `/tickets` কার্ডে (`BuyandSellCard.tsx`) ও হোম `Pricing.tsx`-এ কোনো কনভার্সন ছিল না, `boz_currency` কুকি ও Navbar কারেন্সি পিকার ছিল না এবং `/api/v1/currency/context` সবসময় IP-জিওলোকেশন দিয়ে ওভাররাইড করত।
- **নতুন কোর (`src/lib/display-currency.ts`, `src/context/CurrencyContext.tsx`, `src/components/CurrencySwitcher.tsx`)**: সব **১৬টি কারেন্সি** (`USD, EUR, GBP, JPY, CAD, AUD, AED, KRW, INR, SGD, ZAR, BRL, CNY, CHF, HKD, MYR`), ১২টি ভাষার ডিফল্ট ম্যাপিং (`ja→JPY`, `ko→KRW`, `zh→CNY`, `ms→MYR`, `de/fr/es→EUR`, `pt-BR→BRL`, `ar→AED`, `en/tr/ru→USD`), ইউরোপীয় `EUR` fallback, `boz_currency` কুকি এবং `boz:currency-change` লাইভ ইভেন্ট। পেমেন্টের ১২-কারেন্সি নিরাপত্তা (`isSupportedCurrency`) অক্ষত।
- **সংশোধিত সারফেস**: `Navbar.tsx` (ডেস্কটপ ও মোবাইল ১৬-কারেন্সি পিকার + ভাষা মেনুতে কারেন্সি ব্যাজ), `BuyandSellCard.tsx` (`/tickets`), `Pricing.tsx`, `WorkshopsDirectoryClient.tsx`, `WorkshopDetailClient.tsx`, `PlanDisplay.tsx`, `useFeeConverter.ts`, `useVisitorCurrency.ts`, `CheckoutClient.tsx`, `StepTickets.tsx`, `SubmissionCheckoutClient.tsx`, `CartClient.tsx`, `DonationModal.tsx`, `SubmitToFestivalModal.tsx` এবং `/api/v1/currency/{rates,context}`।
- **যাচাই**: `61/61` unit (`2.97s`), scoped ESLint `0 errors`, `tsc` `exit 0`, build **`368/368`** (`var/boz-build103.log`), IT **`120/120`** (`var/boz-103-it.log`, `PASS 98`/`103`/`SCREEN 360/768/1440 overflow 0`), পূর্ণ ESLint **`0/193`** (`var/boz-lint103.log`), লাইভ API + Chrome (`task-4806`, PID `16232`/`11744`): `INR` (`₹3253.13`) → `ja` (`JPY ¥5666`) → manual `INR` (`₹3253.13`) → `tr` (`USD $35.00`) → `zh` (`CNY CN¥234.10`) → reload persisted, overflow `-10`। BOZ ম্যাট্রিক্স অপরিবর্তিত (`VERIFIED 6, PARTIAL 33, BLOCKED 14`; রিলিজ `BLOCKED`)।

## অগ্রগতি • ব্যাচ ১০২ (`DCP Required`, লাইভ `Help Center / FAQs`, `Rent / Sale Project`, Admin DB Health ও Workshop Transfer/Cancel) • ২৭ ডিসেম্বর ২০২৬

- **`/dcp-required` (`BOZ-53` → `PARTIAL`)**: বাস্তব SMPTE ST 429, JPEG 2000 MXF, 2K/4K, 24 fps, 48 kHz/24-bit PCM, KDM ও checklist গাইড এবং পাবলিক ও ড্যাশবোর্ড ফুটারে `DCP` লিংক যুক্ত।
- **`/help` ও ড্যাশবোর্ড `Help Center / FAQs` (`BOZ-50` → `PARTIAL`)**: Admin-সম্পাদনাযোগ্য `ChatbotCategory`/`ChatbotQuestion` ডেটাবেসচালিত সার্চেবল FAQ পেজ এবং Creator/Organizer উভয় ড্যাশবোর্ডে `help-center` সেকশন যুক্ত।
- **Creator `Rent / Sale Project`**: `/api/v1/projects/me` রিড করে প্রজেক্ট তালিকা ও দ্বিপক্ষীয় আইনি চুক্তি অপেক্ষমাণ সতর্কতা দেখায় (ভুয়া লেনদেন ছাড়া)।
- **Admin `Database & MongoDB Cutover Health` কার্ড**: `AdminDashboardPanel`-এ `/api/v1/admin/mongodb/health` (`requireSuperAdmin()`, `403`-এ auto-hide) যুক্ত।
- **Workshop আপগ্রেড**: `POST /api/v1/workshops/[slug]/{transfer,cancel}` (`allowTransfer`, atomic `updateMany`), `next.config.ts` `privateSources` এবং `WorkshopProviderPanel`-এ **Delete Draft** বোতাম।
- **পয়েন্ট ২২ (`academyQualify`)**: মালিকের নির্দেশমতো চিহ্নিত স্ক্রিনশট না পাওয়া পর্যন্ত অপরিবর্তিত।
- **যাচাই**: `60/60` unit (`2.71s`), scoped ESLint `0/0`, `tsc` `exit 0`, build **`368/368` পেজ** (`var/boz-build102.log`), IT **`120/120`** (`var/boz-102-it.log`, `SCREEN 360/768/1440 overflow 0`), পূর্ণ ESLint **`0 errors / 193 warnings`** (`var/boz-lint102.log`), লাইভ `dev:ui` (`task-4670`, PID `1752`/`5912`) সব probe পাস।
- **BOZ ম্যাট্রিক্স**: **`VERIFIED 6`, `PARTIAL 33`, `BLOCKED 14`, `NOT STARTED 0`** (রিলিজ `BLOCKED`)।

## অগ্রগতি • ব্যাচ ৯৯–১০১ (`box_office.zip` সব ৭টি Word ডক অডিট, Footer/Contact/Embed Guide ও সম্পূর্ণ Workshop মডিউল) • ২৭ ডিসেম্বর ২০২৬

- **`box_office.zip`-এর ৭টি `.docx` ফাইল পূর্ণাঙ্গভাবে যাচাই (`boxofficezone dotenv.txt` স্পর্শ করা হয়নি)**: `Project Submission Aggrement.docx` আগেই হুবহু মিলে (`CreateProjectPanel.tsx:64-230`); `Festival Subscription` ড্রাফটের উল্টো `Pro $12/$79` বনাম `Premium $9/$49` মূল্য দিয়ে আগের ফিক্সড মূল্য নষ্ট করা হয়নি।
- **ব্যাচ ৯৯**: পূর্ণ ৬-পৃষ্ঠার `/help/project-media` গাইড (৯টি হোস্ট, Direct Upload ফরম্যাট, ৮টি প্রাইভেসি নিয়ম); নতুন `/contact` ও `POST /api/v1/public/contact` (`Who I am` ৬ ভূমিকা, `support@boxofficezone.com`, `Monday – Saturday, 10:00 a.m. – 6:00 p.m. (IST)`); `Footer.tsx` `variant="public" | "dashboard"` (পাবলিক: `Cancel & Refund Policy`, `Legal Notice`, `Articles`, `Help Center / FAQ`, `Contact`; ড্যাশবোর্ড: ২-লাইনের নিজস্ব ফুটার); ১২টি ডিকশনারি ও `SupportPanel`/`OrgSupportPanel` আপডেট।
- **ব্যাচ ১০০–১০১ (`Workshop.docx`)**: নতুন additive মাইগ্রেশন `20261227000100_workshops_module` (১০টি `workshop_*` টেবিল; `preview-schema.mjs` ও `boz-preview.test.mjs` আপডেট), Prisma 7.8.0 client generate (`2.01s`), `src/lib/workshops/{constants,validation,server}.ts` (১৫ স্ট্যাটাস, ২৬ ক্যাটাগরি, ২৫ ফরম্যাট, ৬ লেভেল, ৪ মোড, ৭ অতিরিক্ত প্রশ্ন, ৩ সার্টিফিকেট টাইপ, ৭ নিয়ম, `0%` ফ্রি / `15% + 3% + 0.30` পেইড কমিশন), ১২টি API রুট (`FOR UPDATE` সিট লক, duplicate check, `toCsv` এক্সপোর্ট, QR চেক-ইন, সার্টিফিকেট ইস্যু/ভেরিফিকেশন, `requireChannelPermission("workshops", ...)`), `/workshops`, `/workshops/[slug]`, `/workshops/verify/[certNumber]`, Creator/Organizer `Services → Workshops` প্যানেল এবং Admin `Workshops` RBAC কিউ।
- **যাচাই**: `boz-preview`+`boz-archive` **`8/8`** (`5.95s`), unit **`59/59`** (`2.89s`), scoped ESLint **`0 errors / 2 warnings`**, `tsc --noEmit` **`exit 0`** (`2m6s`), build **`366/366` পেজ** (`var/boz-build101b.log`, `Compiled 79s`, `TS 2.4min`, `Static 24.4s`), IT **`120/120`** (`var/boz-101b-it.log`, `SCREEN 360/768/1440 overflow 0`), পূর্ণ ESLint **`0 errors / 193 warnings`** (`var/boz-lint101.log`)। লাইভ `dev:ui` (`task-4583`, PID `21912`/`19060`, ১টি preview migration প্রয়োগকৃত) সব পেজ/API probe পাস।
- **BOZ ম্যাট্রিক্স**: `BOZ-26` `BLOCKED` → **`PARTIAL`** (`VERIFIED 6`, **`PARTIAL 31`**, **`BLOCKED 16`**, `NOT STARTED 0`; রিলিজ `BLOCKED`)।

## অগ্রগতি • ব্যাচ ৯৮ (Word তালিকা অডিট: Points 19, 20, 21, 26 ও 46 সংশোধন) • ২৭ ডিসেম্বর ২০২৬

[বর্তমান অবস্থা ও কাজের তালিকা](boxofficezone-remaining-requirements.md) · [পূর্ণ A-to-Z অডিট](boxofficezone-full-audit-2026-12-27.md) · [MongoDB মাইগ্রেশন প্ল্যান](boxofficezone-mongodb-migration-plan.md) · [ফাইলের সূচি ও পর্যায়](boxofficezone-final-report.md) · [ত্রুটি](boxofficezone-bug-report.md) · [পরীক্ষা](boxofficezone-testing-report.md) · [মাইগ্রেশন](boxofficezone-database-migration-report.md) · [সিদ্ধান্ত](boxofficezone-pending-decisions.md) · [UI](boxofficezone-ui-audit.md) · [প্রকাশের প্রস্তুতি](boxofficezone-deployment-readiness.md) · [ব্যাকআপ ও MongoDB](boxofficezone-recovery.md) · [ইনপুট ও Sandbox গাইড](boxofficezone-inputs.md)

**মালিকের সংযুক্ত ২-পৃষ্ঠার Word ফাইল (`1–53`) যাচাই করে অনুপস্থিত Points 19, 21, 26 ও 46 সংশোধন (১৭টি ফাইল)**:
- **Point 26 (`Footer.tsx`)**: ফুটারে `Design` (`/creative-services`)-এর ঠিক পরে **`Buy Projects` (`/projects`)** লিংক যুক্ত এবং ১২টি ভাষার ডিকশনারিতে (`ar, de, en, es, fr, ja, ko, ms, pt-BR, ru, tr, zh`) `footer.buyProjects` যোগ।
- **Points 19 ও 21 (`Projects.tsx` ও `en.ts`)**: লাইভ DB-তে `home_slot`/`featured_project` ফাঁকা থাকায় (`HOME_PROJECTS=0`, `FEATURED_PROJECTS=0`, `PUBLIC_PROJECTS=0`) আগে পুরো `Project Spotlight` সেকশনই লুকিয়ে যেত। এখন `/api/v1/home/projects` খালি হলে স্বয়ংক্রিয়ভাবে `/api/v1/featured/projects`-এ fallback করে এবং **সবসময় স্পষ্ট `Buy Projects →` (`/projects`) CTA দেখায়** (ভুয়া কার্ড তৈরি না করে `BOZ-21` রক্ষা করে; `creator` রোলের জন্য পূর্বের লুকানো আচরণ অক্ষত)।
- **Point 20 (`CTABanner.tsx`)**: যাচাইকৃত — হোমপেজে নিচের CTA ব্যানারে `"Join as a Creator / Submitter"` ও `"Join as a Festival Organizer"` উভয় বোতামই সক্রিয় (`PASS 120` পাস)।
- **Point 46 (`LogoButtonsGallery.tsx`, `howItWorks/en.ts`)**: `"filmmakers"` / `"A filmmaker"` পরিবর্তন করে `"creators & submitters"` / `"A creator"` করা হয়েছে।
- **যাচাই**: `58/58` unit (`4.41s`, নতুন Batch 98 টেস্টসহ), scoped ESLint `SCOPED_LINT_EXIT=0`, `tsc --noEmit` (`TSC_EXIT=0`, `1m50s`), isolated webpack build **`365/365` পেজ** (`Compiled 61s`, `TS 99s`, `Static 24.1s`, `BUILD_EXIT=0`, `var/boz-build98.log`), `120/120` API/DB+Chrome (`92`+`28`, `SCREEN 360/768/1440 overflow 0`, `PASS 118`/`120` পাস, `IT_EXIT=0`, `var/boz-98-it.log`), পূর্ণ ESLint (`0 errors, 191 warnings`, `LINT_EXIT=0`, `var/boz-lint98.log`)। BOZ ম্যাট্রিক্স অপরিবর্তিত (`VERIFIED 6`, `PARTIAL 30`, `BLOCKED 17`, `NOT STARTED 0`; রিলিজ `BLOCKED`)।

## অগ্রগতি • ব্যাচ ৯৭ (MongoDB Cutover Phase 5: Catalog, Privacy, Judging, Support, Screening ও Cron Cleanup) • ২৬ ডিসেম্বর ২০২৬

[বর্তমান অবস্থা ও কাজের তালিকা](boxofficezone-remaining-requirements.md) · [MongoDB মাইগ্রেশন প্ল্যান](boxofficezone-mongodb-migration-plan.md) · [ফাইলের সূচি ও পর্যায়](boxofficezone-final-report.md) · [ত্রুটি](boxofficezone-bug-report.md) · [পরীক্ষা](boxofficezone-testing-report.md) · [মাইগ্রেশন](boxofficezone-database-migration-report.md) · [সিদ্ধান্ত](boxofficezone-pending-decisions.md) · [UI](boxofficezone-ui-audit.md) · [প্রকাশের প্রস্তুতি](boxofficezone-deployment-readiness.md) · [ব্যাকআপ ও MongoDB](boxofficezone-recovery.md) · [ইনপুট ও Sandbox গাইড](boxofficezone-inputs.md)

**Catalog, প্রজেক্ট প্রাইভেসি, উৎসব প্রকাশের সীমা, জাজ স্কোরিং, নোটিফিকেশন ইনবক্স বিচ্ছিন্নতা, সাপোর্ট সিকোয়েন্স, স্ক্রিনিং কিল-সুইচ ও ভিডিও ক্লিনআপ MongoDB repository স্তরে সম্পন্ন ও যাচাইকৃত (লাইভ PostgreSQL অ্যাপ অপরিবর্তিত)**:
- **নতুন `src/lib/mongodb/catalog-repo.ts`**: `listPublicFestivals` (regex-escaped search + approved/public/non-suspended), `getVisibleProjectBySlug` (draft/private/suspended/deletion-scheduled), `publishFestivalInTx` (Batch 77 `BOZ-51` plan limit lock), `submitJudgeScoreInTx` (active assignment + permissions + `Withdrawn`/`Disqualified` lock), `createNotificationMongo`/`listNotificationsMongo` (`creator` বনাম `organizer` ইনবক্স বিচ্ছিন্নতা)/`markNotificationReadMongo`, `createSupportTicketMongo` (atomic `_boz_sequences` `seq`)/`listSupportTicketsForRole`, `getActiveScreeningPlaylist` (`suspended` ব্লক), `listPublicReviewsForFestival`, এবং `sweepOrphanedPendingVideoAssets` (`project-pending` > 15m)।
- **`src/lib/mongodb/indexes.ts`**: ১১টি Phase 5 index যুক্ত (মোট ৩৯টি core + Phase 5 index, idempotency পুনঃযাচাইকৃত)।
- **যাচাই**: MongoDB `7.0.24` Replica Set `boz-mongodb-phase5.test.ts` **`7/7` পাস** (`16.75s`), `boz-mongodb-phase2.test.ts` **`6/6` পাস** (`14.91s`), `57/57` unit (`2.69s`), scoped ESLint `SCOPED_LINT_EXIT=0`, `tsc --noEmit` (`TSC_EXIT=0`, `1m51s`), isolated webpack build **`365/365` পেজ** (`Compiled 52s`, `TS 2.1min`, `Static 20.9s`, `BUILD_EXIT=0`, `var/boz-build97.log`), `120/120` API/DB+Chrome (`92`+`28`, `SCREEN 360/768/1440 overflow 0`, `IT_EXIT=0`, `var/boz-97-it.log`), পূর্ণ ESLint (`0 errors, 191 warnings`, `LINT_EXIT=0`, `var/boz-lint97.log`)। BOZ ম্যাট্রিক্স অপরিবর্তিত (`VERIFIED 6`, `PARTIAL 30`, `BLOCKED 17`, `NOT STARTED 0`; রিলিজ `BLOCKED`)।

## অগ্রগতি • ব্যাচ ৯৬ (MongoDB Cutover Phase 3 Financial Core ও Phase 4 Super Admin/Role Analytics) • ২৬ ডিসেম্বর ২০২৬

[বর্তমান অবস্থা ও কাজের তালিকা](boxofficezone-remaining-requirements.md) · [MongoDB মাইগ্রেশন প্ল্যান](boxofficezone-mongodb-migration-plan.md) · [ফাইলের সূচি ও পর্যায়](boxofficezone-final-report.md) · [ত্রুটি](boxofficezone-bug-report.md) · [পরীক্ষা](boxofficezone-testing-report.md) · [মাইগ্রেশন](boxofficezone-database-migration-report.md) · [সিদ্ধান্ত](boxofficezone-pending-decisions.md) · [UI](boxofficezone-ui-audit.md) · [প্রকাশের প্রস্তুতি](boxofficezone-deployment-readiness.md) · [ব্যাকআপ ও MongoDB](boxofficezone-recovery.md) · [ইনপুট ও Sandbox গাইড](boxofficezone-inputs.md)

**ক্লায়েন্ট-হ্যান্ডওভার উপযোগী সম্পূর্ণ Financial Core, Super Admin ১০-সিরিজ রিপোর্ট ও Role-scoped ড্যাশবোর্ড MongoDB repository স্তরে সম্পন্ন ও Replica Set-এ যাচাইকৃত (লাইভ PostgreSQL অ্যাপ অপরিবর্তিত ও নিরাপদ)**:
- **নতুন `src/lib/mongodb/checkout-repo.ts` (Phase 3)**: `lockDocInTx`, `computeTicketAvailabilityInTx` (আসল `ticket_order` `quantity - refundedQuantity` + unexpired `ticket_hold` যোগফল), `holdTicketsInTx`, `releaseExpiredTicketHolds`, `claimSubmissionBatchItemInTx`, `createMarketingBookingInTx`, `recordDonationInTx`, `purchaseInviteCreditsInTx`, `purchaseStreamingPlanInTx`, `decideRefundRequestInTx` (deadlock-free sorted locks + atomic `pending_admin` claim), `approveOrganizerPayoutInTx`, `getPlatformPolicies` এবং `updatePlatformPoliciesInTx` (singleton `platform_setting`, `session`-safe readback)।
- **বাস্তব স্কিমা বাগ ধরা ও ফিক্স**: `prisma/schema.prisma:3341` যাচাইয়ে দেখা যায় `TicketOrder`-এর কলামের নাম `total` (আগে `totalPrice` লেখা ছিল) — `src/lib/mongodb/admin-analytics-repo.ts` ও `scripts/boz-mongo-runtime.mjs` উভয়েই সংশোধন।
- **Super Admin ও Role Summaries (`admin-analytics-repo.ts`, Phase 4)**: ১০-সিরিজ `getSuperAdminAnalyticsSuite` (`$dateTrunc` UTC), `getOrganizerDashboardSummary` (strictly `organizerId`-scoped), এবং `getCreatorDashboardSummary` (strictly `creatorId`-scoped)।
- **যাচাই**: MongoDB `7.0.24` Replica Set `boz-mongodb-phase34.test.ts` **`7/7` পাস** (`17.99s`), `boz-mongo-runtime.test.mjs` **`8/8` পাস** (`6.25s`), `57/57` unit (`2.66s`), scoped ESLint `SCOPED_LINT_EXIT=0`, `tsc --noEmit` (`TSC_EXIT=0`, `1m53s`), isolated webpack build **`365/365` পেজ** (`Compiled 53s`, `TS 116s`, `Static 22.2s`, `BUILD_EXIT=0`, `var/boz-build96.log`), `120/120` API/DB+Chrome (`92`+`28`, `SCREEN 360/768/1440 overflow 0`, `IT_EXIT=0`, `var/boz-96-it.log`), পূর্ণ ESLint (`0 errors, 191 warnings`, `LINT_EXIT=0`, `var/boz-lint96.log`)। BOZ ম্যাট্রিক্স অপরিবর্তিত (`VERIFIED 6`, `PARTIAL 30`, `BLOCKED 17`, `NOT STARTED 0`; রিলিজ `BLOCKED`)।

## অগ্রগতি • ব্যাচ ৯৫ (MongoDB Cutover Phase 2 কোর: `mongodb@6.22.0`, `src/lib/mongodb/*`, Better Auth `mongodbAdapter` ও Super Admin Health API) • ২৬ ডিসেম্বর ২০২৬

[বর্তমান অবস্থা ও কাজের তালিকা](boxofficezone-remaining-requirements.md) · [MongoDB মাইগ্রেশন প্ল্যান](boxofficezone-mongodb-migration-plan.md) · [ফাইলের সূচি ও পর্যায়](boxofficezone-final-report.md) · [ত্রুটি](boxofficezone-bug-report.md) · [পরীক্ষা](boxofficezone-testing-report.md) · [মাইগ্রেশন](boxofficezone-database-migration-report.md) · [সিদ্ধান্ত](boxofficezone-pending-decisions.md) · [UI](boxofficezone-ui-audit.md) · [প্রকাশের প্রস্তুতি](boxofficezone-deployment-readiness.md) · [ব্যাকআপ ও MongoDB](boxofficezone-recovery.md) · [ইনপুট ও Sandbox গাইড](boxofficezone-inputs.md)

**মালিকের অনুমোদনে root `mongodb@6.22.0` যোগ করে প্রোডাকশন-মানের TypeScript MongoDB কোর ও Super Admin রিকনসিলিয়েশন API তৈরি (লাইভ PostgreSQL অ্যাপ অপরিবর্তিত ও নিরাপদ)**:
- **নতুন `src/lib/mongodb/` (৭টি ফাইল)**: `decimal.ts` (`BozDoc` string `_id` + exact-cent `Decimal128`), `client.ts` (lazy singleton `MongoClient`, `withMongoTx`, `lockUserInTx`), `indexes.ts` (idempotent `ensureCoreMongoIndexes` — Better Auth-এর `E11000 { id: null }` সংঘর্ষ ঠেকাতে `relaxLegacyIdIndex` ফিক্সসহ), `auth-repo.ts` (`createMongoAuth` + `mongodbAdapter`, `checkAdminChannelPermission`, `logActivityMongo`, `revokeSessionsForUser`), `finance-repo.ts` (atomic wallet/prize/payout/debt-settle/`claimTicketInventoryInTx`), `admin-analytics-repo.ts` (`getSuperAdminOverview`, `runBucketedAgg` `$dateTrunc`, `reconcileSuperAdminLedger`), `index.ts`।
- **নতুন Super Admin API**: `src/app/api/v1/admin/mongodb/health/route.ts` (`requireSuperAdmin()`, `Cache-Control: private, no-store`, PostgreSQL চালু থাকলে নিরাপদে `{ configured: false, activeDriver: "postgresql" }` ফেরত দেয়; Atlas URI সেট হলে লাইভ overview + ledger reconciliation দেয়)।
- **গুরুত্বপূর্ণ বাগ ধরা ও ফিক্স**: আসল রিস্টোর করা স্ন্যাপশটে Better Auth `mongodbAdapter` দ্বিতীয় insert-এ `sql_0` index-এ `E11000 dup key: { id: null }` ক্র্যাশ করেছিল — `relaxLegacyIdIndex()` দিয়ে ৫টি auth কালেকশনে partial unique index (`{ id: { $type: "string" } }`) চালু করে সমাধান।
- **যাচাই**: MongoDB `7.0.24` Replica Set `boz-mongodb-phase2.test.ts` **`6/6` পাস** (`16.18s`), `57/57` unit (`2.59s`), scoped ESLint `SCOPED_LINT_EXIT=0`, `tsc --noEmit` (`TSC_EXIT=0`, `22s`), isolated webpack build **`365/365` পেজ** (`Compiled 84s`, `TS 2.0min`, `Static 24.0s`, `BUILD_EXIT=0`, `var/boz-build95.log`), `120/120` API/DB+Chrome (`92`+`28`, `SCREEN 360/768/1440 overflow 0`, `IT_EXIT=0`, `var/boz-95-it.log`), পূর্ণ ESLint (`0 errors, 191 warnings`, `LINT_EXIT=0`, `var/boz-lint95.log`)। BOZ ম্যাট্রিক্স অপরিবর্তিত (`VERIFIED 6`, `PARTIAL 30`, `BLOCKED 17`, `NOT STARTED 0`; রিলিজ `BLOCKED`)।

## অগ্রগতি • ব্যাচ ৯৪ (MongoDB Cutover Phase 0 পরিকল্পনা ও Phase 1 Replica-Set Core) • ২৬ ডিসেম্বর ২০২৬

[বর্তমান অবস্থা ও কাজের তালিকা](boxofficezone-remaining-requirements.md) · [MongoDB মাইগ্রেশন প্ল্যান](boxofficezone-mongodb-migration-plan.md) · [ফাইলের সূচি ও পর্যায়](boxofficezone-final-report.md) · [ত্রুটি](boxofficezone-bug-report.md) · [পরীক্ষা](boxofficezone-testing-report.md) · [মাইগ্রেশন](boxofficezone-database-migration-report.md) · [সিদ্ধান্ত](boxofficezone-pending-decisions.md) · [UI](boxofficezone-ui-audit.md) · [প্রকাশের প্রস্তুতি](boxofficezone-deployment-readiness.md) · [ব্যাকআপ ও MongoDB](boxofficezone-recovery.md) · [ইনপুট ও Sandbox গাইড](boxofficezone-inputs.md)

**মালিকের MongoDB সিদ্ধান্ত অনুযায়ী ৬-ধাপের রোডম্যাপ ও যাচাইকৃত Replica-Set Core (`src/` ও লাইভ PostgreSQL অ্যাপ অপরিবর্তিত)**:
- **`docs/boxofficezone-mongodb-migration-plan.md`**: পূর্ণ ৬-ধাপের পরিকল্পনা (`159` মডেল, `481` API রুট, `660` `prisma.` ফাইল, `68` `$transaction`, `37` raw SQL, `25` `FOR UPDATE` লক ফাইল / `33` লাইন; Native `mongodb` driver + Better Auth `mongodbAdapter` + Atlas replica-set ACID transactions)।
- **`scripts/boz-mongo-runtime.mjs`**: `Decimal128`/exact-cent math, `withMongoTx` (snapshot/majority + retry), `lockUserInTx` (`_bozLockVersion`), `adjustWalletInTx`, idempotent `ensurePaymentReplayIndexes`, `awardPrizeInTx`, `approveCreatorPayoutInTx`, `rejectCreatorPayoutInTx`, `getSuperAdminOverview`, ও `runBucketedAgg` (`$dateTrunc`)।
- **`scripts/boz-mongo-runtime.test.mjs`**: আসল `mongo-2026-12-26T11-26-30-311Z.boz` (`159` collections, `903` docs, `298` indexes) MongoDB `7.0.24` Replica Set-এ রিস্টোর করে **`8/8` পাস** (`13.86s`), scoped ESLint `SCOPED_LINT_EXIT=0`।
- **Phase 2 শুরু করার জন্য অপেক্ষমাণ**: root `package.json`-এ `mongodb@6.22.0` যোগের অনুমোদন + rotate করা নতুন MongoDB Atlas URI (`.env.mongodb.local`)। BOZ ম্যাট্রিক্স অপরিবর্তিত (`VERIFIED 6`, `PARTIAL 30`, `BLOCKED 17`, `NOT STARTED 0`; রিলিজ `BLOCKED`)।

## অগ্রগতি • ব্যাচ ৯৩ (Admin Analytics `$2` SQL বাগ, Open Redirect ও সম্পূর্ণ Atomic Wallet/Payout Lock) • ২৬ ডিসেম্বর ২০২৬

[বর্তমান অবস্থা ও কাজের তালিকা](boxofficezone-remaining-requirements.md) · [ফাইলের সূচি ও পর্যায়](boxofficezone-final-report.md) · [ত্রুটি](boxofficezone-bug-report.md) · [পরীক্ষা](boxofficezone-testing-report.md) · [মাইগ্রেশন](boxofficezone-database-migration-report.md) · [সিদ্ধান্ত](boxofficezone-pending-decisions.md) · [UI](boxofficezone-ui-audit.md) · [প্রকাশের প্রস্তুতি](boxofficezone-deployment-readiness.md) · [ব্যাকআপ ও MongoDB](boxofficezone-recovery.md) · [ইনপুট ও Sandbox গাইড](boxofficezone-inputs.md)

**লাইভ SQL ক্র্যাশ ফিক্স, protocol-relative redirect রোধ এবং অবশিষ্ট সব wallet/payout mutation-এ `FOR UPDATE` + atomic claim (১১টি ফাইল, স্কিমা অপরিবর্তিত)**:
- **`src/lib/admin-analytics/shared.ts`**: `bucketedAgg()`-এ `toClause` ছিল `AND "${dateColumn}" < $3` অথচ `params` ছিল কেবল `[$1, $2]` — PostgreSQL ক্র্যাশ দূর করে `$2` করা হয়েছে।
- **`src/app/api/v1/festival-images/[id]/[kind]/route.ts`**: `value.startsWith("/") && !value.startsWith("//")` দিয়ে protocol-relative open redirect বন্ধ।
- **Atomic `FOR UPDATE` ও `increment`/`decrement` wallet mutation**: `admin/refund-requests/[id]/route.ts` (টিকেট, সাবমিশন ও মার্কেটিং — deadlock এড়াতে sorted lock IDs), `organizer/wallet/debit/route.ts` (ভেতরে `OUTSTANDING_BALANCE` পুনঃযাচাই), `admin/wallet/adjust/route.ts`, `src/lib/server/organizer-wallet.ts` (`settleOrganizerDebtFromRevenue`), `src/lib/server/refund-decisions.ts`, `src/lib/server/inviteCredits.ts` (ভেতরে `OUTSTANDING_BALANCE` পুনঃযাচাই), `src/lib/server/festival-donations.ts` এবং `src/lib/server/creator-payouts.ts` (`approveCreatorPayout` ও `rejectCreatorPayout` উভয়েই `FOR UPDATE` + atomic `updateMany` status claim, ফলে double-approval বা double-reject অসম্ভব)।
- **যাচাই**: `57/57` unit (`2.58s`, নতুন Batch 93 টেস্টসহ), scoped ESLint `SCOPED_LINT_EXIT=0` (`0 errors, 1 pre-existing warning`), `tsc --noEmit` (`TSC_EXIT=0`, `1m57s`), isolated webpack build `364/364` (`Compiled 53s`, `TS 2.0min`, `Static 24.0s`, `BUILD_EXIT=0`, `var/boz-build93.log`), `120/120` API/DB+Chrome (`92`+`28`, `SCREEN 360/768/1440 overflow 0`, `IT_EXIT=0`, `var/boz-93-it.log`), পূর্ণ ESLint (`0 errors, 191 warnings`, `LINT_EXIT=0`, `var/boz-lint93.log`)। BOZ ম্যাট্রিক্স অপরিবর্তিত (`VERIFIED 6`, `PARTIAL 30`, `BLOCKED 17`, `NOT STARTED 0`; রিলিজ `BLOCKED`)।

## অগ্রগতি • ব্যাচ ৯২ (Wallet `FOR UPDATE` Lock, Payment Replay সুরক্ষা, Atomic Prize Claim ও `nosniff`) • ২৬ ডিসেম্বর ২০২৬

[বর্তমান অবস্থা ও কাজের তালিকা](boxofficezone-remaining-requirements.md) · [ফাইলের সূচি ও পর্যায়](boxofficezone-final-report.md) · [ত্রুটি](boxofficezone-bug-report.md) · [পরীক্ষা](boxofficezone-testing-report.md) · [মাইগ্রেশন](boxofficezone-database-migration-report.md) · [সিদ্ধান্ত](boxofficezone-pending-decisions.md) · [UI](boxofficezone-ui-audit.md) · [প্রকাশের প্রস্তুতি](boxofficezone-deployment-readiness.md) · [ব্যাকআপ ও MongoDB](boxofficezone-recovery.md) · [ইনপুট ও Sandbox গাইড](boxofficezone-inputs.md)

**পেমেন্ট replay ও wallet double-spend রোধ, atomic prize claim এবং cron/auth `nosniff` হেডার (৫টি ফাইল, স্কিমা অপরিবর্তিত)**:
- **`src/app/api/v1/marketing/bookings/route.ts`**: `$transaction`-এর ভেতরে `SELECT id FROM "user" WHERE id = $1 FOR UPDATE` wallet lock এবং `paypalCaptureId`/`paypalOrderId`/`razorpayPaymentId`/`razorpayOrderId` replay যাচাই যুক্ত; replay হলে auto-refund ছাড়াই সরাসরি `409 PAYMENT_ALREADY_USED` ফেরে।
- **`src/lib/server/creator-earnings.ts`**: `$transaction`-এর ভেতরে `SELECT id FROM "user" WHERE id = $1 FOR UPDATE`, `CreatorEarning` payment replay যাচাই (`409 PAYMENT_ALREADY_USED`) এবং `tx.submission.updateMany` (`prizeCreditedAt: null`, `submissionStatus: { not: "Withdrawn" }`) দিয়ে atomic claim যুক্ত (সমসাময়িক দুটি POST-এ creator wallet double-credit রোধ)।
- **`src/app/api/v1/organizer/streaming-plan/purchase/route.ts`**: PayPal replay যাচাইয়ে `paypalCaptureId` যোগ করা হয়েছে।
- **`next.config.ts`**: `/api/cron/:path*` ও `/api/auth/:path*`-এ `X-Content-Type-Options: nosniff` যুক্ত (আগে কেবল `/api/v1/:path*`-এ ছিল)।
- **যাচাই**: `56/56` unit (`2.56s`, নতুন Batch 92 টেস্টসহ), scoped ESLint `SCOPED_LINT_EXIT=0`, `tsc --noEmit` (`TSC_EXIT=0`, `1m49s`; অসম্পূর্ণ `.next/dev/types/*` `var/boz-92-stale-types/*.orig`-এ সরানোর পর), isolated webpack build `364/364` (`Compiled 49s`, `TS 2.0min`, `Static 14.2s`, `BUILD_EXIT=0`, `var/boz-build92.log`), `120/120` API/DB+Chrome (`92`+`28`, `SCREEN 360/768/1440 overflow 0`, `IT_EXIT=0`, `var/boz-92-it.log`), পূর্ণ ESLint (`0 errors, 191 warnings`, `LINT_EXIT=0`, `var/boz-lint92.log`)। BOZ ম্যাট্রিক্স অপরিবর্তিত (`VERIFIED 6`, `PARTIAL 30`, `BLOCKED 17`, `NOT STARTED 0`; রিলিজ `BLOCKED`)।

## অগ্রগতি • ব্যাচ ৯১ (Razorpay Capture নিশ্চিতকরণ ও Constant-Time Cron Auth) • ২৬ ডিসেম্বর ২০২৬

[বর্তমান অবস্থা ও কাজের তালিকা](boxofficezone-remaining-requirements.md) · [ফাইলের সূচি ও পর্যায়](boxofficezone-final-report.md) · [ত্রুটি](boxofficezone-bug-report.md) · [পরীক্ষা](boxofficezone-testing-report.md) · [মাইগ্রেশন](boxofficezone-database-migration-report.md) · [সিদ্ধান্ত](boxofficezone-pending-decisions.md) · [UI](boxofficezone-ui-audit.md) · [প্রকাশের প্রস্তুতি](boxofficezone-deployment-readiness.md) · [ব্যাকআপ ও MongoDB](boxofficezone-recovery.md) · [ইনপুট ও Sandbox গাইড](boxofficezone-inputs.md)

**অবশিষ্ট ৫টি Razorpay পথে capture যাচাই, ১৪টি `/api/cron/*` রুটে constant-time `CRON_SECRET` যাচাই ও `private, no-store` হেডার (২২টি ফাইল)**:
- **পেমেন্ট নিরাপত্তা (`confirmRazorpayCapture`)**: আগে ৮টি Razorpay purchase পথের মধ্যে কেবল ৩টিতে (`streaming-plan/purchase`, `tickets/purchase`, `submission-order.ts`) সার্ভার-সাইড capture যাচাই ছিল। ব্যাচ ৯১-এ অবশিষ্ট সব ৫টি পথে — `src/app/api/v1/marketing/bookings/route.ts`, `src/lib/server/creator-earnings.ts`, `src/lib/server/festival-donations.ts`, `src/lib/server/inviteCredits.ts`, ও `src/lib/server/membership-actions.ts` — `assertRazorpayPayment`-এর পরে `confirmRazorpayCapture(...)` যুক্ত (`gatewayCapturedAmount`/`expectedRemaining > 0` শর্তসহ)। *(অডিটে আরও চিহ্নিত: `Submission`, `CreatorEarning` ও `MarketingBooking` মডেলে এখনো `paypalCaptureId`/`razorpayPaymentId`-এ DB-level `@@unique` replay constraint নেই — স্কিমা পরিবর্তন না করে পরবর্তী ফলো-আপ হিসেবে নথিভুক্ত।)*
- **Constant-time Cron Auth (`src/lib/server/cron-auth.ts`)**: নতুন `isValidCronRequest(request, envSecret?)` হেল্পার (SHA-256 + `crypto.timingSafeEqual`) তৈরি করে সব ১৪টি `src/app/api/cron/*/route.ts` রুটে প্রতিস্থাপন করা হয়েছে।
- **প্রাইভেট ক্যাশ হেডার (`next.config.ts`)**: `privateSources` তালিকায় `"/api/cron/:path*"` যুক্ত (`Cache-Control: private, no-store`)।
- **যাচাই**: `55/55` unit (`2.88s`, নতুন Batch 91 গার্ড ও `isValidCronRequest` টেস্টসহ), scoped ESLint `SCOPED_LINT_EXIT=0` (২২টি ফাইল), `tsc --noEmit` (`TSC_EXIT=0`, `42s`), isolated webpack build `364/364` (`Compiled 59s`, `TS 2.1min`, `Static 20.1s`, `BUILD_EXIT=0`, `var/boz-build91.log`), `120/120` API/DB+Chrome (`92`+`28`, `SCREEN 360/768/1440 overflow 0`, `IT_EXIT=0`, `var/boz-91-it.log`), পূর্ণ ESLint (`0 errors, 191 warnings`, `LINT_EXIT=0`, `var/boz-lint91.log`)। BOZ ম্যাট্রিক্স অপরিবর্তিত (`VERIFIED 6`, `PARTIAL 30`, `BLOCKED 17`, `NOT STARTED 0`; রিলিজ `BLOCKED`)।

## অগ্রগতি • ব্যাচ ৯০ (ব্যাচ ১ স্থানীয় যাচাই ও Sandbox Preflight) • ২৬ ডিসেম্বর ২০২৬

[বর্তমান অবস্থা ও কাজের তালিকা](boxofficezone-remaining-requirements.md) · [ফাইলের সূচি ও পর্যায়](boxofficezone-final-report.md) · [ত্রুটি](boxofficezone-bug-report.md) · [পরীক্ষা](boxofficezone-testing-report.md) · [মাইগ্রেশন](boxofficezone-database-migration-report.md) · [সিদ্ধান্ত](boxofficezone-pending-decisions.md) · [UI](boxofficezone-ui-audit.md) · [প্রকাশের প্রস্তুতি](boxofficezone-deployment-readiness.md) · [ব্যাকআপ ও MongoDB](boxofficezone-recovery.md) · [ইনপুট ও Sandbox গাইড](boxofficezone-inputs.md)

**ব্যাচ ১ স্থানীয় অডিট ও বাহ্যিক Sandbox প্রিফ্লাইট প্রস্তুতি (`scripts/boz-env-check.mjs`)**:
- **ব্যাকআপ ও স্কিমা পুনঃযাচাই**: `boz-archive.test.mjs` ও `boz-preview.test.mjs` **`8/8` পাস** (`4.77s`); `boz-mongo.mjs inspect`-এ `mongo-2026-12-26T11-26-30-311Z.boz` (`159` collections, `903` docs, `298` indexes, `2` sequences) এবং `mongo-old-2026-12-25T16-20-29-528Z.boz` (`159`, `28`, `298`, `2`) অক্ষত। `var/backups/`-এ `13`টি লোকাল এনক্রিপ্টেড ফাইল, কিন্তু **`portableCount: 0`** (off-device portable ব্যাকআপ এখনো তৈরি হয়নি)।
- **গুরুত্বপূর্ণ নিরাপত্তা পর্যবেক্ষণ**: `src/lib/paypal.ts:4`-এ `PAYPAL_ENV` না থাকলে ডিফল্ট `live` (`api-m.paypal.com`) হয়ে যায়! ১৪টি `/api/cron/*` রুটের সবকটিই `CRON_SECRET`-এ গেট করা নিশ্চিত।
- **নতুন টুল ও সম্পূর্ণ গাইড**: কোনো মান প্রিন্ট না করে কেবল `present`/`missing` দেখাতে `scripts/boz-env-check.mjs` তৈরি (`PAYPAL_ENV !== "sandbox"`, নন-`rzp_test_` কী ও নন-`localhost` Google callback সতর্কতাসহ) এবং `docs/boxofficezone-inputs.md`-এ PayPal Sandbox, Razorpay Test Mode, Resend, `CRON_SECRET` ও SMS স্ট্যাটাস যুক্ত।
- **বর্তমান `.env.development.local` অবস্থা**: কেবল `Core` (`DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`) সেট; **Batch 2 (PayPal/Razorpay), Batch 3 (Bunny Storage/Stream), Batch 4 (Google/Resend/NEXT_PUBLIC_APP_URL) ও Batch 6 (`CRON_SECRET`) সবকটি `missing`** — তাই বাস্তব sandbox পরীক্ষা শুরু করা যায়নি। BOZ ম্যাট্রিক্স অপরিবর্তিত (`VERIFIED 6`, `PARTIAL 30`, `BLOCKED 17`, `NOT STARTED 0`; রিলিজ `BLOCKED`)।

## অগ্রগতি • ব্যাচ ৮৯ • ২৬ ডিসেম্বর ২০২৬

[বর্তমান অবস্থা ও কাজের তালিকা](boxofficezone-remaining-requirements.md) · [ফাইলের সূচি ও পর্যায়](boxofficezone-final-report.md) · [ত্রুটি](boxofficezone-bug-report.md) · [পরীক্ষা](boxofficezone-testing-report.md) · [মাইগ্রেশন](boxofficezone-database-migration-report.md) · [সিদ্ধান্ত](boxofficezone-pending-decisions.md) · [UI](boxofficezone-ui-audit.md) · [প্রকাশের প্রস্তুতি](boxofficezone-deployment-readiness.md) · [ব্যাকআপ ও MongoDB](boxofficezone-recovery.md)

**Stored HTML/XSS (Invoice), CSV/XLS Formula Injection নির্মূল ও লিন্ট পরিষ্কার**:
- **`attendees/invoice.ts`**: `blob:` HTML ইনভয়েসে `buyerName`, `buyerEmail`, `buyerPhone`, `ticketTypeName`, `festivalName`, `festivalLocation`, `bookingRef`, `issuedAt`, `eventInfo` সব ফিল্ডে `escapeHtml()` যোগ (আগে stored XSS ঝুঁকি ছিল)।
- **CSV ও XLS Formula Injection (`src/lib/csv.ts`, `transactionsShared.tsx`, `orgTransactionsShared.tsx`)**: নতুন `csvFormulaSafe()` helper (ঋণাত্মক সংখ্যা/`-$12.50` অক্ষত রেখে `=`, `+`, `-cmd`, `@`, `\t`, `\r` prefix-এ `'` যোগ করে Excel/Sheets formula execution রোধ); `exportXls`-এ `"` ও `'` escaping-সহ।
- **`GalleryMediaSection.tsx`**: plain-text `title` থেকে অপ্রয়োজনীয় `dangerouslySetInnerHTML` অপসারণ।
- **লিন্ট ও stale-memo**: `OrgDashboardPanel.tsx` `revChart` `useMemo`-তে `ledgerSym` dependency যোগ এবং ৫টি unused `eslint-disable` নির্দেশনা অপসারণ (মোট ১৯৭ → **১৯১ warnings**, ০ autofixable)।
- **যাচাই**: `54/54` unit (`scripts/boz-access.test.ts`-এ বাস্তব `csvFormulaSafe` ও `toCsv` assertion সহ), scoped ESLint `SCOPED_LINT_OK`, `tsc --noEmit` (`TSC_EXIT=0`), isolated webpack build `364/364` (`var/boz-build89.log`, `BUILD_EXIT=0`), `120/120` API/DB+Chrome (`92`+`28`, `SCREEN 360/768/1440 overflow 0`, `var/boz-89-it.log`, `IT_EXIT=0`), পূর্ণ ESLint (`0 errors, 191 warnings`, `var/boz-lint89.log`, `LINT_EXIT=0`)। BOZ ম্যাট্রিক্স অপরিবর্তিত (`VERIFIED 6`, `PARTIAL 30`, `BLOCKED 17`, `NOT STARTED 0`; রিলিজ `BLOCKED`)।

## অগ্রগতি • ব্যাচ ৮৮ • ২৬ ডিসেম্বর ২০২৬

[বর্তমান অবস্থা ও কাজের তালিকা](boxofficezone-remaining-requirements.md) · [ফাইলের সূচি ও পর্যায়](boxofficezone-final-report.md) · [ত্রুটি](boxofficezone-bug-report.md) · [পরীক্ষা](boxofficezone-testing-report.md) · [মাইগ্রেশন](boxofficezone-database-migration-report.md) · [সিদ্ধান্ত](boxofficezone-pending-decisions.md) · [UI](boxofficezone-ui-audit.md) · [প্রকাশের প্রস্তুতি](boxofficezone-deployment-readiness.md) · [ব্যাকআপ ও MongoDB](boxofficezone-recovery.md)

**সমস্ত নন-প্রিফিক্সড প্রাইভেট API-তে `private, no-store` ও `/uploads/*` SVG XSS স্যান্ডবক্স (`BOZ-05` নিরাপত্তা)**:
- **`next.config.ts`**: `/api/v1/{admin,organizer,creator,judge,account}/:path*` ও `/api/auth/:path*`-এর পাশাপাশি আরও **৩০টি** ব্যক্তিগত/টোকেন/পেমেন্ট পথ (`projects/me`, `projects/:id/{file-password,request-file-password,url-change-request}`, `submissions/:path*`, `tickets/:path*`, `wishlist/:path*`, `notifications/:path*`, `notification-preferences/:path*`, `reviews/me`, `support/:path*`, `download-requests/:path*`, `dashboard-access/:path*`, `project-images/:path*`, `marketing/{bookings,upgrade-quote,paypal,razorpay}`, `webhooks/:path*`, `feedback/:path*`, `festivals/:slug/{screening-access,watch-playlist,ticket,vote}`, `festivals/donate/:path*`, `public/{check-email,project-otp,quick-project,refund-request,video-status}`)-এ `Cache-Control: private, no-store` যুক্ত (পাবলিক ক্যাটালগ `/api/v1/festivals`, `/api/v1/festivals/:slug/tickets` ও immutable `/api/v1/media/[file]` অক্ষত)।
- **`src/app/uploads/[...path]/route.ts`**: সরাসরি খোলা আপলোডকৃত `.svg`-এ স্ক্রিপ্ট চালানো ঠেকাতে `X-Content-Type-Options: nosniff` ও `Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'; sandbox` যুক্ত।
- **`scripts/boz-integration.mjs`**: `checkout-otp/verify` assert শক্তিশালী করে `"private, no-store"` এবং `projects/me` `private, no-store` + `nosniff` যাচাই যুক্ত।
- **যাচাই**: `53/53` unit (`scripts/boz-access.test.ts`-এ Batch 88 গার্ড টেস্টসহ), scoped ESLint `SCOPED_LINT_OK`, `tsc --noEmit` (`TSC_EXIT=0`, `1m43s`; অসম্পূর্ণ `.next/dev/types/*` `var/boz-88-stale-types/*.orig`-এ সরানোর পর), isolated webpack build `364/364` (`var/boz-build88.log`, `BUILD_EXIT=0`), `120/120` API/DB+Chrome (`92`+`28`, `SCREEN 360/768/1440 overflow 0`, `var/boz-88b-it.log`, `IT_EXIT=0`), পূর্ণ ESLint (`0 errors, 197 warnings`, `var/boz-lint88.log`, `LINT_EXIT=0`)। BOZ ম্যাট্রিক্স অপরিবর্তিত (`VERIFIED 6`, `PARTIAL 30`, `BLOCKED 17`, `NOT STARTED 0`; রিলিজ `BLOCKED`)।

## অগ্রগতি • ব্যাচ ৮৭ • ২৬ ডিসেম্বর ২০২৬

[বর্তমান অবস্থা ও কাজের তালিকা](boxofficezone-remaining-requirements.md) · [ফাইলের সূচি ও পর্যায়](boxofficezone-final-report.md) · [ত্রুটি](boxofficezone-bug-report.md) · [পরীক্ষা](boxofficezone-testing-report.md) · [মাইগ্রেশন](boxofficezone-database-migration-report.md) · [সিদ্ধান্ত](boxofficezone-pending-decisions.md) · [UI](boxofficezone-ui-audit.md) · [প্রকাশের প্রস্তুতি](boxofficezone-deployment-readiness.md) · [ব্যাকআপ ও MongoDB](boxofficezone-recovery.md)

**Judge ড্যাশবোর্ড stale-form বাগ, Account Roles ও MyProjects Error/Retry**:
- **`JudgeDashboardClient.tsx`**: `/api/v1/judge/submissions` ব্যর্থ হলে নীরব খালি তালিকার বদলে `loadError` + `Retry`।
- **`JudgeScoreFormPanel.tsx`**: `useEffect` dependency-তে `[submission.id]` যোগ করে বাস্তব stale-form বাগ দূর (`exhaustive-deps` warning নির্মূল), `formError` + `Retry`, এবং `handleSave`/`changeSelectionStatus`/`changeSubmissionStatus`-এ `catch` ও status revert-on-failure।
- **`AccountRolesClient.tsx`**: `GET /api/v1/account/roles` ব্যর্থতায় `loadError` + `Retry`, এবং `POST /api/v1/account/context` ব্যর্থতায় `switchError`।
- **`MyProjectsPanel.tsx`**: আগে `.catch()` ও `!res.ok` না থাকা `/api/v1/projects/me` fetch-এ `loadError` + `Retry` ও `exhaustive-deps` warning নির্মূল (মোট ১৯৯ থেকে **১৯৭ warnings**)।
- **যাচাই**: `52/52` unit (`scripts/boz-access.test.ts`-এ Batch 87 গার্ড টেস্টসহ), scoped ESLint `0 errors / 10 warnings`, `tsc --noEmit` (`TSC_EXIT=0`, `15s`), isolated webpack build `364/364` (`var/boz-build87.log`, `BUILD_EXIT=0`), `120/120` API/DB+Chrome (`92`+`28`, `SCREEN 360/768/1440 overflow 0`, `var/boz-87-it.log`, `IT_EXIT=0`), পূর্ণ ESLint (`0 errors, 197 warnings`, `var/boz-lint87.log`, `LINT_EXIT=0`)। BOZ ম্যাট্রিক্স অপরিবর্তিত (`VERIFIED 6`, `PARTIAL 30`, `BLOCKED 17`, `NOT STARTED 0`; রিলিজ `BLOCKED`)।

## অগ্রগতি • ব্যাচ ৮৬ • ২৬ ডিসেম্বর ২০২৬

[বর্তমান অবস্থা ও কাজের তালিকা](boxofficezone-remaining-requirements.md) · [ফাইলের সূচি ও পর্যায়](boxofficezone-final-report.md) · [ত্রুটি](boxofficezone-bug-report.md) · [পরীক্ষা](boxofficezone-testing-report.md) · [মাইগ্রেশন](boxofficezone-database-migration-report.md) · [সিদ্ধান্ত](boxofficezone-pending-decisions.md) · [UI](boxofficezone-ui-audit.md) · [প্রকাশের প্রস্তুতি](boxofficezone-deployment-readiness.md) · [ব্যাকআপ ও MongoDB](boxofficezone-recovery.md)

**কোর Organizer লেজার ও On-Demand Payout FX Fail-Closed এবং Support `alert()` নির্মূল**:
- **কোর লেজার ও API (৭টি ফাইল)**: `src/lib/server/organizer-expenses.ts` (`OrganizerExpenseRateUnavailableError`), `src/lib/server/organizer-transactions.ts` (`OrganizerTransactionRateUnavailableError`) — সব নীরব `?? 1` FX fallback অপসারণ; `organizer/expenses`, `organizer/transactions`, `organizer/on-demand-payout` ও `admin/refund-requests` রুটগুলোতে `503 RATE_UNAVAILABLE` + `Cache-Control: private, no-store`; `src/lib/server/payouts.ts` (`approvePayout`) নতুন error ম্যাপ করে। (দ্রষ্টব্য: `festival-currency.ts` ইচ্ছাকৃতভাবে display-only, এবং `admin/admins/route.ts` ইতিমধ্যেই `admin-login.ts`-এ `logActivity` করে।)
- **UI (৭টি ফাইল)**: `orgTransactionsShared.tsx` (`useOrganizerTransactions` এখন `loadError` + `reload` রিটার্ন করে), `OrgTransactionsPanel`, `OrgReportsPanel`, `OrgFinanceOverviewPanel` ও `OrgPayoutsPanel`-এ `503` সহ স্পষ্ট error + `Retry`; `SupportPanel` ও `OrgSupportPanel`-এ `alert()` সরিয়ে inline `replyError`।
- **যাচাই**: `51/51` unit (`scripts/boz-access.test.ts`-এ Batch 86 গার্ড টেস্টসহ), scoped ESLint `0 errors / 0 warnings`, `tsc --noEmit` (`TSC_EXIT=0`, `24s`; `admin/refund-requests`-এর Prisma 7 টাইপ ঠিক করার পর), isolated webpack build `364/364` (`var/boz-build86.log`, `BUILD_EXIT=0`), `120/120` API/DB+Chrome (`92`+`28`, `SCREEN 360/768/1440 overflow 0`, `var/boz-86-it.log`, `IT_EXIT=0`), পূর্ণ ESLint (`0 errors, 199 warnings`, `var/boz-lint86.log`, `LINT_EXIT=0`)। BOZ ম্যাট্রিক্স অপরিবর্তিত (`VERIFIED 6`, `PARTIAL 30`, `BLOCKED 17`, `NOT STARTED 0`; রিলিজ `BLOCKED`)।

## অগ্রগতি • ব্যাচ ৮৫ • ২৬ ডিসেম্বর ২০২৬

[বর্তমান অবস্থা ও কাজের তালিকা](boxofficezone-remaining-requirements.md) · [ফাইলের সূচি ও পর্যায়](boxofficezone-final-report.md) · [ত্রুটি](boxofficezone-bug-report.md) · [পরীক্ষা](boxofficezone-testing-report.md) · [মাইগ্রেশন](boxofficezone-database-migration-report.md) · [সিদ্ধান্ত](boxofficezone-pending-decisions.md) · [UI](boxofficezone-ui-audit.md) · [প্রকাশের প্রস্তুতি](boxofficezone-deployment-readiness.md) · [ব্যাকআপ ও MongoDB](boxofficezone-recovery.md)

**Wishlist Revert-on-Failure, Accounts/Notification Data-Loss গার্ড, Judging Variants ও বাস্তব Submissions Export**:
- **Wishlists (২টি ফাইল)**: `WishlistPanel.tsx` (`loadError`+Retry, `actionError` ও ৫টি mutation-এ optimistic revert-on-failure), `OrgWishlistPanel.tsx` (`actionError` ও ৫টি mutation-এ optimistic revert-on-failure)।
- **Data-Loss ও সেভ গার্ড (৩টি ফাইল)**: `OrgAccountsSetupPanel.tsx` (`settingsLoadError`+Retry, stuck `"Loading…"` দূর, লোড ব্যর্থতায় ফাঁকা ফর্ম দিয়ে সেভড PayPal/ব্যাংক/UPI মুছে যাওয়া ঠেকাতে Save নিষ্ক্রিয়, transactions/membership error check), `OrgNotificationsPanel.tsx` ও `NotificationsPanel.tsx` (`loadError`+Retry, Save নিষ্ক্রিয় ও `PATCH` ব্যর্থতায় `saveError`)।
- **Judging ও বাস্তব Export (২টি ফাইল)**: `OrgManageJudgesPanel.tsx` (judging form variants লোড ব্যর্থতায় `setSaveError`), `SubmissionsPanel.tsx` (ভুয়া `alert("Exported submissions list...")` সরিয়ে `transactionsShared`-এর মাধ্যমে বাস্তব CSV/Excel/PDF ডাউনলোড ও inline `exportError`)।
- **যাচাই**: `50/50` unit (`scripts/boz-access.test.ts`-এ Batch 85 গার্ড টেস্টসহ), scoped ESLint `0 errors / 1 warning`, `tsc --noEmit` (`TSC_EXIT=0`, `16s`), isolated webpack build `364/364` (`var/boz-build85.log`, `BUILD_EXIT=0`), `120/120` API/DB+Chrome (`92`+`28`, `SCREEN 360/768/1440 overflow 0`, `var/boz-85-it.log`, `IT_EXIT=0`), পূর্ণ ESLint (`0 errors, 199 warnings`, `var/boz-lint85.log`, `LINT_EXIT=0`)। BOZ ম্যাট্রিক্স অপরিবর্তিত (`VERIFIED 6`, `PARTIAL 30`, `BLOCKED 17`, `NOT STARTED 0`; রিলিজ `BLOCKED`)।

## অগ্রগতি • ব্যাচ ৮৪ • ২৬ ডিসেম্বর ২০২৬

[বর্তমান অবস্থা ও কাজের তালিকা](boxofficezone-remaining-requirements.md) · [ফাইলের সূচি ও পর্যায়](boxofficezone-final-report.md) · [ত্রুটি](boxofficezone-bug-report.md) · [পরীক্ষা](boxofficezone-testing-report.md) · [মাইগ্রেশন](boxofficezone-database-migration-report.md) · [সিদ্ধান্ত](boxofficezone-pending-decisions.md) · [UI](boxofficezone-ui-audit.md) · [প্রকাশের প্রস্তুতি](boxofficezone-deployment-readiness.md) · [ব্যাকআপ ও MongoDB](boxofficezone-recovery.md)

**ফিনান্স, পেআউট, পেমেন্ট-সেটআপ, রিপোর্ট, মার্কেটিং ও হোম-সার্চ Error/Retry ও Data-Loss সুরক্ষা**:
- **Organizer (৪টি ফাইল)**: `OrgRefundsPanel.tsx` (`503 RATE_UNAVAILABLE` সহ ব্যর্থ লোডে স্পষ্ট error+Retry), `OrgExpensesPanel.tsx` (`loadError`+Retry), `OrgFinanceOverviewPanel.tsx` (তিনটি লোডের ব্যর্থতায় `$0` আয়-ব্যয় না দেখিয়ে `loadError`+Retry), `OrgPayoutsPanel.tsx` (ভুয়া `$0.00` ব্যালান্স না দেখিয়ে `loadError`+Retry)।
- **Creator ও Shared (৩টি ফাইল)**: `PaymentSetupPanel.tsx` (লোড ব্যর্থ হলে ফাঁকা ফর্ম দিয়ে সেভড PayPal/ব্যাংক/UPI মুছে যাওয়া ঠেকাতে `loadError`+Retry ও Save নিষ্ক্রিয় — বাস্তব data-loss গার্ড!), `ReportsPanel.tsx` (`loadError`+Retry ও `set-state-in-effect` eslint-disable অপসারণ), `MarketingServicesPanel.tsx` (`loadError`+Retry, `window.alert` সরিয়ে inline `actionError`/`actionNotice`, `loadBookings()` রিফ্রেশ ও `catch`)।
- **Admin (১টি ফাইল)**: `AdminHomeManagementPanel.tsx` (Add picker সার্চে `!r.ok`/`catch` হলে নীরব `[]`-এর বদলে `searchError`)।
- **যাচাই**: `49/49` unit (`scripts/boz-access.test.ts`-এ Batch 84 গার্ড টেস্টসহ), scoped ESLint `0 errors / 0 warnings`, `tsc --noEmit` (`TSC_EXIT=0`, `16s`), isolated webpack build `364/364` (`var/boz-build84.log`, `BUILD_EXIT=0`), `120/120` API/DB+Chrome (`92`+`28`, `SCREEN 360/768/1440 overflow 0`, `var/boz-84-it.log`, `IT_EXIT=0`), পূর্ণ ESLint (`0 errors, 199 warnings`, `var/boz-lint84.log`, `LINT_EXIT=0`)। BOZ ম্যাট্রিক্স অপরিবর্তিত (`VERIFIED 6`, `PARTIAL 30`, `BLOCKED 17`, `NOT STARTED 0`; রিলিজ `BLOCKED`)।

## অগ্রগতি • ব্যাচ ৮৩ • ২৬ ডিসেম্বর ২০২৬

[বর্তমান অবস্থা ও কাজের তালিকা](boxofficezone-remaining-requirements.md) · [ফাইলের সূচি ও পর্যায়](boxofficezone-final-report.md) · [ত্রুটি](boxofficezone-bug-report.md) · [পরীক্ষা](boxofficezone-testing-report.md) · [মাইগ্রেশন](boxofficezone-database-migration-report.md) · [সিদ্ধান্ত](boxofficezone-pending-decisions.md) · [UI](boxofficezone-ui-audit.md) · [প্রকাশের প্রস্তুতি](boxofficezone-deployment-readiness.md) · [ব্যাকআপ ও MongoDB](boxofficezone-recovery.md)

**FX Fail-Closed Refunds/Tickets, Error-Message Hardening ও False-Success/Silent-Mutation UI সংশোধন**:
- **API নিরাপত্তা ও মুদ্রা (৪টি রুট)**: `organizer/refunds/route.ts`-এ নীরব `?? 1` FX fallback সরিয়ে fail-closed `503 RATE_UNAVAILABLE` + `Cache-Control: private, no-store`; `organizer/tickets/route.ts`-এ `usdRate` nullable (ভুল `1:1` গুণ বন্ধ); `account/set-password/route.ts` ও `organizer/festivals/archive-and-reset/route.ts`-এ কাঁচা `err.message` লিক বন্ধ।
- **Creator ও Organizer UI (৭টি ফাইল)**: `SubmissionsPanel.tsx` (ব্যর্থ `/api/v1/reviews`-এ ভুয়া `"has been submitted"` alert বন্ধ + inline `reviewError`, `loadError`+Retry ও `handleToggleArchive` revert-on-failure), `TicketsPanel.tsx` (`loadError`+Retry), `ReviewsPanel.tsx` (`loadError`+Retry, `submitError`, edit/delete revert-on-failure), `OrgDownloadApprovalsPanel.tsx` (`loadError`+Retry ও `download`/`screener` catch), `OrgOnlineScreeningPanel.tsx` (`loadError`+Retry, delete/remove/reorder revert-on-failure ও `copyLink` error), `OrgMyTicketsPanel.tsx` (nullable `usdRate`-এ USD fallback প্রদর্শন ও `!res.ok` error), `ResultsPanel.tsx:776` (`alt=""` — repo-এর একমাত্র `jsx-a11y/alt-text` warning নির্মূল)।
- **যাচাই**: `48/48` unit (`scripts/boz-access.test.ts`-এ Batch 83 গার্ড টেস্টসহ), পূর্ণ ESLint (`0 errors, 199 warnings`, `var/boz-lint83.log`, `LINT_EXIT=0`), `tsc --noEmit` (`exit 0`, `--max-old-space-size=3584`), isolated webpack build `364/364` (`var/boz-build83.log`, `BUILD_EXIT=0`), `120/120` API/DB+Chrome (`92`+`28`, `SCREEN 360/768/1440 overflow 0`, `var/boz-83-it.log`, `IT_EXIT=0`)। BOZ ম্যাট্রিক্স অপরিবর্তিত (`VERIFIED 6`, `PARTIAL 30`, `BLOCKED 17`, `NOT STARTED 0`; রিলিজ `BLOCKED`)।

## অগ্রগতি • ব্যাচ ৮২ • ২৬ ডিসেম্বর ২০২৬

[বর্তমান অবস্থা ও কাজের তালিকা](boxofficezone-remaining-requirements.md) · [ফাইলের সূচি ও পর্যায়](boxofficezone-final-report.md) · [ত্রুটি](boxofficezone-bug-report.md) · [পরীক্ষা](boxofficezone-testing-report.md) · [মাইগ্রেশন](boxofficezone-database-migration-report.md) · [সিদ্ধান্ত](boxofficezone-pending-decisions.md) · [UI](boxofficezone-ui-audit.md) · [প্রকাশের প্রস্তুতি](boxofficezone-deployment-readiness.md) · [ব্যাকআপ ও MongoDB](boxofficezone-recovery.md)

**অবশিষ্ট Admin, Organizer ও Creator প্যানেলে সম্পূর্ণ Error/Retry ও Revert-on-Failure UI**:
- **Admin (৫টি ফাইল)**: `AdminAlertsPanel`, `AdminFeaturedContentPanel`, `AdminReviewCriteriaPanel`, `AdminSupportPanel` (তালিকা + ডিটেইল `detailError` + `Back to tickets` + inline `actionError`, `alert()` অপসারণ) এবং `AdminWalletPanel` (`HistoryRows` error + Retry)।
- **Organizer (২টি ফাইল)**: `InviteCreditCheckoutPanel` (`plansError` + Retry) ও `OrgReviewsPanel` (`loadError` + Retry ও `handleSaveReply`/`handleToggleVisibility`/`handleDelete` revert-on-failure)।
- **Creator (৫টি ফাইল)**: `LaurelsPanel`, `PayoutsPanel`, `ResultsPanel`, `TransactionsPanel` ও `WithdrawPanel` (`loadError` + Retry; `WithdrawPanel`-এ `selectMethod` revert-on-failure)। (ঐচ্ছিক ড্যাশবোর্ড প্রোমো রেল — `featuredProjects`, `recommended`, `featuredFestivals` — ইচ্ছাকৃতভাবে খালি থাকলে লুকিয়ে থাকে।)
- **যাচাই**: `47/47` unit (`scripts/boz-access.test.ts`-এ নতুন গার্ড টেস্টসহ), পূর্ণ ESLint (`0 errors, 200 warnings`, `var/boz-lint82.log`, `LINT_EXIT=0`), `tsc --noEmit` (`exit 0`, `--max-old-space-size=3584`; `var/boz-82-stale-types/*.orig` সরানোর পর পরিষ্কার), isolated webpack build `364/364` (`var/boz-build82.log`, `BUILD_EXIT=0`), `120/120` API/DB+Chrome (`92`+`28`, `SCREEN 360/768/1440 overflow 0`, `var/boz-82-it.log`, `IT_EXIT=0`)। BOZ ম্যাট্রিক্স অপরিবর্তিত (`VERIFIED 6`, `PARTIAL 30`, `BLOCKED 17`, `NOT STARTED 0`; রিলিজ `BLOCKED`)।

## অগ্রগতি • ব্যাচ ৮১ • ২৬ ডিসেম্বর ২০২৬

[বর্তমান অবস্থা ও কাজের তালিকা](boxofficezone-remaining-requirements.md) · [ফাইলের সূচি ও পর্যায়](boxofficezone-final-report.md) · [ত্রুটি](boxofficezone-bug-report.md) · [পরীক্ষা](boxofficezone-testing-report.md) · [মাইগ্রেশন](boxofficezone-database-migration-report.md) · [সিদ্ধান্ত](boxofficezone-pending-decisions.md) · [UI](boxofficezone-ui-audit.md) · [প্রকাশের প্রস্তুতি](boxofficezone-deployment-readiness.md) · [ব্যাকআপ ও MongoDB](boxofficezone-recovery.md)

**অবশিষ্ট সব ২৯টি `SkeletonList` Admin প্যানেলে সম্পূর্ণ Error/Retry ও Revert-on-Failure UI**:
- পুরো Admin ড্যাশবোর্ডে `SkeletonList` + `fetch(` থাকা অবশিষ্ট সব **২৯টি** প্যানেল (`AdminAccreditationTypesPanel`, `AdminActivityLogsPanel`, `AdminAdminLogsPanel`, `AdminAutoMembershipPanel`, `AdminBrandLogosPanel`, `AdminCartSuggestionsPanel`, `AdminCategoryPagesPanel`, `AdminChatbotPanel`, `AdminCreatorsPanel`, `AdminDashboardBannersPanel`, `AdminDashboardPanel`, `AdminDeadlineWaiversPanel`, `AdminDesignCatalogPanel`, `AdminDesignServicesPanel`, `AdminEventTaxonomyPanel`, `AdminFeedbackPanel`, `AdminInviteCreditPurchasesPanel`, `AdminMarketingRequestsPanel`, `AdminMembershipCouponsPanel`, `AdminMembershipsPanel`, `AdminNewsPanel`, `AdminPartnersPanel`, `AdminProjectTaxonomyPanel`, `AdminRolesPanel`, `AdminSocialMediaPanel`, `AdminSponsorshipsPanel`, `AdminTestimonialsPanel`, `AdminUrlChangeRequestsPanel`, `AdminVerificationsPanel`) আপগ্রেড করা হয়েছে।
- এখন আর একটি `SkeletonList` Admin প্যানেলও নীরবে খালি তালিকা দেখায় না বা লোড ব্যর্থতায় অনন্ত skeleton-এ আটকে থাকে না; `AdminCreatorsPanel` ডিটেইলে `detailError` + `Back to Creators`, `AdminDesignCatalogPanel`-এ `alert()` সরিয়ে `actionError`, এবং `move`/`toggle`/`remove` অ্যাকশনে revert-on-failure + `actionError` যুক্ত হয়েছে।
- **যাচাই**: `46/46` unit (`scripts/boz-access.test.ts`-এ ২৯ প্যানেলের নতুন গার্ড টেস্টসহ), `tsc --noEmit` (`exit 0`, `--max-old-space-size=3584`, `17s`), isolated webpack build `364/364` (`var/boz-build81.log`, `BUILD_EXIT=0`), `120/120` API/DB+Chrome (`92`+`28`, `SCREEN 360/768/1440 overflow 0`, `var/boz-81b-it.log`, `IT_EXIT=0`; প্রথম রান `var/boz-81-it.log`-এ পরিচিত transient PGlite `25P02` দেখা গিয়েছিল), পূর্ণ ESLint (`--ignore-pattern var/** --ignore-pattern src/generated/**`, `0 errors, 200 warnings`, `var/boz-lint81.log`, `LINT_EXIT=0`)। BOZ ম্যাট্রিক্স অপরিবর্তিত (`VERIFIED 6`, `PARTIAL 30`, `BLOCKED 17`, `NOT STARTED 0`; রিলিজ `BLOCKED`)।

## অগ্রগতি • ব্যাচ ৮০ • ২৬ ডিসেম্বর ২০২৬

[বর্তমান অবস্থা ও কাজের তালিকা](boxofficezone-remaining-requirements.md) · [ফাইলের সূচি ও পর্যায়](boxofficezone-final-report.md) · [ত্রুটি](boxofficezone-bug-report.md) · [পরীক্ষা](boxofficezone-testing-report.md) · [মাইগ্রেশন](boxofficezone-database-migration-report.md) · [সিদ্ধান্ত](boxofficezone-pending-decisions.md) · [UI](boxofficezone-ui-audit.md) · [প্রকাশের প্রস্তুতি](boxofficezone-deployment-readiness.md) · [ব্যাকআপ ও MongoDB](boxofficezone-recovery.md)

**৬টি উচ্চ-ট্রাফিক Admin প্যানেলে স্পষ্ট Error, Retry ও Mutation-Failure UI**:
- **`AdminPayoutsPanel.tsx` ও `AdminCreatorPayoutsPanel.tsx`**: `usePanelRequest`-এর `failed` অবস্থা হ্যান্ডেল করে নীরব খালি তালিকার বদলে error + Retry যোগ; `OrganizerPayoutModal` ও `CreatorPayoutModal`-এর stuck `<SkeletonList />` দূর; `bulk` আংশিক ব্যর্থতায় সঠিক `failedItems[0]?.message` ও `actionError` প্রদর্শন; `TextModal` ব্যর্থতায় খোলা থেকে inline error দেখায়; `generateMonthly`/`generateForFestival`/`generateAuto` ও `loadEndedFestivals`-এ `catch`/error যোগ।
- **`AdminRefundsPanel.tsx`, `AdminSubmissionsPanel.tsx`, `AdminDonationsPanel.tsx`**: `!r.ok` / network error হলে নীরব খালি তালিকার বদলে স্পষ্ট `loadError` + Retry; `AdminDonationsPanel`-এ `window.alert` সরিয়ে inline `actionError` ও `catch`।
- **`AdminFestivalsPanel.tsx`**: তালিকা লোড `loadError` + Retry, `openFestival` ব্যর্থতায় stuck `<SkeletonList />` দূর করে `detailError` + Retry + `Back to Festivals`, এবং `patch()` ব্যর্থতায় তালিকা ও ডিটেইল দুই জায়গায় `actionError`।
- **যাচাই**: `8/8` preview/archive, `45/45` unit (`scripts/boz-access.test.ts`-এ নতুন টেস্টসহ), `tsc --noEmit` (`exit 0`, `--max-old-space-size=3584`), isolated webpack build `364/364` (`var/boz-build80.log`), `120/120` API/DB+Chrome (`92`+`28`, `SCREEN 360/768/1440 overflow 0`, `var/boz-80-it.log`), পূর্ণ ESLint (`0 errors, 200 warnings`, `var/boz-lint80.log`)। BOZ ম্যাট্রিক্স অপরিবর্তিত (`VERIFIED 6`, `PARTIAL 30`, `BLOCKED 17`, `NOT STARTED 0`; রিলিজ `BLOCKED`)।

## অগ্রগতি • ব্যাচ ৭৯ • ২৬ ডিসেম্বর ২০২৬

[বর্তমান অবস্থা ও কাজের তালিকা](boxofficezone-remaining-requirements.md) · [ফাইলের সূচি ও পর্যায়](boxofficezone-final-report.md) · [ত্রুটি](boxofficezone-bug-report.md) · [পরীক্ষা](boxofficezone-testing-report.md) · [মাইগ্রেশন](boxofficezone-database-migration-report.md) · [সিদ্ধান্ত](boxofficezone-pending-decisions.md) · [UI](boxofficezone-ui-audit.md) · [প্রকাশের প্রস্তুতি](boxofficezone-deployment-readiness.md) · [ব্যাকআপ ও MongoDB](boxofficezone-recovery.md)

**গ্লোবাল প্রাইভেট API ক্যাশ গার্ড (`next.config.ts`) ও Admin Finance/Users/Tickets Error+Retry**:
- **`next.config.ts` `headers()` (গ্লোবাল নিরাপত্তা হেডার)**: `/api/v1/:path*`-এ `X-Content-Type-Options: nosniff` এবং `/api/v1/{admin,organizer,creator,judge,account}/:path*` ও `/api/auth/:path*`-এ `Cache-Control: private, no-store` যোগ করা হয়েছে (একই সাথে ১০৭টি admin, ২২টি organizer এবং creator/judge/account/auth রুটের ফাঁক বন্ধ হয়েছে; পাবলিক ক্যাটালগ ক্যাশিং অক্ষত)।
- **Admin UI Error + Retry ও inline `PATCH` error**: `AdminWalletPanel.tsx`, `AdminUsersPanel.tsx` ও `AdminTicketsPanel.tsx`-এ `!r.ok` / network error হলে নীরবে খালি তালিকা দেখানোর বদলে স্পষ্ট error + Retry এবং `PATCH` ব্যর্থ হলে inline `actionError` ব্যানার যুক্ত হয়েছে।
- **যাচাই**: `44/44` unit, `tsc --noEmit` (`exit 0`), isolated webpack build `364/364` (`var/boz-build79.log`), `120/120` API/DB+Chrome (`92`+`28`, `SCREEN 360/768/1440 overflow 0`, `var/boz-79-it.log`), পূর্ণ ESLint (`0 errors, 200 warnings`, `var/boz-lint79.log`)। BOZ ম্যাট্রিক্স অপরিবর্তিত: `VERIFIED 6`, `PARTIAL 30`, `BLOCKED 17`, `NOT STARTED 0` (রিলিজ `BLOCKED`)।

## অগ্রগতি • MongoDB Atlas স্টেজিং আমদানি (২৬ ডিসেম্বর ২০২৬)

`dev:ui` বন্ধ করে পোস্ট-ব্যাচ-৭৬ নতুন ব্যাকআপ নেওয়া হয়েছে (`physical-2026-12-26T11-25-46-475Z.boz`, `preview-2026-12-26T11-25-52-235Z.boz`, `mongo-2026-12-26T11-26-30-311Z.boz`) এবং মালিকের অনুমোদিত MongoDB Atlas ক্লাস্টারে দুটি পৃথক, অমার্জড `boz_stage_*` ডেটাবেসে যাচাইকৃত readback-সহ ইমপোর্ট সম্পন্ন হয়েছে:
- `boz_stage_342f63060d23483fcedc3741`: `159` tables, **`903`** docs, `298` indexes (নতুন ৪টি `platform_setting` নীতি কলামসহ)।
- `boz_stage_61e3510ba93033638006fddf`: `159` tables, **`28`** docs, `298` indexes (পুরোনো কপি আলাদা)।
কোনো URI/পাসওয়ার্ড ফাইল বা লগে রাখা হয়নি (মালিককে পাসওয়ার্ড rotate করার পরামর্শ দেওয়া হয়েছে)। লাইভ অ্যাপ এখনো PostgreSQL-এ রয়েছে (`BOZ-28` `PARTIAL`)।

## অগ্রগতি • ব্যাচ ৭৮ • ২৬ ডিসেম্বর ২০২৬

[বর্তমান অবস্থা ও কাজের তালিকা](boxofficezone-remaining-requirements.md) · [ফাইলের সূচি ও পর্যায়](boxofficezone-final-report.md) · [ত্রুটি](boxofficezone-bug-report.md) · [পরীক্ষা](boxofficezone-testing-report.md) · [মাইগ্রেশন](boxofficezone-database-migration-report.md) · [সিদ্ধান্ত](boxofficezone-pending-decisions.md) · [UI](boxofficezone-ui-audit.md) · [প্রকাশের প্রস্তুতি](boxofficezone-deployment-readiness.md) · [ব্যাকআপ ও MongoDB](boxofficezone-recovery.md)

**ইনভয়েস PDF নিরাপত্তা (`BOZ-15`), ইভেন্ট-টাইপ সীমা (`BOZ-52`) ও Admin Error/Retry উন্নতি**:
- **`BOZ-15` (invoice PDF ও transactions privacy)**: সব ৫টি invoice PDF রুটে (`organizer/membership/invoice/[id]`, `creator/membership/invoice/[id]`, `marketing/bookings/[id]/invoice`, `submissions/[id]/invoice`, `tickets/[id]/invoice`) `Cache-Control: private, no-store` ও `X-Content-Type-Options: nosniff` যোগ করা হয়েছে; `marketing/bookings/[id]/invoice`-এ টিম সদস্যদের জন্য `role: "creator"` ও `userId: creatorId` সীমাবদ্ধ করে ব্যক্তিগত বুকিং বিচ্ছিন্ন করা হয়েছে; দুই `transactions` রুটেও `Cache-Control: private, no-store` যোগ হয়েছে।
- **`BOZ-52` (ইভেন্ট-টাইপ সীমা `1`/`3`/unlimited)**: `organizer/festivals/mine/route.ts`-এ silent `.slice()` সরিয়ে dedupe (`[...new Set(...)]`) ও স্পষ্ট `403 EVENT_TYPE_LIMIT_REACHED` চালু করা হয়েছে।
- **Admin UI Error + Retry**: `AdminVideoStoragePanel.tsx` (`QuotaCard` load/save error + Retry, main overview ও list `!r.ok` handling; `useCallback`/`setTimeout` দিয়ে `set-state-in-effect` ও `exhaustive-deps` পরিষ্কার) এবং `AdminMarketingCatalogPanel.tsx` (`load` `!r.ok` + Retry ও `updateCurrency`/`deleteService` inline error)।
- **যাচাই**: `44/44` unit, `tsc --noEmit` (`exit 0`), isolated webpack build `364/364` (`var/boz-build78b.log`), `120/120` API/DB+Chrome (`92`+`28`, `PASS 44`-এ PDF ও দুই `transactions` হেডার যাচাইকৃত, `var/boz-78b-it.log`), পূর্ণ ESLint (`0 errors, 200 warnings`, `var/boz-lint78b.log`)। BOZ ম্যাট্রিক্স: `VERIFIED 6`, `PARTIAL 30` (`BOZ-52` এখন `PARTIAL`), `BLOCKED 17`, `NOT STARTED 0` (রিলিজ `BLOCKED`)।

## অগ্রগতি • ব্যাচ ৭৭ • ২৬ ডিসেম্বর ২০২৬

[বর্তমান অবস্থা ও কাজের তালিকা](boxofficezone-remaining-requirements.md) · [ফাইলের সূচি ও পর্যায়](boxofficezone-final-report.md) · [ত্রুটি](boxofficezone-bug-report.md) · [পরীক্ষা](boxofficezone-testing-report.md) · [মাইগ্রেশন](boxofficezone-database-migration-report.md) · [সিদ্ধান্ত](boxofficezone-pending-decisions.md) · [UI](boxofficezone-ui-audit.md) · [প্রকাশের প্রস্তুতি](boxofficezone-deployment-readiness.md) · [ব্যাকআপ ও MongoDB](boxofficezone-recovery.md)

**সমসাময়িক রেস-কন্ডিশন ও নিরাপত্তা কঠোরকরণ (`BOZ-32`, `BOZ-33`, `BOZ-39`, `BOZ-51`)**:
- **`BOZ-33` (atomic ভিডিও কোটা রিজার্ভেশন)**: `creator-storage.ts` এখন unattached `project`/`project-pending` `VideoAsset` যোগ করে কোটা গণনা করে; `video-assets.ts` (`reserveAndIssueProjectVideoUpload`) `SELECT ... FOR UPDATE` লকের ভেতরে কোটা যাচাই করে `project-pending` placeholder রাখে এবং Bunny ব্যর্থ হলে রোলব্যাক/রিফান্ড করে; `video-cleanup.ts` ১৫ মিনিটের বেশি পুরোনো orphan reservation পরিষ্কার করে।
- **`BOZ-51` (ফেস্টিভ্যাল publish সীমা লক)**: `organizer/festivals/mine/route.ts`-এ `$transaction`-এর ভেতরে `user` row `FOR UPDATE` লক করে `publishedAt` ও `getFestivalCreationQuota` পুনঃযাচাই (`FestivalLimitError` → `403 FESTIVAL_LIMIT_REACHED`)।
- **`BOZ-32` (`streaming-plan` ক্রয় নিরাপত্তা)**: `organizer/streaming-plan/purchase/route.ts`-এ `confirmRazorpayCapture`, `paypalOrderId`/`razorpayPaymentId` replay গার্ড (`409 PAYMENT_ALREADY_USED`), `user` row `FOR UPDATE` লক এবং atomic `increment`।
- **`BOZ-39` (purge নিরাপত্তা re-check)**: `account-deletion.ts`-এর `runAccountPurgeSweep()` ডিলিট করার আগে পুনরায় `isAdmin`, `creatorWalletDebt`, `organizerWalletDebt` ও `liveFestivals` যাচাই করে (`skipped` কাউন্টসহ)।
- **Admin UI ফিক্স**: `AdminInviteCreditsPanel.tsx` ও `AdminPlanComparisonPanel.tsx`-এ GET ব্যর্থ হলে stuck `<SkeletonList />` দূর করে স্পষ্ট error + Retry।
- **যাচাই**: `43/43` unit, `tsc --noEmit` (`exit 0`), isolated webpack build `364/364` (`var/boz-build77.log`), `120/120` API/DB+Chrome (`92`+`28`, নতুন `PASS 25` `[201, 409]` ও `PASS 57` `[201, 409]`, `SCREEN 360/768/1440 overflow 0`, `var/boz-77-it.log`), পূর্ণ ESLint (`0 errors, 200 warnings`, `var/boz-lint77.log`)। BOZ ম্যাট্রিক্স: `VERIFIED 6`, `PARTIAL 29`, `BLOCKED 18`, `NOT STARTED 0` (`BOZ-32`, `BOZ-33`, `BOZ-51` এখন `PARTIAL`; রিলিজ `BLOCKED`)।

## অগ্রগতি • ব্যাচ ৭৬ • ২৬ ডিসেম্বর ২০২৬

[বর্তমান অবস্থা ও কাজের তালিকা](boxofficezone-remaining-requirements.md) · [ফাইলের সূচি ও পর্যায়](boxofficezone-final-report.md) · [ত্রুটি](boxofficezone-bug-report.md) · [পরীক্ষা](boxofficezone-testing-report.md) · [মাইগ্রেশন](boxofficezone-database-migration-report.md) · [সিদ্ধান্ত](boxofficezone-pending-decisions.md) · [UI](boxofficezone-ui-audit.md) · [প্রকাশের প্রস্তুতি](boxofficezone-deployment-readiness.md) · [ব্যাকআপ ও MongoDB](boxofficezone-recovery.md)

**সুপার অ্যাডমিন বাণিজ্যিক নীতি ও প্রাইসিং কন্ট্রোল সেন্টার সম্পন্ন**। মালিকের নির্দেশ অনুযায়ী সব পরিবর্তনযোগ্য বাণিজ্যিক ও রিটেনশন নীতি সুপার অ্যাডমিনের নিয়ন্ত্রণে আনা হয়েছে:
- **নতুন additive মাইগ্রেশন (`20261226000100_commercial_policy_controls`)**: `platform_setting`-এ ৪টি কলাম যোগ হয়েছে (`ticketNonProtectedWindowHours: 24`, `ticketProtectedWindowDaysBeforeEvent: 7`, `ticketNonProtectedProcessingFeePct: 5`, `accountDeletionGraceDays: 7`) এবং `scripts/preview-schema.mjs`-এ allowlist করা হয়েছে (বিদ্যমান ডেফল্ট অপরিবর্তিত)।
- **লাইভ বান্ডেলড আপগ্রেড সিঙ্ক (`BOZ-48`)**: `submissions/{paypal,razorpay}/create-order`, `submissions/route.ts`, `CartClient`, `SubmissionCheckoutClient` ও `SubmitToFestivalModal` (`src/lib/useCreatorUpgradePrices.ts`) এখন আর হার্ডকোডেড `MEMBERSHIP_UPGRADE_PRICE` ব্যবহার করে না — সুপার অ্যাডমিন Creator মাসিক দাম বদলালে checkout/cart/মোডালেও তাৎক্ষণিক কার্যকর হয়।
- **নতুন Super Admin API ও audit logging**: `src/app/api/v1/admin/policies/route.ts` (`requireSuperAdmin()`, `Cache-Control: private, no-store`, atomic `$transaction`); `admin/pricing/{membership,streaming-plan}` (`GET` defaults/customized, `PUT` bounds + audit log, `DELETE` reset with `pricing: delete`); `admin/plan-limits` ও `admin/invite-credits/{plans,limits}` audit log; `src/lib/activity-log.ts`-এ ৮টি নতুন action key; `admin/finance/protection-fee`, `ticket-cancellation.ts`, `account-deletion.ts`, `festivals/[slug]/ticket/[id]{,/cancel}`, `admin/tickets/[id]/refund`, `organizer/tickets/attendees/[id]`, `TicketCancelClient` ও `RefundModal` এখন লাইভ নীতি পড়ে।
- **Admin UI উন্নতি**: `AdminPricingPanel` (`Pricing & Policies`, `Custom override`/`Built-in default` ব্যাজ, `Reset`, `Super Admin Commercial & Retention Policies` কার্ড, সম্পর্কিত কন্ট্রোলের quick links), `AdminProtectionFeePanel` (Refund Cutoffs কার্ডে window hours/days ও processing fee %), এবং `AdminPricingPanel`/`AdminProtectionFeePanel`/`AdminFeeSettingsPanel`/`AdminPaymentProcessingPanel`-এ stuck skeleton দূর করে স্পষ্ট error + Retry।
- **যাচাই**: `prisma generate` (`7.8.0`), `boz-preview` (`5/5`), `boz-migrations` (`204` migration, `14` পরিচিত legacy অমিল), `42/42` unit, `tsc --noEmit` (`exit 0`), isolated webpack build `364/364` (`var/boz-build76.log`), `118/118` API/DB+Chrome (`90`+`28`, নতুন `PASS 24` ও `PASS 108`, `var/boz-76-it.log`), পূর্ণ ESLint (`0 errors, 200 warnings`, `var/boz-lint76.log`), নতুন প্রমাণ ছবি [admin-pricing-policies-1440.png](boz-evidence/admin-pricing-policies-1440.png) (`58`টি PNG)।

## অগ্রগতি • ব্যাচ ৭৫ • ২৬ ডিসেম্বর ২০২৬

[বর্তমান অবস্থা ও কাজের তালিকা](boxofficezone-remaining-requirements.md) · [ফাইলের সূচি ও পর্যায়](boxofficezone-final-report.md) · [ত্রুটি](boxofficezone-bug-report.md) · [পরীক্ষা](boxofficezone-testing-report.md) · [মাইগ্রেশন](boxofficezone-database-migration-report.md) · [সিদ্ধান্ত](boxofficezone-pending-decisions.md) · [UI](boxofficezone-ui-audit.md) · [প্রকাশের প্রস্তুতি](boxofficezone-deployment-readiness.md) · [ব্যাকআপ ও MongoDB](boxofficezone-recovery.md)

**প্রো সাবস্ক্রিপশন সামঞ্জস্য, তাজা ব্যাকআপ ও MongoDB 7.0.24 রিহার্সাল সম্পন্ন**। `src/lib/membership-pricing.ts`-এর `MEMBERSHIP_UPGRADE_PRICE` এখন আর hardcoded `$12/$24` নয়, বরং `PLAN_PRICING.pro.monthly` (`$14.99`) ও `PLAN_PRICING.premium.monthly` (`$39.99`) থেকে আসে (Upgrade প্যানেল ও checkout/cart/PayPal/Razorpay একই উৎস)। `src/lib/server/membership-actions.ts`-এর `getMembershipStatus()` সক্রিয় `MembershipSubscription` না থাকলে `user[membershipField(role)]`-এ fallback করে (`requireOrganizerProAccess` ও UI-র মধ্যে অমিল দূর); `scripts/boz-integration.mjs` থেকে `mockProMembership` সরিয়ে আসল DB `user.organizerMembership: "pro"` দিয়ে Chrome `manage-voting` যাচাই হয়েছে। `dev:ui` বন্ধ করে `scripts/boz-mongo.mjs`-এ নিরাপদ `inspect` কমান্ড যোগ ও ৩টি তাজা এনক্রিপ্টেড ব্যাকআপ তৈরি/যাচাই হয়েছে (`var/backups/` ও `%LOCALAPPDATA%\BoxOfficeZone\Backups\`): `physical-2026-12-25T20-10-18-508Z.boz` (১,৭৫৮ ফাইল), `preview-2026-12-25T20-11-20-357Z.boz` (১৫৯ টেবিল, ৯০৩ সারি, ১৭৭ FK, ২ sequence), এবং `mongo-2026-12-25T20-12-25-245Z.boz` (১৫৯ collection, ৯০৩ নথি, ২৯৮ index, ২ sequence)। `platform_setting`-এ আগে থেকেই tiered হার আছে (`ticketFeeProPct: 7.00`, `ticketFeePremiumPct: 5.00`, `submissionFeeProPct: 12.00`, `submissionFeePremiumPct: 10.00`, উৎসব সীমা `1`/`3`/`0` unlimited); `membership_pricing` ও `streaming_plan_pricing` ফাঁকা থাকায় `PLAN_PRICING` প্রযোজ্য। **যাচাই**: ৮/৮ preview/archive, ৪১/৪১ unit, isolated webpack build ৩৬৩/৩৬৩ (`BUILD_EXIT=0`, `var/boz-build75.log`), ১১৬/১১৬ API/DB+Chrome (`৮৯`+`২৭`, `var/boz-75-it.log`), পূর্ণ ESLint (০ error, ২০১ warning, `var/boz-lint75.log`), ৫৭টি স্ক্রিনশট। রিমোট MongoDB import বা cutover করা হয়নি (`BOZ-28`, `BOZ-45`, `BOZ-47` `PARTIAL`; রিলিজ `BLOCKED`)।

## অগ্রগতি • ব্যাচ ৭৪ • ২৬ ডিসেম্বর ২০২৬

[বর্তমান অবস্থা ও কাজের তালিকা](boxofficezone-remaining-requirements.md) · [ফাইলের সূচি ও পর্যায়](boxofficezone-final-report.md) · [ত্রুটি](boxofficezone-bug-report.md) · [পরীক্ষা](boxofficezone-testing-report.md) · [মাইগ্রেশন](boxofficezone-database-migration-report.md) · [সিদ্ধান্ত](boxofficezone-pending-decisions.md) · [UI](boxofficezone-ui-audit.md) · [প্রকাশের প্রস্তুতি](boxofficezone-deployment-readiness.md)

**স্থানীয় অডিট ও কঠোরকরণ রাউন্ড সম্পন্ন (ব্যাচ ৬৯–৭৪)**। `OrgRoleManagementPanel.tsx`-এ `canManageRoles={!teamPermissions}` যোগ করে টিম সদস্যদের জন্য `+ Create Role`, Edit, Delete ও `RoleMatrix` পরিবর্তন নিষ্ক্রিয় করা হয়েছে (`"Role editing: owner only"`); `OrgMyTicketsPanel.tsx`-এ `!canEditEmailSettings` হলে `"Settings"` (email) কার্ড লুকিয়ে ৪-কলাম গ্রিড রাখা হয়েছে; `src/app/api/v1/submissions/route.ts`-এ DB transaction ও পেমেন্ট capture-এর আগেই `preFetchedUsdRate` যাচাই (`503 RATE_UNAVAILABLE`) চালু হয়েছে। **চূড়ান্ত যাচাই**: ৮/৮ preview/archive, ৪০/৪০ unit, ২০৩ migration (১৪ নির্দিষ্ট legacy পার্থক্য), `tsc --noEmit` exit 0, isolated webpack build ৩৬৩/৩৬৩ (`var/boz-build74.log`), ১১৬/১১৬ API/DB+Chrome (`৮৯`+`২৭`, `var/boz-74-it.log`), পূর্ণ ESLint (০ error, ২০১ warning, `var/boz-lint74.log`), ৫৭টি স্ক্রিনশট। সব অবশিষ্ট ফাঁক বাইরের credentials/sandbox, Hostinger staging বা পরস্পরবিরোধী বাণিজ্যিক নীতির ওপর নির্ভরশীল (`BOZ-45`/`BOZ-47` `PARTIAL`, রিলিজ `BLOCKED`)।

## অগ্রগতি • ব্যাচ ৭৩ • ২৬ ডিসেম্বর ২০২৬

[বর্তমান অবস্থা ও কাজের তালিকা](boxofficezone-remaining-requirements.md) · [ফাইলের সূচি ও পর্যায়](boxofficezone-final-report.md) · [ত্রুটি](boxofficezone-bug-report.md) · [পরীক্ষা](boxofficezone-testing-report.md) · [মাইগ্রেশন](boxofficezone-database-migration-report.md) · [সিদ্ধান্ত](boxofficezone-pending-decisions.md) · [UI](boxofficezone-ui-audit.md) · [প্রকাশের প্রস্তুতি](boxofficezone-deployment-readiness.md)

BOZ-47 এখনও PARTIAL। **৪টি dead owner-only সাইডবার লিংক ও ২টি background `403` fetch দূর করা হয়েছে**: `navPermissionMap.ts`-এ `edit-profile`, `accounts-setup`, `ticket-setup` ও `judges-staff-email` `ownerOnly`-এ নেওয়া হয়েছে; `OrgEditProfilePanel.tsx`-এ `GET`/`PUT` `!res.ok` চেক, `403`/error + Retry ও ব্যর্থ সেভে `"Saved"`/`setUser` বন্ধ করা হয়েছে; `OrgDashboardPanel.tsx` ও `OrgManageFestivalsPanel.tsx`-এ `verification` fetch এবং `OrgMyTicketsPanel.tsx`-এ `ticket-email-settings` fetch/toggle owner-only করা হয়েছে (`!res.ok`-এ revert + error)। **যাচাই**: ৪০/৪০ unit, `tsc --noEmit` exit 0, isolated webpack build ৩৬৩/৩৬৩ (`var/boz-build73.log`), ১১৬/১১৬ API/DB+Chrome (`৮৯`+`২৭`, ৫টি owner-only সেকশন `wishlist`/`edit-profile`/`accounts-setup`/`ticket-setup`/`judges-staff-email` সরাসরি অবরুদ্ধ যাচাই সহ, `var/boz-73-it.log`), পূর্ণ ESLint (০ error, ২০১ warning, `var/boz-lint73.log`)।

## অগ্রগতি • ব্যাচ ৭২ • ২৬ ডিসেম্বর ২০২৬

[বর্তমান অবস্থা ও কাজের তালিকা](boxofficezone-remaining-requirements.md) · [ফাইলের সূচি ও পর্যায়](boxofficezone-final-report.md) · [ত্রুটি](boxofficezone-bug-report.md) · [পরীক্ষা](boxofficezone-testing-report.md) · [মাইগ্রেশন](boxofficezone-database-migration-report.md) · [সিদ্ধান্ত](boxofficezone-pending-decisions.md) · [UI](boxofficezone-ui-audit.md) · [প্রকাশের প্রস্তুতি](boxofficezone-deployment-readiness.md)

**পেআউট ও রিফান্ড FX নিরাপত্তা (`BOZ-45`)**: `src/lib/server/payouts.ts` (`usdRateMap` ও `toUsd`) এখন বিনিময় হার না পেলে `PayoutRateUnavailableError` ছোড়ে (`?? 1` নেই); `admin/payouts/[id]/route.ts`, `admin/payouts/generate/route.ts` ও `approvePayout` এখন `503 RATE_UNAVAILABLE` দেয়; `admin/refund-requests/[id]/route.ts` গেটওয়ে রিফান্ডের আগেই `clawbackUsdRate` যাচাই করে `503 RATE_UNAVAILABLE` দেয়। `webhooks/{paypal,razorpay}` দুটোই fail-closed নিশ্চিত হয়েছে। **ক্রস-রোল ও Creative UI (`BOZ-47`)**: `marketing/upgrade-quote/route.ts` creator টিম সদস্যের `role=organizer` অনুরোধ `403` দিয়ে আটকায়। `OrgLaurelCreatorPanel`, `OrgCertificateCreatorPanel`, `PosterAdCreator`, `OrgAdCreatorPanel` ও `OrganizerDashboardClient`-এ `canManage` যুক্ত হয়েছে (`creative: view` সদস্যরা read-only ব্যানার ও disabled `Save Template`/action দেখেন)। **যাচাই**: ৪০/৪০ unit, `tsc --noEmit` exit 0, isolated webpack build ৩৬৩/৩৬৩ (`var/boz-build72.log`), ১১৬/১১৬ API/DB+Chrome (`৮৯`+`২৭`, নতুন `creative: view` Chrome চেক সহ, `var/boz-72-it.log`), পূর্ণ ESLint (০ error, ২০১ warning, `var/boz-lint72.log`)। BOZ-45 ও BOZ-47 এখনও PARTIAL।

## অগ্রগতি • ব্যাচ ৭১ • ২৬ ডিসেম্বর ২০২৬

[বর্তমান অবস্থা ও কাজের তালিকা](boxofficezone-remaining-requirements.md) · [ফাইলের সূচি ও পর্যায়](boxofficezone-final-report.md) · [ত্রুটি](boxofficezone-bug-report.md) · [পরীক্ষা](boxofficezone-testing-report.md) · [মাইগ্রেশন](boxofficezone-database-migration-report.md) · [সিদ্ধান্ত](boxofficezone-pending-decisions.md) · [UI](boxofficezone-ui-audit.md) · [প্রকাশের প্রস্তুতি](boxofficezone-deployment-readiness.md)

**স্ক্রিনিং নিরাপত্তা**: `festivals/[slug]/screening-access/route.ts`-এ `accessToken` reopen এখন `status: "Confirmed"` যাচাই করে (refunded/cancelled টোকেন ৪০১), প্রথম `bookingRef` দাবিতে atomic `updateMany` ব্যবহৃত হয় (`[201, 409]`), এবং `Cache-Control: private, no-store` যোগ হয়েছে। `festivals/[slug]/watch-playlist/[playlistId]/route.ts`, `organizer/download-requests/route.ts` ও `organizer/submissions/route.ts`-এও `Cache-Control: private, no-store` যোগ হয়েছে। **পেমেন্ট বিনিময়-হার নিরাপত্তা (`BOZ-45`)**: `festival-donations.ts` (`convertDonationAmount`), `donate/paypal/create-order/route.ts`, `creator-earnings.ts`, `marketing-checkout.ts` ও `membership-actions.ts`-এ অনিরাপদ `?? 1` fallback সরিয়ে fail-closed `503 RATE_UNAVAILABLE` চালু করা হয়েছে (`creator-earnings.ts`-এ পেমেন্ট capture-এর আগেই হার যাচাই হয়)। **অ্যাক্সেসিবিলিটি**: `creator-dashboard/components/DashboardPanel.tsx:1621`-এ `alt=""` যোগ করা হয়েছে। **যাচাই**: ৪০/৪০ unit, `tsc --noEmit` exit 0, isolated webpack build ৩৬৩/৩৬৩ (`var/boz-build71.log`), ১১৬/১১৬ API/DB+Chrome (`৮৯`+`২৭`, নতুন `PASS 61`, `var/boz-71-it.log`), পূর্ণ ESLint (০ error, ২০১ warning, `var/boz-lint71.log`)। BOZ-47 ও BOZ-45 এখনও PARTIAL।

## অগ্রগতি • ব্যাচ ৭০ • ২৬ ডিসেম্বর ২০২৬

[বর্তমান অবস্থা ও কাজের তালিকা](boxofficezone-remaining-requirements.md) · [ফাইলের সূচি ও পর্যায়](boxofficezone-final-report.md) · [ত্রুটি](boxofficezone-bug-report.md) · [পরীক্ষা](boxofficezone-testing-report.md) · [মাইগ্রেশন](boxofficezone-database-migration-report.md) · [সিদ্ধান্ত](boxofficezone-pending-decisions.md) · [UI](boxofficezone-ui-audit.md) · [প্রকাশের প্রস্তুতি](boxofficezone-deployment-readiness.md)

BOZ-47 এখনও PARTIAL। **নিরাপত্তা ও মুদ্রা সংশোধন**: `organizer/submissions/[id]/award-prize/route.ts` owner-only (`requireOrganizer()`) করা হয়েছে যাতে `submissions: manage` টিম সদস্য owner-এর `organizerWalletDebt` খরচ করতে না পারেন; `src/lib/server/creator-earnings.ts`-এর PayPal যাচাইয়েও `currency === "USD"` শর্ত যোগ হয়েছে; `judge/submissions/route.ts`-এ `Cache-Control: private, no-store` যোগ হয়েছে। **টিম ভিউয়ার UI ও error handling**: `navPermissionMap.ts`-এ `wishlist` `ownerOnly`-এ নেওয়া হয়েছে; `OrgWishlistPanel.tsx` ও `OrgManageVotingPanel.tsx`-এ স্পষ্ট `403`/error + Retry ও read-only state (`canManage`) যোগ হয়েছে; `FestivalHeader.tsx`-এ `!canEditFestival` অবস্থায় `Publish`, `Add Category`, `Add Venue` সরানো হয়েছে; `OrgFestivalHistoryPanel.tsx`-এর উপশিরোনাম non-owner-দের জন্য সংশোধিত; `OrgDashboardPanel.tsx` ও creator `DashboardPanel.tsx`-এ `sticky-note` ও `OrganizerDashboardClient.tsx`-এ `profile` fetch কেবল owner-এর জন্য সীমিত এবং ড্যাশবোর্ড Quick Actions অনুমতি অনুযায়ী ছাঁকা হয়েছে। **রুট গার্ড গণনা**: `organizer` ১১৯ ফাইলে owner/mail ৭০ (`requireOrganizer` ৫৯ + `requireOrganizerMailOwner` ১১), delegated ৯৫ (`requireOrganizerAccess` ৮০ + `requireOrganizerProAccess` ১২ + `requireResultsAccess` ৩)। **যাচাই**: ৩৯/৩৯ unit, `tsc --noEmit` exit 0, isolated webpack build ৩৬৩/৩৬৩ (`var/boz-build70.log`), ১১৫/১১৫ API/DB+Chrome (`৮৮`+`২৭`, `var/boz-70-it.log`), পূর্ণ ESLint (০ error, ২০২ warning, `var/boz-lint70.log`)। ৫৭টি স্ক্রিনশট রয়েছে।

## অগ্রগতি • ব্যাচ ৬৯ • ২৫ ডিসেম্বর ২০২৬

[বর্তমান অবস্থা ও কাজের তালিকা](boxofficezone-remaining-requirements.md) · [ফাইলের সূচি ও পর্যায়](boxofficezone-final-report.md) · [ত্রুটি](boxofficezone-bug-report.md) · [পরীক্ষা](boxofficezone-testing-report.md) · [মাইগ্রেশন](boxofficezone-database-migration-report.md) · [সিদ্ধান্ত](boxofficezone-pending-decisions.md) · [UI](boxofficezone-ui-audit.md) · [প্রকাশের প্রস্তুতি](boxofficezone-deployment-readiness.md)

BOZ-47 এখনও PARTIAL। `src/lib/organizer-auth.ts`-এ discriminated union সহ `requireOrganizerProAccess(area, level)` যোগ করে `requireResultsAccess` ও ৬টি organizer রুট (`laurels`, `laurels/config`, `ads/config`, `certificates/config`, `certificates/rules`, `voting` — মোট ১২টি হ্যান্ডলার) থেকে পুরোনো `requireOrganizerProOrAbove()` সরিয়ে owner-প্ল্যান + রোল অনুমতি ও `Cache-Control: private, no-store` চালু করা হয়েছে (`laurels` GET non-owner-দের জন্য `creatorEmail` বাদ দেয়; `voting` GET `canManage` দেয়)। UI পলিশে টিম ভিউয়ারের সাইডবার থেকে `View Plans` কার্ড সরানো হয়েছে, `FestivalHeader` দ্রুত বোতাম অনুমতি অনুযায়ী ছাঁকা হয় (`Edit Festival` → `Festival Settings`), `OrgMyFestivalsPanel`-এ finance ছাড়া `Tickets & Finance` → `Tickets`, এবং `.hub-content`-এ `pb-28` দেওয়া হয়েছে। Next.js 16-এর ৪টি অবৈধ route export ঠিক করা হয়েছে (`src/lib/server/refund-entity.ts`, `src/lib/server/online-festival.ts`, `announcementStatus`, `CERTIFIABLE_STATUSES`)। বর্তমান রুট অডিট: `organizer` ১১৯টি ফাইলে owner/mail ৬৯টি (`requireOrganizer` ৫৮ + `requireOrganizerMailOwner` ১১), delegated ৯৬টি (`requireOrganizerAccess` ৮১ + `requireOrganizerProAccess` ১২ + `requireResultsAccess` ৩), `requireOrganizerProOrAbove` ০টি; `creator` ৩৪টি ফাইলে delegated ৩৫ ও owner ১১; `admin` ১৮৩টি ফাইলে `requireChannelPermission` ২৬৭, `requireSuperAdmin` ১১ ও `requireAdmin` ১। যাচাই: ৩৮/৩৮ unit, isolated webpack build ৩৬৩/৩৬৩ (`var/boz-build69.log`), ১১৫/১১৫ API/DB+Chrome (`৮৮`+`২৭`, `var/boz-69-it.log`), পূর্ণ ESLint (০ error, ২০২ warning, `var/boz-lint69.log`)। ব্যাচ ৬৮-এর ৮/৮ preview/archive ও ২০৩ migration (১৪ পার্থক্য) অপরিবর্তিত। ৫৭টি স্ক্রিনশট রয়েছে।

## অগ্রগতি • ব্যাচ ৬৮ • ২৫ ডিসেম্বর ২০২৬

[বর্তমান অবস্থা ও কাজের তালিকা](boxofficezone-remaining-requirements.md) · [ফাইলের সূচি ও পর্যায়](boxofficezone-final-report.md) · [ত্রুটি](boxofficezone-bug-report.md) · [পরীক্ষা](boxofficezone-testing-report.md) · [মাইগ্রেশন](boxofficezone-database-migration-report.md) · [সিদ্ধান্ত](boxofficezone-pending-decisions.md) · [UI](boxofficezone-ui-audit.md) · [প্রকাশের প্রস্তুতি](boxofficezone-deployment-readiness.md)

BOZ-47 এখনও PARTIAL। `src/lib/organizer-auth.ts`-এর `requireOrganizerAccess` এখন `isOwner` দেয়। `festivals/archives`, `festivals/overview` ও `festivals/mine` GET রুটগুলোতে ক্ষেত্রভিত্তিক অনুমতি ও তথ্য কমানো হয়েছে; `backupFilename` কোথাও ফেরত যায় না, `backupSizeBytes` ও ZIP ডাউনলোড মালিকের মধ্যেই সীমিত, আর `PUT /mine` ও `archive-and-reset` owner-only আছে। `OrgFestivalHistoryPanel`, `OrgMyFestivalsPanel`, `OrgReportsPanel`, `OrgDashboardPanel`, `OrgManageFestivalsPanel` এবং `myFestival/{OverviewStats,TicketSnapshot,InsightsPanel}` আপডেট করা হয়েছে। `org` রুটের ১১৯ ফাইলে এখন ৬৯টি owner/mail কল ও ৫২টি delegated কল; admin-এ শুধু `me/permissions` ছাড়া সব রুট `requireChannelPermission` বা `requireSuperAdmin` ব্যবহার করে (legacy no-role admin নীতি অপরিবর্তিত)। ৮৭ API/DB ও ২৭ Chrome মিলিয়ে ১১৪/১১৪, ৩৭ unit, ৮ preview/archive, ২০৩ migration (১৪ পার্থক্য), TypeScript, ৩৬৩ পেজের বিল্ড এবং পূর্ণ ESLint (০ error, ২০২ warning) পাস। ৫৭টি স্ক্রিনশট রয়েছে।

## অগ্রগতি • ব্যাচ ৬৭ • ২৫ ডিসেম্বর ২০২৬

[বর্তমান অবস্থা ও কাজের তালিকা](boxofficezone-remaining-requirements.md) · [ফাইলের সূচি ও পর্যায়](boxofficezone-final-report.md) · [ত্রুটি](boxofficezone-bug-report.md) · [পরীক্ষা](boxofficezone-testing-report.md) · [মাইগ্রেশন](boxofficezone-database-migration-report.md) · [সিদ্ধান্ত](boxofficezone-pending-decisions.md) · [UI](boxofficezone-ui-audit.md) · [প্রকাশের প্রস্তুতি](boxofficezone-deployment-readiness.md)

৫৩টির মধ্যে স্থানীয় VERIFIED ৬ (BOZ-03, 07, 18, 23, 30, 43), PARTIAL ২৩, NOT STARTED ০, BLOCKED ২৪। প্রাথমিক ১৭টি আংশিকের মধ্যে BOZ-23 স্থানীয়ভাবে যাচাই হয়েছে। আংশিকের তালিকায় BOZ-12, 15, 28, 31, 34, 35 ও 36 যুক্ত হয়েছে। ব্যাচ ৬৭ পর্যন্ত ৮৬ API/DB ও ২৬ Chrome ধাপ, ৩৬ unit, ৮ preview ও archive, ২০৩ migration ও ৩৬৩ পেজের বিল্ড পাস। ESLint-এ ত্রুটি ০ ও সতর্কতা ২০২। কমিশন, প্ল্যান ও মিডিয়া সহায়তাসহ ৫৫টি স্ক্রিনশট রাখা হয়েছে। ব্যাচ ৩০-এর সারণি ও শেষে তার ফাইল-সূচি ঐতিহাসিক।


## পূর্বের ফল • ব্যাচ ৩০

৫৩টির মধ্যে **৩টির স্থানীয় গ্রহণযোগ্যতা পাস**, **১৭টি আংশিক**, **৩৩টি খোলা**। কোনো ফিচারের সব দিক যাচাই না হলে সেটি আংশিক বা খোলা রাখা হয়েছে। বোর্ডের সব রেফারেন্স খোলা আর সব কাজ শেষ হওয়া আলাদা বিষয়। প্রোডাকশনে পরিবর্তন হয়নি।

| পর্যায় | যে কাজ যাচাই হয়েছে | বাকি |
|---|---|---|
| ১ • অডিট | ৫৩ দাবি, ৬৭ পেজ ও ৫৪৮ সংযোজনী এন্ট্রির উৎস নিচে। প্রাথমিক ৫টি unit test ও TypeScript পাস। মূল সোর্সের সূচি এবং ডেটাবেস মাইগ্রেশনের অমিল ব্যাচ লগে | প্রতিটি ফাইলের লাইনভিত্তিক পর্যালোচনা, সংযোজনীর প্রতিটি যৌগিক নির্দেশের পৃথক গ্রহণযোগ্যতা |
| ২ • বাস্তবায়ন | BOZ-03 ফুটার, BOZ-18 হোম রিভিউ ও BOZ-30 ইনবক্স স্থানীয় পরীক্ষায় পাস। BOZ-10, 38, 42, 47-এর আংশিক কাজ, সংশ্লিষ্ট হ্যান্ডলার ও ভূমিকার বিবরণ ব্যাচ লগে। ৩১৮টি ফাইলের সূচি শেষে | সম্পূর্ণ অধিকার ও প্রাইভেসি পরীক্ষা, প্ল্যানের বাকি টুল, প্রতিযোগী বুকিং, কর, রিফান্ড, রিপোর্ট ও পেআউট যাচাই |
| ৩ • UI | ডাউনলোড, ইনবক্স, ডিজাইন, রিভিউ ও প্ল্যানের নির্বাচিত অংশে ৩৬০, ৭৬৮, ১৪৪০ পিক্সেলে পরীক্ষা। আসল লোগো ও signup-এর চেহারা অপরিবর্তিত | প্রতিটি পেজ, ফর্ম ও পপআপে দুই থিমের contrast, keyboard ও responsive যাচাই |
| ৪ • QA | ইউনিট ১৪/১৪, বিচ্ছিন্ন DB ও API থেকে Chrome পর্যন্ত ৫০/৫০ ধাপ, TypeScript ও প্রোডাকশন বিল্ডে ৩৬১/৩৬১ পেজ | lint ত্রুটি, পুরোনো মাইগ্রেশনের অমিল, বাস্তব provider ও staging পরীক্ষা |

### নকশার প্রমাণ

স্ক্রিনশট শুধু কৃত্রিম ডেটা থেকে নেওয়া। পুরোনো প্যানেলটি তুলনার জন্য বর্তমান ড্যাশবোর্ডের মধ্যে দেখানো হয়েছে। রিভিউ ও প্ল্যানের ছবিতে শুধু সংশ্লিষ্ট অংশ আছে।

| স্ক্রিন | ৩৬০ | ৭৬৮ | ১৪৪০ |
|---|---|---|---|
| ডাউনলোডের আগের প্যানেল | [360](boz-evidence/before-360.png) | [768](boz-evidence/before-768.png) | [1440](boz-evidence/before-1440.png) |
| ডাউনলোডের বর্তমান প্যানেল | [360](boz-evidence/requests-360.png) | [768](boz-evidence/requests-768.png) | [1440](boz-evidence/requests-1440.png) |
| ইনবক্স | [360](boz-evidence/inbox-360.png) | [768](boz-evidence/inbox-768.png) | [1440](boz-evidence/inbox-1440.png) |
| ডিজাইনের অনুরোধ | [360](boz-evidence/design-360.png) | [768](boz-evidence/design-768.png) | [1440](boz-evidence/design-1440.png) |
| হোম রিভিউ | [360](boz-evidence/stories-360.png) | [768](boz-evidence/stories-768.png) | [1440](boz-evidence/stories-1440.png) |
| প্ল্যানের অনুমতি | [360](boz-evidence/plans-360.png) | [768](boz-evidence/plans-768.png) | [1440](boz-evidence/plans-1440.png) |

## প্রাথমিক অডিট

মূল নথির ৫৩টি দাবি ও ৬৭টি রেফারেন্স পড়া হয়েছে। চারটি tldraw বোর্ডে শিরোনাম মিলিয়ে ৬৭টি পেজ zoom-to-fit অবস্থায় দেখা হয়েছে। সব ছবির ছোট লেখা যাচাই হয়নি। রিপোর্ট করা সমস্যা পুনরুৎপাদনের প্রমাণ নয়। নিচে খোলা অর্থ সম্পূর্ণ গ্রহণযোগ্যতা যাচাই হয়নি। ব্যাচ লগে আলাদা অবস্থা ও প্রমাণ থাকবে।

- Next.js 16.2.4 App Router, React 19, Better Auth, Prisma 7.8 ও PostgreSQL। src-এর ১,৩৫১টি TypeScript/CSS ফাইলের সূচি, ৪৩ পেজ, ৪৭৬ হ্যান্ডলার ফাইল, ১৫৩ মডেল। স্থানীয় var/boz-source.tsv-তে এক্সপোর্ট, ডেটাবেস কল ও গার্ডের সূচি। পূর্ণ লাইনভিত্তিক পর্যালোচনা বাকি।
- src/instrumentation.ts-এ ইমেইল, ফলাফল, টিকিট, টাকা তোলা, মিডিয়া ও অ্যাকাউন্ট মুছতে নির্ধারিত কাজ আছে। লাইভে চালানো হয়নি। বিদ্যমান মুছে ফেলার সময়সীমা ৭ দিন, BOZ-39-এ ৩০ দিন। অনুমোদন ছাড়া বদল নয়।
- node --import tsx --test scripts/catalog-filters.test.ts পাস ৫/৫। tsc --noEmit --pretty false কোনো diagnostic নেই। npm test স্ক্রিপ্ট নেই। প্রথম lint ব্যাহত। একই পরিসরে পুনঃপরীক্ষার ফল শেষ ব্যাচে আছে।
- কোডে চিহ্নিত ঘাটতি — ১৪৭টি ফাইলে requireAdmin(), টিমের মেয়াদোত্তীর্ণ context থেকে অন্য দলে যাওয়ার সম্ভাবনা, প্রোফাইলে শুধু organizer flag, পাসওয়ার্ড API-তে প্রকাশের শর্ত অনুপস্থিত, invitation debit আলাদা write। Google/SMS ও মেইল ব্যর্থতার রিপোর্ট আলাদা করে পরীক্ষা বাকি।

## সিদ্ধান্ত ও সীমা

1. Confirm commissioned sales rates. Word BOZ-44 and one creator note say Pro 12% / Premium 9%. Another drawing reverses them. Obtain Standard rate, 5% fee base, processing currency for 3% + 0.30, rounding, fee absorption and stacking order. Keep counter sales out even when paid electronically.

2. Resolve Creator 10/25 paid vs 25/50 submissions, Creator Premium $5/$29 vs $8/$79 and Festival Premium $9/$49 vs Pro $12/$79. Festival category fee ordering is separate from membership pricing. Do not enforce one rule on the other.

3. Confirm six priced currencies in A10 versus 16 display choices. Define display, gateway charge and payout currencies independently. Prefer explicit price over conversion. Store amount, rate, source and timestamp. Never sum different currencies.

4. Define submission withdrawal separately from ticket cancellation. Confirm seven days after purchase vs before event, timezone, protected vs unprotected, 5% cancellation charge, guest email token, partial refunds, approvals, free tickets and Premium coverage.

5. Confirm online festivals cannot sell tickets or use My Tickets, Box Office, ticket, attendee and voting menus. Online workshops explicitly allow online tickets. Resolve O18 ticket voting vs O14 restriction. Confirm Standard cannot charge submission or ticket fees. Test direct requests.

6. Confirm public promotional cards vs restricted profiles, invitations and exposed contact details. Do not expose restricted metadata. Confirm public listing vs plan gates, producer display, protection defaults and status labels. Never return account passwords.

7. Marketplace requires separate sale/rent rights and a supported provider workflow for held funds, mutual acceptance, failure, disputes and refunds. Develop sandbox states only until approved. Confirm tax templates, support address spelling, account deletion exceptions and DCP content.

8. Clarify exactly which Accreditation label to remove while keeping verified Affiliated information. Preserve project news. Resolve Articles placement, Design page, blank Creator screens and arrows marked only Remove against screenshots before destructive edits.

## BOZ তালিকা

| আইডি | বিষয় ও পেজ | নির্ভরতা | অবস্থা |
|---|---|---|---|
| [BOZ-01](../BoxOfficeZone-Master.md#L32) | প্রকাশের স্বীকৃতি  /  C03 O14 O26 | প্রাপক, বার্তা ও টেস্ট ইনবক্স | খোলা |
| [BOZ-02](../BoxOfficeZone-Master.md#L39) | বিক্রি ও ভাড়ার চুক্তি  /  F01 F10 | চুক্তি, অধিকার, দুই পক্ষের সম্মতি, বিরোধ ও পেমেন্ট সেবার অনুমোদন | খোলা |
| [BOZ-03](../BoxOfficeZone-Master.md#L46) | ফুটারে ইভেন্টের ধরন  /  F01 F05 | ইভেন্ট তালিকা ও ফুটার সেটিং | স্থানীয় পরীক্ষা পাস • ১২, ১৬ |
| [BOZ-04](../BoxOfficeZone-Master.md#L53) | স্থানীয় মুদ্রা  /  F09 F12 A10 | দেশের তালিকা, বিনিময় হার ও সময় | আংশিক • ২০ |
| [BOZ-05](../BoxOfficeZone-Master.md#L60) | CDN  /  C02 | CDN টেস্ট জোন, হোস্টিং ও ক্যাশ নীতি | খোলা |
| [BOZ-06](../BoxOfficeZone-Master.md#L67) | প্ল্যানের সুবিধা  /  A12 C12 O29 | দুই ভূমিকার আলাদা ফিচার তালিকা | আংশিক • ২৯ |
| [BOZ-07](../BoxOfficeZone-Master.md#L74) | কাউন্টার বিক্রির হিসাব  /  O13 O12 A03 | অর্ডারের উৎস ও নমুনা লেনদেন | স্থানীয় পরীক্ষা পাস • ৪২–৪৪ |
| [BOZ-08](../BoxOfficeZone-Master.md#L81) | Premium webhook  /  A12 | টেস্ট endpoint, ইভেন্ট তালিকা | আংশিক • ১২, ১৬, ২৯ |
| [BOZ-09](../BoxOfficeZone-Master.md#L88) | ঐচ্ছিক অনুদান  /  F09 F12 A10 | প্রাপক, ফি ও ফেরতের নীতি | খোলা |
| [BOZ-10](../BoxOfficeZone-Master.md#L95) | লগইন ও রিসেট  /  F01 O10 O11 | Google test callback, SMS ও মেইল টেস্ট পরিবেশ | আংশিক • ২, ৫, ৯, ১১, ২২, ৩৭ |
| [BOZ-11](../BoxOfficeZone-Master.md#L102) | ঐচ্ছিক AI সহায়তা  /  নথি | FAQ, AI provider ও বাজেট | খোলা |
| [BOZ-12](../BoxOfficeZone-Master.md#L109) | কাস্টম ইমেইল  /  O25 O26 O27 O28 | যাচাই করা প্রেরক, টেস্ট ইনবক্স | খোলা |
| [BOZ-13](../BoxOfficeZone-Master.md#L116) | মেইল ডিজাইন  /  O26 O27 O28 | আসল লোগো, ঠিকানা, অনুমোদিত সাপোর্ট ইমেইল | খোলা |
| [BOZ-14](../BoxOfficeZone-Master.md#L123) | রসিদ ও কর ইনভয়েস  /  C10 O23 | অনুমোদিত ফরম্যাট, করের নিয়ম | খোলা |
| [BOZ-15](../BoxOfficeZone-Master.md#L130) | রসিদ ডাউনলোড  /  C11 O12 O24 | লেনদেনের মালিক ও নমুনা রসিদ | আংশিক • ৪০, ৪১ |
| [BOZ-16](../BoxOfficeZone-Master.md#L137) | রিপোর্ট ঠিক করা  /  A02 O13 O24 C11 | পরিচয়মুক্ত ভুল রিপোর্ট ও প্রত্যাশিত মোট | খোলা |
| [BOZ-17](../BoxOfficeZone-Master.md#L144) | কার্ড ও PayPal  /  C10 O23 F12 | Gateway sandbox ও test callback | আংশিক • ১৯, ৩৫–৩৭, ৪০, ৪১ |
| [BOZ-18](../BoxOfficeZone-Master.md#L151) | হোমের News ও রিভিউ  /  F01 A11 | রিভিউ ও অনুমোদিত কনটেন্ট | স্থানীয় পরীক্ষা পাস • ১২, ১৩, ১৬ |
| [BOZ-19](../BoxOfficeZone-Master.md#L158) | Buy Projects  /  F01 F10 | বিক্রয়যোগ্য তালিকা ও চুক্তি | খোলা |
| [BOZ-20](../BoxOfficeZone-Master.md#L165) | দুই রকম নিবন্ধন  /  F01 F02 O24 | Creator ও Organizer test role | আংশিক • ৪, ৮, ৯, ১৩, ১৬ |
| [BOZ-21](../BoxOfficeZone-Master.md#L172) | Project Spotlight  /  F01 F07 A05 | অনুমোদিত প্রচার কার্ড | আংশিক • ৩, ১৪, ১৬, ৩৯, ৪১ |
| [BOZ-22](../BoxOfficeZone-Master.md#L179) | Accreditation  /  O04 F06 F09 | কোন কার্ড থেকে সরবে তার চিহ্নিত ছবি | খোলা |
| [BOZ-23](../BoxOfficeZone-Master.md#L186) | কেনার বোতাম  /  F01 F06 F09 C09 | বিক্রয় সময় ও স্টক | স্থানীয় VERIFIED • ১০, ৩৫–৩৭, ৪০, ৪১, ৫৬–৫৭ |
| [BOZ-24](../BoxOfficeZone-Master.md#L193) | Offers ও Cookies  /  F01 F08 O08 | কুপন ও পছন্দের বিভাগ | আংশিক • ১৪–১৬ |
| [BOZ-25](../BoxOfficeZone-Master.md#L200) | ফুটারের নীতি  /  নথি | অনুমোদিত লেখা ও তারিখ | খোলা |
| [BOZ-26](../BoxOfficeZone-Master.md#L207) | Workshop ও ফুটার  /  F01 F05 O14 | Workshop বুকিং ও ব্যাকএন্ডের নির্দিষ্ট পরিবর্তন | খোলা |
| [BOZ-27](../BoxOfficeZone-Master.md#L214) | ডোমেইন ও সাপোর্ট মেইল  /  O26 O27 | DNS নথি, mailbox, registrar নাকি hosting পরিবর্তন | খোলা |
| [BOZ-28](../BoxOfficeZone-Master.md#L221) | PostgreSQL থেকে MongoDB  /  নথি | স্কিমা, মাইগ্রেশন, কৃত্রিম ডেটা, backup ও restore | খোলা |
| [BOZ-29](../BoxOfficeZone-Master.md#L228) | প্রত্যাহার ও ফেরত  /  C10 O12 O24 F12 | সময়, protection, কাটা ফি, আংশিক ফেরত, কে অনুমোদন করবে | খোলা |
| [BOZ-30](../BoxOfficeZone-Master.md#L235) | ইনবক্স  /  O25 C05 | চার প্রেরক এবং দুই প্রাপকের test fixture | স্থানীয় পরীক্ষা পাস • ২৩, ২৫ |
| [BOZ-31](../BoxOfficeZone-Master.md#L242) | ফ্রি টিকিট ও অফার  /  F12 O12 C04 | যোগ্যতা, সংখ্যা ও মেয়াদ | আংশিক • ৩৫–৩৭, ৪০, ৪১ |
| [BOZ-32](../BoxOfficeZone-Master.md#L249) | স্ক্রিনিং প্ল্যান  /  O18 O24 A10 | মূল্য, মেয়াদ, GB ও সুবিধা | খোলা |
| [BOZ-33](../BoxOfficeZone-Master.md#L256) | আপলোডের সীমা  /  C01 C02 A12 | প্ল্যানভিত্তিক সংখ্যা, মোট GB ও ফাইলপ্রতি সীমা | খোলা |
| [BOZ-34](../BoxOfficeZone-Master.md#L263) | মিডিয়া এমবেড  /  C02 F10 | সচল ও restricted নমুনা লিংক | খোলা |
| [BOZ-35](../BoxOfficeZone-Master.md#L270) | ট্রেলার ও ডেমো  /  C01 C02 F07 | নয়টি হোস্টের নমুনা | খোলা |
| [BOZ-36](../BoxOfficeZone-Master.md#L277) | লিংক ও সরাসরি আপলোড  /  C02 O19 | Bunny Stream এবং Storage test zone | খোলা |
| [BOZ-37](../BoxOfficeZone-Master.md#L284) | সাইটের ছবি  /  F01 F09 | Hostinger persistent path ও ব্যাকআপ | খোলা |
| [BOZ-38](../BoxOfficeZone-Master.md#L291) | প্রজেক্ট সুরক্ষা  /  C07 O17 O19 F10 | মালিক, অনুমোদিত ও অন্য উৎসবের অবস্থা | আংশিক • ৩, ৪, ৬, ৯, ৩৩, ৩৬ |
| [BOZ-39](../BoxOfficeZone-Master.md#L298) | ৩০ দিনের পুনরুদ্ধার  /  A01 O10 | কোন তথ্য রাখা হবে, হিসাব ও backup ব্যতিক্রম | খোলা |
| [BOZ-40](../BoxOfficeZone-Master.md#L305) | মোবাইল ডিজাইন  /  O01 F04 F10 F11 F12 | বর্তমান লোগো, Dashboard ও রেফারেন্স | আংশিক • ৭, ৮, ১৩, ১৬, ৪০, ৪১ |
| [BOZ-41](../BoxOfficeZone-Master.md#L312) | নোটিফিকেশন  /  O19 O25 A14 C11 | ইভেন্ট ও প্রাপক তালিকা, queue ও mail test | আংশিক • ২২, ২৩, ২৫, ২৭ |
| [BOZ-42](../BoxOfficeZone-Master.md#L319) | Admin অনুমতি  /  A07 A12 | ভূমিকা অনুযায়ী অনুমতির তালিকা | আংশিক • ১, ২৮, ৩৯, ৪১ |
| [BOZ-43](../BoxOfficeZone-Master.md#L326) | কমিশন বদল  /  A01 A08 O24 | আলাদা ticket ও submission override, কার্যকর তারিখ | স্থানীয় পরীক্ষা পাস • ৪২–৪৪ |
| [BOZ-44](../BoxOfficeZone-Master.md#L333) | ফি ও পেআউট  /  C10 O23 O24 A08 A13 | হার, ফি হিসাবের ভিত্তি, মুদ্রা, রাউন্ডিং ও নমুনা হিসাব | খোলা |
| [BOZ-45](../BoxOfficeZone-Master.md#L340) | ১৬টি মুদ্রা  /  A10 F12 C10 | প্রদর্শন, চার্জ ও পেআউটের আলাদা সমর্থিত তালিকা | আংশিক • ২০, ৩৫–৩৭, ৪০, ৪১ |
| [BOZ-46](../BoxOfficeZone-Master.md#L347) | পরিভাষা  /  F01 O08 | ব্র্যান্ডের অনুমোদিত শব্দ | আংশিক • ১৭, ২৬ |
| [BOZ-47](../BoxOfficeZone-Master.md#L354) | Team access  /  O11 A07 | দুই দলের নতুন ও পুরোনো test user | আংশিক • ২, ৪, ৫, ৮, ১৯, ২৯, ৩৩, ৩৬, ৪৪ |
| [BOZ-48](../BoxOfficeZone-Master.md#L361) | মুদ্রাভিত্তিক মূল্য  /  A10 A12 C12 O29 | প্ল্যান, screening, credits ও পরিষেবার দাম | খোলা |
| [BOZ-49](../BoxOfficeZone-Master.md#L368) | Deadline waiver  /  O14 A10 | মেয়াদ, timezone, ব্যবহারসীমা ও অনুমতি | আংশিক • ১৭–১৯, ৪৪ |
| [BOZ-50](../BoxOfficeZone-Master.md#L375) | Help Center  /  C02 | চূড়ান্ত FAQ ও যোগাযোগ | খোলা |
| [BOZ-51](../BoxOfficeZone-Master.md#L382) | উৎসবের সংখ্যা  /  O14 O29 A12 | বছর অথবা সেশন ও reset তারিখ | খোলা |
| [BOZ-52](../BoxOfficeZone-Master.md#L389) | ইভেন্টের প্রকার  /  O14 A12 | সীমা কোন স্তরে ও কীভাবে গোনা হবে | খোলা |
| [BOZ-53](../BoxOfficeZone-Master.md#L396) | DCP নির্দেশিকা  /  নথি | অনুমোদিত স্পেসিফিকেশন ও মেনুর অবস্থান | খোলা |

## নকশা ও কার্যকারিতা

বোর্ডের শেষ কলামে text ও note অবজেক্টের সংখ্যা এবং লোড হওয়া ছবি / মোট ছবির সংখ্যা। এগুলি আলাদা requirement-এর সংখ্যা নয়। বোর্ড দেখা ও পণ্যের পরীক্ষা পৃথক। C04 ও C05-এর জন্য অনুমান করা হয়নি। মাস্টার নথিতে F03 খালি হিসেবে বর্ণিত হলেও বর্তমান বোর্ডে নোট আছে।

| রেফারেন্স | গ্রহণযোগ্যতা | বাস্তবায়ন | বোর্ডে লেখা ও দৃশ্যমান ছবি |
|---|---|---|---|
| [C01 / My Project](../BoxOfficeZone-Master.md#L405) | Edit after submission, maintain revision history. Keep seven steps and project news. | আংশিক • ১৮ • যোগ্যতা | 27 লেখা, 13/13 ছবি |
| [C02 / Manage Project](../BoxOfficeZone-Master.md#L406) | Budget after genres, language/origin swap, unique numbered URL, media and listing defaults separate. | আংশিক • ৩ • ফাইল | 29 লেখা, 12/12 ছবি |
| [C03 / Manage Profile](../BoxOfficeZone-Master.md#L407) | Ten steps, ten links and photos, four featured. Protect tax ID, address and contact fields. | আংশিক • ৩, ১১ | 30 লেখা, 12/12 ছবি |
| [C04 / My Tickets](../BoxOfficeZone-Master.md#L408) | No written callouts found. Use O12 and F12 for related workflows only. | লেআউট অনির্ধারিত | খালি |
| [C05 / Notifications Setup](../BoxOfficeZone-Master.md#L409) | No written callouts found. Use BOZ-41 and O25 as related requirements. | লেআউট অনির্ধারিত | খালি |
| [C06 / Download Laurels](../BoxOfficeZone-Master.md#L410) | Show delivered assets only. Test immediate and scheduled delivery. | যাচাই বাকি | 8 লেখা, 1/1 ছবি |
| [C07 / Download Requests](../BoxOfficeZone-Master.md#L411) | Widen dialog. Grant access per project and festival after creator approval. | আংশিক • ৪, ৬, ৭ | 2 লেখা, 1/1 ছবি |
| [C08 / Results & Certificate](../BoxOfficeZone-Master.md#L412) | Require published result or issued certificate before download. Add Group Stage before Honorable Mention. | যাচাই বাকি | 11 লেখা, 3/3 ছবি |
| [C09 / Creator Cart](../BoxOfficeZone-Master.md#L413) | Admin-curated recommendations with cover, logo, dates and separate submission and ticket actions. | স্থানীয় VERIFIED • ১৮, ৫৭ • [কার্ট](boz-evidence/cart-card-360.png) | 10 লেখা, 2/2 ছবি |
| [C10 / Creator Checkout](../BoxOfficeZone-Master.md#L414) | Itemize charges and discounts. Check free Premium protection, seven-day withdrawal, guest registration, slots and membership upgrade. | আংশিক • ১৮, ১৯ • অর্ডার | 76 লেখা, 21/21 ছবি |
| [C11 / Finance](../BoxOfficeZone-Master.md#L415) | Show overview, transaction IDs, revenue, expenses, season, awards, requests and report exports. | যাচাই বাকি | 47 লেখা, 14/14 ছবি |
| [C12 / Plans & Subscriptions](../BoxOfficeZone-Master.md#L416) | Standard card, annual totals and dynamic savings. Resolve 25/50 vs 10/25 eligibility. | যাচাই বাকি | 9 লেখা, 4/4 ছবি |
| [O01 / All Dashboard](../BoxOfficeZone-Master.md#L420) | Fix logo, badges, country, pending and revenue values. Share Opening Soon, Submit Now and Submission Closed state across pages. | আংশিক • ২২ • নেভিগেশন | 25 লেখা, 13/13 ছবি |
| [O02 / All My Submission](../BoxOfficeZone-Master.md#L421) | Wrap category names. Reconcile Undecided, In consideration, Under review and Withdrawn. Suppress nonexistent notes. | যাচাই বাকি | 38 লেখা, 12/12 ছবি |
| [O03 / All My Wishlist](../BoxOfficeZone-Master.md#L422) | Offer existing custom lists, otherwise default to Favorites. Link curated items to the correct detail screen. | যাচাই বাকি | 11 লেখা, 5/5 ছবি |
| [O04 / All Affiliated Types](../BoxOfficeZone-Master.md#L423) | Verify new accreditations, optional recognition title, sponsor carousel for 1, 2 and multiple logos. | যাচাই বাকি | 29 লেখা, 24/24 ছবি |
| [O05 / All Review & Ratings Section](../BoxOfficeZone-Master.md#L424) | Only a submitter to that festival can review. Align five-star aggregates, oldest sort and profile access across surfaces. | যাচাই বাকি | 26 লেখা, 8/8 ছবি |
| [O06 / All Poster & Add Creator](../BoxOfficeZone-Master.md#L425) | Fix frame, templates and plan badge. Confirm each ambiguous Remove target before deletion. | যাচাই বাকি | 30 লেখা, 5/5 ছবি |
| [O07 / All Use logo & Buttons](../BoxOfficeZone-Master.md#L426) | Remove arrows without named targets. Require close-up or exact component match. | যাচাই বাকি | 36 লেখা, 8/8 ছবি |
| [O08 / All Marketing Services](../BoxOfficeZone-Master.md#L427) | Configurable numbers or disable. Reconcile advertised service price with checkout fee exactly once. | আংশিক • ২৬ | 9 লেখা, 2/2 ছবি |
| [O09 / All Design Services](../BoxOfficeZone-Master.md#L428) | Show design details and up to 5 images of 1 MB each. Marketing uses a different 3-image limit. | স্থানীয় পরীক্ষা • ২৬, ২৮ | 5 লেখা, 2/2 ছবি |
| [O10 / All Account Settings](../BoxOfficeZone-Master.md#L429) | Recovery email and account deletion reported broken. Apply retention and reauthentication rules. | আংশিক • ২ | 5 লেখা, 3/3 ছবি |
| [O11 / All Teams & Roles](../BoxOfficeZone-Master.md#L430) | Reproduce accepted invite plus failed login after password creation on both roles. | আংশিক • ২, ৪, ৫, ৮ | 13 লেখা, 7/7 ছবি |
| [O12 / My Tickets](../BoxOfficeZone-Master.md#L431) | Partial refunds, download format, attendance, refunds, programs, popular tickets, country sales and purchase notices. Keep attendee management in context. | যাচাই বাকি | 26 লেখা, 8/8 ছবি |
| [O13 / Box Office](../BoxOfficeZone-Master.md#L432) | Search ticket, type, attendee or ID. Confirmed default, all-time filter, status, archive and report. Exclude every counter source from payout. | আংশিক • ৪৩–৪৪ • খোঁজ, রিপোর্ট, archive | 20 লেখা, 5/5 ছবি |
| [O14 / Manage Festival](../BoxOfficeZone-Master.md#L433) | Validate optional links and up to five attachments of 1 MB. Hide empty rules and awards. Check visibility, copy fees, eligibility, deadlines and verification at publish. | আংশিক • ১৭, ১৮ • সময় ও যোগ্যতা | 77 লেখা, 26/26 ছবি |
| [O15 / Manage Ticket](../BoxOfficeZone-Master.md#L434) | Ticket type, session, venue, per-person limit, sales window, single schedule attachment, duplicate and fee absorption. | যাচাই বাকি | 35 লেখা, 8/8 ছবি |
| [O16 / Manage Voting](../BoxOfficeZone-Master.md#L435) | Check email route, authorized voter details and protected previews. Restrict voter contact details by role. | আংশিক • ১৭ • ভোটের সময় | 6 লেখা, 2/2 ছবি |
| [O17 / Manage Judges](../BoxOfficeZone-Master.md#L436) | Fix assignments return link, report, scores, recommendations, feedback, Undecided default and independent selection/submission state. | আংশিক • ৪, ৯ | 34 লেখা, 7/7 ছবি |
| [O18 / Manage Online Screening](../BoxOfficeZone-Master.md#L437) | Ticket email, resend and voting window. Enforce one vote per eligible ticket atomically and show result after closure. | আংশিক • ৩৫, ৩৬ • ভোট | 16 লেখা, 3/3 ছবি |
| [O19 / Download Apporvals](../BoxOfficeZone-Master.md#L438) | Check approval badges, password gates and recipient-specific access. | আংশিক • ৪, ৬ | 2 লেখা, 1/1 ছবি |
| [O20 / Laurel Creator](../BoxOfficeZone-Master.md#L439) | Save, preview and reuse individual templates. Auto-delivery off by default. Show pending and sent counts. | যাচাই বাকি | 23 লেখা, 9/9 ছবি |
| [O21 / Certificate Creator](../BoxOfficeZone-Master.md#L440) | Use one immediate or scheduled trigger and delivery history. Add Group Stage. | যাচাই বাকি | 11 লেখা, 6/6 ছবি |
| [O22 / Publish Result](../BoxOfficeZone-Master.md#L441) | One published result at a time. Template or PNG, JPEG, PDF. Edit, share and download subject to permissions. | আংশিক • ১৭ • প্রকাশ | 13 লেখা, 2/2 ছবি |
| [O23 / Organizer Checkout](../BoxOfficeZone-Master.md#L442) | Test PayPal error, cards, credits, plan upgrade, marketing coupon, membership savings, currency and receipts. | যাচাই বাকি | 48 লেখা, 16/16 ছবি |
| [O24 / Finance](../BoxOfficeZone-Master.md#L443) | Use organizer currency, distinguish gross, fees, refunds and net. Fix submission refunds, award entries, archive, dates and badges. | যাচাই বাকি | 61 লেখা, 15/15 ছবি |
| [O25 / Notification Setup](../BoxOfficeZone-Master.md#L444) | Articles, review, result link and custom recipient mail. Check actual triggers. | আংশিক • ২৩ • ইনবক্স | 7 লেখা, 2/2 ছবি |
| [O26 / Festival Email Setup](../BoxOfficeZone-Master.md#L445) | Fix incomplete messages. Use original logo, correct submitter name and approved footer. | যাচাই বাকি | 19 লেখা, 8/8 ছবি |
| [O27 / Ticket Email Setup](../BoxOfficeZone-Master.md#L446) | Venue, date, time, cancelled and partial-refund states. Confirm spelling of support address. | যাচাই বাকি | 23 লেখা, 13/13 ছবি |
| [O28 / Judges Email Setup](../BoxOfficeZone-Master.md#L447) | Group Festival, Ticket and Judges templates under Email Setup. Check audience isolation. | যাচাই বাকি | 3 লেখা, 1/1 ছবি |
| [O29 / Plans & Subscriptions](../BoxOfficeZone-Master.md#L448) | Admin plan toggles, currency switcher and USD fallback. | যাচাই বাকি | 3 লেখা, 4/4 ছবি |
| [A01 / Admin Creators & Festivals](../BoxOfficeZone-Master.md#L452) | Approvals, suspend and recoverable delete, city/country, membership session, featured badges, timed status, separate fee overrides. | আংশিক • ১ • স্থগিত | 25 লেখা, 5/5 ছবি |
| [A02 / Admin Submission & Ticket Tracker](../BoxOfficeZone-Master.md#L453) | Custom-date downloads and format checks. Verify ticket vs submission exports. | যাচাই বাকি | 4 লেখা, 2/2 ছবি |
| [A03 / Admin Dashboard](../BoxOfficeZone-Master.md#L454) | Separate manually recorded organizer payments from online revenue. Show gross and net. | যাচাই বাকি | 4 লেখা, 2/2 ছবি |
| [A04 / Url Request](../BoxOfficeZone-Master.md#L455) | All first, reject action and corresponding Creator workflow. | যাচাই বাকি | 3 লেখা, 1/1 ছবি |
| [A05 / Admin Sponsors](../BoxOfficeZone-Master.md#L456) | Manage placements, capacities, images and copy centrally. Keep badge assignment on creator/festival management. | আংশিক • ৩৯, ৪১ | 29 লেখা, 3/3 ছবি |
| [A06 / Admin Verification](../BoxOfficeZone-Master.md#L457) | All first and reject action for both roles with audit trail. | যাচাই বাকি | 4 লেখা, 1/1 ছবি |
| [A07 / Admin Users](../BoxOfficeZone-Master.md#L458) | City, country, activity and judge profile. Confirm view-only restrictions for suspended users. | আংশিক • ১, ২৮ | 12 লেখা, 1/1 ছবি |
| [A08 / Transactions](../BoxOfficeZone-Master.md#L459) | Reconcile platform commission, gross and net totals per currency. | যাচাই বাকি | 4 লেখা, 1/1 ছবি |
| [A09 / Marketing & Design](../BoxOfficeZone-Master.md#L460) | Investigate reported INR payment shown as USD. Retain original currency and amount. | যাচাই বাকি | 2 লেখা, 6/6 ছবি |
| [A10 / Membership Pricing](../BoxOfficeZone-Master.md#L461) | Manually priced multi-currency plans, design, marketing, invite packs, donations, waivers and storage. Distinguish creator charge from organizer payout. | আংশিক • ১৮, ১৯ • ওয়েভার | 4 লেখা, 2/2 ছবি |
| [A11 / News](../BoxOfficeZone-Master.md#L462) | Fix upload and rename to Articles without restoring the homepage News block. | আংশিক • ১২, ১৩ • হোম | 2 লেখা, 1/1 ছবি |
| [A12 / User Access](../BoxOfficeZone-Master.md#L463) | Separate creator and organizer feature matrices across three tiers. Enforce in API and UI. | আংশিক • ১, ২৯ | 28 লেখা, 3/3 ছবি |
| [A13 / Organizer Payouts](../BoxOfficeZone-Master.md#L464) | Missing bank details reported. Verify payout readiness with masked information and narrowly scoped access. | যাচাই বাকি | 1 লেখা, 1/1 ছবি |
| [A14 / Design Requets](../BoxOfficeZone-Master.md#L465) | Notify on status change via in-app and email once, with retries. | সিমুলেশন • ২৭ | 1 লেখা, 1/1 ছবি |
| [F01 / Home Page](../BoxOfficeZone-Master.md#L469) | Fix organizer signup route, reset, hero and CTA customization, logos, marketplace, spotlight and ticket action. Hide empty sections. Keep private details off promo cards. | আংশিক • ৩, ১০ | 183 লেখা, 45/45 ছবি |
| [F02 / How its Works](../BoxOfficeZone-Master.md#L470) | Organizer CTA opens festival signup. | আংশিক • ৪, ৮, ৯ | 15 লেখা, 9/9 ছবি |
| [F03 / Design](../BoxOfficeZone-Master.md#L471) | No written callouts found. See O09 and A14 for related service workflows only. | নতুন নোট • ২৬ | 11 লেখা, 6/6 ছবি |
| [F04 / Marketing](../BoxOfficeZone-Master.md#L472) | Fix header gap, dark overlay, responsive spacing and signup CTA. Confirm which community block to remove. | যাচাই বাকি | 12 লেখা, 6/6 ছবি |
| [F05 / Category Pages](../BoxOfficeZone-Master.md#L473) | Campaign highlight cards for six relevant festivals or workshops per category. | আংশিক • ১২, ১৬ • ফুটার | 4 লেখা, 3/3 ছবি |
| [F06 / Festivals](../BoxOfficeZone-Master.md#L474) | Repair filters, completion-date range, runtime, language, country, rating, pricing, deadline states, affiliation, pagination, featured placements. | আংশিক • ১০ | 105 লেখা, 30/30 ছবি |
| [F07 / Projects](../BoxOfficeZone-Master.md#L475) | Check login, plan and category visibility. Fix invitation debit, wishlist, previews, runtime, price, language and filters. Verify type vs category by placement. | আংশিক • ৩, ৬ | 69 লেখা, 14/14 ছবি |
| [F08 / Tickets](../BoxOfficeZone-Master.md#L476) | Fix slow loading, date range, today/upcoming, price/free, event filters, offers, badges, role actions, links and pagination. | আংশিক • ১০, ১৫ • অফার | 58 লেখা, 17/17 ছবি |
| [F09 / Single Festival Page](../BoxOfficeZone-Master.md#L477) | Support cover 1200×400 and logo 400×400, sticky navigation, venues and times, final deadline, eligible reviews, voting, download and checkout donation. | আংশিক • ১০ | 86 লেখা, 26/26 ছবি |
| [F10 / Single Project Page](../BoxOfficeZone-Master.md#L478) | Budget, poster, original title, languages, preview, invite, access conditions, purchase inquiry and mutual completion rule. | আংশিক • ৩, ৪ | 61 লেখা, 11/11 ছবি |
| [F11 / Single Creator Page](../BoxOfficeZone-Master.md#L479) | Verify no private company ID leakage. Gate profile, contacts, attachments and projects separately. Fix producer, gallery and sticky mobile header. | আংশিক • ৩ | 37 লেখা, 14/14 ছবি |
| [F12 / Single Ticket Page](../BoxOfficeZone-Master.md#L480) | Mobile checkout, availability, session venue/time, reservation expiry, free tickets, fee absorption, coupon, guest email cancellation and partial refunds. | আংশিক • ১০, ৩৫–৩৭ • আসন, মেয়াদ ও checkout | 102 লেখা, 35/35 ছবি |

## সংযোজনী

একই লেবেলের পৃথক মেনু আলাদা রাখা হয়েছে। ↔ একই বক্তব্যের আগের উৎস। S1 মেনু, S2 প্ল্যান ও অ্যাডমিন, S3 চুক্তির খসড়া, S4 মিডিয়া সহায়তা। চেকবক্স প্রকাশের অনুমোদন নয়।

- [ ] [Creator addendum C01](../BoxOfficeZone-Master.md#L487) Use the same seven ordered steps in create and edit. Project Details → Project Specifications → Team & Credits → Awards & Official Selections → News & Updates → Media & Gallery → Review & Publish. Keep project news even though BOZ-18 removes homepage news.
- [ ] [Creator addendum C02](../BoxOfficeZone-Master.md#L488) Remove the locked state and obsolete lock copy for editable project fields including type, category and genres. Reflect edits on prior submissions as requested. Engineering recommendation: maintain revision history and preserve the original payment, evaluation, consent and submission timestamp. Test an edit after two submissions.
- [ ] [Creator addendum C03](../BoxOfficeZone-Master.md#L489) Use project name plus a unique number in URLs. Preserve old links. Swap language and origin country, add budget after genres, show duration in minutes. Check whether producer is displayed without selection and confirm intended behavior.
- [ ] [Creator addendum C04](../BoxOfficeZone-Master.md#L490) Separate listing status (Private, Festival, Drafts, Public) from media access (Festival Orgs Only, Private, Password Protected, Public). Verify actual controls against the drawing. Confirm defaults per field before changing them. Check Pro/Premium password entitlement. Do not change existing records in bulk.
- [ ] [Creator addendum C05](../BoxOfficeZone-Master.md#L491) Distinguish a trailer from the original. Offer a supported link or file upload. Route video to Bunny Stream and other project media to Bunny Storage with protected CDN delivery. Test video processing, missing files, link privacy and download permission separately. Keep BOZ-37 platform images on Hostinger.
- [ ] [Creator addendum C06](../BoxOfficeZone-Master.md#L492) Support Vimeo, YouTube, Wistia, SoundCloud, Audiomack, Bandcamp, Google Drive, Dropbox and OneDrive where provider permissions allow. Include optional external media password, bordered Recommended label, Upload File action and the embedding guidelines link from the original help document.
- [ ] [Creator addendum C07](../BoxOfficeZone-Master.md#L493) Show the live image count out of ten and up to four featured images first, defaulting to the first four. Test 0, 4, 10, 11 images, deletion and reselection. Use correct Project or Profile wording.
- [ ] [Creator addendum C08](../BoxOfficeZone-Master.md#L497) Order Profile Information → Personal Details → Education & Qualifications → Social Media & Links → Recognition & Awards → News & Updates → Contact Information → Media & Gallery → Profile Settings → Review & Publish.
- [ ] [Creator addendum C09](../BoxOfficeZone-Master.md#L498) Validate up to ten links. Allow empty optional URLs and reject malformed values. Add company CIN / CRN / Tax Identifier. Review address and email visibility, larger input boxes and single-image counters against the original screen. Keep private contact and tax details out of public responses unless explicitly approved.
- [ ] [Creator addendum C10](../BoxOfficeZone-Master.md#L499) Implement separate Private, Public and festival-restricted profile views. For restricted views test signed-out, Standard, unverified, verified without invitation, verified with invitation for another creator and verified with at least one invitation for this creator. Use server-side checks on direct URLs as well as UI. Confirm whether a verified Standard organizer is excluded and whether restrictions cover project pages too.
- [ ] [Creator addendum C11](../BoxOfficeZone-Master.md#L503) Both canvases appeared empty. Use the existing documents for ticket history, offers, notifications and preferences. Do not invent a screen layout or delete these routes. Test ticket confirmation and transaction/withdrawal notifications end to end.
- [ ] [Creator addendum C12](../BoxOfficeZone-Master.md#L507) Widen the request panel responsively. Approve per festival and project. The drawing requests password visibility after approval. Prefer a scoped expiring grant. If an external screener password is essential, limit disclosure to explicitly authorized recipients. Never expose account passwords. Test pending, approved, denied, expired and revoked access by direct URL.
- [ ] [Creator addendum C13](../BoxOfficeZone-Master.md#L513) Link organizer Laurel Creator and Certificate Creator to delivery settings. Choose exactly one trigger for each asset, immediate on selection change or scheduled date/time with timezone. Test retry without duplication and a changed schedule.
- [ ] [Creator addendum C14](../BoxOfficeZone-Master.md#L514) Only show the correct recipient a download after organizer issuance or delivery. Display results after attachment and publication. Accept PNG, JPEG or PDF result files. Test unpublished and missing files. Put Group Stage before Honorable Mention.
- [ ] [Creator addendum C15](../BoxOfficeZone-Master.md#L520) Display Standard alongside Pro and Premium, monthly/annual switch, annual total, local currency and manual switching. Read features, thresholds, amounts and savings from Super Admin settings. Never hardcode example prices, 25% savings or submission thresholds. Test INR, EUR and USD fallback. Verify plan display matches checkout.
- [ ] [Creator addendum C16](../BoxOfficeZone-Master.md#L521) Standard sees Pro and Premium upgrades. Pro sees Premium. Confirm eligible offers and prevent repeat purchases of the current tier.
- [ ] [Creator addendum C17](../BoxOfficeZone-Master.md#L525) Super Admin curates suggested festivals. Show cover, logo, festival name, last deadline, event dates and applicable Submit Now / Buy Ticket actions. Validate real dates and availability. Treat sample dates as layout examples.
- [ ] [Creator addendum C18](../BoxOfficeZone-Master.md#L529) Support relevant fields for submissions, tickets, plan upgrades and marketing services. Include project dropdown, category, deadline, booking timer, remaining slots, guest ticket registration, return to cart, card option and currency switch. Recheck availability on the server after purchase. Test two buyers racing for one slot.
- [ ] [Creator addendum C19](../BoxOfficeZone-Master.md#L530) For marketing purchases verify the annotated three-image counter, 1 MB per image, size and deadline labels, service tooltip and automatic eligible coupon. Support membership coupon entry. Keep sample codes and discount amounts out of production logic.
- [ ] [Creator addendum C20](../BoxOfficeZone-Master.md#L531) Show itemized submission/ticket prices, applicable protection, plan upgrade, marketing, optional donation, invitation discount, coupon discount, savings, service fee and grand total. Use one server-side calculation for checkout, payment, receipt, email and finance. Verify fee applied once and callback retries do not create extra orders.
- [ ] [Creator addendum C21](../BoxOfficeZone-Master.md#L532) Drawing proposes free submission protection for Premium and a seven-day protected withdrawal window with full refund and no processing deduction. Hide ineligible withdrawal and enforce the same rule server-side after policy approval. Test before, at and after expiry. Confirm ticket protection separately.
- [ ] [Creator addendum C22](../BoxOfficeZone-Master.md#L533) Use transaction ID as receipt number. Show brand, approved billing entity, currency, plan period and paid items. Email receipt and restrict receipt downloads to authorized Transactions. Support manual request for a separate Tax Invoice Copy. Confirm approved tax workflow.
- [ ] [Creator addendum C23](../BoxOfficeZone-Master.md#L539) Add Overview before Transactions and Revenue & Expenses after it. Align Payouts and Setup with Festival Finance. Include Withdrawn & Refunds, Reports, archive and report-download dialog. Verify unspecified Remove arrows against the exact screen before deleting controls.
- [ ] [Creator addendum C24](../BoxOfficeZone-Master.md#L540) Track IDs for payments, income, expenses and refunds. Include submission, ticket, membership, prize awards, refund and payout filters. Fix All Time and add season, monthly and custom dates. Support configurable Creator Season, local currency and session-end payout display. Verify payout schedule with owner.
- [ ] [Creator addendum C25](../BoxOfficeZone-Master.md#L541) Repair transaction and withdrawal notifications. Reconcile per-currency totals with PDF, XLSX and CSV and ensure BoxOffice collections are excluded from organizer payouts. Verify report permissions and mobile views.
- [ ] [S1-558](../BoxOfficeZone-Master.md#L558) Creator / Submitter
- [ ] [S1-559](../BoxOfficeZone-Master.md#L559) Dashboard
- [ ] [S1-560](../BoxOfficeZone-Master.md#L560) Inbox
- [ ] [S1-561](../BoxOfficeZone-Master.md#L561) 1. My Zone
- [ ] [S1-562](../BoxOfficeZone-Master.md#L562) My Profile (Add Page like My Festival)
- [ ] [S1-563](../BoxOfficeZone-Master.md#L563) My Projects – All the Project showing & Manage
- [ ] [S1-564](../BoxOfficeZone-Master.md#L564) My Wishlist
- [ ] [S1-565](../BoxOfficeZone-Master.md#L565) 2. My Projects
- [ ] [S1-566](../BoxOfficeZone-Master.md#L566) Create Project
- [ ] [S1-567](../BoxOfficeZone-Master.md#L567) Project Download Requests
- [ ] [S1-568](../BoxOfficeZone-Master.md#L568) Project Laurels
- [ ] [S1-569](../BoxOfficeZone-Master.md#L569) Results & Certificates
- [ ] [S1-570](../BoxOfficeZone-Master.md#L570) Reviews & Ratings
- [ ] [S1-571](../BoxOfficeZone-Master.md#L571) 3. Festivals & Submissions
- [ ] [S1-572](../BoxOfficeZone-Master.md#L572) My Submissions
- [ ] [S1-573](../BoxOfficeZone-Master.md#L573) My Tickets
- [ ] [S1-574](../BoxOfficeZone-Master.md#L574) 3. Creative Studio
- [ ] [S1-575](../BoxOfficeZone-Master.md#L575) Poster & Ad Creator
- [ ] [S1-576](../BoxOfficeZone-Master.md#L576) Download Branding Kit
- [ ] [S1-577](../BoxOfficeZone-Master.md#L577) 4. Services
- [ ] [S1-578](../BoxOfficeZone-Master.md#L578) Marketing Services
- [ ] [S1-579](../BoxOfficeZone-Master.md#L579) Design Services
- [ ] [S1-580](../BoxOfficeZone-Master.md#L580) Rent / Sale Project (Add Page)
- [ ] [S1-581](../BoxOfficeZone-Master.md#L581) 5. Finance
- [ ] [S1-582](../BoxOfficeZone-Master.md#L582) Overview
- [ ] [S1-583](../BoxOfficeZone-Master.md#L583) All Transactions
- [ ] [S1-584](../BoxOfficeZone-Master.md#L584) Payments
- [ ] [S1-585](../BoxOfficeZone-Master.md#L585) Revenues (Awards & Prize Amount / Project Rent or Sale)
- [ ] [S1-586](../BoxOfficeZone-Master.md#L586) Withdrawals & Refunds (Festival Submission / Ticket Purchase)
- [ ] [S1-587](../BoxOfficeZone-Master.md#L587) Payouts
- [ ] [S1-588](../BoxOfficeZone-Master.md#L588) Payment Setup
- [ ] [S1-589](../BoxOfficeZone-Master.md#L589) Download Reports
- [ ] [S1-590](../BoxOfficeZone-Master.md#L590) 6. Account & Settings
- [ ] [S1-591](../BoxOfficeZone-Master.md#L591) Manage Profile
- [ ] [S1-592](../BoxOfficeZone-Master.md#L592) Team & Roles
- [ ] [S1-593](../BoxOfficeZone-Master.md#L593) Notification Settings
- [ ] [S1-594](../BoxOfficeZone-Master.md#L594) Plans & Subscriptions
- [ ] [S1-595](../BoxOfficeZone-Master.md#L595) Account Settings
- [ ] [S1-596](../BoxOfficeZone-Master.md#L596) 7. Developer
- [ ] [S1-597](../BoxOfficeZone-Master.md#L597) Integrations
- [ ] [S1-598](../BoxOfficeZone-Master.md#L598) Webhooks & API
- [ ] [S1-599](../BoxOfficeZone-Master.md#L599) 8. Help & Support
- [ ] [S1-600](../BoxOfficeZone-Master.md#L600) Help Center / FAQs (Add Page)
- [ ] [S1-601](../BoxOfficeZone-Master.md#L601) Contact Support (Support / Help)
- [ ] [S1-602](../BoxOfficeZone-Master.md#L602) Upgrade Pro &Premium Plans
- [ ] [S1-603](../BoxOfficeZone-Master.md#L603) Festival
- [ ] [S1-604](../BoxOfficeZone-Master.md#L604) Dashboard ↔ S1-559
- [ ] [S1-605](../BoxOfficeZone-Master.md#L605) Inbox ↔ S1-560
- [ ] [S1-606](../BoxOfficeZone-Master.md#L606) 01. My Zone
- [ ] [S1-607](../BoxOfficeZone-Master.md#L607) My Festival
- [ ] [S1-608](../BoxOfficeZone-Master.md#L608) My Submissions ↔ S1-572
- [ ] [S1-609](../BoxOfficeZone-Master.md#L609) My Tickets (Overview with Ticket Type)
- [ ] [S1-610](../BoxOfficeZone-Master.md#L610) My Wishlist ↔ S1-564
- [ ] [S1-611](../BoxOfficeZone-Master.md#L611) 02. Festival Manage
- [ ] [S1-612](../BoxOfficeZone-Master.md#L612) Create & Manage Festival
- [ ] [S1-613](../BoxOfficeZone-Master.md#L613) Project Download Approvals
- [ ] [S1-614](../BoxOfficeZone-Master.md#L614) Online Screening & Manage
- [ ] [S1-615](../BoxOfficeZone-Master.md#L615) Discount & Waiver Code
- [ ] [S1-616](../BoxOfficeZone-Master.md#L616) Review & Ratings
- [ ] [S1-617](../BoxOfficeZone-Master.md#L617) 04. Tickets & Attendees
- [ ] [S1-618](../BoxOfficeZone-Master.md#L618) Overview (Insight & Summary)
- [ ] [S1-619](../BoxOfficeZone-Master.md#L619) Create / Manage Tickets
- [ ] [S1-620](../BoxOfficeZone-Master.md#L620) BoxOffice Tickets
- [ ] [S1-621](../BoxOfficeZone-Master.md#L621) Ticket Sales & Bookings (Ticket Order)
- [ ] [S1-622](../BoxOfficeZone-Master.md#L622) Manage Attendees
- [ ] [S1-623](../BoxOfficeZone-Master.md#L623) Ticket Refunds & Cancellations
- [ ] [S1-624](../BoxOfficeZone-Master.md#L624) Ticket Settings (Settings)
- [ ] [S1-625](../BoxOfficeZone-Master.md#L625) 05. Jury, Voting & Awards
- [ ] [S1-626](../BoxOfficeZone-Master.md#L626) Overview (Insight & Summary) ↔ S1-618
- [ ] [S1-627](../BoxOfficeZone-Master.md#L627) Create / Manage Judges (Judges Panel)
- [ ] [S1-628](../BoxOfficeZone-Master.md#L628) Jury Invitations (Invite Judges)
- [ ] [S1-629](../BoxOfficeZone-Master.md#L629) Manage Online Voting
- [ ] [S1-630](../BoxOfficeZone-Master.md#L630) Manage & Publish Results
- [ ] [S1-631](../BoxOfficeZone-Master.md#L631) 3. Creative Studio ↔ S1-574
- [ ] [S1-632](../BoxOfficeZone-Master.md#L632) Poster & Ad Creator ↔ S1-575
- [ ] [S1-633](../BoxOfficeZone-Master.md#L633) Download Branding Kit ↔ S1-576
- [ ] [S1-634](../BoxOfficeZone-Master.md#L634) Create & Manage Laurels
- [ ] [S1-635](../BoxOfficeZone-Master.md#L635) Create & Manage Certificates
- [ ] [S1-636](../BoxOfficeZone-Master.md#L636) 06. Marketing & Creative Studio
- [ ] [S1-637](../BoxOfficeZone-Master.md#L637) Poster & Ad Creator ↔ S1-575
- [ ] [S1-638](../BoxOfficeZone-Master.md#L638) Download Branding Kit ↔ S1-576
- [ ] [S1-639](../BoxOfficeZone-Master.md#L639) 4. Services ↔ S1-577
- [ ] [S1-640](../BoxOfficeZone-Master.md#L640) Marketing Services ↔ S1-578
- [ ] [S1-641](../BoxOfficeZone-Master.md#L641) Design Services ↔ S1-579
- [ ] [S1-642](../BoxOfficeZone-Master.md#L642) 5. Finance ↔ S1-581
- [ ] [S1-643](../BoxOfficeZone-Master.md#L643) Overview ↔ S1-582
- [ ] [S1-644](../BoxOfficeZone-Master.md#L644) All Transactions ↔ S1-583
- [ ] [S1-645](../BoxOfficeZone-Master.md#L645) Payments ↔ S1-584
- [ ] [S1-646](../BoxOfficeZone-Master.md#L646) Revenues (Festival Submission / Ticket Purchase)
- [ ] [S1-647](../BoxOfficeZone-Master.md#L647) Withdrawals & Refunds (Festival Submission / Ticket Purchase) ↔ S1-586
- [ ] [S1-648](../BoxOfficeZone-Master.md#L648) Payouts ↔ S1-587
- [ ] [S1-649](../BoxOfficeZone-Master.md#L649) Payment Setup ↔ S1-588
- [ ] [S1-650](../BoxOfficeZone-Master.md#L650) Download Reports ↔ S1-589
- [ ] [S1-651](../BoxOfficeZone-Master.md#L651) 09. Account & Settings
- [ ] [S1-652](../BoxOfficeZone-Master.md#L652) Manage Profile ↔ S1-591
- [ ] [S1-653](../BoxOfficeZone-Master.md#L653) Team & Roles ↔ S1-592
- [ ] [S1-654](../BoxOfficeZone-Master.md#L654) Notification Settings ↔ S1-593
- [ ] [S1-655](../BoxOfficeZone-Master.md#L655) Email Settings
- [ ] [S1-656](../BoxOfficeZone-Master.md#L656) Submitter/Creator Email Setup
- [ ] [S1-657](../BoxOfficeZone-Master.md#L657) Ticket Email Setup
- [ ] [S1-658](../BoxOfficeZone-Master.md#L658) Judges Email Setup
- [ ] [S1-659](../BoxOfficeZone-Master.md#L659) Plans & Subscriptions ↔ S1-594
- [ ] [S1-660](../BoxOfficeZone-Master.md#L660) Account Settings ↔ S1-595
- [ ] [S1-661](../BoxOfficeZone-Master.md#L661) 7. Developer ↔ S1-596
- [ ] [S1-662](../BoxOfficeZone-Master.md#L662) Integrations ↔ S1-597
- [ ] [S1-663](../BoxOfficeZone-Master.md#L663) Webhooks & API ↔ S1-598
- [ ] [S1-664](../BoxOfficeZone-Master.md#L664) 8. Help & Support ↔ S1-599
- [ ] [S1-665](../BoxOfficeZone-Master.md#L665) Help Center / FAQs (Add Page) ↔ S1-600
- [ ] [S1-666](../BoxOfficeZone-Master.md#L666) Contact Support (Support / Help) ↔ S1-601
- [ ] [S1-667](../BoxOfficeZone-Master.md#L667) Upgrade Pro &Premium Plans ↔ S1-602
- [ ] [S2-673](../BoxOfficeZone-Master.md#L673) Festival Subscription | PLANS | Monthly Fee | Yearly Fee | N/A | Validity 1 Year
- [ ] [S2-674](../BoxOfficeZone-Master.md#L674) Unlimited Festival Host Per Year | Premium | $9 | $49 |  | Subscription plan
- [ ] [S2-675](../BoxOfficeZone-Master.md#L675) Any 3 Festival Host Per Year | Pro | $12 | $79 |  | 
- [ ] [S2-676](../BoxOfficeZone-Master.md#L676) Any 1 Festival Host Per Year | Standard | Free | Free |  | 
- [ ] [S2-677](../BoxOfficeZone-Master.md#L677) Creator Subscription | PLANS | Monthly Fee | Yearly Fee | Paid Submission | One Time
- [ ] [S2-678](../BoxOfficeZone-Master.md#L678) Unlimited Submission and Premium Eligible - 25 paid Submission or Pay $79 Yearly or $8 Monthly | Premium | $ 5 | $29 | 25 paid Submission | Subscription plan
- [ ] [S2-679](../BoxOfficeZone-Master.md#L679) Unlimited Submission and Pro Eligible - 10 paid Submission or Pay $49 Yearly or $5 Monthly | Pro | $5 | $49 | 10 paid submission | 
- [ ] [S2-680](../BoxOfficeZone-Master.md#L680) Unlimited Festival Submission | Standard | Free | Free | N/A | 
- [ ] [S2-681](../BoxOfficeZone-Master.md#L681) Invite Projects / Get Projects (Invite to Festivals) | PLANS | Monthly | Yearly | N/A
- [ ] [S2-682](../BoxOfficeZone-Master.md#L682) Get Credits for festivals to Invite multi Projects (1 credit/Project) – after end of all pro or premium membership credits they can add credits with their current credits and invite Credits. For Standard Membership They need to be purchase credits. | 30 Credits | $18 | $32 | Credit plans
- [ ] [S2-683](../BoxOfficeZone-Master.md#L683)  | 70 Credits | $42 | $59 | 
- [ ] [S2-684](../BoxOfficeZone-Master.md#L684)  | 150 Credits | $90 | $105 | 
- [ ] [S2-685](../BoxOfficeZone-Master.md#L685)  | 320 Credits | $115 | $130 | 
- [ ] [S2-686](../BoxOfficeZone-Master.md#L686)  | 550 Credits | $135 | $149 | 
- [ ] [S2-687](../BoxOfficeZone-Master.md#L687) Suggestion of Super Admin Left Side Menu –
- [ ] [S2-688](../BoxOfficeZone-Master.md#L688) DASHBOARD
- [ ] [S2-689](../BoxOfficeZone-Master.md#L689) USER MANAGEMENT
- [ ] [S2-690](../BoxOfficeZone-Master.md#L690) FESTIVAL MANAGEMENT
- [ ] [S2-691](../BoxOfficeZone-Master.md#L691) SUBMISSION MANAGEMENT
- [ ] [S2-692](../BoxOfficeZone-Master.md#L692) TICKET MANAGEMENT
- [ ] [S2-693](../BoxOfficeZone-Master.md#L693) FINANCE MANAGEMENT
- [ ] [S2-694](../BoxOfficeZone-Master.md#L694) MEMBERSHIP MANAGEMENT
- [ ] [S2-695](../BoxOfficeZone-Master.md#L695) DESIGN MANAGEMENTMARKETING MANAGEMENT
- [ ] [S2-696](../BoxOfficeZone-Master.md#L696) ADS & PROMOTION MANAGEMENT
- [ ] [S2-697](../BoxOfficeZone-Master.md#L697) PAYMENT & COMMISSION MANAGEMENT
- [ ] [S2-698](../BoxOfficeZone-Master.md#L698) COMMUNICATION SYSTEM /CONTENT MODERATION
- [ ] [S2-699](../BoxOfficeZone-Master.md#L699) REPORT & ANALYTICS
- [ ] [S2-700](../BoxOfficeZone-Master.md#L700) AUTOMATION ENGINE
- [ ] [S2-701](../BoxOfficeZone-Master.md#L701) SECURITY & SYSTEM
- [ ] [S2-702](../BoxOfficeZone-Master.md#L702) SETTINGS
- [ ] [S2-703](../BoxOfficeZone-Master.md#L703) Super Admin Dashboard –
- [ ] [S2-704](../BoxOfficeZone-Master.md#L704) Real-Time Stats Cards -
- [ ] [S2-705](../BoxOfficeZone-Master.md#L705) Total Festivals & Creators (including Standard, Pro & Premium)
- [ ] [S2-706](../BoxOfficeZone-Master.md#L706) Active and deactivate Festivals & Creators
- [ ] [S2-707](../BoxOfficeZone-Master.md#L707) Verified and unverified  Festivals & Creators
- [ ] [S2-708](../BoxOfficeZone-Master.md#L708) Total Projects Submitting History / Details (Date Wise, Country wise, Year wise, Event wise)Total Tickets Purchase Details (Date Wise, Country wise, Year wise, Event wise)
- [ ] [S2-709](../BoxOfficeZone-Master.md#L709) Total Gross Revenue breakdown (Submission, Tickets, Donations, Design, Marketing, Membership)
- [ ] [S2-710](../BoxOfficeZone-Master.md#L710) Total Net Revenue breakdown (Submission, Tickets, Donations, Design, Marketing, Membership)
- [ ] [S2-711](../BoxOfficeZone-Master.md#L711) Total Expenses (Refunds - Festivals & Creators, Payouts - Festivals & Creators, Others)
- [ ] [S2-712](../BoxOfficeZone-Master.md#L712) Total Platform Commission Earned per Project basis and festival basis (day /yearly /monthly wise)
- [ ] [S2-713](../BoxOfficeZone-Master.md#L713) Pending Festival & Creator Approvals and Performance report
- [ ] [S2-714](../BoxOfficeZone-Master.md#L714) Refund History & Requests Previous, Refund Analysis & ReportsTop Project Category Using Report / Performance (Country wise, Year wise, Event wise)
- [ ] [S2-715](../BoxOfficeZone-Master.md#L715) Top genres Using Reports / Performance (Country wise, Year wise, Event wise)Top Festival Category Using Report /Performance (Country wise, Year wise, Event wise)Top Festival Using Report / Performance (Country wise, Year wise, Event wise)
- [ ] [S2-716](../BoxOfficeZone-Master.md#L716) Pending and upcoming Payments (Refunds & Payouts) & tracking history
- [ ] [S2-717](../BoxOfficeZone-Master.md#L717) Ticket Selling Reports (day /yearly /monthly wise) (Country wise, Year wise, Event wise)
- [ ] [S2-718](../BoxOfficeZone-Master.md#L718) Active Users - Festivals & Creators (Today)
- [ ] [S2-719](../BoxOfficeZone-Master.md#L719) Graphs -
- [ ] [S2-720](../BoxOfficeZone-Master.md#L720) Day/ Weekly / Monthly/ Yearly Revenue & Expenses Chart
- [ ] [S2-721](../BoxOfficeZone-Master.md#L721) All submissions Details Graph Country wise, Year wise, Event wise
- [ ] [S2-722](../BoxOfficeZone-Master.md#L722) Submission Trends
- [ ] [S2-723](../BoxOfficeZone-Master.md#L723) Top Performing Festivals & Creators
- [ ] [S2-724](../BoxOfficeZone-Master.md#L724) Country Wise Submission and heatmap
- [ ] [S2-725](../BoxOfficeZone-Master.md#L725) Notifications Panel -
- [ ] [S2-726](../BoxOfficeZone-Master.md#L726) New Festival & Creator Approval Request
- [ ] [S2-727](../BoxOfficeZone-Master.md#L727) Suspicious Activity
- [ ] [S2-728](../BoxOfficeZone-Master.md#L728) Latest Submission Table
- [ ] [S2-729](../BoxOfficeZone-Master.md#L729) Refund History & Requests
- [ ] [S2-730](../BoxOfficeZone-Master.md#L730) Payment FailuresMembership Deadline reminder and emailsSubmission confirmationAcceptance notificationRejection notificationPayment receipt
- [ ] [S2-731](../BoxOfficeZone-Master.md#L731) Features –
- [ ] [S2-732](../BoxOfficeZone-Master.md#L732) Super Admin Role-based access control (RBAC)
- [ ] [S2-733](../BoxOfficeZone-Master.md#L733) KYC verification system
- [ ] [S2-734](../BoxOfficeZone-Master.md#L734) Fraud detection system
- [ ] [S2-735](../BoxOfficeZone-Master.md#L735) Email verification status
- [ ] [S2-736](../BoxOfficeZone-Master.md#L736) Bulk Users/Creators/Festival Data import/export option
- [ ] [S2-737](../BoxOfficeZone-Master.md#L737) View payment history and manage (Transaction history, Project Submission payments, View Revenue Generate)
- [ ] [S2-738](../BoxOfficeZone-Master.md#L738) Manage System commission rate individually and flexibility ( Festival Wise - New or old / Year Wise / Review wise)
- [ ] [S2-739](../BoxOfficeZone-Master.md#L739) Assign subscription plan for new and old festiaval yearly/ Monthly for pro/premium - After 1 year / 2 year free
- [ ] [S2-740](../BoxOfficeZone-Master.md#L740) Approve, remove and add custom categories and sub category for Film festivals
- [ ] [S2-741](../BoxOfficeZone-Master.md#L741) Review & rating system manage all festivals (View,edit,remove,add )
- [ ] [S2-742](../BoxOfficeZone-Master.md#L742) Promo code/Coupon Code management - Create/update/delete promo code for submitter to get discount
- [ ] [S2-743](../BoxOfficeZone-Master.md#L743) Can create Clone festival of any
- [ ] [S2-744](../BoxOfficeZone-Master.md#L744) Auto-expire festivals after deadline
- [ ] [S2-745](../BoxOfficeZone-Master.md#L745) Auto-send reminder before deadline
- [ ] [S2-746](../BoxOfficeZone-Master.md#L746) Payment status Showing Festival wise and Project wise
- [ ] [S2-747](../BoxOfficeZone-Master.md#L747) Category wise filter showing
- [ ] [S2-748](../BoxOfficeZone-Master.md#L748) Submission tracking both Submitters & Festival Organizer
- [ ] [S2-749](../BoxOfficeZone-Master.md#L749) Multi Festivals, Workshops / Shows / Events showing
- [ ] [S2-750](../BoxOfficeZone-Master.md#L750) Force accept/reject Submission & Festivals /shows / Workshops
- [ ] [S2-751](../BoxOfficeZone-Master.md#L751) Submission control both Submitters & Festival Organizer
- [ ] [S2-752](../BoxOfficeZone-Master.md#L752) Submission Exports Every Filter wise
- [ ] [S2-753](../BoxOfficeZone-Master.md#L753) Refund manually (Strong Refund Handling System)
- [ ] [S2-754](../BoxOfficeZone-Master.md#L754) Download Project files (or cloud link) / Festival Files (or cloud link)
- [ ] [S2-755](../BoxOfficeZone-Master.md#L755) Flag /blocked suspicious content / Festival / Creators
- [ ] [S2-756](../BoxOfficeZone-Master.md#L756) Auto-notify Project maker when status changes
- [ ] [S2-757](../BoxOfficeZone-Master.md#L757) Auto-lock submissions after deadline
- [ ] [S2-758](../BoxOfficeZone-Master.md#L758) Auto-generate submission ID
- [ ] [S2-759](../BoxOfficeZone-Master.md#L759) Duplicate Project detection
- [ ] [S2-760](../BoxOfficeZone-Master.md#L760) Review and Rating System
- [ ] [S2-761](../BoxOfficeZone-Master.md#L761) AI-based Project category suggestion
- [ ] [S2-762](../BoxOfficeZone-Master.md#L762) Auto Commission Split
- [ ] [S2-763](../BoxOfficeZone-Master.md#L763) Auto Invoice Generation (PDF)
- [ ] [S2-764](../BoxOfficeZone-Master.md#L764) Auto payout scheduling (weekly/monthly)
- [ ] [S2-765](../BoxOfficeZone-Master.md#L765) Manual payout override
- [ ] [S2-766](../BoxOfficeZone-Master.md#L766) GST/VAT Support and management
- [ ] [S2-767](../BoxOfficeZone-Master.md#L767) Affiliate tracking and management
- [ ] [S2-768](../BoxOfficeZone-Master.md#L768) IF deadline reached → Close submissions
- [ ] [S2-769](../BoxOfficeZone-Master.md#L769) IF payment successed → Confirm submission
- [ ] [S2-770](../BoxOfficeZone-Master.md#L770) IF organizer inactive 30 or 60 days → Send reminder
- [ ] [S2-771](../BoxOfficeZone-Master.md#L771) IF refund requested → Notify admin
- [ ] [S2-772](../BoxOfficeZone-Master.md#L772) IF get awarded → Generate certificate (Certificate auto-generator)
- [ ] [S2-773](../BoxOfficeZone-Master.md#L773) Daily cleanup for speed and cache clear
- [ ] [S2-774](../BoxOfficeZone-Master.md#L774) Email queue processing
- [ ] [S2-775](../BoxOfficeZone-Master.md#L775) Payment reconciliation
- [ ] [S2-776](../BoxOfficeZone-Master.md#L776) AI Chatbot for Support / Solve Complains
- [ ] [S2-777](../BoxOfficeZone-Master.md#L777) Expired festival auto-archive
- [ ] [S2-778](../BoxOfficeZone-Master.md#L778) Bulk email system
- [ ] [S2-779](../BoxOfficeZone-Master.md#L779) IF deadline reached → Close submissions ↔ S2-768
- [ ] [S2-780](../BoxOfficeZone-Master.md#L780) IF payment successed → Confirm submission ↔ S2-769
- [ ] [S2-781](../BoxOfficeZone-Master.md#L781) IF organizer inactive 30 or 60 days → Send reminder ↔ S2-770
- [ ] [S2-782](../BoxOfficeZone-Master.md#L782) IF refund requested → Notify admin ↔ S2-771
- [ ] [S2-783](../BoxOfficeZone-Master.md#L783) IF get awarded → Generate certificate (Certificate auto-generator) ↔ S2-772
- [ ] [S2-784](../BoxOfficeZone-Master.md#L784) Login activity logs
- [ ] [S2-785](../BoxOfficeZone-Master.md#L785) IP tracking & Blocking
- [ ] [S2-786](../BoxOfficeZone-Master.md#L786) Fraud detection system ↔ S2-734
- [ ] [S2-787](../BoxOfficeZone-Master.md#L787) Duplicate Project detection ↔ S2-759
- [ ] [S2-788](../BoxOfficeZone-Master.md#L788) Two-factor authentication
- [ ] [S2-789](../BoxOfficeZone-Master.md#L789) Role permission matrix
- [ ] [S2-790](../BoxOfficeZone-Master.md#L790) API key management
- [ ] [S2-791](../BoxOfficeZone-Master.md#L791) Webhook System
- [ ] [S2-792](../BoxOfficeZone-Master.md#L792) Backup & restore system
- [ ] [S2-793](../BoxOfficeZone-Master.md#L793) Secure file storage System
- [ ] [S2-794](../BoxOfficeZone-Master.md#L794) Secure Website Security for hacking / Debugging
- [ ] [S2-795](../BoxOfficeZone-Master.md#L795) Cookie Settings
- [ ] [S2-796](../BoxOfficeZone-Master.md#L796) File Encryption
- [ ] [S2-797](../BoxOfficeZone-Master.md#L797) ***All security details can Export to : .csv,.xlsx,.pdf
- [ ] [S2-798](../BoxOfficeZone-Master.md#L798) Multicurrency Management
- [ ] [S2-799](../BoxOfficeZone-Master.md#L799) Multilanguage Management
- [ ] [S3-805](../BoxOfficeZone-Master.md#L805) PROJECT SUBMISSION AGREEMENT
- [ ] [S3-806](../BoxOfficeZone-Master.md#L806) Last Updated: [Insert Date]
- [ ] [S3-807](../BoxOfficeZone-Master.md#L807) This Project Submission Agreement (“Agreement”) is entered into between:
- [ ] [S3-808](../BoxOfficeZone-Master.md#L808) BoxOfficeZone, registered under the laws of India, and the submitting Project Name by Creator Name. By submitting a project, the Submitter must agree to the following:
- [ ] [S3-809](../BoxOfficeZone-Master.md#L809) 1. Ownership & Rights Declaration
- [ ] [S3-810](../BoxOfficeZone-Master.md#L810) The Submitter confirms that:
- [ ] [S3-811](../BoxOfficeZone-Master.md#L811) They are the legal owner of the Project submitted.
- [ ] [S3-812](../BoxOfficeZone-Master.md#L812) Full legal rights to all project components—such as music, footage, scripts, performances, and third-party materials.
- [ ] [S3-813](../BoxOfficeZone-Master.md#L813) Theproject does not infringe any copyright, trademark, or intellectual property rights.
- [ ] [S3-814](../BoxOfficeZone-Master.md#L814) Performer releases obtained
- [ ] [S3-815](../BoxOfficeZone-Master.md#L815) No defamatory or unlawful material
- [ ] [S3-816](../BoxOfficeZone-Master.md#L816) Corporate or institutional applicants must have the appropriate authority to enter into legal obligations or make decisions on behalf of their respective organizations.
- [ ] [S3-817](../BoxOfficeZone-Master.md#L817) 2. Submission Purpose
- [ ] [S3-818](../BoxOfficeZone-Master.md#L818) The Project is submitted solely for:
- [ ] [S3-819](../BoxOfficeZone-Master.md#L819) Festival Consideration & Screening
- [ ] [S3-820](../BoxOfficeZone-Master.md#L820) JudgesReviews&Ratings
- [ ] [S3-821](../BoxOfficeZone-Master.md#L821) Programming evaluation
- [ ] [S3-822](../BoxOfficeZone-Master.md#L822) Voting Audience
- [ ] [S3-823](../BoxOfficeZone-Master.md#L823) Purchase Tickets
- [ ] [S3-824](../BoxOfficeZone-Master.md#L824) 3. Nature of Platform
- [ ] [S3-825](../BoxOfficeZone-Master.md#L825) The Platform operates as a submission facilitation intermediary and:
- [ ] [S3-826](../BoxOfficeZone-Master.md#L826) Does not produce, distribute, sell, or commercially exploit Projects.
- [ ] [S3-827](../BoxOfficeZone-Master.md#L827) Does not claim ownership of the project
- [ ] [S3-828](../BoxOfficeZone-Master.md#L828) Acts solely as a technology service provider.
- [ ] [S3-829](../BoxOfficeZone-Master.md#L829) 4. License Grant (Limited)
- [ ] [S3-830](../BoxOfficeZone-Master.md#L830) The Submitter grants the platform a non-exclusive, royalty-free, limited license to:
- [ ] [S3-831](../BoxOfficeZone-Master.md#L831) Stream or showing the project privately for internal jury review, Online Event or Audience Choice Prospectives
- [ ] [S3-832](../BoxOfficeZone-Master.md#L832) Use Project stills, posters, trailer (if provided) for promotional purposes.
- [ ] [S3-833](../BoxOfficeZone-Master.md#L833) This license does not transfer ownership.
- [ ] [S3-834](../BoxOfficeZone-Master.md#L834) 5. Screening Rights
- [ ] [S3-835](../BoxOfficeZone-Master.md#L835) Submission does NOT automatically guarantee:
- [ ] [S3-836](../BoxOfficeZone-Master.md#L836) Selection or any Awarded
- [ ] [S3-837](../BoxOfficeZone-Master.md#L837) Public screening
- [ ] [S3-838](../BoxOfficeZone-Master.md#L838) Separate agreement may be required if project is selectedor awarded by the festival
- [ ] [S3-839](../BoxOfficeZone-Master.md#L839) 6. Fees & Refund Policy
- [ ] [S3-840](../BoxOfficeZone-Master.md#L840) Submission fees are non-refundable unless technical error occurs:
- [ ] [S3-841](../BoxOfficeZone-Master.md#L841) Fee payment does not guarantee selection.
- [ ] [S3-842](../BoxOfficeZone-Master.md#L842) Submission fees are service charges.
- [ ] [S3-843](../BoxOfficeZone-Master.md#L843) Selection depends on the festival organizers.
- [ ] [S3-844](../BoxOfficeZone-Master.md#L844) Submission fees refundable if submitter get add protection.
- [ ] [S3-845](../BoxOfficeZone-Master.md#L845) 7. Liability & Indemnification
- [ ] [S3-846](../BoxOfficeZone-Master.md#L846) The Submitter agrees to indemnify and hold harmless the platform from:
- [ ] [S3-847](../BoxOfficeZone-Master.md#L847) Copyright claims &violations.
- [ ] [S3-848](../BoxOfficeZone-Master.md#L848) Legal claims and Privacy violations
- [ ] [S3-849](../BoxOfficeZone-Master.md#L849) Third-party complaints
- [ ] [S3-850](../BoxOfficeZone-Master.md#L850) Trademark disputes
- [ ] [S3-851](../BoxOfficeZone-Master.md#L851) Technical online streaming issues beyond reasonable control
- [ ] [S3-852](../BoxOfficeZone-Master.md#L852) 8. Force Majeure
- [ ] [S3-853](../BoxOfficeZone-Master.md#L853) Platform not responsible for delays due to:
- [ ] [S3-854](../BoxOfficeZone-Master.md#L854) Government restrictions
- [ ] [S3-855](../BoxOfficeZone-Master.md#L855) Cyber attacks
- [ ] [S3-856](../BoxOfficeZone-Master.md#L856) Natural disasters
- [ ] [S3-857](../BoxOfficeZone-Master.md#L857) Payment gateway outages
- [ ] [S3-858](../BoxOfficeZone-Master.md#L858) 9. DataUsage
- [ ] [S3-859](../BoxOfficeZone-Master.md#L859) Personal data collected will be processed according to our Privacy Policy and
- [ ] [S3-860](../BoxOfficeZone-Master.md#L860) may include:
- [ ] [S3-861](../BoxOfficeZone-Master.md#L861) Name
- [ ] [S3-862](../BoxOfficeZone-Master.md#L862) Email
- [ ] [S3-863](../BoxOfficeZone-Master.md#L863) Payment information
- [ ] [S3-864](../BoxOfficeZone-Master.md#L864) Project files
- [ ] [S3-865](../BoxOfficeZone-Master.md#L865) Country of origin
- [ ] [S3-866](../BoxOfficeZone-Master.md#L866) Compliance under:
- [ ] [S3-867](../BoxOfficeZone-Master.md#L867) Ministry of Electronics and Information Technology
- [ ] [S3-868](../BoxOfficeZone-Master.md#L868) European Union (GDPR, if applicable)
- [ ] [S3-869](../BoxOfficeZone-Master.md#L869) 10. Data Security
- [ ] [S3-870](../BoxOfficeZone-Master.md#L870) Any Submission and transactionwith data restriction policy:
- [ ] [S3-871](../BoxOfficeZone-Master.md#L871) SSL encryption mandatory
- [ ] [S3-872](../BoxOfficeZone-Master.md#L872) Restricted internal access
- [ ] [S3-873](../BoxOfficeZone-Master.md#L873) No public hosting of project
- [ ] [S3-874](../BoxOfficeZone-Master.md#L874) 11. GDPR Rights (If EU Users)
- [ ] [S3-875](../BoxOfficeZone-Master.md#L875) EU submitters may:
- [ ] [S3-876](../BoxOfficeZone-Master.md#L876) Request data deletion
- [ ] [S3-877](../BoxOfficeZone-Master.md#L877) Request data access
- [ ] [S3-878](../BoxOfficeZone-Master.md#L878) Withdraw consent
- [ ] [S3-879](../BoxOfficeZone-Master.md#L879) Data deletion requests processed within 30 days.
- [ ] [S3-880](../BoxOfficeZone-Master.md#L880) 12. Arbitration&Amendments
- [ ] [S3-881](../BoxOfficeZone-Master.md#L881) Disputes may be resolved through arbitration under Indian Arbitration Actand Platform may update terms with notice on website.
- [ ] [S3-882](../BoxOfficeZone-Master.md#L882) 13. Governing Law
- [ ] [S3-883](../BoxOfficeZone-Master.md#L883) This Agreement shall be governed by the laws of India, and disputes shall be subject to jurisdiction of courts in Kolkata, West Bengal.
- [ ] [S3-884](../BoxOfficeZone-Master.md#L884) ☐ I have read and agree to theProject Submission Agreement.
- [ ] [S3-885](../BoxOfficeZone-Master.md#L885) ☐ I confirm I own all rights of this project☐ I confirm music and other details are licensed.☐ I accept legal responsibility,Rules & Regulations , Privacy Policy and terms & Conditions
- [ ] [S4-891](../BoxOfficeZone-Master.md#L891) Troubleshooting Video, Audio & File Embeds
- [ ] [S4-892](../BoxOfficeZone-Master.md#L892) BoxOfficeZone allows filmmakers, photographers, musicians, writers and other creative professionals to share their projects using supported external hosting platforms or direct file uploads.
- [ ] [S4-893](../BoxOfficeZone-Master.md#L893) Creators can link videos, music, audio recordings, screenplays, scripts, documents, images and posters to their BoxOfficeZone project profiles.
- [ ] [S4-894](../BoxOfficeZone-Master.md#L894) When a supported link is submitted correctly, festival organizers and authorized reviewers can view or listen to the content directly within the BoxOfficeZone platform, without needing to visit the original hosting website.
- [ ] [S4-895](../BoxOfficeZone-Master.md#L895) Please follow the instructions below to ensure your embedded content displays and works correctly.
- [ ] [S4-896](../BoxOfficeZone-Master.md#L896) VIDEO HOSTING – VIMEO, YOUTUBE & WISTIA
- [ ] [S4-897](../BoxOfficeZone-Master.md#L897) If your film or trailer is already hosted on Vimeo, YouTube or Wistia, you can simply link the video to your BoxOfficeZone project.
- [ ] [S4-898](../BoxOfficeZone-Master.md#L898) Festival organizers and authorized reviewers will be able to watch your film through the embedded video player on your project page, provided the hosting platform's privacy and embedding settings allow access.
- [ ] [S4-899](../BoxOfficeZone-Master.md#L899) If a festival requires a downloadable copy of your film for physical screenings or festival programming, you must separately enable downloading or provide an authorized download link. Embedding a video does not automatically grant download permission.
- [ ] [S4-900](../BoxOfficeZone-Master.md#L900) Vimeo
- [ ] [S4-901](../BoxOfficeZone-Master.md#L901) If you are linking a video through Vimeo, make sure your video settings allow embedding. This enables your video player to appear directly within BoxOfficeZone while maintaining the privacy settings supported by Vimeo.
- [ ] [S4-902](../BoxOfficeZone-Master.md#L902) To enable embedding:
- [ ] [S4-903](../BoxOfficeZone-Master.md#L903) Log in to your Vimeo account.
- [ ] [S4-904](../BoxOfficeZone-Master.md#L904) Open the video you want to share.
- [ ] [S4-905](../BoxOfficeZone-Master.md#L905) Select Share → Embed.
- [ ] [S4-906](../BoxOfficeZone-Master.md#L906) Open Embed Privacy.
- [ ] [S4-907](../BoxOfficeZone-Master.md#L907) Under "Where Can This Video Be Embedded?", select "Anywhere" or add BoxOfficeZone's authorized domain if supported by your Vimeo plan.
- [ ] [S4-908](../BoxOfficeZone-Master.md#L908) Set your video link privacy to Public, Unlisted or Password, according to your requirements.
- [ ] [S4-909](../BoxOfficeZone-Master.md#L909) Copy the complete Vimeo video sharing URL.
- [ ] [S4-910](../BoxOfficeZone-Master.md#L910) Paste the link into the Vimeo video field in your BoxOfficeZone project.
- [ ] [S4-911](../BoxOfficeZone-Master.md#L911) Important:
- [ ] [S4-912](../BoxOfficeZone-Master.md#L912) Make sure embedding is enabled.
- [ ] [S4-913](../BoxOfficeZone-Master.md#L913) Preserve the complete sharing URL, including any privacy-related parameters.
- [ ] [S4-914](../BoxOfficeZone-Master.md#L914) For password-protected videos, provide the required password through the designated secure access field.
- [ ] [S4-915](../BoxOfficeZone-Master.md#L915) If the video player displays an error or a privacy restriction message, review your Vimeo embedding and privacy settings.
- [ ] [S4-916](../BoxOfficeZone-Master.md#L916) Trailers intended for public viewing should have suitable public visibility and embedding permissions.
- [ ] [S4-917](../BoxOfficeZone-Master.md#L917) Vimeo Help: https://help.vimeo.com/
- [ ] [S4-918](../BoxOfficeZone-Master.md#L918) YouTube
- [ ] [S4-919](../BoxOfficeZone-Master.md#L919) If you are linking a YouTube video, make sure your video visibility is set to Public or Unlisted. Private YouTube videos cannot be accessed by ordinary external embedded viewers.
- [ ] [S4-920](../BoxOfficeZone-Master.md#L920) To enable embedding: ↔ S4-902
- [ ] [S4-921](../BoxOfficeZone-Master.md#L921) Log in to YouTube Studio.
- [ ] [S4-922](../BoxOfficeZone-Master.md#L922) Select Content.
- [ ] [S4-923](../BoxOfficeZone-Master.md#L923) Choose the video you want to share.
- [ ] [S4-924](../BoxOfficeZone-Master.md#L924) Open the video details.
- [ ] [S4-925](../BoxOfficeZone-Master.md#L925) Select Show More.
- [ ] [S4-926](../BoxOfficeZone-Master.md#L926) Find the License and Distribution or embedding-related settings.
- [ ] [S4-927](../BoxOfficeZone-Master.md#L927) Make sure Allow Embedding is enabled, where available.
- [ ] [S4-928](../BoxOfficeZone-Master.md#L928) Set the video visibility to Public or Unlisted.
- [ ] [S4-929](../BoxOfficeZone-Master.md#L929) Copy the YouTube video URL.
- [ ] [S4-930](../BoxOfficeZone-Master.md#L930) Paste the link into your BoxOfficeZone project.
- [ ] [S4-931](../BoxOfficeZone-Master.md#L931) Important: ↔ S4-911
- [ ] [S4-932](../BoxOfficeZone-Master.md#L932) Private videos cannot be viewed by festival organizers through a normal embedded player.
- [ ] [S4-933](../BoxOfficeZone-Master.md#L933) Unlisted videos can generally be watched by anyone who has access to the link.
- [ ] [S4-934](../BoxOfficeZone-Master.md#L934) YouTube does not provide Vimeo-style password-protected private screeners through its standard unlisted-video feature.
- [ ] [S4-935](../BoxOfficeZone-Master.md#L935) Some videos may be restricted by age, region, copyright or account permissions.
- [ ] [S4-936](../BoxOfficeZone-Master.md#L936) YouTube Help: https://support.google.com/youtube/
- [ ] [S4-937](../BoxOfficeZone-Master.md#L937) Wistia
- [ ] [S4-938](../BoxOfficeZone-Master.md#L938) Wistia provides professional video hosting with customizable embedded players and privacy options.
- [ ] [S4-939](../BoxOfficeZone-Master.md#L939) To enable embedding: ↔ S4-902
- [ ] [S4-940](../BoxOfficeZone-Master.md#L940) Log in to your Wistia account.
- [ ] [S4-941](../BoxOfficeZone-Master.md#L941) Upload your film or open the existing video.
- [ ] [S4-942](../BoxOfficeZone-Master.md#L942) Open the video sharing or embed settings.
- [ ] [S4-943](../BoxOfficeZone-Master.md#L943) Configure the privacy and access permissions.
- [ ] [S4-944](../BoxOfficeZone-Master.md#L944) Select the Embed option.
- [ ] [S4-945](../BoxOfficeZone-Master.md#L945) Copy the supported media URL or embed information.
- [ ] [S4-946](../BoxOfficeZone-Master.md#L946) Paste the link into your BoxOfficeZone project. ↔ S4-930
- [ ] [S4-947](../BoxOfficeZone-Master.md#L947) Important: ↔ S4-911
- [ ] [S4-948](../BoxOfficeZone-Master.md#L948) Make sure the video is available to the intended viewers.
- [ ] [S4-949](../BoxOfficeZone-Master.md#L949) Configure password protection or domain restrictions where applicable.
- [ ] [S4-950](../BoxOfficeZone-Master.md#L950) If using a restricted embed, allow the BoxOfficeZone domain.
- [ ] [S4-951](../BoxOfficeZone-Master.md#L951) A share link and an embed URL may be different. Use the supported video link format.
- [ ] [S4-952](../BoxOfficeZone-Master.md#L952) Wistia Help: https://support.wistia.com/
- [ ] [S4-953](../BoxOfficeZone-Master.md#L953) MUSIC & AUDIO HOSTING – SOUNDCLOUD, AUDIOMACK & BANDCAMP
- [ ] [S4-954](../BoxOfficeZone-Master.md#L954) Creators can share original songs, music compositions, background scores, soundtracks, albums, podcasts and other audio projects through supported music hosting platforms.
- [ ] [S4-955](../BoxOfficeZone-Master.md#L955) When linking external music, ensure that the track is accessible to the intended festival organizers and that embedding is permitted.
- [ ] [S4-956](../BoxOfficeZone-Master.md#L956) SoundCloud
- [ ] [S4-957](../BoxOfficeZone-Master.md#L957) SoundCloud allows creators to upload and share music tracks, audio recordings and other sound projects.
- [ ] [S4-958](../BoxOfficeZone-Master.md#L958) To enable embedding: ↔ S4-902
- [ ] [S4-959](../BoxOfficeZone-Master.md#L959) Log in to your SoundCloud account.
- [ ] [S4-960](../BoxOfficeZone-Master.md#L960) Open the track you want to share.
- [ ] [S4-961](../BoxOfficeZone-Master.md#L961) Select the Share option.
- [ ] [S4-962](../BoxOfficeZone-Master.md#L962) Open the Embed tab.
- [ ] [S4-963](../BoxOfficeZone-Master.md#L963) Review the track's privacy settings.
- [ ] [S4-964](../BoxOfficeZone-Master.md#L964) Ensure that the track is public or that its private sharing link is accessible to the intended reviewers.
- [ ] [S4-965](../BoxOfficeZone-Master.md#L965) Copy the supported track URL.
- [ ] [S4-966](../BoxOfficeZone-Master.md#L966) Paste the link into your BoxOfficeZone Music & Audio field.
- [ ] [S4-967](../BoxOfficeZone-Master.md#L967) Important: ↔ S4-911
- [ ] [S4-968](../BoxOfficeZone-Master.md#L968) Private tracks require the appropriate secret sharing link.
- [ ] [S4-969](../BoxOfficeZone-Master.md#L969) Make sure the track can be played by the intended reviewers.
- [ ] [S4-970](../BoxOfficeZone-Master.md#L970) Do not use a link that requires an inaccessible account login.
- [ ] [S4-971](../BoxOfficeZone-Master.md#L971) If embedding is disabled or restricted, the player may not display correctly.
- [ ] [S4-972](../BoxOfficeZone-Master.md#L972) SoundCloud Help: https://help.soundcloud.com/
- [ ] [S4-973](../BoxOfficeZone-Master.md#L973) Audiomack
- [ ] [S4-974](../BoxOfficeZone-Master.md#L974) Audiomack allows independent musicians and creators to share songs, albums and audio projects.
- [ ] [S4-975](../BoxOfficeZone-Master.md#L975) To enable embedding: ↔ S4-902
- [ ] [S4-976](../BoxOfficeZone-Master.md#L976) Log in to your Audiomack account.
- [ ] [S4-977](../BoxOfficeZone-Master.md#L977) Open the song or album you want to share.
- [ ] [S4-978](../BoxOfficeZone-Master.md#L978) Locate the Share option.
- [ ] [S4-979](../BoxOfficeZone-Master.md#L979) Copy the supported sharing URL.
- [ ] [S4-980](../BoxOfficeZone-Master.md#L980) Confirm that the content is available to the intended viewers.
- [ ] [S4-981](../BoxOfficeZone-Master.md#L981) Paste the link into your BoxOfficeZone Music & Audio field. ↔ S4-966
- [ ] [S4-982](../BoxOfficeZone-Master.md#L982) Important: ↔ S4-911
- [ ] [S4-983](../BoxOfficeZone-Master.md#L983) Make sure the song or album is accessible.
- [ ] [S4-984](../BoxOfficeZone-Master.md#L984) Private links must have the required viewing permissions.
- [ ] [S4-985](../BoxOfficeZone-Master.md#L985) If the audio player does not appear, check whether the content supports external embedding.
- [ ] [S4-986](../BoxOfficeZone-Master.md#L986) Audiomack: https://audiomack.com/
- [ ] [S4-987](../BoxOfficeZone-Master.md#L987) Bandcamp
- [ ] [S4-988](../BoxOfficeZone-Master.md#L988) Bandcamp allows musicians and composers to upload and share individual tracks, albums and soundtracks.
- [ ] [S4-989](../BoxOfficeZone-Master.md#L989) To enable embedding: ↔ S4-902
- [ ] [S4-990](../BoxOfficeZone-Master.md#L990) Log in to your Bandcamp account.
- [ ] [S4-991](../BoxOfficeZone-Master.md#L991) Open your artist or album page.
- [ ] [S4-992](../BoxOfficeZone-Master.md#L992) Locate the Share or Embed option.
- [ ] [S4-993](../BoxOfficeZone-Master.md#L993) Copy the supported sharing URL or player embed information.
- [ ] [S4-994](../BoxOfficeZone-Master.md#L994) Check that the track or album is accessible to the intended reviewers.
- [ ] [S4-995](../BoxOfficeZone-Master.md#L995) Paste the supported link into your BoxOfficeZone Music & Audio field.
- [ ] [S4-996](../BoxOfficeZone-Master.md#L996) Important: ↔ S4-911
- [ ] [S4-997](../BoxOfficeZone-Master.md#L997) Private or draft releases may have additional access restrictions.
- [ ] [S4-998](../BoxOfficeZone-Master.md#L998) Ensure that the intended festival organizers can access the music.
- [ ] [S4-999](../BoxOfficeZone-Master.md#L999) Public album pages and eligible private streaming links can be used according to their sharing permissions.
- [ ] [S4-1000](../BoxOfficeZone-Master.md#L1000) Bandcamp: https://bandcamp.com/
- [ ] [S4-1001](../BoxOfficeZone-Master.md#L1001) SCRIPT, DOCUMENT, IMAGE & POSTER HOSTING – GOOGLE DRIVE, DROPBOX & ONEDRIVE
- [ ] [S4-1002](../BoxOfficeZone-Master.md#L1002) Creators can submit screenplays, scripts, stories, synopses, treatments, project proposals, photographs, artwork, posters and other supporting documents through supported cloud storage platforms.
- [ ] [S4-1003](../BoxOfficeZone-Master.md#L1003) When linking an external document, make sure the sharing permissions allow authorized festival organizers to access the file.
- [ ] [S4-1004](../BoxOfficeZone-Master.md#L1004) Google Drive
- [ ] [S4-1005](../BoxOfficeZone-Master.md#L1005) Google Drive supports sharing and previewing PDF, DOCX, image and other compatible files.
- [ ] [S4-1006](../BoxOfficeZone-Master.md#L1006) To enable sharing:
- [ ] [S4-1007](../BoxOfficeZone-Master.md#L1007) Log in to your Google Drive account.
- [ ] [S4-1008](../BoxOfficeZone-Master.md#L1008) Upload your script, document, image or poster.
- [ ] [S4-1009](../BoxOfficeZone-Master.md#L1009) Right-click the file and select Share.
- [ ] [S4-1010](../BoxOfficeZone-Master.md#L1010) Under General Access, select the appropriate sharing option.
- [ ] [S4-1011](../BoxOfficeZone-Master.md#L1011) Select Anyone with the link if you want link-based access, or use restricted access when the BoxOfficeZone integration supports authorized reviewer permissions.
- [ ] [S4-1012](../BoxOfficeZone-Master.md#L1012) Set the permission to Viewer.
- [ ] [S4-1013](../BoxOfficeZone-Master.md#L1013) Copy the sharing link.
- [ ] [S4-1014](../BoxOfficeZone-Master.md#L1014) Paste the link into your BoxOfficeZone project. ↔ S4-930
- [ ] [S4-1015](../BoxOfficeZone-Master.md#L1015) Important: ↔ S4-911
- [ ] [S4-1016](../BoxOfficeZone-Master.md#L1016) Make sure the reviewer has permission to access the file.
- [ ] [S4-1017](../BoxOfficeZone-Master.md#L1017) Use Viewer permission instead of Editor permission.
- [ ] [S4-1018](../BoxOfficeZone-Master.md#L1018) Restricted Google Drive files will not be accessible to reviewers unless they are specifically authorized.
- [ ] [S4-1019](../BoxOfficeZone-Master.md#L1019) Google Drive previews may require an authenticated Google account depending on the sharing settings.
- [ ] [S4-1020](../BoxOfficeZone-Master.md#L1020) Google Drive Help: https://support.google.com/drive/
- [ ] [S4-1021](../BoxOfficeZone-Master.md#L1021) Dropbox
- [ ] [S4-1022](../BoxOfficeZone-Master.md#L1022) Dropbox allows creators to share scripts, PDFs, photographs, posters and other project documents.
- [ ] [S4-1023](../BoxOfficeZone-Master.md#L1023) To enable sharing: ↔ S4-1006
- [ ] [S4-1024](../BoxOfficeZone-Master.md#L1024) Log in to your Dropbox account.
- [ ] [S4-1025](../BoxOfficeZone-Master.md#L1025) Upload your file.
- [ ] [S4-1026](../BoxOfficeZone-Master.md#L1026) Locate the file and select Share.
- [ ] [S4-1027](../BoxOfficeZone-Master.md#L1027) Create a sharing link.
- [ ] [S4-1028](../BoxOfficeZone-Master.md#L1028) Configure the appropriate viewing permissions.
- [ ] [S4-1029](../BoxOfficeZone-Master.md#L1029) If available under your subscription, enable password protection or link expiry.
- [ ] [S4-1030](../BoxOfficeZone-Master.md#L1030) Copy the sharing URL.
- [ ] [S4-1031](../BoxOfficeZone-Master.md#L1031) Paste the link into your BoxOfficeZone project. ↔ S4-930
- [ ] [S4-1032](../BoxOfficeZone-Master.md#L1032) Important: ↔ S4-911
- [ ] [S4-1033](../BoxOfficeZone-Master.md#L1033) Ensure the link allows the intended reviewers to view the file.
- [ ] [S4-1034](../BoxOfficeZone-Master.md#L1034) Use view-only permissions.
- [ ] [S4-1035](../BoxOfficeZone-Master.md#L1035) Password-protected links require the password to be provided securely.
- [ ] [S4-1036](../BoxOfficeZone-Master.md#L1036) If a preview is unavailable, reviewers may need to open the file externally.
- [ ] [S4-1037](../BoxOfficeZone-Master.md#L1037) Dropbox Help: https://help.dropbox.com/
- [ ] [S4-1038](../BoxOfficeZone-Master.md#L1038) Microsoft OneDrive
- [ ] [S4-1039](../BoxOfficeZone-Master.md#L1039) OneDrive supports sharing Word documents, PDFs, images, posters and other project materials.
- [ ] [S4-1040](../BoxOfficeZone-Master.md#L1040) To enable sharing: ↔ S4-1006
- [ ] [S4-1041](../BoxOfficeZone-Master.md#L1041) Log in to your Microsoft OneDrive account.
- [ ] [S4-1042](../BoxOfficeZone-Master.md#L1042) Upload the required file.
- [ ] [S4-1043](../BoxOfficeZone-Master.md#L1043) Select the file and click Share.
- [ ] [S4-1044](../BoxOfficeZone-Master.md#L1044) Configure the link access permissions.
- [ ] [S4-1045](../BoxOfficeZone-Master.md#L1045) Select viewing permission instead of editing permission.
- [ ] [S4-1046](../BoxOfficeZone-Master.md#L1046) Copy the sharing URL. ↔ S4-1030
- [ ] [S4-1047](../BoxOfficeZone-Master.md#L1047) Paste the link into your BoxOfficeZone project. ↔ S4-930
- [ ] [S4-1048](../BoxOfficeZone-Master.md#L1048) Important: ↔ S4-911
- [ ] [S4-1049](../BoxOfficeZone-Master.md#L1049) Confirm that the link is accessible to the intended reviewers.
- [ ] [S4-1050](../BoxOfficeZone-Master.md#L1050) Avoid links restricted to your organization unless the reviewers have authorized access.
- [ ] [S4-1051](../BoxOfficeZone-Master.md#L1051) Password protection and expiry options may depend on your Microsoft subscription.
- [ ] [S4-1052](../BoxOfficeZone-Master.md#L1052) OneDrive Help: https://support.microsoft.com/onedrive
- [ ] [S4-1053](../BoxOfficeZone-Master.md#L1053) DIRECT FILE UPLOAD TO BOXOFFICEZONE
- [ ] [S4-1054](../BoxOfficeZone-Master.md#L1054) Creators who do not wish to use external hosting platforms can upload supported files directly to BoxOfficeZone.
- [ ] [S4-1055](../BoxOfficeZone-Master.md#L1055) Depending on the submission category, the following formats may be accepted.
- [ ] [S4-1056](../BoxOfficeZone-Master.md#L1056) Music & Audio:
- [ ] [S4-1057](../BoxOfficeZone-Master.md#L1057) MP3
- [ ] [S4-1058](../BoxOfficeZone-Master.md#L1058) WAV
- [ ] [S4-1059](../BoxOfficeZone-Master.md#L1059) AAC
- [ ] [S4-1060](../BoxOfficeZone-Master.md#L1060) FLAC
- [ ] [S4-1061](../BoxOfficeZone-Master.md#L1061) M4A
- [ ] [S4-1062](../BoxOfficeZone-Master.md#L1062) Scripts & Documents:
- [ ] [S4-1063](../BoxOfficeZone-Master.md#L1063) PDF
- [ ] [S4-1064](../BoxOfficeZone-Master.md#L1064) DOC
- [ ] [S4-1065](../BoxOfficeZone-Master.md#L1065) DOCX
- [ ] [S4-1066](../BoxOfficeZone-Master.md#L1066) FDX
- [ ] [S4-1067](../BoxOfficeZone-Master.md#L1067) FOUNTAIN
- [ ] [S4-1068](../BoxOfficeZone-Master.md#L1068) TXT
- [ ] [S4-1069](../BoxOfficeZone-Master.md#L1069) RTF
- [ ] [S4-1070](../BoxOfficeZone-Master.md#L1070) Images & Posters:
- [ ] [S4-1071](../BoxOfficeZone-Master.md#L1071) JPG / JPEG
- [ ] [S4-1072](../BoxOfficeZone-Master.md#L1072) PNG
- [ ] [S4-1073](../BoxOfficeZone-Master.md#L1073) WEBP
- [ ] [S4-1074](../BoxOfficeZone-Master.md#L1074) Video:
- [ ] [S4-1075](../BoxOfficeZone-Master.md#L1075) MP4
- [ ] [S4-1076](../BoxOfficeZone-Master.md#L1076) MOV
- [ ] [S4-1077](../BoxOfficeZone-Master.md#L1077) Other formats supported by the BoxOfficeZone video upload system.
- [ ] [S4-1078](../BoxOfficeZone-Master.md#L1078) Directly uploaded files will be processed and stored using BoxOfficeZone's designated media storage infrastructure. Authorized festival organizers can access the content through the relevant project page.
- [ ] [S4-1079](../BoxOfficeZone-Master.md#L1079) File size limits, supported formats and storage allowances are subject to BoxOfficeZone's current upload policy and membership plan.
- [ ] [S4-1080](../BoxOfficeZone-Master.md#L1080) IMPORTANT SUBMISSION & PRIVACY GUIDELINES
- [ ] [S4-1081](../BoxOfficeZone-Master.md#L1081) Before submitting your project, please check the following:
- [ ] [S4-1082](../BoxOfficeZone-Master.md#L1082) Make sure your video, audio or document link is correct.
- [ ] [S4-1083](../BoxOfficeZone-Master.md#L1083) Confirm that the content is accessible to the intended festival organizers.
- [ ] [S4-1084](../BoxOfficeZone-Master.md#L1084) Check that embedding and sharing permissions are enabled wherever required.
- [ ] [S4-1085](../BoxOfficeZone-Master.md#L1085) Provide passwords only through designated secure access fields.
- [ ] [S4-1086](../BoxOfficeZone-Master.md#L1086) Enable downloading only if you authorize festivals to download your content.
- [ ] [S4-1087](../BoxOfficeZone-Master.md#L1087) Do not submit links that require reviewers to purchase or subscribe to access your work.
- [ ] [S4-1088](../BoxOfficeZone-Master.md#L1088) Make sure your project files are not expired, deleted or removed from the original hosting platform.
- [ ] [S4-1089](../BoxOfficeZone-Master.md#L1089) Ensure that you have the necessary rights and permissions to share the submitted content.
- [ ] [S4-1090](../BoxOfficeZone-Master.md#L1090) Please note: BoxOfficeZone cannot guarantee the availability of externally hosted content if the original creator changes its privacy settings, removes the content or disables embedding.
- [ ] [S4-1091](../BoxOfficeZone-Master.md#L1091) NEED HELP?
- [ ] [S4-1092](../BoxOfficeZone-Master.md#L1092) If your video, music, script, document, image or poster is not displaying correctly on BoxOfficeZone, please check your hosting platform's sharing and privacy settings first.
- [ ] [S4-1093](../BoxOfficeZone-Master.md#L1093) If the problem continues, contact the BoxOfficeZone Support Team.
- [ ] [S4-1094](../BoxOfficeZone-Master.md#L1094) BoxOfficeZone – Where Creators Meet Festivals
- [ ] [S4-1095](../BoxOfficeZone-Master.md#L1095) Website: https://www.boxofficezone.com/Support: support@boxofficezone.com

## ব্যাচ লগ


### ১ • BOZ-42 / A07 / A12 — আংশিক

অ্যাডমিন → src/app/admin/AdminDashboardClient.tsx, /api/v1/admin/* → src/lib/admin-auth.ts → AdminRolePermission। 146 ফাইলে 225টি সাধারণ অ্যাডমিন গার্ড বদলে channel ও HTTP method অনুযায়ী view/edit/delete যাচাই। অনুমতি লোড না হলে প্যানেল বন্ধ। পুরোনো role-বিহীন পূর্ণ অ্যাডমিন ব্যবস্থা এবং Super Admin রাখা হয়েছে। roles-এ আগের logActivity আছে। সব mutation-এর audit যাচাই বাকি।

### ২ • BOZ-10 / 47 / O10 / O11 — আংশিক

/api/v1/account/context, creator-auth, organizer-auth ও acting-context → CreatorTeamMember / OrganizerTeamMember। সক্রিয় সদস্য, মালিকের অবস্থা, role-এর মালিক ও নির্বাচিত দল মিলতে হয়। একাধিক দল থাকলে স্বয়ংক্রিয় নির্বাচন বন্ধ। auth.ts → User, Verification ও Session। সফল রিসেটের পর অন্য লিংক ও সেশন বাতিল। অ্যাডমিনের users থেকে স্থগিত করলে সেশন বাতিল। email-templates.ts-এ অস্থায়ী পাসওয়ার্ড সরানো হয়েছে। recovery-email-এ মূল ঠিকানার পুনর্ব্যবহার বন্ধ। মেইল ইনবক্স ও পূর্ণ রিকভারি যাচাই বাকি।

প্রাথমিক lint — npm run lint -- --ignore-pattern "var/**" --ignore-pattern "src/generated/**" → ১৯৭ error ও ২০৯ warning।

### ৩ • F11 / C03 / BOZ-38 / BOZ-21 — আংশিক

/creators/[username] ও /api/v1/creators/[username] → profile-access, creator-profile-mapper → OrganizerProfile, FestivalInvite। festival ভিউতে যাচাইকৃত ও সংশ্লিষ্ট সক্রিয় আমন্ত্রণ আবশ্যক। Standard বাদ দেওয়া হয়নি। অনুমোদন না আসা পর্যন্ত ঠিকানা, কর নম্বর, ইমেইল, ফোন ও সংযুক্তি শুধু মালিকের জন্য। project-mapper থেকে মূল ফাইল URL কার্ডে যায় না। projects/[slug] এবং file-password ও request-file-password একই listing guard ব্যবহার করে।

### ৪ • BOZ-38 / 47 / 20 — আংশিক

organizer/submissions, download-requests (তালিকা, screener ও download), judge/submissions → submissionMediaAccess → Project, Submission, DownloadRequest। প্রত্যাহার, স্থগিতাবস্থা ও ফাইলের গোপনীয়তা যাচাই। নতুন পাসওয়ার্ড প্রজেক্টে ফাঁকা পাসওয়ার্ড বন্ধ। দলীয় পুনরায় লিংক পাঠানোর আগে সংযুক্ত অ্যাকাউন্টের ইমেইল মেলানো হয়। F02-এর organizer CTA বিদ্যমান signup modal খোলে।

### ৫ • BOZ-10 / 47 — আংশিক

AuthModal → Better Auth sign-in/email → phone-login → User। অনন্য ফোন নম্বর পাসওয়ার্ড ও বিদ্যমান 2FA সহ ব্যবহার করা যায়। SMS OTP আলাদা ও অযাচাইকৃত। Creator বা Festival login পেজ না থাকলে reset-password-এ প্রথম পাসওয়ার্ড সেট করা যায়।

### ৬ • F07 / C07 / O19 — আংশিক

organizer/invites → inviteCredits → FestivalInvite ও InviteCreditPurchase। একই লেনদেনে লক, ডেবিট ও আমন্ত্রণ। একই সক্রিয় আমন্ত্রণ আবার পাঠালে নতুন খরচ বা মেইল নেই। download-requests/[id] → DownloadRequest-এ আগের অবস্থা মিললে একবার পরিবর্তন ও নোটিফিকেশন। প্রত্যাহারের পরে অনুমোদন বন্ধ।

### ৭ • C07 / BOZ-40 — আংশিক

Creator Dashboard → DownloadRequestsPanel, authenticated.css। ছোট স্ক্রিনে ৮০০px ন্যূনতম টেবিলের বদলে সারিভিত্তিক গ্রিড, বড় অ্যাকশন, Escape, কম মোশন। PATCH সফল হলে তবেই UI অবস্থা বদলায়। সাইনআপ ডিজাইন ও লোগো অপরিবর্তিত।

মাইগ্রেশন পরীক্ষা — শূন্য PGlite-এ পুরোনো SQL চালিয়ে ১৫১টি টেবিল। বর্তমান ১৫৩ মডেলের মধ্যে video_asset ও plan_card_feature_list অনুপস্থিত। user.deletionScheduledAt, download_request.organizerSeenAt-সহ কলাম অনুপস্থিত। স্টেজিংয়ের আগে মিলিয়ে নেওয়া আবশ্যক।

### ৮ • BOZ-47 / 20 / 40 — আংশিক

টিম ম্যানেজার নিজের চেয়ে বেশি অনুমতি দিতে বা নিজের সদস্যপদ বদলাতে পারবেন না। সংযুক্ত সদস্যের ইমেইল বদলে অন্যকে reset পাঠানো বন্ধ। How It Works-এর মূল organizer বোতামও একই মডালে যায়। মোবাইল পরীক্ষায় টেবিলের CSS নির্বাচক ভুল ছিল, Dashboard-এর প্রকৃত কাঠামোর সঙ্গে মিলিয়েছি।

### ৯ • BOZ-10 / 20 / 38 / 47

Google callback-এ Navbar একই ট্যাবে নির্বাচিত ভূমিকা অনুযায়ী বিদ্যমান organizer setup বা ড্যাশবোর্ডে নেয়। account/role সক্রিয় দলের পুরোনো নির্বাচন সরায়। নতুন password reset-এ আগের লিংক সরানো হয়। অ্যাডমিন creator detail-এ project password ও protected screener বাদ। সক্রিয় বিচারকের একাধিক দায়িত্ব থাকলে নির্দিষ্ট নির্বাচন আবশ্যক। Google provider পরীক্ষা বাকি।

### ১০ • BOZ-23 / F01 / F06 / F09 — আংশিক

festival-mapper ও festival-badge → acceptSubmissions, openDate ও শেষ FestivalDeadline অনুযায়ী অবস্থা। server/card-availability → TicketType, TicketOrder ও সেশন, বিক্রির সময়, ফেরত ও স্টক। সার্ভারে গ্রুপ করে গণনা। FestivalCard, FestivalsShowcase ও FestivalSpotlight-এ টিকিট ও সাবমিশন আলাদা। submissions এবং submission-pricing-এ খোলার আগে প্রত্যাখ্যান।

### ১১ • BOZ-10 / 47 / C03

মেইল টেমপ্লেট ও কলার থেকে অস্থায়ী পাসওয়ার্ড প্যারামিটার সরানো। স্থগিত অ্যাকাউন্টের impersonation বন্ধ। social links ও news-এর ঐচ্ছিক URL যাচাই।

### ১২ • BOZ-03 / 08 / 18

AdminCategoryPagesPanel → /api/v1/admin/category-pages/[slug] → CategoryLandingPage.showInFooter → public/social-links → Footer। নয়টি ক্যাটাগরি ডিফল্ট চালু। migration 20261224000100_category_footer_visibility শুধু ফাইলে, বিদ্যমান DB-তে চালানো হয়নি। organizer/webhooks ও tracking-integrations GET-এ Premium বাধ্যতামূলক, পেমেন্ট webhook অক্ষত। Home থেকে LatestNews সরেছে। /news ও প্রজেক্ট নিউজ অক্ষত।

### ১৩ • BOZ-18 / 20

Testimonials.tsx এখন নির্বাচিত প্রতিটি রিভিউ, অনুবাদ, রেটিং ও ছবি দেখায়। খালি তালিকা লুকানো। CTABanner.tsx থেকে উভয় ভূমিকায় Navbar-এর একই signup চালু হয়। signup নকশা অপরিবর্তিত।

### ১৪ • BOZ-21 / 24 / 38

বিদ্যমান home/[slot] রুটে Project Spotlight কার্ডের আটটি ফিল্ড রাখা হয়েছে। HomeSlot আগের মতোই বাছাই ও সময়সীমা নিয়ন্ত্রণ করে। featured-content-digests.ts-এ অপ্রকাশিত ও স্থগিত রেকর্ড বাদ। CookieSettingsModal, CookieConsentContext ও Footer-এ সেভ না করা খসড়া বন্ধ করলে বাতিল, কিবোর্ড ও ফোকাস ফেরত। অফার প্যানেল প্রতি বার বর্তমান পরিচয়ে খোলে।

### ১৫ • BOZ-20 / 21 / 24

১২টি ভাষায় CTA ও Project Spotlight। Navbar ও Footer-এ ভূমিকা অনুযায়ী OffersModal। festivals API কেবল প্রচারিত শতকরা কোড, checkout-এর isDiscountCodeUsable, সময়, অবশিষ্ট ব্যবহার, টিকিট এবং submission window মেলায়। কপি ব্যর্থ হলে সাফল্য জানায় না। কোনো ব্যক্তিগত কোড তালিকাভুক্ত নয়।

### ১৬ • UI ও API পরীক্ষা

npm.cmd run build পাস, ৩৫৯টি স্থির পেজ। node --import tsx scripts/boz-integration.mjs --screens পাস ২৯/২৯। PGlite-এ পূর্বের সারিতে নতুন ফুটার কলামের default, admin PATCH, অননুমোদিত প্রত্যাখ্যান, footer hide/show, premium GET, review নির্বাচন, Spotlight গোপনীয়তা, অনুমোদিত কুপন ও মেয়াদ, অতিথি এবং Creator Dashboard-এ অফার, কুকি বাতিল/সেভ/রিফ্রেশ, দুই signup বোতাম পরীক্ষা হয়েছে। বাস্তব পেমেন্ট, ইমেইল ও OAuth করা হয়নি।

ডাউনলোড প্যানেলের আগের সংস্করণ একই বর্তমান Dashboard-এ বসিয়ে তুলনা করা হয়েছে। অন্যান্য অংশের পুরোনো স্ক্রিনশট নেই।

| প্রস্থ | আগের প্যানেল | বর্তমান প্যানেল | হোম রিভিউ |
|---|---|---|---|
| 360 px | [আগে](boz-evidence/before-360.png) | [পরে](boz-evidence/requests-360.png) | [রিভিউ](boz-evidence/stories-360.png) |
| 768 px | [আগে](boz-evidence/before-768.png) | [পরে](boz-evidence/requests-768.png) | [রিভিউ](boz-evidence/stories-768.png) |
| 1440 px | [আগে](boz-evidence/before-1440.png) | [পরে](boz-evidence/requests-1440.png) | [রিভিউ](boz-evidence/stories-1440.png) |

### ১৭ • O14 / ফলাফল / BOZ-46

festival-date-rules.ts-এ প্রতিটি deadline ক্রমানুসারে, অবৈধ তারিখ ও উল্টো ভোটের সময় বাতিল। admin/festivals-এ eventStartDate ও eventEndDate যাচাই। organizer/results/[id] PATCH-এ পুনঃপ্রকাশের আগেও ইভেন্ট ও ভোট শেষ হওয়া বাধ্যতামূলক। আনপাবলিশ অনুমোদিত। হোমের দুই সাধারণ পরিচয়ে ব্র্যান্ডের পরিভাষা।

### ১৮ • O14 / BOZ-49 / F12

submission-eligibility.ts ও submission-pricing.ts → submissions, PayPal ও Razorpay create-order। অ্যাকাউন্টের প্রজেক্ট, স্থগিত অবস্থা, প্রকাশযোগ্য উৎসব, ক্যাটাগরি পাসওয়ার্ড, একবার জমা, Student ID, সময়, দৈর্ঘ্য, city/country, completion year, বৈধ waiver এবং একই উৎসবের deadline যাচাই। SubmissionCheckoutClient আগে সংগৃহীত student ID ছবি অর্ডারের আগেও নিজস্ব API-কে দেয়, গেটওয়েতে পাঠায় না। বছর একই হলে সুনির্দিষ্ট দিন, রাজ্য, স্থাননামের বিকল্প বানান ও ভিন্ন project taxonomy-এর জন্য সমন্বিত ডেটা প্রয়োজন। নগর ও দেশ আপাতত case/spacing স্বাভাবিক করে মিলছে।

### ১৯ • BOZ-17 / 47 / 49, F12

অর্ডারের মালিক, গেটওয়ে, প্ল্যান, মুদ্রা, মোট ও ক্যাটাগরি ফি যাচাই। submission-order.ts, submissions/{paypal,razorpay}, submissions/route.ts, razorpay.ts। [Razorpay-এর পেমেন্ট রেফারেন্স](https://razorpay.com/docs/api/payments/fetch-with-id/) অনুযায়ী captured অবস্থাও যাচাই। অনুমোদন, কুপন ব্যবহার ও upgrade claim শর্তযুক্ত আপডেট। 20261224000200_submission_payment_claims যোগ হয়েছে। পুরনো অর্ডারে expectedTotal নেই, পুনর্মিলন ছাড়া পূরণ বন্ধ। কোনো চলমান অর্ডার থাকলে চালুর আগে সমন্বয় প্রয়োজন। সদস্যপদ প্রয়োগের কাজ মূল লেনদেনের পরে হয়, ব্যর্থতায় পুনরুদ্ধার বাকি। কোনো বাস্তব গেটওয়ে কল নয়।

### ২০ • BOZ-04 / 45

Submission checkout-এ মুদ্রার নাম থেকে ISO কোড আলাদা করা হয়। ভিন্ন মুদ্রায় সঠিক হার না পাওয়া গেলে অর্ডার বন্ধ। অন্য মডিউলে হার, চার্জ ও payout-এর পার্থক্য পর্যালোচনা বাকি।


### ২১ • পরীক্ষার ফল ও সংশোধন

১৩টি ইউনিট পরীক্ষা পাস। বিল্ড ৩৫৯ পেজ। TypeScript default heap-এ 134, 4896 MiB-এ পাস। প্রথম ৩০টি ইন্টিগ্রেশন পরীক্ষা পাসের পরে offers-এ timeout। waiver fixture-এ শেষ হয়ে যাওয়া একটিমাত্র round রাখা হয়েছিল। এখন বন্ধ অবস্থায় অফার লুকানো পরীক্ষা করে পরের round যোগ করা হয়। ক্যাটাগরি-নির্দিষ্ট round না থাকলে সব festival deadline বিবেচনা। AuthModal, FestivalLoginClient, layout, Navbar-এ type যাচাই ও JSX escape পরিষ্কার।

### ২২ • BOZ-10 / 47 / 41

FestivalLoginClient-এও ইমেইল বা ফোন। AuthModal বন্ধে পাসওয়ার্ড ও 2FA খসড়া সরানো, signup-এর চেহারা অপরিবর্তিত। Navbar-এ অ্যাকাউন্ট ও ভূমিকা বদলালে আগের অনুরোধ বাতিল, পুরোনো profile, wishlist, invite credit, role ও notification আর দেখানো হয় না। সার্ভারের সফল ফলের পরে unread সংখ্যা রিফ্রেশ।

### ২৩ • BOZ-30 / 41

Navbar, দুই dashboard summary, AlertsPanel ও notifications GET/PATCH-এ একই audience। এক দিকের Mark all অন্য দিকের নতুন বার্তা পড়া হিসেবে ধরে না। আগের audience-বিহীন রেকর্ড দুই দিকেই দেখা যায়। notifications.ts-এ প্রাপকের নির্বাচিত চ্যানেলের setting প্রযোজ্য। ব্যর্থ অনুরোধে বার্তা সরানো হয় না, Refresh আছে। কার্ডের কাজগুলোর ঋণাত্মক margin তুলে ছোট পর্দায় লেখা ও বোতাম আলাদা।

### ২৪ • QA

Lint-এ নতুন দুটি সমস্যা শনাক্ত। OffersModal-এর hook সব render-এ স্থির স্থানে সরানো হয়েছে। অব্যবহৃত client capture ID বাদ, server থেকে পাওয়া capture-ই ব্যবহার হয়। পুনরায় build ও lint চলছে।


### ২৫ • বিল্ড, UI, API ও বিচ্ছিন্ন ডেটাবেস

**৩৯/৩৯ পাস**। scripts/boz-integration.mjs ও scripts/boz-provider-fixture.cjs। অস্থায়ী PGlite-এ Prisma schema থেকে ফাঁকা ডেটাবেস, দুই migration আলাদা পুরোনো নমুনায়, Next production সার্ভার শুধু loopback-এ, প্রকৃত ইমেইল/গেটওয়ে বন্ধ। অনুমোদিত ও বাতিল টিম, অন্য মালিক, অতিথি, বিচারক, চ্যানেলভিত্তিক Admin, Super Admin, প্রোফাইল ও ডাউনলোড। cookie persistence, offer বন্ধ ও পুনরায় খোলা, signup বন্ধের পর পাসওয়ার্ড সাফ। ৪ উৎস × ২ ভূমিকার ইনবক্স read/unread, ভুল অ্যাকাউন্ট প্রত্যাখ্যান, সেভ ব্যর্থ হলে UI-তে আবার চেষ্টা। প্রথম প্রকাশের পরে আবার খসড়া থেকে প্রকাশের সময় ইভেন্ট ও ভোটের শেষ যাচাই।

- নির্ধারিত সময় পার হওয়ার পরে একদিনের অনুমোদিত waiver-এ বিনামূল্যে একটি submission, একবার ব্যবহার। অনুমোদন পুনরাবৃত্তি 409। নির্দিষ্ট round-এর label এখনো সাধারণ লেখা, canonical round ID-ভিত্তিক waiver যাচাই বাকি।
- স্থানীয় PayPal ও Razorpay সিমুলেশনে পৃথক 5 USD অর্ডার। প্রতি অর্ডারে একটি submission, একটি claim, পুনরাবৃত্তি 409। amount mismatch, অনুমতি ছাড়া upgrade এবং capture অসম্পূর্ণ থাকলে প্রত্যাখ্যান। গেটওয়ে sandbox, provider webhook, অর্থ ফেরত, payout বা tax reconciliation পরীক্ষিত হয়নি।
- Inbox UI-এর [৩৬০](boz-evidence/inbox-360.png), [৭৬৮](boz-evidence/inbox-768.png), [১৪৪০](boz-evidence/inbox-1440.png) পিক্সেল। ডাউনলোড, হোম ও ইনবক্সের ১২টি ছবি কৃত্রিম ডেটা দিয়ে সর্বশেষ বিল্ডে নেওয়া।
- চালানোর কমান্ড `node --import tsx scripts/boz-integration.mjs --screens`। এই কম্পিউটারের Windows Prisma schema engine, Chrome ও var/hub-review/node_modules/playwright-core ব্যবহার করে। --screens ছাড়া HTTP/DB অংশ চলে। হুবহু পুরনো প্যানেল দেখাতে var/boz-original প্রয়োজন। বিল্ডে কোনো আসল database URL রাখা যাবে না।

### ২৬ • বোর্ড পর্যালোচনা ও O08 / O09 / C19 / BOZ-46

চারটি tldraw বোর্ডের ৬৭টি পেজ শিরোনাম মিলিয়ে Chrome-এ zoom-to-fit দেখে নোট ও ছবির তালিকা সংগ্রহ। C04, C05 খালি। F03-এ বাস্তবে কিছু নির্দেশনা আছে, যেমন heading spacing, signup, logo slider। অস্পষ্ট remove চিহ্নে কোনো অংশ বাদ দেওয়া হয়নি। সব ছবির সূক্ষ্ম লেখা বা পিক্সেল যাচাই হয়নি। স্থানীয় var/boz-boards-এ রাখা হয়েছে, ব্যবহারকারীর বোর্ড বদলানো হয়নি।

Creator ও Organizer-এর DesignReferences, admin-এর সুরক্ষিত পৃথক ছবি রুট, পুরোনো referenceImage অক্ষত। ৫টি design এবং ৩টি marketing image, প্রতিটি সর্বোচ্চ ১ MiB। sharp দিয়ে ফাইল পড়া ও ধরন মিলিয়ে দেখা হয়। অপরীক্ষিত marketing সংখ্যা সরানো হয়েছে। 20261224000300_design_references_and_delivery দরকার।

### ২৭ • A14 / BOZ-41

Admin status PATCH আর আগের একই মানে দ্বিতীয় notification তৈরি করে না। একটি transaction-এ DesignServiceRequest, Notification ও DesignStatusEmail। স্থানীয় cron প্রতি মিনিটে সর্বোচ্চ ২৫টি বকেয়া দেখে। ব্যর্থ হলে ৫ মিনিট থেকে বিরতি দ্বিগুণ, সর্বোচ্চ ৬ প্রচেষ্টা। [Resend-এর ২৪ ঘণ্টার সীমা](https://resend.com/docs/dashboard/emails/idempotency-keys) বিবেচনায় একই ইভেন্টের একই key, ২৩ ঘণ্টার পর পুনঃচেষ্টা বন্ধ। এই সংখ্যাগুলি স্থানীয় ডিফল্ট। বাস্তব মেইল পাঠানো হয়নি।


### ২৮ • BOZ-42 / A07 / A12 ও O09

বিল্ডের পরে প্রথম ব্রাউজার পরীক্ষায় ৩৯টি ধাপ পাস। অনুরোধ পাঠিয়ে সফল বার্তা দেখালেও Escape-এ বন্ধ হচ্ছিল না। Creator ও Organizer প্যানেলে পাঠানোর সময় dialog-এ এবং সফল হলে Done বোতামে ফোকাস দেওয়া হয়েছে। পরীক্ষাটি অপরিবর্তিত।

admin/roles, admin/admins ও admin-login-এ ভূমিকা তৈরি, সম্পাদনা, মুছে ফেলা ও অ্যাকাউন্টের admin অধিকার বদলের লগ একই transaction-এ। ভূমিকার অনুমতির আগের ও পরের অবস্থা রাখা হয়। একই channel বারবার দিলে ৪০০। ভূমিকা বদল ও মুছে ফেলার আগে সারি lock হয়। দুই superadmin একযোগে পরস্পরের অধিকার সরাতে চাইলে সারি lock নিয়ে বর্তমান অধিকার আবার দেখা হয়। ইমেইল ডেটাবেস লেনদেনের বাইরে। নতুন অ্যাকাউন্টের signup আলাদা থাকে।

### ২৯ • BOZ-06 / BOZ-08 / BOZ-47 / A12

ব্যাচ ২৮-এর পর বিল্ডে ৩৫৯ পেজ, ১৩ ইউনিট ও ৪৫ ইন্টিগ্রেশন/ব্রাউজার ধাপ পাস। ২২টি বোর্ড পেজ পুনরায় খোলার পরে ৬৭টির সব শিরোনাম ও ৫৫৪টি image object লোডের প্রমাণ পাওয়া গেছে। প্রতিটি ছবির ছোট লেখা পড়া হয়নি।

সুপার অ্যাডমিনের Plan Comparison → Dashboard access-এ Creator ও Organizer-এর জন্য পৃথক নিয়ন্ত্রণ। Standard, Pro ও Premium-এ নতুন ডিজাইন অনুরোধ নিয়ন্ত্রণ করা যায়। Webhooks ও Tracking integrations শুধু Premium-এর জন্য। প্রতিটি পরিবর্তনের সঙ্গে activity log লেখা হয়। দামের টেবিলের লেখা বদলে অনুমতি দেওয়া যায় না। পূর্বের অনুরোধ ও পাবলিক ক্যাটালগ অপরিবর্তিত। নতুন টেবিল plan_access_rule-এর জন্য 20261224000400_plan_access_rules। নিয়ম না থাকলে আগের সুবিধা বহাল। অনুমতির জন্য ব্যবহারকারীর workspace-এর বিদ্যমান membership field ব্যবহার করা হয়েছে। বৈধতা শেষ হলে field সমন্বয় আলাদাভাবে পরীক্ষা বাকি।

অ্যাডমিনের পরিবর্তন পরবর্তী API অনুরোধে প্রযোজ্য। মেনু পেজ খোলার সময়, বিভাগ বদলালে ও উইন্ডোতে ফিরে এলে হালনাগাদ হয়। Organizer-এর integration রুটে team member-এর জন্য workspace মালিক ও view/manage যাচাই। বাকি dashboard টুলের পূর্ণ তালিকা, webhook delivery ও আগে সংরক্ষিত tracking script-এর আচরণ এই ব্যাচের বাইরে।

### ৩০ • পুনঃপরীক্ষা ও সীমা

- `node --import tsx --test scripts/boz-access.test.ts scripts/catalog-filters.test.ts` পাস ১৪/১৪। দুই ভূমিকা × তিন প্ল্যান × তিন ফিচার। নিষিদ্ধ টুল চালু করতে পারবে না, অন্য প্ল্যানের অনুমতিও বদলাবে না।
- `node --max-old-space-size=4896 node_modules/typescript/bin/tsc --noEmit --pretty false` পাস। অস্থায়ী স্থানীয় সেটিংস দিয়ে `npm.cmd run build` পাস। নতুন admin/plan-access ও dashboard-access উভয়ই dynamic route।
- `node --import tsx scripts/boz-integration.mjs --screens` ৫০/৫০ ধাপ পাস। চারটি নতুন migration কৃত্রিম টেবিলে বা ফাঁকা ডেটাবেসে চালানো হয়েছে। স্বতন্ত্র schema-তে HTTP পরীক্ষা। এটি পূর্ণ পুরোনো ডেটা রূপান্তরের প্রমাণ নয়।
- আগে সুপার অ্যাডমিনের checkbox-এ ক্লিকের সঙ্গে সঙ্গে Playwright ফল চাইছিল। এখন সেভের বার্তা, চেকবক্সের মান, workspace API, POST 403 ও সরাসরি URL-এ ফর্ম না থাকা যাচাই হয়। টিমের view অনুমতিতে GET 200, লেখায় 403 এবং মালিকের Premium চলে গেলে GET 403। লগ লেখা ব্যর্থ হওয়ার কৃত্রিম পরীক্ষায় আগের admin অনুমতি বহাল। ডিজাইনের সফল অনুরোধে Escape কাজ করে।
- কৃত্রিম ইমেইল ও পেমেন্ট প্রতিক্রিয়া ব্যবহৃত হয়েছে। Google OAuth, SMS, Resend, বহিরাগত webhook, Bunny, লাইভ PayPal বা Razorpay সংযোগ যাচাই হয়নি। ব্রাউজারে বাহ্যিক নেটওয়ার্ক বন্ধ। কোনো বাস্তব বার্তা, চার্জ, DNS পরিবর্তন, লাইভ migration বা deployment হয়নি।
- `npm.cmd run lint -- --ignore-pattern "var/**" --ignore-pattern "src/generated/**"` ব্যর্থ। প্রাথমিক ১,৩৮৩ ফাইলে ১৯৭ ত্রুটি ও ২০৯ সতর্কতা। এখন ১,৪০১ ফাইলে ১২৬ ত্রুটি ও ২০৭ সতর্কতা। ফাইল ও rule অনুযায়ী নতুন কোনো বৃদ্ধি পাওয়া যায়নি। বর্তমান ত্রুটিতে effect-এর ভেতর state বদল ৬০, explicit any ৫৮, unsafe function type ৬, purity ও prefer-const একটি করে। পূর্ণ ফল স্থানীয় var/boz-before.json ও var/boz-run30.json-এ।

### ৩১ • ডেটাবেসের ধারাবাহিকতা • VERIFIED (স্থানীয়)

পূর্ববর্তী ১৯৯টি SQL ফাইল অক্ষত। ২০০তম migration-এ দুটি টেবিল, মোট ৫৭ কলাম, ২ relationship ও সংশ্লিষ্ট index যোগ হয়েছে। `node scripts/boz-migrations.mjs --report` পাস। ৮১টি অমিলের মধ্যে ১৪টি সচেতনভাবে রাখা। [ডেটাবেস প্রতিবেদন](boxofficezone-database-migration-report.md)। BOZ-28 আলাদা রূপান্তর, এখনও খোলা।

### ৩২ • টাইপ ও ফর্মের অবস্থা • TESTING

Prisma adapter, taxonomy, admin filter, project mapper, dashboard result ও festival editor-এ অপ্রয়োজনীয় any ও Function সরানো হয়েছে। seed script চালানো হয়নি। প্রথম tsc-তে accreditation proof-এর অসম্পূর্ণ টাইপ ধরা পড়ে, callback-এ বিদ্যমান নির্বাচিত প্রমাণের টাইপ ব্যবহার করা হয়েছে। তিন dashboard-এর active section এখন URL থেকে আসে। ভূমিকা, ব্যাজ ও ক্যাটাগরির form draft-এ নতুন উৎস এলে রিসেট হয়। পুনঃপরীক্ষা চলবে।

### ৩৩ • BOZ-38 / 47 ও ড্যাশবোর্ডের ডেটা • IMPLEMENTED

প্রথম lint পর্বে ১২৬ থেকে ২৪ ত্রুটি। usePanelRequest-এ বর্তমান request-এর জন্য loading ও filter পরিবর্তনে AbortController। checkout-এ অন্য creator-এর submission ছিল কি না জানার সুযোগ বন্ধ করতে check-duplicates-এ workspace ও manage permission, creatorId filter। খোঁজ ব্যর্থ হলে পেমেন্ট বোতাম নিষ্ক্রিয় রেখে retry। একবারে ৫০টি অনুরোধের সীমা মানা হয়। কুকি ও কার্টের hydration, invitation, preset ও wishlist-এর পুরোনো state সাফ করা হয়েছে। পরবর্তী যাচাইয়ে ফল থাকবে।

### ৩৪ • lint, duplicate check ও storage • TESTING

৭৭ ফাইলে ESLint ০ ত্রুটি। অবশিষ্ট উৎস ও পূর্ণ বিল্ড পরে পুনঃপরীক্ষা। TypeScript exit 0। usePanelRequest পুরোনো প্রতিক্রিয়া বাতিল করে। ডেটাবেসে একটি checkout-এর gateway ও orderId অনুযায়ী একটিই অনুমোদিত claim রাখতে ticket_checkout migration যোগ করা হয়েছে।

### ৩৫ • BOZ-17 / 23 / 31 / 38 / 45, F12 ও O18 • TESTING

বুকিংয়ের জন্য টিকিটের তালিকা, ক্রেতার ইমেইল, মুদ্রা ও show time দিয়ে order যুক্ত করা হয়। ডেটাবেসে gateway/order ও gateway/payment আলাদা unique, মজুত পড়ার আগে সারি lock। একাধিক লাইনে একই ticket type প্রত্যাখ্যান। শূন্য face value এবং শূন্য মোট হলেই server free গ্রহণ করে। checkout-এ ফি বা কুপনের নতুন নীতি চালু হয়নি। পুরোনো provider order-এর জন্য নতুন ticket_checkout না থাকলে ম্যানুয়াল reconciliation প্রয়োজন। আগে করা charge অন্ধভাবে পুনরায় নেওয়া যাবে না।

একই বুকিং লিংকের একবার ভোট, নির্বাচিত project public/active ও submission প্রত্যাহার হয়নি যাচাই। confirmed ticket-এ অবশিষ্ট সংখ্যা শূন্য হলে বাতিল। ২০১ migration test ও tsc পাস। ১৪টি unit test পাস। সমসাময়িক booking ও voting-এর পরীক্ষার ফল পরবর্তী ব্যাচে।


### ৩৬ • বর্তমান বিল্ডের পরীক্ষা • VERIFIED (স্থানীয়)

বিল্ড ৩৬১/৩৬১, ৫৫/৫৫ ধাপ। ticket purchase-এ পৃথক guest ও creator সমসাময়িক অনুরোধের ২০১ ও ৪০৯, পুনরায় করলে একই booking reference, stock একবারই কমে। দুই payment fixture-এ buyer পরিবর্তন, ব্যর্থ capture ও replay পরীক্ষিত। ভোট শুরু ও শেষের বাইরে প্রত্যাখ্যান, প্রত্যাহৃত submission বাতিল, পুনরায় ভোট ৪০৯, সম্পূর্ণ refund হলে প্রত্যাখ্যান। পুরোনো email verification ও hold-এর সীমাবদ্ধতা মেরামত চলবে।

### ৩৭ • BOZ-10 / 17 / 23 / 31, F12 • TESTING

ticket_hold-এ টিকিটের ধরন, সময়, পরিমাণ ও যাচাইকৃত ক্রেতার সঙ্গে যুক্ত ১০ মিনিটের সংরক্ষণ। নতুন /api/v1/tickets/hold POST/DELETE, একবার ব্যবহারযোগ্য checkout OTP, স্বল্পমেয়াদি HttpOnly প্রমাণ এবং লগইন করা ক্রেতার নিজস্ব যাচাইকৃত ইমেইল। কার্ড ও তালিকা থেকে সক্রিয় সংরক্ষণ বাদ। একই অনুরোধে মেয়াদ বাড়ে না। সরাসরি বিনামূল্যে বুকিংয়েও ইমেইল যাচাই ও মজুত পরীক্ষা। অন্য slug-এর উৎসব এবং নমুনা টিকিট দেখানো বন্ধ। ২০২ migration ও tsc পাস। বিল্ড, ব্রাউজার ও নতুন API পরীক্ষার ফল বাকি।

### ৩৮ • BOZ-10 / 17 / 23 / 31 / 40, F12, O18 • VERIFIED স্থানীয় ধাপ

ব্যাচ ৩৭-এর বিল্ড ৩৬২/৩৬২। ৪৭টি API/DB ও ১২টি browser ধাপসহ ৫৯/৫৯ পাস। আর্কাইভ করা টিকিটে Chrome প্রথম বার সঠিকভাবে খালি তালিকা দেখায়। পরের পরীক্ষা শুরুর আগে কৃত্রিম আসন সক্রিয় করে ৩৬০-এ ক্রেতার বুকিং থেকে receipt ও ডেটাবেসের অর্ডার মেলানো হয়েছে। তিন প্রস্থে সময়সীমা, ভোট ও overflow পরীক্ষা পাস। ছবি দেখে মোবাইলে timer-এর লেখা কাটা ও ফ্রি বুকিংয়েও পেমেন্টের নির্দেশ ধরা পড়েছে। সংশোধন বাকি।

### ৩৯ • A05 / F01 / BOZ-21 / 42 • TESTING

HomeSlotCapacity, admin/home/[slot], AdminHomeManagementPanel, home-festivals ও public home/[slot]। হিরো, নতুন, আসন্ন, গ্যালারি ও প্রজেক্টের বিদ্যমান সর্বোচ্চ নির্বাচন বজায় রেখে সুপার অ্যাডমিনের নিয়ন্ত্রণ। নির্বাচিত আইটেমের নিচে কমানো বন্ধ। যোগ ও সাজানোর সময় একই সারিতে লক। আংশিক তারিখ পরিবর্তনে আগের সীমা মিলিয়ে দেখা হয়। audit log ও UI permission যুক্ত। ২০৩টি migration পরীক্ষা পাস। বাকি surface এবং প্রতি সময়ে সক্রিয় বনাম মোট নির্বাচনের সীমা মালিকের সিদ্ধান্তে।

### ৪০ • BOZ-15 / 17 / 23 / 31 / 40 / 45 ও F12 • TESTING

ছোট স্ক্রিনে timer-এর লেখা সম্পূর্ণ দেখানোর পরিবর্তন। বিনামূল্যের বুকিংয়ে পেমেন্ট, কুপন ও অতিরিক্ত চার্জের নির্দেশ সরেছে। পরিমাণ অবশিষ্ট আসন পর্যন্ত। ticket-summary-তে উৎসের মূল্য দিয়ে flat ও শতাংশ কুপন, লাইনভিত্তিক ফি ও মুদ্রা প্রয়োগ। order তৈরির পর অঙ্ক ও মুদ্রা মিললে তবেই gateway UI। server confirmation-এ invoice total, rate ও currency। রসিদ ও PDF-এ একই মোট এবং প্রযোজ্য platform fee। তুলনার জন্য নতুন unit এবং integration assertion। BOZ-15-এর অন্যান্য রসিদ বাকি।

### ৪১ • BOZ-15 / 17 / 21 / 23 / 31 / 40 / 42 / 45 ও A05 • VERIFIED স্থানীয় ধাপ

১৭/১৭ unit, production build ৩৬২/৩৬২ এবং ৬৩/৬৩ যৌথ ধাপ (৫০ API/DB, ১৩ Chrome)। ফ্রি বুকিংয়ের আসন ও receipt, দুই provider-এর স্থানীয় অর্ডারের সংরক্ষিত অর্থ, চার ধরনের Creator transaction PDF ও অন্য account প্রত্যাখ্যান। সুপার অ্যাডমিনের সীমা, ভুল ক্রম ও বিপরীত সময় প্রত্যাখ্যান, audit সংখ্যা এবং তিন প্রস্থের responsive screenshot। [২৭টি ছবি](boxofficezone-ui-audit.md)। মাইগ্রেশন ২০৩/২০৩, পূর্ণ ESLint ও নতুন স্বতন্ত্র tsc ফল পরে।

### ৪২ • BOZ-07 / 42 / 43 / 47 ও O12 / O13 • TESTING

ব্যাচ ৪০-এর পূর্ণ lint ১,৪০৯ ফাইল, ০ ত্রুটি, ২০৪ সতর্কতা। নতুন কাজের জন্য আবার চলবে। কাউন্টারে Cash, Online ও Free অর্ডারে নতুন platform fee গণনা বন্ধ, উৎস manual ও festival-এর মুদ্রা সংরক্ষণ। বিক্রি ও সম্পাদনায় ticket type lock ও সক্রিয় hold বাদ। অন্যের ক্রয় বদলে ফেলা এবং checkout মুছে ফেলা বন্ধ। Archive ও restore বহাল। attendee ভূমিকা যাচাই, কেবল প্রকাশ্য সক্রিয় profile যুক্ত। payout claim ও link-এ উৎস, আয়োজক, positive net ও অন্য payout-এর দাবি যাচাই। দুটি commission override-এর নিজস্ব row update ও log একই transaction। পুরোনো অর্ডার আরোপিত নতুন হারে পুনর্গণনা হয়নি।

### ৪৩ • BOZ-07 / 47, O13 • TESTING

OrgBoxOfficePanel-এ Confirmed ও সব সময় default। নাম, আইডি, ধরন, পেমেন্ট, অবস্থা ও স্থানীয় তারিখ খোঁজা যায়। archive / restore, ব্যর্থতায় reload, filtered CSV-তে সূত্র হিসেবে পড়া রোধ ও ব্যক্তিগত নাম/ইমেইল বাদ, ক্রয় রসিদে festival-এর মুদ্রা। কেবল attendee manage-এ পরিবর্তন। পরীক্ষার আগে পুরোনো ফলকে নতুন কোডের প্রমাণ হিসেবে গণনা করা হয়নি।

### ৪৪ • BOZ-07 ও 43 • VERIFIED স্থানীয় গ্রহণযোগ্যতা

মাসিক, উৎসবের শেষে ও চাহিদা অনুযায়ী দাবি। তিনটিতে কেবল দুই যোগ্য অনলাইন checkout। manual Cash, Online ও Free ইতিহাসে আছে, পাওনায় নেই। ভুল উৎসসহ তালিকা দিলে সব link rollback। দ্বিতীয়বার একই দাবি ব্যর্থ, release-এর পর একই যোগ্য ID ফেরে। অন্য অ্যাকাউন্টে অধিকার, view, manage ও revoke পৃথকভাবে পরীক্ষিত। হোমপেজ বা অ্যাডমিনের বাস্তব হার বদলানো হয়নি।

দুই override-এ ভিন্ন কৃত্রিম মান, অডিট ব্যর্থতা, মান পরিবর্তন ও সরানো। লগ না লিখলে দুটি হারের কোনোটিই বদলায়নি। পুরোনো ticket ও submission-এর শতকরা হার অপরিবর্তিত। Chrome-এ উভয় editor-এর effective value ও database মিলেছে। মোট ৫৭ API/DB ও ১৫ Chrome ধাপ পাস। ১৭ unit ও ৩৬২ পেজের বিল্ড পাস। বক্স অফিসের ছবি নেওয়া হয়েছে। পৃথক commission control-এর ছবি ও পূর্ণ lint পুনঃপরীক্ষা বাকি।

### ৪৫ • BOZ-43 / QA • VERIFIED স্থানীয় ধাপ

পুনরায় শাখা ও উৎস মেলানো হয়েছে। ব্যাচ ৪৪-এর ১,৪০৯ ফাইলের ESLint রিপোর্টে ০ error, ২০৪ warning। ফি এডিটরের দুই ধরনের সেভ করা মান, তিন প্রস্থে ৬টি ছবি ও overflow assertion পর্যন্ত পাস নিশ্চিত। সর্বশেষ অতিরিক্ত ছবি নেওয়ার রানের শেষ exit code নতুন সেশনে পাওয়া যায়নি। আগের ৭২/৭২ রান exit 0। পরের বিল্ডের পর সম্পূর্ণ পুনঃপরীক্ষা হবে।

### ৪৬ • BOZ-34 ও BOZ-35 • প্রকল্পের লিংক ও সহায়তা

একই URL যাচাই creator, public project, organizer dialog, quick-project ও project mapper-এ যুক্ত হয়েছে। Wistia, Vimeo-র private suffix, সরাসরি audio/video, পছন্দসই প্লেয়ার, নথি খোলার বিকল্প ও নয়টি সেবার [সহায়তা](../src/app/help/project-media/page.tsx)। অচেনা লিংক iframe হয় না। স্বাক্ষর না পেলে আবার চেষ্টা করা যায়। নতুন ৭টি unit সহ ২৪/২৪ পাস। বিল্ড ৩৬৩/৩৬৩ ও যৌথ ৭৫/৭৫ পাস। ব্রাউজারে বাইরের অনুরোধ বন্ধ রেখে Wistia URL, Vimeo suffix, ব্যক্তিগত screener অনুপস্থিতি এবং গাইডের তিন প্রস্থ যাচাই হয়েছে। বাইরের সেবায় প্লেব্যাক এবং পৃথক হোস্ট পাসওয়ার্ডের সুরক্ষিত সংরক্ষণ বাকি।

### ৪৭ • BOZ-12 • আয়োজকের ইমেইল

Results-এর view ও manage পৃথক। একই আয়োজকের অন্য উৎসবের আবেদন, প্রত্যাহার ও অযোগ্য আবেদন selection preview-এর প্রাপক তালিকা থেকে বাদ। opt-out-কে skipped ধরা হয়েছে। সরাসরি টিকিট ও টিম মেইলের প্রাপক তালিকা মালিকের মধ্যেই সীমিত। প্রাপকের আইডি, স্থগিত সদস্য, টিকিটে সময় ও স্থান, HTML-এ নাম, browser preview এবং save ব্যর্থতার বার্তা সংশোধন। DOMPurify-এর ইনস্টল করা সংস্করণ ৩.৪.১২ সরাসরি নির্ভরতায় যুক্ত। TypeScript ও unit ২৮/২৮ পাস। প্রথম build-এ একই নামের ফাংশন পাওয়া যায় ও এক করা হয়েছে। সংশোধনের পর build ৩৬৩/৩৬৩ পাস। সমন্বিত পরীক্ষা ৭৯/৭৯ পাস। কোনো মেইল পাঠানো হয়নি।

### ৪৮ • BOZ-28 • ডেটাবেস বদলের স্থানীয় মহড়া

[নতুন স্ক্রিপ্ট](../scripts/boz-mongo-rehearsal.mjs) নিজে PGlite ও অস্থায়ী MongoDB চালিয়ে নয়টি টেবিলের ১২টি কৃত্রিম রেকর্ড পরীক্ষা করে। PostgreSQL উৎস অপরিবর্তিত। [ফল ও সীমা](boxofficezone-database-migration-report.md) অনুযায়ী চারটি ধাপ পাস। একটি replica member এবং মেমরিতে রাখা BSON। সম্পূর্ণ ডেটাবেস, অ্যাপ্লিকেশন অ্যাডাপ্টার, বাস্তব কাটওভার ও পুনরুদ্ধারের প্রস্তুতি বাকি।

### ৪৯ • BOZ-04, BOZ-45 ও C15 • সদস্যতার দাম

দুই dashboard-এর একই [প্ল্যান কন্ট্রোল](../src/components/PlanDisplay.tsx), [১৬টি মুদ্রা](../src/lib/plan-display.ts) ও [দর](../src/app/api/v1/currency/rates/route.ts)। checkout এবং payout-এর অনুমোদিত মুদ্রা বাড়েনি। নতুন চারটি unit-এ ১৬ দেশের মুদ্রা, অকার্যকর হার, সাশ্রয় ও cache expiry পাস। ৮১টি যৌথ ধাপে দুই ভূমিকায় ১৬টি বিকল্প, বার্ষিক ও মাসিক অঙ্ক, USD fallback ও তিন প্রস্থ যাচাই। Standard ও গ্রিডের শেষ পরিবর্তন ব্যাচ ৫০-এ পুনরায় পরীক্ষা হয়েছে।

### ৫০ • BOZ-38 • প্রজেক্টের পাসওয়ার্ড

[সার্ভারে সংরক্ষণ ও যাচাই](../src/lib/server/project-password.ts)। নতুন পাসওয়ার্ড Better Auth দিয়ে hash করা হয়। আগের মান সঠিকভাবে মিললে শর্তসাপেক্ষে hash লেখা হয়। নতুন সুরক্ষায় পাসওয়ার্ড বাধ্যতামূলক, আগের পাসওয়ার্ড অপরিবর্তিত রাখতে ফাঁকা রাখা যায়। password mode বন্ধ করলে মান মোছা হয়। draft, project mapper, create, edit ও admin response থেকে মান সরানো হয়েছে। admin-এর অদৃশ্য screener ফাঁকা পাঠালে তা অক্ষত থাকে। ৩৩টি unit, ৮৪ যৌথ ধাপ, TypeScript এবং ৩৬৩ পেজের build পাস।

### ৫১ • BOZ-12 ও BOZ-40 • প্রিভিউ এবং মোবাইল

তিনটি ইমেইল প্যানেল এখন একই preview ব্যবহার করে। সক্রিয় workspace থেকে নতুন করে branding, আসল লোগো, প্রযোজ্য বছর, স্পষ্ট subject ও footer এবং একক প্রাপকের জন্য নাম ও ভূমিকা। টিম তালিকা ব্যর্থ হলে retry। ছোট পর্দায় invite credit বোতাম আলাদা সারিতে। ব্যাচ ৫২-এর সঙ্গে পরীক্ষা পাস।

### ৫২ • BOZ-10 ও BOZ-38 • দ্রুত প্রজেক্ট জমা

একই ইমেইলের জন্য ১০ মিনিটের HttpOnly প্রমাণ ছাড়া চূড়ান্ত API অ্যাকাউন্ট বা খসড়া তৈরি করে না। একবার ব্যবহারের পরে প্রমাণ বাতিল হয়। মেয়াদ শেষ হলে অন্য তথ্য রেখে ফর্ম যাচাইয়ে ফেরে। ১২ ভাষায় সেটআপ ইমেইল ব্যর্থতার বার্তা সংশোধিত। বিল্ড ৩৬৩/৩৬৩। ব্যাচ ৫১–৫২ একসঙ্গে ৬৫ API/DB ও ২২ Chrome ধাপ পাস। তিনটি প্রস্থে organizer plans-এর প্রমাণ হালনাগাদ।

### ৫৩ • BOZ-10 • ইমেইল যাচাইয়ের সীমা

দ্রুত জমার কোড সার্ভারে HMAC হিসেবে সংরক্ষণ, ৩০ সেকেন্ডে একবার পাঠানো, প্রতি কোডে সর্বোচ্চ পাঁচবার যাচাই ও ডেলিভারি ব্যর্থ হলে আবার চাওয়ার ব্যবস্থা। পাঁচবারের সীমা স্থানীয় নিরাপত্তা সিদ্ধান্ত। আগের ফরম্যাটের কোড বদলালে নতুন কোড চাইতে হবে। ব্যাচ ৫৭-এর পূর্ণ পরীক্ষায় সীমা, পুনরায় পাঠানো ও ব্যর্থ ডেলিভারি পাস।

### ৫৪ • BOZ-35, BOZ-36 ও BOZ-38 • আপলোডের মালিকানা

নতুন স্থানীয় প্রজেক্ট ছবি Sharp দিয়ে পড়ে WebP হিসেবে লেখা হয়। মুছতে একই workspace অথবা গেস্টের আলাদা প্রমাণ চাই। পুরোনো ছবির মালিকানা অনুমান করে মুছে ফেলা হয় না। এটি শুধু অস্থায়ী স্থানীয় ফাইলের সুরক্ষা। স্থায়ী private URL ও Bunny Storage বাকি।

### ৫৫ • BOZ-36 ও BOZ-38 • ভিডিও এবং কোটা

Creator ও Admin উভয়ের জন্য নতুন লিংকের মালিকানা, project বা screening পরিচয় এবং ডেটাবেসের মাপ যাচাই। ফাইল ব্যবহাররত থাকলে মুছে ফেলা বন্ধ। গেস্ট দাবি, প্রোফাইল, খসড়া, কোটা ও সেটআপ লিংক একই transaction-এ। পরিত্যক্ত বা ব্যর্থ ফাইলের সার্ভার রেকর্ড সরানোর সঙ্গেই কোটা ফেরত। স্থানীয় provider fixture-এ ৫০৩, একাধিক delete, পরিত্যক্ত ও ব্যর্থ আপলোডের কোটা পাস। বাস্তব Bunny test zone বাকি।

### ৫৬ • BOZ-23 ও BOZ-38 • উৎসবের কার্ড

টিকিট তালিকা, হোম গ্যালারি, স্পনসর গ্রিড, Creator-এর সুপারিশ ও নির্বাচিত উৎসবে বিক্রয়যোগ্যতার ভিত্তিতে Buy Ticket অথবা View Festival। Submit আলাদা। Organizer-এর কেনার সীমা spotlight, গ্যালারি ও গ্রিডেও প্রযোজ্য। অনুমোদনহীন, স্থগিত ও অপ্রকাশিত উৎসবকে featured API থেকে বাদ দেওয়া হয়েছে। TypeScript exit 0। বিক্রির সময়, স্থগিতকরণ, আর্কাইভ ও বোতামের লক্ষ্য পরীক্ষায় পাস।

### ৫৭ • C09, BOZ-23, BOZ-42 ও BOZ-47 • কার্টে উৎসব

কার্টে Admin-এর বাছাই, ক্রম ও সীমা অক্ষত। কভার, লোগো, ইভেন্টের তারিখ এবং Submit থেকে পৃথক Buy Tickets বা View Festival। সাবমিশন সময় পেরোনো উৎসব বাদ। Admin-এর পরিবর্তন ও লগ একই লেনদেনে। Creator-এর ব্যক্তিগত সুপারিশে Dashboard-এর Pro বা Premium শর্ত সরাসরি API-তেও যুক্ত হয়েছে। [স্থানীয় পরীক্ষার ফল](boxofficezone-testing-report.md)। C09-এর কার্ট রেফারেন্স ও একই নম্বরের profile addendum পৃথক।

### ৫৮ • BOZ-10 ও F12 • অতিথির যাচাই

দ্রুত প্রজেক্ট জমা এবং গেস্ট টিকিটের জন্য একই সার্ভার মডিউলে সময়, পাঁচটি প্রচেষ্টা, পুনরায় পাঠানো এবং ডেলিভারি ব্যর্থতার নিয়ম। একই ইমেইলেও দুই উদ্দেশ্যের কোড ও প্রমাণ পৃথক। পুরোনো checkout কোডের পরিবর্তে নতুন কোড চাইতে হবে। প্রকল্পের কোডের ফরম্যাট ব্যাচ ৫৩-এর মতোই। TypeScript, ৩৬৩/৩৬৩ বিল্ড, ৩৩/৩৩ ইউনিট, ৭৪/৭৪ API/DB এবং ২৪/২৪ Chrome ধাপ পাস।

### ৫৯ • স্থানীয় PGlite ও টিকিট ক্যাটালগ • FIXED

চলমান ডেভেলপমেন্ট সার্ভারের PGlite-তে ৬ টেবিল ও ৪ কলাম অনুপস্থিত ছিল। স্থানীয় পরিচয় এবং schema মিলিয়ে ৭টি বিদ্যমান additive migration এক transaction-এ প্রয়োগ। ১৬ উৎসব, ৩৬ টিকিট ধরন, ২৫ home slot ও ৯টি category অক্ষত। ডেটাবেসে অপেক্ষমাণ পরিবর্তন ০। scripts/local-next.mjs নিজে পুরোনো UI ডেটাবেস খুললে scripts/preview-schema.mjs ব্যবহার করে। অন্য চলমান সংযোগ শুধু পরীক্ষা করা হয়।

চারটি পাবলিক API ৫০০ থেকে ২০০ হয়েছে। LAN-এ Chrome এর ৩৬০, ৮৫০ ও ১৪৪০ প্রস্থে ১২টি টিকিট লিংক, কোনো ৫০০ বা JavaScript ব্যতিক্রম নেই। লোকাল প্রিভিউ পরীক্ষা ৫/৫, আলাদা API/DB ৭৫/৭৫, পরিবর্তিত চারটি স্ক্রিপ্টে ESLint পাস। টেস্ট অ্যাকাউন্টের wishlist ২০০, গেস্টের ৪০১। অ্যাপের কোড অপরিবর্তিত। পূর্বের বিল্ড ও ২৪ Chrome ধাপের পূর্ণ ফল ব্যাচ ৫৮-তে।

### ৬০ • BOZ-28 • ব্যক্তিগত ব্যাকআপ

চালু PGlite-এর ডিস্ক কপি দুইবার পড়ে মিলিয়ে আলাদা মেমরিতে পুনরুদ্ধার। ১৫৯ টেবিল, ৯০৩ সারি, ১৭৭ foreign key ও ২ sequence মিলে গেছে। আগের কপিতে আলাদা ২৮ সারি, স্বয়ংক্রিয়ভাবে মেশানো হয়নি। দুটি স্থানে DPAPI-সুরক্ষিত এনক্রিপ্টেড কপি। প্রথম বড় SQL পাঠ ব্যস্ত হয়ে যাওয়ায় স্থানীয় সার্ভার পুনরায় চালানো হয়েছে। ক্যাটালগে আগের ১৬/১২ অক্ষত।

### ৬১ • BOZ-28 • স্থানীয় MongoDB কপি

scripts/boz-mongo.mjs দিয়ে আলাদা, প্রমাণীকরণযুক্ত স্থানীয় MongoDB 7.0.24-এ বর্তমান ১৫৯টি টেবিলের ৯০৩টি নথি ও পুরোনো কপির ২৮টি নথি যাচাই হয়েছে। দুই ক্ষেত্রেই ২৯৮টি করে ইনডেক্স এবং প্রতিটি BSON বাইট মিলেছে। scripts/boz-archive.test.mjs পাস ৩/৩। দূরবর্তী ডেটা পাঠানো হয়নি। অ্যাপের ডেটাবেস এখনও PostgreSQL।

### ৬২ • Google সাইন-ইন ও উৎসবের দৃশ্যমানতা

Google-এর প্রয়োজনীয় দুটি সেটিং না থাকলে POST /api/auth/sign-in/social এখন ৫০৩ ও ইমেইল ব্যবহারের নির্দেশ দেয়। স্থানীয়ভাবে পরীক্ষা পাস। উইশলিস্ট ও কাস্টম তালিকার চারটি API-তে তালিকাভুক্ত উৎসবের শর্ত এক করা হয়েছে। সম্পূর্ণ ইন্টিগ্রেশন পরীক্ষা পরবর্তী বিল্ডে।

### ৬৩ • BOZ-36 ও BOZ-38 • ব্যক্তিগত ছবি

প্রজেক্টের নতুন WebP ছবি ব্যক্তিগত ফোল্ডার বা Bunny Storage-এ রাখা হয়। মালিক বা স্বল্পমেয়াদি অনুমতির মাধ্যমে দেখা যায়। ফাইলের পরিচয়, কোটা, সংযুক্ত অবস্থায় মুছে ফেলার চেষ্টা, অচেনা মালিক ও অনুমতির মেয়াদ পরীক্ষা হয়েছে। ৩৬৩/৩৬৩ বিল্ড, ৩৫ unit, ৮ preview ও archive এবং ৭৮ API/DB পাস। [সেটিং ও নোট](boxofficezone-inputs.md) · [ব্যাকআপ](boxofficezone-recovery.md)।

### ৬৪ • সম্পূর্ণ স্থানীয় পরীক্ষা ও হ্যান্ডঅফ

১০২/১০২ যৌথ ধাপ, ৩৫/৩৫ unit ও ৮/৮ preview ও archive পরীক্ষা সফল। TypeScript ও ৩৬৩ পেজের build পাস। ১,৪৩৪ ফাইলে ESLint ত্রুটি ০, সতর্কতা ২০২। ২০৩ migration ও নথিভুক্ত অমিল ১৪। সব ৬টি স্থানীয় আর্কাইভের দুই কপি মিলেছে। লোকাল LAN-এ পুনরায় চালুর পর /tickets ও হোমপেজ ২০০। চারটি পাবলিক API ২০০। ১৬টি উৎসব, ১২টি টিকিট-সুবিধাসহ। ৩৯০, ৭৮০ ও ১২৮০ পিক্সেলে ১২টি লিংক, ৫০০ বা অনুভূমিক overflow নেই। অতিথির wishlist ৪০১ স্বাভাবিক। [HANDOFF](../HANDOFF.md) আপডেট। দূরবর্তী পরিষেবা, মাইগ্রেশনের চূড়ান্ত ধাপ বা রিলিজ করা হয়নি।

### ৬৫ • BOZ-47 • নির্বাচিত টিমের অনুমতি

২২টি Organizer রুটের ২৭টি পদ্ধতিতে requireOrganizerAccess দিয়ে পরিচয় এবং অনুমতি পরীক্ষা। টিম নির্বাচিত অবস্থায় ব্যক্তিগত বিলিং বন্ধ। Creator ও Organizer ড্যাশবোর্ডে অনুমতি না পাওয়া পর্যন্ত প্যানেল বন্ধ ও ফোকাসে পুনরায় পরীক্ষা। ৩৬/৩৬ unit, ১০৭/১০৭ সমন্বিত ধাপ, TypeScript ও ৩৬৩/৩৬৩ বিল্ড পাস। ESLint ১,৪৩৫ ফাইল, ০ ত্রুটি ও ২০২ সতর্কতা। পরিত্যক্ত ছবি পরিষ্কার ও একবার ব্যবহারযোগ্য ছবির মালিকানা পরীক্ষাও পাস।

### ৬৬ • BOZ-36, BOZ-38 ও BOZ-47 • স্ক্রিনিং ও ডাউনলোড

টিমের জন্য প্ল্যানের সীমিত তথ্য, স্ক্রিনিংয়ের view/manage, quota ও ownership এবং অনুমোদিত ডাউনলোডের নিয়ম প্রয়োগ করা হয়েছে। ব্যক্তিগত WebP-এর জন্য দুই মিনিটের লিংক। ১১০/১১০ সমন্বিত, ৩৬/৩৬ unit, ১৫ ফাইলে lint ০ ত্রুটি ও ০ সতর্কতা, TypeScript ও ৩৬৩/৩৬৩ পেজের বিল্ড পাস।

### ৬৭ • ফলাফল ও উৎসবের সেটিং

প্রতি সুইচের আলাদা অধিকার। অননুমোদিত মিশ্র পরিবর্তন বাতিল। সার্ভার নিশ্চিত করার পরে ফলাফলের অবস্থা বদলানো, লোড ব্যর্থ হলে পুনরায় চেষ্টা। ৮৬ API/DB ও ২৬ Chrome ধাপ, ৩৬ unit, TypeScript ও ৩৬৩ পেজের build পাস। ESLint-এ ১,৪৩৭টি ফাইল, ০ ত্রুটি, ২০২টি পরিচিত সতর্কতা। [হ্যান্ডঅফ](../HANDOFF.md) ও রিপোর্ট হালনাগাদ।

## পরীক্ষার সীমানা ও প্রকাশের প্রস্তুতি

- স্থানীয় আলাদা ডেটাবেসে ২০৩টি migration পাস, ১৪টি পরিচিত পার্থক্য বাকি। ৯ টেবিলের MongoDB মহড়া হয়েছে। স্থায়ী পরিবর্তন হয়নি। একই ID, সময়, মুদ্রা, Decimal, সম্পর্ক, uniqueness, session, reset, activity log ও আর্থিক লেজার অক্ষত রেখে আলাদা কপিতে রূপান্তর ও উল্টো রূপান্তর পরীক্ষা করতে হবে।
- Hostinger staging আলাদা ডাটাবেস, persistent media volume, mail sink, sandbox payment, নির্ধারিত কাজ বন্ধ ও ব্যক্তিগত ফাইলের cache বন্ধ রেখে চালু করতে হবে। আগের বিল্ড, SQL ও মিডিয়ার backup থেকে ফাঁকা কপিতে restore করে counts, সম্পর্ক, প্রবেশাধিকার ও প্রতি মুদ্রার মোট যাচাই করতে হবে। মাইগ্রেশন ব্যর্থ হলে পুরোনো build এবং তার উপযোগী ডেটাবেস/মিডিয়ার কপিতে ফিরতে হবে। কোনো live পরিবর্তন বা deploy করা হয়নি।
- আগের স্থানীয় কপি var/boz-original/, var/boz-31/ ও var/boz-45/ এর ভিতর একই পথে .orig নামে আছে। এগুলো সম্পূর্ণ Git ইতিহাসের বিকল্প নয়। বর্তমান কাজ আলাদা করে সংরক্ষণ করে সংশ্লিষ্ট আগের ফাইল মিলিয়ে ফিরিয়ে নিন। profile-access.ts, phone-login.ts, card-availability.ts, submission-order.ts, submission-eligibility.ts, দুই নতুন টেস্ট, provider fixture, চারটি migration, প্ল্যানের নিয়ন্ত্রণের নতুন রুট ও প্যানেল, DesignReferences, private reference route, creative-image, design-status-email ও এই নথি নতুন। আগের Git ইতিহাস ছিল না।
- কৃত্রিম উদাহরণ, আর্থিক রিপোর্ট যাচাই নয় — ১টি ফ্রি টিকিটে মোট ০, আসন ১ → ০। ফেরত দিলে মোট ০, আসন ০ → ১। আমন্ত্রণের আলাদা লেজারে ১ ক্রেডিট ও একই অনুরোধ দুইবার হলে ব্যবহৃত ১, অবশিষ্ট ০। কমিশন, পেআউট ও গেটওয়ে reconciliation বাকি।
- Google, SMS, Resend delivery, Bunny/CDN ও পেমেন্ট provider অযাচাইকৃত। বাহ্যিক লিংক ডাউনলোড হয়ে গেলে সেটি প্রত্যাহার করা যায় না। আগে ইস্যু করা provider URL-এর মেয়াদ provider-নির্ভর। সার্ভারের নিজস্ব route-এ পুনরায় অনুমতি পরীক্ষা করা হয়।

## পরিবর্তিত ফাইলের সূচি

মোট 318টি। API path-এর src/app অংশ ও শেষের route.ts বাদ দিলে URL পাওয়া যায়। এই সূচিতে guard ও Prisma call স্বয়ংক্রিয়ভাবে সংগৃহীত, প্রতিটি হ্যান্ডলারের আচরণের প্রমাণ আলাদা।

| ফাইল | HTTP বা component | অনুমতি | ডেটাবেস কল |
|---|---|---|---|
| `docs/boxofficezone-status.md` |  |  |  |
| `prisma/migrations/20261224000100_category_footer_visibility/migration.sql` | ALTER TABLE |  |  |
| `prisma/migrations/20261224000200_submission_payment_claims/migration.sql` | ALTER TABLE |  |  |
| `prisma/migrations/20261224000300_design_references_and_delivery/migration.sql` | ALTER TABLE |  |  |
| `prisma/migrations/20261224000400_plan_access_rules/migration.sql` | CREATE TABLE |  | plan_access_rule |
| `prisma/schema.prisma` |  |  |  |
| `scripts/boz-access.test.ts` |  | requireSuperAdmin |  |
| `scripts/boz-integration.mjs` | DownloadRequestsPanel |  | user, creatorProfile, festival, project, festivalCategory, submission, downloadRequest, adminRole, organizerRole, organizerTeamMember, creatorRole, creatorTeamMember, judge, ticketType, ticketOrder, inviteCreditPurchase, organizerProfile, verification, session, adminRolePermission, categoryLandingPage, testimonial, homeSlot, discountCode, festivalResult, festivalDeadline, submissionPaymentBatch, submissionPaymentBatchItem, festivalInvite, platformSetting, notification, designReference, designStatusEmail |
| `scripts/boz-provider-fixture.cjs` | Local provider simulation |  |  |
| `src/app/admin/AdminDashboardClient.tsx` | AdminDashboardClient |  |  |
| `src/app/admin/components/AdminCategoryPagesPanel.tsx` | AdminCategoryPagesPanel |  |  |
| `src/app/admin/components/AdminDesignServicesPanel.tsx` | AdminDesignServicesPanel |  |  |
| `src/app/admin/components/AdminFestivalDetail.tsx` | AdminFestivalDetail |  |  |
| `src/app/admin/components/AdminPartnersPanel.tsx` | AdminPartnersPanel |  |  |
| `src/app/admin/components/AdminPlanComparisonPanel.tsx` | AdminPlanComparisonPanel |  |  |
| `src/app/admin/components/AdminTestimonialsPanel.tsx` | AdminTestimonialsPanel |  |  |
| `src/app/admin/components/PlanAccessEditor.tsx` | PlanAccessEditor | superadmin |  |
| `src/app/api/v1/account/context/route.ts` | GET, POST |  | user, creatorTeamMember, organizerTeamMember, judge |
| `src/app/api/v1/account/recovery-email/route.ts` | POST |  | user |
| `src/app/api/v1/account/role/route.ts` | PATCH |  | user |
| `src/app/api/v1/admin/accreditation-types/[id]/route.ts` | PATCH, DELETE | requireChannelPermission | accreditationType |
| `src/app/api/v1/admin/accreditation-types/route.ts` | GET, POST | requireChannelPermission | accreditationType |
| `src/app/api/v1/admin/activity-logs/route.ts` | GET, DELETE | requireChannelPermission | activityLog |
| `src/app/api/v1/admin/admins/[id]/route.ts` | PATCH, DELETE | requireSuperAdmin | user, adminRole, activityLog |
| `src/app/api/v1/admin/admins/route.ts` | GET, POST | requireSuperAdmin | user, adminRole |
| `src/app/api/v1/admin/alerts/route.ts` | GET, POST | requireChannelPermission | notification, user, notificationPreference |
| `src/app/api/v1/admin/analytics/[report]/route.ts` | GET | requireChannelPermission |  |
| `src/app/api/v1/admin/announcements/[id]/route.ts` | PATCH, DELETE | requireChannelPermission | announcement |
| `src/app/api/v1/admin/announcements/route.ts` | announcementStatus, GET, POST | requireChannelPermission | announcement |
| `src/app/api/v1/admin/auto-membership/grants/route.ts` | GET | requireChannelPermission |  |
| `src/app/api/v1/admin/auto-membership/route.ts` | GET, PUT | requireChannelPermission |  |
| `src/app/api/v1/admin/auto-membership/run/route.ts` | POST | requireChannelPermission |  |
| `src/app/api/v1/admin/blog-categories/[id]/route.ts` | PATCH, DELETE | requireChannelPermission | blogCategory |
| `src/app/api/v1/admin/blog-categories/route.ts` | GET, POST | requireChannelPermission | blogCategory |
| `src/app/api/v1/admin/blog-posts/[id]/route.ts` | PATCH, DELETE | requireChannelPermission | blogPost |
| `src/app/api/v1/admin/blog-posts/route.ts` | GET, POST | requireChannelPermission | blogPost |
| `src/app/api/v1/admin/brand-logos/[id]/route.ts` | PATCH, DELETE | requireChannelPermission | brandLogo |
| `src/app/api/v1/admin/brand-logos/convert-image/route.ts` | POST | requireChannelPermission |  |
| `src/app/api/v1/admin/brand-logos/route.ts` | GET, POST | requireChannelPermission | brandLogo |
| `src/app/api/v1/admin/brand-logos/visibility/route.ts` | GET, PATCH | requireChannelPermission | platformSetting |
| `src/app/api/v1/admin/buy-and-sell-carousel/[id]/route.ts` | PATCH, DELETE | requireChannelPermission | buyAndSellCarouselImage |
| `src/app/api/v1/admin/buy-and-sell-carousel/route.ts` | GET, POST | requireChannelPermission | buyAndSellCarouselImage |
| `src/app/api/v1/admin/category-pages/[slug]/route.ts` | GET, PATCH | requireChannelPermission | categoryLandingPage |
| `src/app/api/v1/admin/category-pages/route.ts` | GET | requireChannelPermission | categoryLandingPage |
| `src/app/api/v1/admin/chatbot/categories/[id]/route.ts` | PATCH, DELETE | requireChannelPermission | chatbotCategory |
| `src/app/api/v1/admin/chatbot/categories/route.ts` | GET, POST | requireChannelPermission | chatbotCategory |
| `src/app/api/v1/admin/chatbot/questions/[id]/route.ts` | PATCH, DELETE | requireChannelPermission | chatbotQuestion |
| `src/app/api/v1/admin/chatbot/questions/route.ts` | POST | requireChannelPermission | chatbotCategory, chatbotQuestion |
| `src/app/api/v1/admin/creator-payouts/[id]/pay/route.ts` | POST | requireChannelPermission |  |
| `src/app/api/v1/admin/creator-payouts/[id]/route.ts` | PATCH | requireChannelPermission |  |
| `src/app/api/v1/admin/creator-payouts/bulk/route.ts` | POST | requireChannelPermission |  |
| `src/app/api/v1/admin/creator-payouts/creator/[id]/route.ts` | GET | requireChannelPermission | user, creatorPayoutSettings, creatorPayoutRequest |
| `src/app/api/v1/admin/creator-payouts/generate-auto/route.ts` | POST | requireChannelPermission |  |
| `src/app/api/v1/admin/creator-payouts/route.ts` | GET | requireChannelPermission | creatorPayoutRequest |
| `src/app/api/v1/admin/creators/[id]/route.ts` | GET, PUT | requireChannelPermission | user, project, submission, creatorSocialLink, creatorEducation, creatorNews, creatorAttachment, creatorGalleryImage, creatorProfile |
| `src/app/api/v1/admin/creators/route.ts` | GET | requireChannelPermission | user |
| `src/app/api/v1/admin/dashboard-banners/[id]/route.ts` | PATCH, DELETE | requireChannelPermission | dashboardBanner |
| `src/app/api/v1/admin/dashboard-banners/route.ts` | GET, POST | requireChannelPermission | dashboardBanner, project, festival |
| `src/app/api/v1/admin/dashboard/route.ts` | GET | requireChannelPermission | festival, user, submission, festivalCategory, creatorVerificationRequest, organizerVerificationRequest, festivalVenueVerification, festivalAccreditationVerification, festivalSlugChangeRequest, creatorUsernameChangeRequest, projectSlugChangeRequest, festivalTicketUrlChangeRequest, supportTicket, marketingBooking, designServiceRequest, membershipSubscription, feedback, activityLog |
| `src/app/api/v1/admin/design-catalog/categories/[id]/route.ts` | PATCH, DELETE | requireChannelPermission | serviceCategory, service |
| `src/app/api/v1/admin/design-catalog/categories/route.ts` | POST | requireChannelPermission | serviceCategory |
| `src/app/api/v1/admin/design-catalog/route.ts` | GET | requireChannelPermission | serviceCategory, service |
| `src/app/api/v1/admin/design-catalog/services/[id]/route.ts` | PATCH, DELETE | requireChannelPermission | serviceCategory, service |
| `src/app/api/v1/admin/design-catalog/services/route.ts` | POST | requireChannelPermission | service, serviceCategory |
| `src/app/api/v1/admin/design-services/references/[id]/route.ts` | GET | requireChannelPermission | designReference |
| `src/app/api/v1/admin/design-services/route.ts` | GET, PATCH | requireChannelPermission | designServiceRequest, designStatusEmail |
| `src/app/api/v1/admin/discount-codes/deadline-waivers/[id]/route.ts` | PATCH | requireChannelPermission | discountCode |
| `src/app/api/v1/admin/donations/route.ts` | GET | requireChannelPermission | donation, festival, submission, ticketOrder |
| `src/app/api/v1/admin/event-types/[id]/route.ts` | PATCH, DELETE | requireChannelPermission | eventType, eventCategoryOption, eventGenreOption |
| `src/app/api/v1/admin/event-types/categories/[id]/route.ts` | PATCH, DELETE | requireChannelPermission | eventCategoryOption |
| `src/app/api/v1/admin/event-types/categories/route.ts` | POST | requireChannelPermission | eventType, eventCategoryOption |
| `src/app/api/v1/admin/event-types/genres/[id]/route.ts` | PATCH, DELETE | requireChannelPermission | eventGenreOption |
| `src/app/api/v1/admin/event-types/genres/route.ts` | POST | requireChannelPermission | eventType, eventGenreOption |
| `src/app/api/v1/admin/event-types/route.ts` | GET, POST | requireChannelPermission | eventType |
| `src/app/api/v1/admin/featured/festivals/[id]/route.ts` | PATCH, DELETE | requireChannelPermission | featuredFestival |
| `src/app/api/v1/admin/featured/festivals/route.ts` | GET, POST | requireChannelPermission | featuredFestival, festival |
| `src/app/api/v1/admin/featured/festivals/search/route.ts` | GET | requireChannelPermission | featuredFestival, festival |
| `src/app/api/v1/admin/featured/projects/[id]/route.ts` | PATCH, DELETE | requireChannelPermission | featuredProject |
| `src/app/api/v1/admin/featured/projects/route.ts` | GET, POST | requireChannelPermission | featuredProject, project |
| `src/app/api/v1/admin/featured/projects/search/route.ts` | GET | requireChannelPermission | featuredProject, project |
| `src/app/api/v1/admin/feedback/[id]/route.ts` | PATCH, DELETE | requireChannelPermission | feedback |
| `src/app/api/v1/admin/feedback/route.ts` | GET | requireChannelPermission | feedback |
| `src/app/api/v1/admin/festivals/[id]/route.ts` | GET | requireChannelPermission | festival |
| `src/app/api/v1/admin/festivals/route.ts` | GET, PATCH | requireChannelPermission | festival, festivalDeadline, festivalCategory, festivalEventDate, screeningPlaylistSchedule, festivalVenue, festivalOrganizer, festivalRule, festivalAward, festivalAttachment, festivalSocialLink, festivalVenueVerification |
| `src/app/api/v1/admin/home/[slot]/[id]/route.ts` | PATCH, DELETE | requireChannelPermission | homeSlot |
| `src/app/api/v1/admin/home/[slot]/reorder/route.ts` | PATCH | requireChannelPermission | homeSlot |
| `src/app/api/v1/admin/home/[slot]/route.ts` | GET, POST | requireChannelPermission | homeSlot, festival, project |
| `src/app/api/v1/admin/home/[slot]/search/route.ts` | GET | requireChannelPermission | homeSlot, festival, project |
| `src/app/api/v1/admin/home/hero-stats/route.ts` | GET, PUT | requireChannelPermission |  |
| `src/app/api/v1/admin/home/spotlight/[id]/route.ts` | PATCH, DELETE | requireChannelPermission | homeSpotlight |
| `src/app/api/v1/admin/home/spotlight/route.ts` | GET, POST | requireChannelPermission | homeSpotlight, festival |
| `src/app/api/v1/admin/home/spotlight/search/route.ts` | GET | requireChannelPermission | festival |
| `src/app/api/v1/admin/invite-credits/limits/route.ts` | GET, PUT | requireChannelPermission |  |
| `src/app/api/v1/admin/invite-credits/plans/route.ts` | GET, PUT | requireChannelPermission |  |
| `src/app/api/v1/admin/invite-credits/purchases/route.ts` | GET | requireChannelPermission | inviteCreditPurchase |
| `src/app/api/v1/admin/marketing-bookings/[id]/assets/[assetId]/route.ts` | GET | requireChannelPermission | marketingBookingAsset |
| `src/app/api/v1/admin/marketing-bookings/[id]/route.ts` | PATCH | requireChannelPermission | marketingBooking |
| `src/app/api/v1/admin/marketing-bookings/route.ts` | GET | requireChannelPermission | marketingBooking |
| `src/app/api/v1/admin/marketing-catalog/categories/[id]/route.ts` | PATCH, DELETE | requireChannelPermission | marketingServiceCategory, marketingService |
| `src/app/api/v1/admin/marketing-catalog/categories/route.ts` | POST | requireChannelPermission | marketingServiceCategory |
| `src/app/api/v1/admin/marketing-catalog/route.ts` | GET, PUT | requireChannelPermission | marketingServiceCategory, marketingService, platformSetting |
| `src/app/api/v1/admin/marketing-catalog/services/[id]/route.ts` | PATCH, DELETE | requireChannelPermission | marketingServiceCategory, marketingService |
| `src/app/api/v1/admin/marketing-catalog/services/route.ts` | POST | requireChannelPermission | marketingServiceCategory, marketingService |
| `src/app/api/v1/admin/me/permissions/route.ts` | GET | requireAdmin | adminRolePermission |
| `src/app/api/v1/admin/membership-badges/route.ts` | GET, PATCH | requireChannelPermission | membershipTierBadge |
| `src/app/api/v1/admin/membership-coupons/[id]/route.ts` | PATCH, DELETE | requireChannelPermission | user, membershipCoupon |
| `src/app/api/v1/admin/membership-coupons/route.ts` | GET, POST | requireChannelPermission | membershipCoupon, user |
| `src/app/api/v1/admin/memberships/[id]/approve-cancellation/route.ts` | POST | requireChannelPermission |  |
| `src/app/api/v1/admin/memberships/[id]/refund-preview/route.ts` | GET | requireChannelPermission | membershipSubscription |
| `src/app/api/v1/admin/memberships/[id]/reject-cancellation/route.ts` | POST | requireChannelPermission |  |
| `src/app/api/v1/admin/memberships/route.ts` | GET | requireChannelPermission | membershipSubscription |
| `src/app/api/v1/admin/notification-settings/route.ts` | GET, PATCH | requireChannelPermission | platformSetting |
| `src/app/api/v1/admin/partners/[id]/route.ts` | PATCH, DELETE | requireChannelPermission | partner |
| `src/app/api/v1/admin/partners/route.ts` | GET, POST | requireChannelPermission | partner |
| `src/app/api/v1/admin/partners/visibility/route.ts` | GET, PATCH | requireChannelPermission | platformSetting |
| `src/app/api/v1/admin/payouts/[id]/pay/route.ts` | POST | requireChannelPermission |  |
| `src/app/api/v1/admin/payouts/[id]/route.ts` | PATCH | requireChannelPermission |  |
| `src/app/api/v1/admin/payouts/bulk/route.ts` | POST | requireChannelPermission |  |
| `src/app/api/v1/admin/payouts/ended-festivals/route.ts` | GET | requireChannelPermission | festival |
| `src/app/api/v1/admin/payouts/generate/route.ts` | POST | requireChannelPermission | organizerPayoutSettings, festival, payout |
| `src/app/api/v1/admin/payouts/organizer/[id]/route.ts` | GET | requireChannelPermission | user, organizerPayoutSettings, payout |
| `src/app/api/v1/admin/payouts/route.ts` | GET | requireChannelPermission | payout |
| `src/app/api/v1/admin/plan-access/route.ts` | GET, PUT | requireSuperAdmin | planAccessRule, activityLog |
| `src/app/api/v1/admin/plan-card-features/route.ts` | GET, PUT | requireChannelPermission |  |
| `src/app/api/v1/admin/plan-comparison/route.ts` | GET, PUT | requireChannelPermission |  |
| `src/app/api/v1/admin/plan-limits/route.ts` | GET, PATCH | requireChannelPermission | platformSetting |
| `src/app/api/v1/admin/pricing/membership/route.ts` | GET, PUT | requireChannelPermission |  |
| `src/app/api/v1/admin/pricing/streaming-plan/route.ts` | GET, PUT | requireChannelPermission |  |
| `src/app/api/v1/admin/project-categories/[id]/route.ts` | PATCH, DELETE | requireChannelPermission | projectCategoryOption |
| `src/app/api/v1/admin/project-categories/route.ts` | GET, POST | requireChannelPermission | projectCategoryOption, projectTypeOption |
| `src/app/api/v1/admin/project-genres/[id]/route.ts` | PATCH, DELETE | requireChannelPermission | projectGenreOption |
| `src/app/api/v1/admin/project-genres/route.ts` | GET, POST | requireChannelPermission | projectGenreOption, projectTypeOption |
| `src/app/api/v1/admin/project-taxonomy/route.ts` | GET | requireChannelPermission | projectTypeOption |
| `src/app/api/v1/admin/project-types/[id]/route.ts` | PATCH, DELETE | requireChannelPermission | projectTypeOption |
| `src/app/api/v1/admin/project-types/route.ts` | GET, POST | requireChannelPermission | projectTypeOption |
| `src/app/api/v1/admin/projects-visibility/route.ts` | GET, PATCH | requireChannelPermission | platformSetting |
| `src/app/api/v1/admin/projects/[id]/route.ts` | PATCH, PUT, DELETE | requireChannelPermission | project, user, projectCredit, projectSpec, projectAward, projectAccreditation, projectNews, projectGallery, projectAttachment, projectSocialLink |
| `src/app/api/v1/admin/review-criteria/[id]/route.ts` | PATCH, DELETE | requireChannelPermission | reviewCriterion |
| `src/app/api/v1/admin/review-criteria/route.ts` | GET, POST | requireChannelPermission | reviewCriterion |
| `src/app/api/v1/admin/reviews/[id]/route.ts` | PATCH, DELETE | requireChannelPermission | review |
| `src/app/api/v1/admin/reviews/route.ts` | GET | requireChannelPermission | review, festival, user |
| `src/app/api/v1/admin/roles/[id]/route.ts` | PATCH, DELETE | requireSuperAdmin | adminRole, adminRolePermission, activityLog |
| `src/app/api/v1/admin/roles/route.ts` | GET, POST | requireSuperAdmin | adminRole, activityLog |
| `src/app/api/v1/admin/social-media/[id]/route.ts` | PATCH, DELETE | requireChannelPermission | socialMediaLink |
| `src/app/api/v1/admin/social-media/route.ts` | GET, POST | requireChannelPermission | socialMediaLink |
| `src/app/api/v1/admin/sponsorships/search/route.ts` | GET | requireChannelPermission | project, festival |
| `src/app/api/v1/admin/sponsorships/slots/[id]/route.ts` | PATCH, DELETE | requireChannelPermission | sponsorshipSlot |
| `src/app/api/v1/admin/sponsorships/slots/route.ts` | GET, POST | requireChannelPermission | sponsorshipSlot, project, festival |
| `src/app/api/v1/admin/submissions/[id]/student-id/route.ts` | GET | requireChannelPermission | submission |
| `src/app/api/v1/admin/submissions/route.ts` | GET | requireChannelPermission | submission, festival |
| `src/app/api/v1/admin/support/[id]/messages/route.ts` | POST | requireChannelPermission | supportTicket, supportTicketMessage |
| `src/app/api/v1/admin/support/[id]/route.ts` | GET, PATCH | requireChannelPermission | supportTicket, user |
| `src/app/api/v1/admin/support/route.ts` | GET | requireChannelPermission | supportTicket |
| `src/app/api/v1/admin/support/unread-count/route.ts` | GET | requireChannelPermission | supportTicket |
| `src/app/api/v1/admin/testimonials/[id]/route.ts` | PATCH, DELETE | requireChannelPermission | testimonial |
| `src/app/api/v1/admin/testimonials/route.ts` | GET, POST | requireChannelPermission | testimonial |
| `src/app/api/v1/admin/tickets/route.ts` | GET, PATCH | requireChannelPermission | ticketOrder, festival |
| `src/app/api/v1/admin/transactions/route.ts` | GET | requireChannelPermission | submission, ticketOrder, donation |
| `src/app/api/v1/admin/url-change-requests/[kind]/[id]/route.ts` | PATCH | requireChannelPermission |  |
| `src/app/api/v1/admin/url-change-requests/[kind]/route.ts` | GET | requireChannelPermission | festivalSlugChangeRequest, creatorUsernameChangeRequest, projectSlugChangeRequest, festivalTicketUrlChangeRequest |
| `src/app/api/v1/admin/url-change-requests/pending-count/route.ts` | GET | requireChannelPermission | festivalSlugChangeRequest, creatorUsernameChangeRequest, projectSlugChangeRequest, festivalTicketUrlChangeRequest |
| `src/app/api/v1/admin/users/[userId]/membership/route.ts` | POST | requireChannelPermission |  |
| `src/app/api/v1/admin/users/route.ts` | GET, PATCH | requireChannelPermission | user, session, creatorProfile |
| `src/app/api/v1/admin/verifications/accreditation/[id]/route.ts` | PATCH | requireChannelPermission | festivalAccreditationVerification, festival |
| `src/app/api/v1/admin/verifications/accreditation/route.ts` | GET | requireChannelPermission | festivalAccreditationVerification |
| `src/app/api/v1/admin/verifications/creators/[id]/route.ts` | PATCH | requireChannelPermission | creatorVerificationRequest, creatorProfile |
| `src/app/api/v1/admin/verifications/creators/route.ts` | GET | requireChannelPermission | creatorVerificationRequest |
| `src/app/api/v1/admin/verifications/organizers/[id]/route.ts` | PATCH | requireChannelPermission | organizerVerificationRequest, organizerProfile |
| `src/app/api/v1/admin/verifications/organizers/route.ts` | GET | requireChannelPermission | organizerVerificationRequest |
| `src/app/api/v1/admin/verifications/pending-count/route.ts` | GET | requireChannelPermission | creatorVerificationRequest, organizerVerificationRequest, festivalVenueVerification, festivalAccreditationVerification |
| `src/app/api/v1/admin/verifications/venue/route.ts` | GET | requireChannelPermission | festivalVenueVerification |
| `src/app/api/v1/admin/wallet/[userId]/history/route.ts` | GET | requireChannelPermission | walletAdjustment, user, creatorEarning |
| `src/app/api/v1/admin/wallet/adjust/route.ts` | POST | requireChannelPermission | user, walletAdjustment |
| `src/app/api/v1/admin/wallet/route.ts` | GET | requireChannelPermission | user |
| `src/app/api/v1/creator/design-services/route.ts` | GET | requireCreatorAccess | designServiceRequest |
| `src/app/api/v1/creator/team-members/[id]/invite-login/route.ts` | POST | requireCreatorAccess | creatorTeamMember, user |
| `src/app/api/v1/creator/team-members/[id]/resend-invite/route.ts` | POST | requireCreatorAccess | creatorTeamMember |
| `src/app/api/v1/creator/team-members/[id]/route.ts` | PATCH, DELETE | requireCreatorAccess | creatorTeamMember, creatorRole |
| `src/app/api/v1/creator/tracking-integrations/route.ts` | GET, PATCH | requireCreatorPremiumAccess, planDenial | creatorProfile |
| `src/app/api/v1/creator/webhooks/[id]/route.ts` | PATCH, DELETE | requireCreatorPremiumAccess, planDenial | creatorWebhook |
| `src/app/api/v1/creator/webhooks/route.ts` | GET, POST | requireCreatorPremiumAccess, planDenial | creatorWebhook |
| `src/app/api/v1/creators/[username]/route.ts` | GET |  | creatorProfile, user, submission, project |
| `src/app/api/v1/dashboard-access/route.ts` | GET | requireCreatorAccess, requireOrganizerAccess | user, planAccessRule |
| `src/app/api/v1/design-services/request/route.ts` | POST | requireOrganizerAccess, requireCreatorAccess | designServiceRequest |
| `src/app/api/v1/download-requests/[id]/route.ts` | PATCH | requireCreatorAccess | downloadRequest |
| `src/app/api/v1/featured/projects/route.ts` | GET |  | featuredProject |
| `src/app/api/v1/festivals/[slug]/route.ts` | GET |  | festival |
| `src/app/api/v1/festivals/route.ts` | GET |  | festival, discountCode |
| `src/app/api/v1/home/[slot]/route.ts` | GET |  | homeSlot, festival, project |
| `src/app/api/v1/home/spotlight/route.ts` | GET |  | homeSpotlight, festival, submission |
| `src/app/api/v1/judge/submissions/route.ts` | GET | requireJudge | submission |
| `src/app/api/v1/marketing/bookings/route.ts` | POST, GET | requireCreatorAccess | project, marketingService, marketingBooking, user |
| `src/app/api/v1/notifications/route.ts` | GET, PATCH |  | notification |
| `src/app/api/v1/organizer/download-requests/[id]/download/route.ts` | GET | requireOrganizer | downloadRequest |
| `src/app/api/v1/organizer/download-requests/[id]/screener/route.ts` | POST | requireOrganizer | downloadRequest |
| `src/app/api/v1/organizer/download-requests/route.ts` | GET | requireOrganizer | downloadRequest |
| `src/app/api/v1/organizer/invites/route.ts` | GET, POST | requireOrganizer | membershipSubscription, project, user |
| `src/app/api/v1/organizer/judges/[id]/invite-login/route.ts` | POST | requireOrganizerAccess | judge, user, verification |
| `src/app/api/v1/organizer/results/[id]/route.ts` | PATCH | requireOrganizerProOrAbove | festivalResult |
| `src/app/api/v1/organizer/roles/route.ts` | GET, POST | requireOrganizerAccess, requireOrganizer | organizerRole |
| `src/app/api/v1/organizer/submissions/[id]/download/route.ts` | GET | requireOrganizer | submission |
| `src/app/api/v1/organizer/submissions/[id]/screener/route.ts` | POST | requireOrganizer | submission |
| `src/app/api/v1/organizer/submissions/route.ts` | GET | requireOrganizerAccess | submission, refundRequest |
| `src/app/api/v1/organizer/team-members/[id]/invite-login/route.ts` | POST | requireOrganizerAccess | organizerTeamMember, user, verification |
| `src/app/api/v1/organizer/team-members/[id]/resend-invite/route.ts` | POST | requireOrganizerAccess | organizerTeamMember |
| `src/app/api/v1/organizer/team-members/[id]/route.ts` | PATCH, DELETE | requireOrganizerAccess | organizerTeamMember, organizerRole |
| `src/app/api/v1/organizer/team-members/route.ts` | GET, POST | requireOrganizerAccess | organizerTeamMember, organizerRole, user |
| `src/app/api/v1/organizer/tracking-integrations/route.ts` | GET, PATCH | requireOrganizerAccess, planDenial | festival |
| `src/app/api/v1/organizer/webhooks/[id]/route.ts` | PATCH, DELETE | requireOrganizerAccess, planDenial | organizerWebhook |
| `src/app/api/v1/organizer/webhooks/route.ts` | GET, POST | requireOrganizerAccess, planDenial | organizerWebhook |
| `src/app/api/v1/organizer/wishlist/lists/route.ts` | GET, POST | requireOrganizer | orgCustomList |
| `src/app/api/v1/organizer/wishlist/route.ts` | GET | requireOrganizer | organizerFavorite, project |
| `src/app/api/v1/projects/[id]/file-password/route.ts` | POST |  | project |
| `src/app/api/v1/projects/[id]/request-file-password/route.ts` | POST | requireOrganizer | project |
| `src/app/api/v1/public/quick-project/route.ts` | POST |  | user, project, creatorProfile, verification |
| `src/app/api/v1/public/social-links/route.ts` | GET |  | socialMediaLink, categoryLandingPage |
| `src/app/api/v1/sponsorship-slots/route.ts` | GET |  | sponsorshipSlot, project, festival |
| `src/app/api/v1/submissions/paypal/capture/route.ts` | POST | requireCreatorAccess |  |
| `src/app/api/v1/submissions/paypal/create-order/route.ts` | POST | requireCreatorAccess | user, submissionPaymentBatch |
| `src/app/api/v1/submissions/razorpay/create-order/route.ts` | POST | requireCreatorAccess | user, submissionPaymentBatch |
| `src/app/api/v1/submissions/razorpay/verify/route.ts` | POST | requireCreatorAccess |  |
| `src/app/api/v1/submissions/route.ts` | POST | requireCreatorAccess | project, festival, submissionForm, festivalCategory, submission, discountCode, festivalInvite, user, submissionPaymentBatchItem, submissionPaymentBatch |
| `src/app/api/v1/wishlist/lists/route.ts` | GET, POST | requireCreatorAccess | customList |
| `src/app/api/v1/wishlist/route.ts` | GET | requireCreatorAccess | creatorFavorite, festival |
| `src/app/authenticated.css` |  |  |  |
| `src/app/creator-dashboard/CreatorDashboardClient.tsx` | CreatorDashboardClient |  |  |
| `src/app/creator-dashboard/components/AlertsPanel.tsx` | AlertsPanel |  |  |
| `src/app/creator-dashboard/components/CreateProjectPanel.tsx` |  |  |  |
| `src/app/creator-dashboard/components/DashboardPanel.tsx` | DashboardPanel |  |  |
| `src/app/creator-dashboard/components/DesignServicesPanel.tsx` |  |  |  |
| `src/app/creator-dashboard/components/DownloadRequestsPanel.tsx` | DownloadRequestsPanel |  |  |
| `src/app/creator-dashboard/components/UpgradePanel.tsx` | useCreatorPlanPricing, buildPlans, UpgradePanel |  |  |
| `src/app/creator-dashboard/components/WishlistPanel.tsx` |  |  |  |
| `src/app/creators/[username]/page.tsx` | generateMetadata, creatorProfilePage |  | creatorProfile, user, submission, project |
| `src/app/festivals/[slug]/login/FestivalLoginClient.tsx` | FestivalLoginClient |  |  |
| `src/app/festivals/[slug]/page.tsx` | generateMetadata, FestivalDetailPage |  | festival |
| `src/app/festivals/components/FestivalCard.tsx` | FestivalCard |  |  |
| `src/app/festivals/submission-checkout/SubmissionCheckoutClient.tsx` | SubmissionCheckoutClient |  |  |
| `src/app/how-it-works/HowItWorksClient.tsx` | HowItWorksClient |  |  |
| `src/app/layout.tsx` | RootLayout |  | organizerTeamMember |
| `src/app/organizer-dashboard/OrganizerDashboardClient.tsx` | OrganizerDashboardClient |  |  |
| `src/app/organizer-dashboard/components/BuyStreamingPlanModal.tsx` | BuyStreamingPlanModal |  |  |
| `src/app/organizer-dashboard/components/OrgDashboardPanel.tsx` | OrgDashboardPanel |  |  |
| `src/app/organizer-dashboard/components/OrgDesignServicesPanel.tsx` | OrgDesignServicesPanel |  |  |
| `src/app/organizer-dashboard/components/OrgManageFestivalsPanel.tsx` | OrgManageFestivalsPanel |  |  |
| `src/app/organizer-dashboard/components/OrgWishlistPanel.tsx` | OrgWishlistPanel |  |  |
| `src/app/page.tsx` | Home |  |  |
| `src/app/projects/[slug]/components/ProjectPageClient.tsx` | ProjectPageClient |  |  |
| `src/app/projects/[slug]/page.tsx` | generateMetadata, ProjectDetailPage |  | project |
| `src/app/testimonials/TestimonialsPageClient.tsx` | TestimonialsPageClient |  |  |
| `src/components/AuthModal.tsx` | AuthModal |  |  |
| `src/components/CTABanner.tsx` | CTABanner |  |  |
| `src/components/CookieSettingsModal.tsx` | CookieSettingsModal |  |  |
| `src/components/CreateFirstFestivalModal.tsx` | CreateFirstFestivalModal |  |  |
| `src/components/FestivalSpotlight.tsx` | FestivalSpotlight |  |  |
| `src/components/FestivalsShowcase.tsx` | FestivalCard, FestivalsShowcase |  |  |
| `src/components/Footer.tsx` | Footer |  |  |
| `src/components/Navbar.tsx` | Navbar |  |  |
| `src/components/OffersModal.tsx` | OffersModal |  |  |
| `src/components/Testimonials.tsx` | Testimonials |  |  |
| `src/components/dashboard/DesignReferences.tsx` | DesignReferences |  |  |
| `src/components/dashboard/MarketingServicesPanel.tsx` | MarketingServicesPanel |  |  |
| `src/context/CookieConsentContext.tsx` | CookieConsentProvider, useCookieConsent |  |  |
| `src/hooks/usePlanTools.ts` | usePlanTools |  |  |
| `src/instrumentation.ts` | register |  |  |
| `src/lib/account-active.ts` |  |  |  |
| `src/lib/acting-context.ts` | hasTeamSelection, singleOrganizerMembership, getActiveContext |  | organizerTeamMember, creatorTeamMember, judge |
| `src/lib/activity-log.ts` | logActivity |  | activityLog |
| `src/lib/admin-auth.ts` | requireAdmin, requireSuperAdmin, requireChannelPermission | requireAdmin, requireSuperAdmin, requireChannelPermission | adminRolePermission |
| `src/lib/auth-impersonation-plugin.ts` |  |  | adminRole |
| `src/lib/auth.ts` |  |  | verification, user |
| `src/lib/creator-auth.ts` | requireCreatorAccess, requireCreatorPremiumAccess, requireCreatorProAccess, requireCreator, requireCreatorPremium, requireCreatorProOrAbove | requireCreator, requireCreatorAccess, requireCreatorPremiumAccess, requireCreatorProAccess, requireCreatorPremium, requireCreatorProOrAbove | user |
| `src/lib/creator-profile-mapper.ts` | creatorProfileScalarData, creatorProfileNestedCreateData, mapProjectToCreatorProject, mapCreatorProfileToPublic, canViewCreatorProfile, slugifyUsername |  |  |
| `src/lib/data.ts` | parseDate, getMiddleDate |  |  |
| `src/lib/email-templates.ts` | twoFactorOtpEmail, checkoutOtpEmail, projectSubmissionOtpEmail, resetPasswordEmail, creatorAccountReadyEmail, recoveryEmailChangedNotice, accountDeletionScheduledEmail, accountDeletedEmail, accountRecoveredEmail, adminAlertEmail, newsPublishedEmail, ticketBookingConfirmationEmail, ticketRefundConfirmationEmail, submissionRefundConfirmationEmail, ticketCancellationRequestedEmail, membershipPurchaseEmail, inviteCreditPurchaseEmail, membershipCancellationRequestedEmail, membershipCancelledEmail, membershipCancellationRejectedEmail, membershipDowngradedEmail, membershipRenewalReminderEmail, membershipExpiredEmail, membershipGiftEmail, submissionConfirmationEmail, newSubmissionReceivedEmail, newDonationReceivedEmail, donationThankYouEmail, judgeInvitationEmail, invitationToSubmitEmail, testimonialSubmittedEmail, downloadRequestApprovedEmail, filePasswordRequestedEmail, discountCodeRedeemedEmail, cartAbandonmentReminderEmail, ticketEventReminderEmail, ticketPostEventThankYouEmail, virtualScreeningLinkEmail, marketingBookingReceivedEmail, marketingBookingApprovedEmail, marketingBookingRejectedEmail, teamMemberInvitationEmail, emailPolicyFooterHtml, organizerBroadcastEmail, judgeLoginReadyEmail, adminLoginReadyEmail, adminAccessGrantedEmail, adminRoleChangedEmail, adminAccessRevokedEmail, judgeAccessGrantedEmail, teamMemberLoginReadyEmail, teamMemberAccessGrantedEmail, creatorTeamMemberInvitationEmail, creatorTeamMemberLoginReadyEmail, creatorTeamMemberAccessGrantedEmail, welcomeCreatorEmail, welcomeOrganizerEmail, newLoginAlertEmail, verificationApprovedEmail, verificationRejectedEmail, accountSuspendedEmail, accountUnsuspendedEmail |  |  |
| `src/lib/email.ts` | sendEmail |  |  |
| `src/lib/festival-badge.ts` | computeAutoBadge, submissionWindow |  |  |
| `src/lib/festival-date-rules.ts` | dayOf, checkFestivalDateOrder, resultsPublishableFrom |  |  |
| `src/lib/festival-mapper.ts` | mapAccreditations, mapFestivalCard, mapFestival |  |  |
| `src/lib/home-slots.ts` | isHomeSlotId |  |  |
| `src/lib/i18n/dictionaries/ar.ts` | CTA, Project Spotlight |  |  |
| `src/lib/i18n/dictionaries/de.ts` | CTA, Project Spotlight |  |  |
| `src/lib/i18n/dictionaries/en.ts` | CTA, Project Spotlight |  |  |
| `src/lib/i18n/dictionaries/es.ts` | CTA, Project Spotlight |  |  |
| `src/lib/i18n/dictionaries/fr.ts` | CTA, Project Spotlight |  |  |
| `src/lib/i18n/dictionaries/ja.ts` | CTA, Project Spotlight |  |  |
| `src/lib/i18n/dictionaries/ko.ts` | CTA, Project Spotlight |  |  |
| `src/lib/i18n/dictionaries/ms.ts` | CTA, Project Spotlight |  |  |
| `src/lib/i18n/dictionaries/pt-BR.ts` | CTA, Project Spotlight |  |  |
| `src/lib/i18n/dictionaries/ru.ts` | CTA, Project Spotlight |  |  |
| `src/lib/i18n/dictionaries/tr.ts` | CTA, Project Spotlight |  |  |
| `src/lib/i18n/dictionaries/zh.ts` | CTA, Project Spotlight |  |  |
| `src/lib/judge-auth.ts` | requireJudge | requireJudge | judge |
| `src/lib/marketing-assets.ts` | dataUrlByteSize |  |  |
| `src/lib/notifications.ts` | createNotification |  |  |
| `src/lib/organizer-auth.ts` | requireOrganizerAccess, requireOrganizer, requireOrganizerPremium, requireOrganizerProOrAbove, getOrganizerFestival, toDateOrNull | requireOrganizer, requireOrganizerAccess, requireOrganizerPremium, requireOrganizerProOrAbove | festival |
| `src/lib/organizer-roles.ts` | isPermissionLevel, normalizePermissions, organizerPermissionsWithin |  |  |
| `src/lib/plan-access.ts` | eligible, planTools |  |  |
| `src/lib/project-mapper.ts` | projectScalarData, projectNestedCreateData, mapDbProjectToPublicProject, mapProjectForDisplay |  |  |
| `src/lib/razorpay.ts` | createRazorpayOrder, verifyRazorpaySignature, refundRazorpayPayment, verifyRazorpayWebhookSignature, assertRazorpayPayment, confirmRazorpayCapture |  |  |
| `src/lib/server/admin-login.ts` | provisionAdminLogin |  | user, verification, activityLog |
| `src/lib/server/card-availability.ts` | applyTicketAvailability |  | ticketType, ticketOrder |
| `src/lib/server/creative-image.ts` | creativeImage |  |  |
| `src/lib/server/creator-team-member-login.ts` | getCreatorWorkspace, createTeamLoginResetUrl, provisionCreatorTeamMemberLogin |  | user, verification, creatorTeamMember |
| `src/lib/server/design-status-email.ts` | deliverDesignUpdates |  | designStatusEmail |
| `src/lib/server/featured-content-digests.ts` | runFeaturedFestivalsDigest, runFeaturedProjectsDigest |  | featuredFestival, user, featuredProject |
| `src/lib/server/home-festivals.ts` | activeHomeWindow, previewFestivals, getHomeFestivals |  | homeSlot |
| `src/lib/server/invitation-emails.ts` | sendInvitationToSubmit, sendJudgeInvitation, sendJudgeLoginInvite, sendJudgeAccessGranted, sendAdminLoginInvite, sendAdminAccessGranted, sendAdminRoleChanged, sendAdminAccessRevoked, sendTeamMemberInvitation, sendTeamMemberLoginInvite, sendTeamMemberAccessGranted, getCreatorTeamLoginPath, sendCreatorTeamMemberInvitation, sendCreatorTeamMemberLoginInvite, sendCreatorTeamMemberAccessGranted |  |  |
| `src/lib/server/inviteCredits.ts` | getInviteCreditPlans, setInviteCreditPlans, getInviteLimits, setInviteLimit, grantMembershipCredits, expireMembershipCredits, getCreditBreakdown, saveInvitation, previewInviteCreditCharge, purchaseInviteCredits |  | inviteCreditPlan, inviteLimitOverride, inviteCreditPurchase, festivalInvite, user |
| `src/lib/server/judge-login.ts` | provisionJudgeLogin |  | user, judge, verification |
| `src/lib/server/phone-login.ts` | phoneLoginEmail |  |  |
| `src/lib/server/plan-access.ts` | workspaceTools, planDenial |  | user, planAccessRule |
| `src/lib/server/profile-access.ts` | profileViewer |  | festivalInvite |
| `src/lib/server/project-file-access.ts` | resolveProjectFileAccess, canViewProjectListing, submissionMediaAccess |  |  |
| `src/lib/server/submission-eligibility.ts` | projectEligibilityError, submissionRound |  | festivalDeadline |
| `src/lib/server/submission-order.ts` | submissionOrder, orderRejected, confirmSubmissionPayPal, confirmSubmissionRazorpay |  | submissionPaymentBatch |
| `src/lib/server/submission-pricing.ts` | estimateSubmissionItemFee, estimateSubmissionCartTotal |  | project, festivalCategory, submission, discountCode, festivalInvite |
| `src/lib/server/team-member-login.ts` | provisionTeamMemberLogin |  | user, organizerTeamMember, verification |
