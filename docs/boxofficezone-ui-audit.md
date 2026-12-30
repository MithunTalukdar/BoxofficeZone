# BoxOfficeZone • UI পর্যালোচনা

## ব্যাচ ১২৬ • ক্রিয়েটিভ টুলস স্টুডিও স্যুট (Laurel, Certificate, Poster & Ad, Publish Results, Logo & Buttons)

সব ৫টি ক্রিয়েটিভ টুল এখন আধুনিক ফিউচারিস্টিক গ্লাস স্টুডিও লুকে: ১৪টি লরেল ডিজাইন ও ৯টি মেটালিক ফিনিশ (সাদা থাম্বনেইল কনট্রাস্ট ফিক্সসহ), ৮টি অফিশিয়াল সার্টিফিকেট টেমপ্লেট ও ৬টি এমবসড সিল (লাইট/ডার্ক সোয়াচ কনট্রাস্ট ফিক্সসহ), ৮টি উইনার/নমিনি/প্রিমিয়ার/টিকিট পোস্টার প্রিসেট, `Publish Results` কমান্ড স্টুডিও (`360px` ওভারল্যাপ ফিক্সসহ), ও `Use Logo & Buttons` প্রিভিউ স্টেজ (`HTML`/`Markdown` কপি)। Chrome (`1440` Dark/Light, `360`): **`overflow: -10`, `errors: []`**।

## ব্যাচ ১২৫ • Workshops হাব (`.mf-wizard` UI + প্রোমো/মিটিং ভিডিও লিংক বিল্ডার)

Organizer ও Creator উভয় হাবের `Services → Workshops` (`WorkshopProviderPanel.tsx`) এখন Manage Festivals ও Manage Tickets-এর একই `.mf-wizard` শেল, প্রগ্রেস বার, বাম ৪-অপশন স্টেপার, মোবাইল `<select>` ও Dark/Light থিমে চলছে। **`Create / Edit Workshop`** ফর্মে `Promo / Trailer Video URL` (*Public*) ও `Online Meeting / Live Stream Link` (*Attendees only*) আলাদা স্পষ্ট কার্ডে, প্রোভাইডার পিল, লাইভ ভ্যালিডেশন ও `Test video preview`-সহ যুক্ত করা হয়েছে, এবং `/workshops/[slug]`-এ `Preview Video` দেখানো হয়। Chrome (`1440` Dark/Light, `1920`, `768`, `360`): **`overflow: -10`, `errors: []`, ৪/৪ স্টেপার `btnOverflow: false, textOverflow: false`**।

## ব্যাচ ১২৪ • Manage Tickets উইজার্ড UI (Manage Festivals-এর সাথে পূর্ণ মিল)

`OrgCreateTicketPanel.tsx` ও `festival-wizard.css`-এ একই `.mf-wizard` গ্লাস শেল, স্ট্যাটাস ব্যাজ, `Ticket configuration` প্রগ্রেস বার, বাম ৪-ধাপ `.mf-steps` স্টেপার (`Optional` সাব-লেবেল ও অ্যাম্বার ওয়ার্নিং ব্যাজসহ), মোবাইল `<select>`, ক্লিকেবল `.mf-summary` রিভিউ সারি, `.mf-url-bar`, `.mf-choice-card` এবং Dark/Light থিম চালু করা হয়েছে। Chrome (`1440` Dark/Light, `1920`, `768`, `360`): **`overflow: -10`, `errors: []`, ৪/৪ স্টেপার `btnOverflow: false, textOverflow: false`**, Manage Festivals রিগ্রেশন শূন্য।

## ব্যাচ ১২৩ • Manage Festivals ৮-ধাপ উইজার্ড UX, `LOCKED` কার্ড, ৬-প্রোভাইডার স্ট্রিমিং গ্রিড ও স্টেপার পলিশ

`OrgManageFestivalsPanel.tsx`, `FestivalStreamFields.tsx`, `useFestivalDraft.ts` ও `festival-wizard.css`-এ: Event Type কাউন্ট পিল (`1 selected`) ও ফরম্যাট ব্যাখ্যা, Step 2 `Online Event` কার্ডে স্পষ্ট অ্যাম্বার **`LOCKED`** পিল ও সহায়ক নোটিশ, Step 3-এ একীভূত ৬-অপশন **`mf-provider-grid`**, লাইভ URL যাচাই পিল ও `/help/project-media` লিংক, অ্যাম্বার স্টেপ ব্যাজ (`3`, `4`, `7`), `Submission form`-এর নিচে পরিষ্কার `Optional` সাব-লেবেল (`224px` কলাম, `.mf-step-text` ফিক্স), এবং পরিচ্ছন্ন Step 8 সামারি ও সত্যনিষ্ঠ চেকমার্ক। Chrome (`1440` Dark/Light, `1920`, `768`, `360`): **`overflow: -10`, `errors: []`, ৮/৮ স্টেপার আইটেম `btnOverflow: false, textOverflow: false`**।

## ব্যাচ ১২২ • সব ড্যাশবোর্ডের লোডিং বার ও স্কেলিটন আপগ্রেড (Organizer, Creator ও Admin)

`WorkspaceAccessLoader.tsx`-এ **`PanelLoadingState`** (অরবিটাল রিং, `SYNCING` ব্যাজ, কন্টিনিউয়াস অরোরা প্রগ্রেস বিম ও শিমারিং প্রিভিউ রো) ও **`InlineLoadingBar`** যুক্ত করে ৩টি `Skeleton.tsx` (`organizer-dashboard`, `creator-dashboard`, `admin` — ৮০+ প্যানেল ও সব `Suspense` ট্রানজিশন) এবং ৮টি সাদামাটা `"Loading…"` / `"Checking permissions…"` স্ক্রিন (`OrgTicketSetupPanel`, `OrgFestivalEmailPanel`, `OrgJudgesStaffEmailPanel`, `OrgRoleManagementPanel`, `OrgAccountsSetupPanel`, `CreatorRoleManagementPanel`, `AdminMembershipBadgesPanel`, `AdminDashboardClient`) আপগ্রেড করা হয়েছে। Scoped ESLint **`0/0`**, `boz-access.test.ts` **`37/37`**, লাইভ Chrome (`Dark`/`Light 1440`): সব অ্যানিমেশন সক্রিয়, `overflow: -10`, `errors: []`।

## ব্যাচ ১২১ • নেটিভ স্টাইলড Executive Excel (`.xlsx`) ডিজাইন

`src/lib/xlsx-export.ts`-এ `jszip` দিয়ে নেটিভ Excel স্টাইলিং যুক্ত: প্রতিটি `Summary`, `All Records` ও স্প্লিট ক্যাটেগরি ট্যাবে মার্জড Obsidian/Violet ব্যানার, পূর্ণ `#CBD5E1` বর্ডার লাইন, জেব্রা স্ট্রাইপ, স্ট্যাটাস কালার হাইলাইট, ফ্রোজেন হেডার, বোল্ড Total সারি, ট্যাব কালার ও প্রিন্ট-রেডি landscape লেআউট। ভিজ্যুয়াল প্রিভিউ (`excel-preview-summary.png`, `excel-preview-data.png`) রিভিউ পাস।

## ব্যাচ ১২০ • অর্গানাইজার সাইডবারে ক্রিয়েটর-স্টাইল Accordion মেনু (কোনো মার্জ ছাড়াই)

`src/app/organizer-dashboard/components/navConfig.tsx` ও `OrganizerDashboardClient.tsx`-এ ক্রিয়েটর হাবের একই কলাপসিবল accordion প্যাটার্ন চালু করা হয়েছে (`Dashboard`/`My Inbox` উপরে স্থির; `My Zone`, `Creative Tools`, `Services`, `Finance`, `Developer`, `Account` — আইকন ও `ChevronDown`-সহ ক্লিক করলে একে একে খোলে/বন্ধ হয় এবং `?section=...` সরাসরি ওপেন করলে সংশ্লিষ্ট গ্রুপ অটো-এক্সপ্যান্ড হয়)। কোনো আইটেম মার্জ বা permission/badge/plan lock পরিবর্তন করা হয়নি। Scoped ESLint `0/0`, লাইভ Chrome (`Dark`/`Light 1440`): `errors: []`।

## ব্যাচ ১১৯ • Creator ও Organizer ড্যাশবোর্ডে সিনেমাটিক `WorkspaceAccessLoader` ও সাইডবার স্কেলিটন

সাদামাটা `"Checking workspace access..."` বার ও ফাঁকা কালো পেজের বদলে `WorkspaceAccessLoader.tsx` (কাউন্টার-রোটেটিং অরবিটাল রিং + `BrandMark`, সিঙ্গেল-লাইন `CHECKING WORKSPACE ACCESS...` পিল, কন্টিনিউয়াস অরোরা প্রগ্রেস বিম, ৩-ধাপ চেকলিস্ট, ৪টি KPI + লিস্ট স্কেলিটন), `WorkspaceSidebarSkeleton` এবং `WorkspaceUnavailableState` যুক্ত করা হয়েছে (`CreatorDashboardClient.tsx` ও `OrganizerDashboardClient.tsx`, Dark ও Light মোড, `prefers-reduced-motion` সহ)। লাইভ Chrome (`Dark 1440`, `Light 1440`, `Dark 360`): `orbitAnim: "boz-orbit-spin"`, `barAnim: "boz-progress-sweep"`, `shimmerAnim: "boz-shimmer-x"`, `overflow: -10`, `errors: []`।

## ব্যাচ ১১৮ • `/festivals` পেজ ও কালেক্টিবল ফেস্টিভ্যাল কার্ড রিডিজাইন

`Explore Festival Zones` হিরো ব্যানার (আন্ডারলাইন বিম, `No Sign-Up Required` লাইভ পিল, গ্লোয়িং সার্চ), ফ্রস্টেড `FilterBar` ডক, গ্রেডিয়েন্ট স্লাইডার ও গ্লোয়িং থাম্বসহ `AdvancedFilterSidebar`, `cinema-card-holo` `PromoCard`, এবং নন-ওভারল্যাপিং ব্যাজ, `Cormorant Garamond` শিরোনাম, জিরো-ট্রাংকেশন স্ট্যাকড টাইমলাইন বক্স ও সিঙ্গেল-রো `cinema-pass-perf` CTA বারসহ `FestivalCard` সম্পন্ন। Chrome (`Dark 1440`, `Light 1440`, `Dark 360`, ক্লোজ-আপ): `firstRowHeights: [454, 454, 454]`, `badActions: 0`, `badActions360: 0`, `overflow: -10`, `emptyImgs: 0`, `errors: []`। পূর্ণ CI (`63/63` unit, `368/368` build, `120/120` IT, `SCREEN 360/768/1440 overflow 0`, ESLint `0/192`) পাস।

## ব্যাচ ১১৭ • মডার্ন এক্সিকিউটিভ মাল্টি-কলাম গ্লাস `Footer`

সাদামাটা সেন্টার্ড ফুটার বদলে বামে **`Brand Showcase` + `Support Desk`** গ্লাস কার্ড, ডানে ৩-কলাম **`EXPLORE` / `SUPPORT` / `POLICIES`** ডিরেক্টরি (`Cinzel` হেডার, গ্লোয়িং hover ডট), নিচে **`↑ Top`** ও ইমেইল পিল, এবং সূক্ষ্ম `BoxOfficeZone` ওয়াটারমার্ক যুক্ত করা হয়েছে (`gapToFooter: 0`, `overflow: -10`)।

## ব্যাচ ১১৬ • `FestivalLogos` ব্যালান্সড গ্লাস ফেস্টিভ্যাল গ্যালারি

১০টি ফেস্টিভ্যালকে নিখুঁত `5×2` ব্যালান্সড গ্রিডে সাজিয়ে গ্লাস শেল, `MembershipBadge` (`PREMIUM`/`PRO`), `OPEN`/`NEW`/`SOON` পিল, নাম ও লোকেশন ক্যাপশন, hover CTA ওভারলে এবং গ্লোয়িং `Explore All Festivals →` বাটন যুক্ত করা হয়েছে। Dark/Light `1440px` ও `360px` স্ক্রিনশট রিভিউ পাস (`overflow: -10`, `errors: []`)।

## ব্যাচ ১১৫ • `CTABanner` গ্র্যান্ড প্রিমিয়ার গ্লাস আপগ্রেড

Hero ও `FestivalSpotlight`-এর সাথে মিল রেখে `● READY TO BEGIN?` পিল, **`Your story deserves`** / ***`the world's best stage.`*** আন্ডারলাইন বিম, লেফট-রেইল সাবটাইটেল, ও ফ্লোটিং ফ্রস্টেড অ্যাকশন ডক যুক্ত করা হয়েছে। Dark/Light `1440px` ও `360px` স্ক্রিনশট রিভিউ পাস (`overflow: -10`, `errors: []`)।

## ব্যাচ ১১৪ • `FestivalSpotlight` গ্লাস শোকেস শেল আপগ্রেড

Hero-এর অরোরা নান্দনিকতায় **`Featured This Week`** আন্ডারলাইন বিম, সমান-উচ্চতার ইউনিফায়েড `cinema-card-holo` স্টেজ ও ইনফো কার্ড, ফ্লোটিং পিলস, ফ্রস্টেড টাইমলাইন বক্স, স্ট্যাট চিপস এবং `Buy Ticket` বনাম `Submit Now` স্পষ্ট বাটন হাইয়ারার্কি যুক্ত করা হয়েছে। Dark/Light `1440px` ও `360px` স্ক্রিনশট রিভিউ পাস (`overflow: -10`, `errors: []`)।

## ব্যাচ ১১৩ • হোম Hero-এর অরোরা রিডিজাইন (`Find your next stage.`)

লাইভ রাডার-পিং ব্যাজ, স্প্লিট-টোন **`Find your`** + ***`next stage.`*** (প্রবাহমান ইটালিক অরোরা ও আন্ডারলাইন বিম), লেফট-রেইল ট্যাগলাইন, ও রেডিয়েন্ট CTA বাটন যুক্ত করা হয়েছে। স্ক্রিনশট রিভিউয়ে `360px` মোবাইলের সেন্টারিং ঠিক করা হয়েছে (`desktopOverflow: -10`, `mobileOverflow: -10`, `errors: []`)।

## ব্যাচ ১১২ • পুরো ওয়েবসাইটে লাক্সারি সিনেমা টাইপোগ্রাফি (`Cormorant Garamond` ও `Cinzel`)

`Find your next stage.`, `Your story deserves / the world's best stage.`, `Everything you need to / succeed as a creator` ও `/workshops` সহ প্রতিটি পেজের হেডিং, ইটালিক গ্রেডিয়েন্ট অ্যাকসেন্ট, `Cinzel` eyebrow এবং বডি টেক্সট আপগ্রেড করা হয়েছে। Hero Dark, Features Dark, CTABanner Dark/Light ও `/workshops` স্ক্রিনশট রিভিউ পাস (`overflow: -10`, `errors: []`)।

## ব্যাচ ১১১ • প্রতিটা পাবলিক পেজে গ্লোবাল সিনেমাটিক স্ক্রল-রিভিল ক্যাপশন

`GlobalCinematicCaptions.tsx` দিয়ে `/`, `/tickets`, `/festivals`, `/workshops`, `/how-it-works`, `/contact`, `/dcp-required`, `/help` সহ সব পাবলিক/কন্টেন্ট পেজে overflow-safe optical flash ও focus-pull রিভিল চালু করা হয়েছে (`60ms` post-hydration defer)। `/creator-dashboard` নিরাপদে বাদ (`cineReady: false`), `hiddenInView: 0`, `overflow: -10`, `GLOBAL_CINE_ERRORS: []`।

## ব্যাচ ১১০ • হোম হেডিং ও ক্যাপশনে ফ্ল্যাশি সিনেমাটিক স্ক্রল-রিভিল

`Features`, `FestivalsShowcase`, `FestivalSpotlight`, `Partners`, `Projects`, `Testimonials` ও `CTABanner`-এর সব হেডিং/ক্যাপশনে `.cine-reveal` (ফ্ল্যাশ বার্স্ট, ফোকাস-পুল, গ্রেডিয়েন্ট শিমার ও স্ক্রলে রিপ্লে) যুক্ত করা হয়েছে। Dark/Light mid-flash ও settled স্ক্রিনশট রিভিউ পাস (`overflow: -10`, `errors: []`, `REDUCED_MOTION_OPACITY: 1`)।

## ব্যাচ ১০৯ • হোমে আধুনিক সাইড-স্ক্রোলিং `Our Partners` মার্কি

`#our-partners` সেকশনে obsidian/violet/cyan গ্লাস রিবন, `FEATURED MEDIA & PRESS` ব্যাজ, ৬টি ভেক্টর মিডিয়া লোগো (`UKBULLETINS`, `bollywood insider`, `THE RISING Founder`, `PRIME BULLETINS`, `Daily Viewer`, `HINDUSTANMETRO`), `oo`-সেন্টার্ড `insider` ব্যাজ এবং নিরবচ্ছিন্ন সাইড-স্ক্রোলিং অ্যানিমেশন যুক্ত করা হয়েছে। Dark/Light `1440px` ও `360px` স্ক্রিনশট রিভিউ পাস (`moved: true`, `overflow: -10`, `emptyImgs: 0`, `errors: []`)।

## ব্যাচ ১০৮ • Executive বিল/ইনভয়েস PDF, KPI রিপোর্ট PDF ও মাল্টি-শিট `.xlsx`

পুরোনো সাদামাটা নীল ইনভয়েসের বদলে obsidian ব্যানার + violet→magenta→cyan রিবন, হিরো কার্ড, স্ট্যাটাস পিল, ৪-কলাম মেটা স্ট্রিপ, ২-কলাম পার্টি কার্ড, bordered zebra-striped টেবিল, নোট + Total কার্ড এবং `Page X of Y` ফুটার যুক্ত করা হয়েছে। ৬টি স্যাম্পল PDF, `sample-report.xlsx` ও লাইভ `INV-R91P4QW0.pdf` চোখে দেখে যাচাই করা হয়েছে — কোনো ওভারল্যাপ, ক্লিপিং বা ভাঙা চিহ্ন নেই।

## ব্যাচ ১০৭ • উভয় ৩৫ মিমি ফিল্মস্ট্রিপ (হোমে বড় `hero` + প্রতিটা পেজের ফুটারে সরু `footer`)

মালিকের নির্দেশ অনুযায়ী হোমপেজে Hero-এর নিচে বড় সেন্টার্ড ফিল্মস্ট্রিপ (`variant="hero"`) ফিরিয়ে আনা হয়েছে এবং প্রতিটি পেজের ফুটারের ঠিক উপরে সরু এ মাথা-ও মাথা ফিল্মস্ট্রিপ (`variant="footer"`, `gapToFooter: 0`) অপরিবর্তিত রাখা হয়েছে। হোমপেজে দুটোই (`heroReel: 1, footerReel: 1, dupIds: 0`) এবং `/tickets`-এ শুধু ফুটারেরটি (`heroReel: 0, footerReel: 1`) স্ক্রিনশটে প্রমাণিত (`overflow=-10`)।

## ব্যাচ ১০৬ • ফুটারের ঠিক উপরে ফুল-উইডথ সরু ৩৫ মিমি ফিল্মস্ট্রিপ (প্রতিটি পেজে)

`CinemaFilmstripMarquee` হোমপেজের মাঝখান থেকে সরিয়ে `Footer.tsx`-এর ঠিক উপরে এ মাথা থেকে ও মাথা (`w-full`, `gapToFooter: 0`, `122px` ডেস্কটপ / `100px` মোবাইল) সরু রিবন হিসেবে বসানো হয়েছে — যা এখন প্রতিটা পাবলিক ও ড্যাশবোর্ড পেজে ফুটারের সাথে চলে। `/`, `/tickets`, `/festivals`, `/contact` (Dark, Light ও `360px`) স্ক্রিনশট রিভিউ পাস (`overflow=-10`)।

## ব্যাচ ১০৫ • ডুয়াল-রিল ৩৫ মিমি ফিল্মস্ট্রিপ, হোলোগ্রাফিক কার্ড ও `STANDARD`/`PRO`/`PREMIUM` ব্যাজ

`docs/boxofficezone-ui-upgrade-plan.md`-এর ৯টি ব্যাচ (`U1–U9`) সম্পন্ন। হোমপেজে ডুয়াল-রিল ৩৫ মিমি সাইড-স্ক্রোলিং ফিল্মস্ট্রিপ, স্পষ্ট `STANDARD`/`PRO`/`PREMIUM` ব্যাজ, হোলোগ্রাফিক কার্ড এজ গ্লো, `/tickets` ও `/festivals` টিকেট-স্টাব নচ ও আনক্লিপড ফিল্টার সাইডবার যুক্ত। Light/Dark `1440px` ও `360px` স্ক্রিনশট রিভিউ (`overflow=-10`) ও `boz-integration.mjs --screens` (`360/768/1440 overflow 0`, `120/120` পাস) সম্পন্ন।

## ব্যাচ ১০৪ • পরিচ্ছন্ন Navbar (কারেন্সি ড্রপডাউন ছাড়া) ও গ্লোবাল ডিফল্ট `USD`

Navbar-এর ডেস্কটপ ও মোবাইল অংশ থেকে অতিরিক্ত কারেন্সি সিলেক্ট (`CurrencySwitcher`) সরানো হয়েছে; এখন কেবল Language ড্রপডাউন রয়েছে (প্রতিটি ভাষার পাশে কারেন্সি ব্যাজসহ)। কুকি ছাড়া `/tickets` এখন সর্বদা `From $35.00` দেখায় এবং ভাষা পাল্টালেই সাথে সাথে `¥5666` (`ja`), `$35.00` (`tr`), `CN¥234.10` (`zh`)-এ বদলে যায়। Chrome (`1440: -10`, `360: -10`) ও `boz-integration.mjs` (`360/768/1440: 0`) পাস।

## ব্যাচ ১০৩ • Navbar ১৬-কারেন্সি পিকার ও লাইভ টিকিট/প্ল্যান মূল্য কনভার্সন

ডেস্কটপ ও মোবাইল Navbar-এ `CurrencySwitcher` যুক্ত, ভাষা ড্রপডাউনে প্রতিটি ভাষার পাশে ডিফল্ট কারেন্সি ব্যাজ দেখানো হয়, এবং `/tickets`, `Pricing`, `/workshops`, `FestivalCategories`, `PlanDisplay` ও checkout/modal লাইভ আপডেট হয়। `boz-currency-live-check.mjs` ও `boz-integration.mjs` উভয়েই `360/768/1440` overflow `0` পাস।

## ব্যাচ ১০২ • `/dcp-required`, `/help`, `Rent / Sale Project` ও Admin DB Health কার্ড

পাবলিক ও ড্যাশবোর্ড ফুটারে `DCP` (`/dcp-required`) এবং `/help` যুক্ত, উভয় ড্যাশবোর্ডে `Help Center / FAQs` সেকশন, Creator-এ `Rent / Sale Project` প্যানেল এবং Admin ড্যাশবোর্ডে `Database & MongoDB Cutover Health` কার্ড যুক্ত। `PASS 118`–`120` ও `SCREEN 360/768/1440 overflow 0` পাস।

## ব্যাচ ৯৯–১০১ • Dashboard Footer, `/contact`, `/help/project-media` ও Workshop UI

পাবলিক ও ড্যাশবোর্ড ফুটার আলাদা (`variant="public" | "dashboard"`), `/contact` (`Who I am` ৬ ভূমিকা, সাপোর্ট ইমেইল ও সময়), ৬-পৃষ্ঠার `/help/project-media` গাইড, `/workshops` (ফিল্টারযোগ্য ডিরেক্টরি), `/workshops/[slug]`, `/workshops/verify/[certNumber]`, Creator/Organizer `Services → Workshops` ও Admin `Workshops` প্যানেল যুক্ত। `PASS 118`–`120` ও `SCREEN 360/768/1440 overflow 0` পাস।

## ব্যাচ ৯৮ • Footer Buy Projects, Home Project Spotlight CTA ও Terminology

`Footer.tsx`-এ `Design`-এর পরে **`Buy Projects`** লিংক যুক্ত, `Projects.tsx`-এ **`Project Spotlight`** fallback + স্থায়ী **`Buy Projects →`** CTA যুক্ত (ভুয়া কার্ড ছাড়াই), এবং `LogoButtonsGallery` + `howItWorks/en.ts` পরিভাষা সংশোধিত। `PASS 118` (footer), `PASS 120` (both signup entry points) ও `SCREEN 360/768/1440 overflow 0` পাস। মোট ৫৮টি PNG অপরিবর্তিত।

## ব্যাচ ৯৭ • MongoDB Cutover Phase 5 Repository Core

এই ব্যাচে দৃশ্যমান UI পরিবর্তন নেই (নতুন backend `catalog-repo.ts`, ১১টি index ও tests)। `SCREEN 360/768/1440 overflow 0`। মোট ৫৮টি PNG অপরিবর্তিত।

## ব্যাচ ৯৬ • MongoDB Cutover Phase 3–4 Repository Core

এই ব্যাচে দৃশ্যমান UI পরিবর্তন নেই (নতুন backend `checkout-repo.ts`, `admin-analytics-repo.ts`, ও tests)। `SCREEN 360/768/1440 overflow 0`। মোট ৫৮টি PNG অপরিবর্তিত।

## ব্যাচ ৯৫ • MongoDB Cutover Phase 2 কোর ও Super Admin Health API

এই ব্যাচে দৃশ্যমান UI পরিবর্তন নেই (নতুন backend `src/lib/mongodb/*` ও `/api/v1/admin/mongodb/health`)। `SCREEN 360/768/1440 overflow 0`। মোট ৫৮টি PNG অপরিবর্তিত।

## ব্যাচ ৯৪ • MongoDB Cutover Phase 0–1

এই ব্যাচে দৃশ্যমান UI পরিবর্তন নেই (`docs/boxofficezone-mongodb-migration-plan.md` ও `scripts/boz-mongo-runtime.{mjs,test.mjs}`)। মোট ৫৮টি PNG অপরিবর্তিত।

## ব্যাচ ৯৩ • Analytics SQL, Redirect ও Atomic Wallet/Payout সুরক্ষা

এই ব্যাচে দৃশ্যমান UI পরিবর্তন নেই (analytics SQL, redirect ও atomic wallet/payout lock)। `SCREEN 360/768/1440 overflow 0`। মোট ৫৮টি PNG অপরিবর্তিত।

## ব্যাচ ৯২ • Wallet Lock, Payment Replay সুরক্ষা ও `nosniff`

এই ব্যাচে দৃশ্যমান UI পরিবর্তন নেই (wallet `FOR UPDATE`, payment replay যাচাই, atomic prize claim ও cron/auth `nosniff`)। `SCREEN 360/768/1440 overflow 0`। মোট ৫৮টি PNG অপরিবর্তিত।

## ব্যাচ ৯১ • Razorpay Capture নিশ্চিতকরণ ও Constant-Time Cron Auth

এই ব্যাচে দৃশ্যমান UI পরিবর্তন নেই (পেমেন্ট capture যাচাই, cron auth ও প্রাইভেট ক্যাশ হেডার)। `SCREEN 360/768/1440 overflow 0`। মোট ৫৮টি PNG অপরিবর্তিত।

## ব্যাচ ৯০ • Sandbox Preflight ও ব্যাকআপ অডিট

এই ব্যাচে দৃশ্যমান UI পরিবর্তন নেই (`scripts/boz-env-check.mjs` ও `docs/boxofficezone-inputs.md`)। মোট ৫৮টি PNG অপরিবর্তিত।

## ব্যাচ ৮৯ • Invoice XSS, CSV/XLS নিরাপত্তা ও Chart Currency Dependency

`attendees/invoice.ts` HTML escaping, ৩টি CSV/XLS exporter-এ formula injection সুরক্ষা, `GalleryMediaSection` plain-text `title` ও `OrgDashboardPanel` `revChart` `ledgerSym` dependency ঠিক করা হয়েছে। `SCREEN 360/768/1440 overflow 0`। মোট ৫৮টি PNG অপরিবর্তিত।

## ব্যাচ ৮৮ • প্রাইভেট API ক্যাশ ও আপলোড নিরাপত্তা

এই ব্যাচে দৃশ্যমান UI পরিবর্তন নেই (`next.config.ts` ও `/uploads/[...path]/route.ts` নিরাপত্তা হেডার)। `SCREEN 360/768/1440 overflow 0`। মোট ৫৮টি PNG অপরিবর্তিত।

## ব্যাচ ৮৭ • Judge ড্যাশবোর্ড, Account Roles ও MyProjects Error/Retry UI

`JudgeDashboardClient`, `JudgeScoreFormPanel` (`[submission.id]` fix, `formError`+Retry, save/status catch+revert), `AccountRolesClient` (`loadError`+Retry, `switchError`) ও `MyProjectsPanel` (`loadError`+Retry) উন্নত করা হয়েছে। `SCREEN 360/768/1440 overflow 0`। মোট ৫৮টি PNG অপরিবর্তিত।

## ব্যাচ ৮৬ • Organizer Transactions/Reports/Finance FX Error ও Support Inline Error

`OrgTransactionsPanel`, `OrgReportsPanel`, `OrgFinanceOverviewPanel` ও `OrgPayoutsPanel` এখন `useOrganizerTransactions`-এর `503 RATE_UNAVAILABLE`/error হলে স্পষ্ট বার্তা ও `Retry` দেখায়; `SupportPanel` ও `OrgSupportPanel`-এ `alert()` সরিয়ে inline `replyError`। `SCREEN 360/768/1440 overflow 0`। মোট ৫৮টি PNG অপরিবর্তিত।

## ব্যাচ ৮৫ • Wishlist, Accounts, Notifications ও Submissions Export UI

`WishlistPanel`, `OrgWishlistPanel` (revert-on-failure), `OrgAccountsSetupPanel` (`settingsLoadError`+Retry, data-loss গার্ড), `OrgNotificationsPanel`/`NotificationsPanel` (`loadError`+`saveError`), `OrgManageJudgesPanel` (variants error) এবং `SubmissionsPanel` (বাস্তব CSV/Excel/PDF এক্সপোর্ট) উন্নত করা হয়েছে। `SCREEN 360/768/1440 overflow 0`। মোট ৫৮টি PNG অপরিবর্তিত।

## ব্যাচ ৮৪ • ফিনান্স, পেমেন্ট-সেটআপ, মার্কেটিং ও হোম-সার্চ Error/Retry UI

`OrgRefundsPanel`, `OrgExpensesPanel`, `OrgFinanceOverviewPanel`, `OrgPayoutsPanel`, `PaymentSetupPanel` (data-loss গার্ড), `ReportsPanel`, `MarketingServicesPanel` (`window.alert` অপসারণ) এবং `AdminHomeManagementPanel` (`searchError`)-এ স্পষ্ট error + Retry যুক্ত হয়েছে। `SCREEN 360/768/1440 overflow 0`। মোট ৫৮টি PNG অপরিবর্তিত।

## ব্যাচ ৮৩ • Creator ও Organizer False-Success, Silent-Mutation ও Accessibility সংশোধন

`SubmissionsPanel` (ভুয়া রিভিউ alert অপসারণ, inline `reviewError`, `loadError`+Retry ও archive revert), `TicketsPanel`, `ReviewsPanel`, `OrgDownloadApprovalsPanel`, `OrgOnlineScreeningPanel` (delete/remove/reorder revert ও `copyLink` error), `OrgMyTicketsPanel` (nullable `usdRate` USD fallback) এবং `ResultsPanel.tsx:776` (`alt=""` — ১৯৯ warnings) সংশোধিত। `SCREEN 360/768/1440 overflow 0`। মোট ৫৮টি PNG অপরিবর্তিত।

## ব্যাচ ৮২ • অবশিষ্ট Admin, Organizer ও Creator প্যানেল Error/Retry UI

`AdminAlertsPanel`, `AdminFeaturedContentPanel`, `AdminReviewCriteriaPanel`, `AdminSupportPanel`, `AdminWalletPanel` (`HistoryRows`), `InviteCreditCheckoutPanel`, `OrgReviewsPanel`, `LaurelsPanel`, `PayoutsPanel`, `ResultsPanel`, `TransactionsPanel` ও `WithdrawPanel`-এ স্পষ্ট error + Retry এবং optimistic revert-on-failure যুক্ত হয়েছে। `SCREEN 360/768/1440 overflow 0`। মোট ৫৮টি PNG অপরিবর্তিত।

## ব্যাচ ৮১ • অবশিষ্ট সব ২৯টি `SkeletonList` Admin প্যানেল Error/Retry UI

পুরো Admin ড্যাশবোর্ডে `SkeletonList` + `fetch(` থাকা অবশিষ্ট সব **২৯টি** প্যানেলে স্পষ্ট `loadError`/`detailError`/`actionError`, `Retry` এবং optimistic revert-on-failure যোগ হয়েছে (`AdminCreatorsPanel` ডিটেইলে `Back to Creators`, `AdminDesignCatalogPanel`-এ `alert()` অপসারণ)। `SCREEN 360/768/1440 overflow 0`। মোট ৫৮টি PNG অপরিবর্তিত।

## ব্যাচ ৮০ • ৬টি উচ্চ-ট্রাফিক Admin প্যানেল Error/Retry UI

`AdminPayoutsPanel`, `AdminCreatorPayoutsPanel`, `AdminRefundsPanel`, `AdminFestivalsPanel`, `AdminSubmissionsPanel` ও `AdminDonationsPanel`-এ stuck `<SkeletonList />`, নীরব খালি তালিকা (`[]`), নীরব `bulk`/`patch`/`generate` ব্যর্থতা এবং `window.alert` দূর করে স্পষ্ট `loadError`/`detailError`/`actionError` + Retry ও `Back to Festivals` যুক্ত হয়েছে। `SCREEN 360/768/1440 overflow 0`। মোট ৫৮টি PNG অপরিবর্তিত।

## ব্যাচ ৭৯ • Admin Wallet, Users ও Tickets Error/Retry UI

`AdminWalletPanel`, `AdminUsersPanel` ও `AdminTicketsPanel`-এ নীরব খালি তালিকা (`[]`) দেখানোর বদলে স্পষ্ট error + Retry এবং `PATCH` ব্যর্থ হলে inline error যুক্ত হয়েছে। `SCREEN 360/768/1440 overflow 0`। মোট ৫৮টি PNG অপরিবর্তিত।

## ব্যাচ ৭৮ • Video Storage ও Marketing Catalog Error/Retry UI

`AdminVideoStoragePanel` (QuotaCard + overview/list error+Retry, save error) এবং `AdminMarketingCatalogPanel` (লোড ব্যর্থ হলে খালি তালিকা না দেখিয়ে Retry + inline currency/delete error) উন্নত করা হয়েছে। `SCREEN 360/768/1440 overflow 0`। মোট ৫৮টি PNG অপরিবর্তিত।

## ব্যাচ ৭৭ • Admin Error/Retry উন্নতি

`AdminInviteCreditsPanel` ও `AdminPlanComparisonPanel`-এ GET ব্যর্থ হলে stuck `<SkeletonList />` সরিয়ে স্পষ্ট error + Retry বোতাম যুক্ত হয়েছে। `SCREEN 360/768/1440 overflow 0`। মোট ৫৮টি PNG অপরিবর্তিত।

## ব্যাচ ৭৬ • Super Admin Pricing & Policies UI

নতুন প্রমাণ ছবি [admin-pricing-policies-1440.png](boz-evidence/admin-pricing-policies-1440.png) (মোট **৫৮টি** PNG)। `/admin?section=pricing`-এ `Pricing & Policies`, `Festival Creation Limits (Per Year)`, `Membership Pricing` (`BUILT-IN DEFAULT` / `Custom override` ব্যাজ + `Reset`), `Screening Plan Pricing`, এবং `Super Admin Commercial & Retention Policies` যুক্ত হয়েছে। `PASS 108`-এ `360`, `768`, `1440` তিনটি প্রস্থেই overflow `0` যাচাইকৃত। `AdminPricingPanel`, `AdminProtectionFeePanel`, `AdminFeeSettingsPanel` ও `AdminPaymentProcessingPanel`-এ GET ব্যর্থ হলে stuck skeleton সরিয়ে Retry যুক্ত হয়েছে।

## ব্যাচ ৭৫ • রিয়েল DB Pro প্ল্যান দিয়ে UI যাচাই

`scripts/boz-integration.mjs` থেকে `mockProMembership` সরানোর পরেও Chrome `PASS 99`-এ `manage-voting` রিয়েল DB `user.organizerMembership: "pro"` পড়ে `"Read-only access"` ও disabled `Save Voting Window` দেখিয়েছে। `SCREEN 360/768/1440 overflow 0`। মোট ৫৭টি PNG অপরিবর্তিত।

## ব্যাচ ৭৪ • Role Management ও Tickets Settings UI

`PASS 99`-এ টিম সদস্যের জন্য `role-management` → `"Roles & Permissions"` ট্যাবে `"Role editing: owner only"` দৃশ্যমান ও `+ Create Role` লুকানো যাচাই হয়েছে। `OrgMyTicketsPanel` এখন `!canEditEmailSettings` অবস্থায় ৪-কলাম কার্ড গ্রিড দেখায়। মোট ৫৭টি PNG অপরিবর্তিত।

## ব্যাচ ৭৩ • Owner-Only সেকশন বিচ্ছিন্নতা

`PASS 99`-এ `settings/finance/ticketing/team: manage` সদস্যের জন্য সরাসরি URL-এ `wishlist`, `edit-profile`, `accounts-setup`, `ticket-setup` ও `judges-staff-email` ৫টিই সঠিকভাবে `"You don't have access to this page in this workspace."` দেখায়। মোট ৫৭টি PNG অপরিবর্তিত।

## ব্যাচ ৭২ • Creative Tools Read-Only UX

Chrome-এ (`PASS 99`) `creative: view` সদস্যের জন্য `laurel-creator`, `certificate-creator` ও `ad-creator` তিন প্যানেলেই `"Read-only access"` ব্যানার ও disabled `Save Template` যাচাই হয়েছে। মোট ৫৭টি PNG অপরিবর্তিত।

## ব্যাচ ৭১ • অ্যাক্সেসিবিলিটি

`creator-dashboard/components/DashboardPanel.tsx:1621`-এর decorative thumbnail-এ `alt=""` যোগ করা হয়েছে (`jsx-a11y/alt-text` warning ০, মোট ESLint warning ২০২ → ২০১)। মোট ৫৭টি PNG অপরিবর্তিত।

## ব্যাচ ৭০ • টিম ভিউয়ার পর্দা সম্পূর্ণ পরিষ্কার

মোট ৫৭টি PNG (রিফ্রেশড `history-{viewer,owner}-1440.png`)। `history-viewer-1440.png`-এ এখন `My Wishlist`, `View Plans` ও পুরো `QUICK ACTIONS` কার্ড লুকানো; ফলে `Fixture Edition 2025` কার্ডটি (`Submissions 9`, `Selected 3`, `Ticket Orders 4`, `Tickets Sold 8`, `Judges 2`, `Backup download: owner only`) unscrolled ১৪৪০×৯৬০ ভিউতে fold-এর উপরেই স্পষ্ট দেখা যায় এবং উপশিরোনাম এখন `"Full backup downloads are available to the workspace owner only."`। `history-owner-1440.png`-এ মালিকের সব নিয়ন্ত্রণ (`My Wishlist`, `View Plans`, `Edit Festival`, ১০টি Quick Actions, `Tickets & Finance`, `Reports`, `Backup 2.0 KB`, `Download Backup`) অক্ষত।

## ব্যাচ ৬৯ • টিম ভিউয়ার UI পলিশ

মোট ৫৭টি PNG (রিফ্রেশড `history-{viewer,owner}-1440.png`)। `history-viewer-1440.png`-এ এখন সাইডবারের `View Plans` কার্ড লুকানো, শীর্ষ বোতাম `Festival Settings`, ট্যাব `Tickets` (`Tickets & Finance` নয়, `Reports` লুকানো), আর `QUICK ACTIONS` ১০টি থেকে ৩টিতে (`Publish`, `+ Add Category`, `Add Venue`) নেমে এসেছে। `history-owner-1440.png`-এ সব মালিকানা নিয়ন্ত্রণ, `Edit Festival`, ১০টি quick actions, `Tickets & Finance`, `Reports`, `Backup 2.0 KB` ও `Download Backup` দৃশ্যমান। `.hub-content`-এ `pb-28` যোগ হয়েছে; তবে unscrolled অবস্থায় ভাসমান `Festival Chat` পিল প্রথম কার্ডের নিচের ডান কোণায় থাকে এবং ব্যাচ ৭০-এ read-only ভিউয়ারের জন্য ওই ৩টি `QUICK ACTIONS` ও `Festival History` উপশিরোনামের `"download the full backup..."` কপি ঠিক করা বাকি।

## ব্যাচ ৬৮ • Festival History ও টিমের দৃশ্যমানতা

মোট ৫৭টি PNG। `history-viewer-1440.png`-এ `festivals: view` (finance ছাড়া) সদস্যের জন্য `Reports` ট্যাব, রাজস্বের টাইল ও `Download Backup` লুকানো এবং `Backup download: owner only` দৃশ্যমান। `history-owner-1440.png`-এ মালিকের জন্য `Reports` ট্যাব, `Backup 2.0 KB`, `Download Backup` ও রাজস্ব টাইল দৃশ্যমান। স্ক্রিনশটে লক্ষণীয়: নিচে ভাসমান `Festival Chat` পিল unscrolled ১৪৪০×৯৬০ ভিউতে প্রথম কার্ডের ডান কোণা আংশিক ঢাকে এবং viewer-এর সাইডবারে `View Plans` কার্ড এখনও থাকে।

| পর্দা | টিম সদস্য (`festivals: view`) | মালিক |
|---|---|---|
| Festival History (`1440×960`) | [viewer](boz-evidence/history-viewer-1440.png) | [owner](boz-evidence/history-owner-1440.png) |

## ব্যাচ ৬৬–৬৭ • স্ক্রিনিং ও ফলাফল

শুধু দেখার অনুমতিতে প্লেলিস্ট তৈরি, ভিডিও মুছে ফেলা, পুনর্বিন্যাস ও আপলোড বন্ধ। ফল প্রকাশের প্যানেলে তালিকা লোড ব্যর্থ হলে আবার চেষ্টা করা যায়। সেভ বা অবস্থা পরিবর্তনের উত্তর না পাওয়া পর্যন্ত পুরোনো অবস্থা রাখা হয়। মূল signup ও লোগো অপরিবর্তিত।

## ব্যাচ ৬৫ • টিমের ড্যাশবোর্ড

Organizer sidebar ও সরাসরি panel URL একই canOpenOrganizerSection ফাংশন ব্যবহার করে। ব্যক্তিগত বিলিং ও শুধু দেখার অনুমতি থাকলে নতুন লেনদেনের প্যানেল লুকানো থাকে। দুই ড্যাশবোর্ডে অনুমতি লোডের সময় এবং workspace অনুপলব্ধ হলে বার্তা দেখায়। উইন্ডোতে ফিরলে অনুমতি আবার দেখা হয়। নতুন লোগো বা signup স্টাইল যোগ হয়নি।

## ব্যাচ ৬০–৬৪

৫টি Word নথি ও ৪টি বোর্ডের পরিচয় [নোটে](boxofficezone-inputs.md)। ৬৭টি স্থানীয় JSON সারাংশ পাওয়া গেছে। লাইভ বোর্ডের নতুন সম্পাদনা যাচাই হয়নি। ২৪টি Chrome ধাপ এবং ৫৫টি স্ক্রিনশট। মূল লোগো ও signup নকশা অপরিবর্তিত।

[সব ৬৭টি পৃষ্ঠার লেখার সারাংশ, ছবির গণনা ও কোডের অবস্থা](boxofficezone-status.md#নকশা-ও-কার্যকারিতা)। ৫৫৪টি ছবির বোর্ডের পাঠ ও কার্যকর UI পরীক্ষা আলাদা। C04 ও C05-এর লেআউট অনুমান করা হয়নি। F03 মাস্টারে খালি বলা হলেও বর্তমান বোর্ডে নোট আছে। [সংযোজনীর ৫৪৮টি এন্ট্রি](boxofficezone-status.md#সংযোজনী) আলাদাভাবে অনুসরণ করতে হবে।

## তিন প্রস্থের ব্রাউজার প্রমাণ

লগইন করা Dashboard-কে ভিত্তি রাখা হয়েছে। একই logo ও signup নকশা বহাল। [তিন প্রস্থের আগের ছবি ও তুলনা](boxofficezone-status.md#নকশার-প্রমাণ)। আগের download panel একই dashboard-এর ভেতর render করা হয়েছে। কৃত্রিম ডেটা দিয়ে Chrome-এ reduced motion সক্রিয় রেখে পরীক্ষা।

| পর্দা | পরীক্ষা | ৩৬০ | ৭৬৮ | ১৪৪০ |
|---|---|---|---|---|
| ডাউনলোড | অনুমতি দেওয়া ও প্রত্যাহার, কিবোর্ড | [360](boz-evidence/requests-360.png) | [768](boz-evidence/requests-768.png) | [1440](boz-evidence/requests-1440.png) |
| ইনবক্স | ব্যর্থ অনুরোধ, পুনরায় চেষ্টা ও লেখা | [360](boz-evidence/inbox-360.png) | [768](boz-evidence/inbox-768.png) | [1440](boz-evidence/inbox-1440.png) |
| ডিজাইন অনুরোধ | ডায়ালগ, ইনপুট, আপলোড, বাদ দেওয়া ও Escape | [360](boz-evidence/design-360.png) | [768](boz-evidence/design-768.png) | [1440](boz-evidence/design-1440.png) |
| রিভিউ | শুধু নির্বাচিত রিভিউ ও খালি অবস্থা | [360](boz-evidence/stories-360.png) | [768](boz-evidence/stories-768.png) | [1440](boz-evidence/stories-1440.png) |
| প্ল্যান | checkbox, অধিকার পরিবর্তন ও direct API | [360](boz-evidence/plans-360.png) | [768](boz-evidence/plans-768.png) | [1440](boz-evidence/plans-1440.png) |
| F12 • বিনামূল্যে বুকিং | সার্ভারের সময়সীমা ও রসিদ | [360](boz-evidence/checkout-360.png) | [768](boz-evidence/checkout-768.png) | [1440](boz-evidence/checkout-1440.png) |
| O18 • দর্শকের ভোট | আগেই ভোট দিলে বোতাম নিষ্ক্রিয় | [360](boz-evidence/vote-360.png) | [768](boz-evidence/vote-768.png) | [1440](boz-evidence/vote-1440.png) |
| A05 • হোমপেজ | সুপার অ্যাডমিন সেভ ও API-তে নতুন সীমা | [360](boz-evidence/capacity-360.png) | [768](boz-evidence/capacity-768.png) | [1440](boz-evidence/capacity-1440.png) |
| O13 • Box Office | ফিল্টার, রিপোর্ট, archive ও restore | [360](boz-evidence/counter-360.png) | [768](boz-evidence/counter-768.png) | [1440](boz-evidence/counter-1440.png) |
| BOZ-43 • টিকিট | পরিবর্তনের পর চালু হার | [360](boz-evidence/ticket-fees-360.png) | [768](boz-evidence/ticket-fees-768.png) | [1440](boz-evidence/ticket-fees-1440.png) |
| BOZ-43 • সাবমিশন | পরিবর্তনের পর চালু হার | [360](boz-evidence/submission-fees-360.png) | [768](boz-evidence/submission-fees-768.png) | [1440](boz-evidence/submission-fees-1440.png) |

ব্যাচ ৪৫-এ আরও ৬টি ছবিসহ মোট ৩৬টি। দুটি কমিশনের পৃথক কন্ট্রোল, প্রত্যেক প্রস্থে মান ও ভেতরের scroll মাপা হয়েছে। এখানে ব্যবহৃত সব হার কৃত্রিম পরীক্ষার।

ব্যাচ ৪১-এ ২৭টি ছবি। ৩৬০-এ পূর্বে সময়ের সতর্কতা কেটে যেত এবং ফ্রি টিকিটে পেমেন্ট বেছে নিতে বলা হতো। নতুন ছবিতে সম্পূর্ণ সতর্কতা, অর্ডার সারাংশ ও বুকিং বোতাম একই পর্দায়। ভোটে কভার অনুপস্থিত হলে খালি ব্যানার সরে, ছবি না থাকলে নামের প্রথম অক্ষর। হোমপেজের সীমা লিখে সেভ করার প্রতিক্রিয়া দেখা যায়। একই প্রস্থে document overflow পরীক্ষা পাস। ব্যাচ ৪৪-এ বক্স অফিসের তিনটি নতুন ছবি। ৩৬০-এ table নিজস্ব অনুভূমিক scroll ব্যবহার করে। Confirmed ও all time, একজনের নাম খোঁজা, শুধু তার CSV, archive ও restore করার পর আবার তিনটি এন্ট্রি দেখা গেছে।

## অসম্পূর্ণ যাচাই

ইনবক্স, ডাউনলোড, ডিজাইন, প্ল্যান, অফার ও কুকি dialog-এর নির্বাচিত অবস্থার বাইরে প্রতিটি টেবিল, modal, form, loading, empty, error, focus, দীর্ঘ অনুবাদ ও দুই theme-এ contrast পরীক্ষা বাকি। স্ক্রিনশটের প্রস্থ মানেই সব রঙের contrast মাপা হয়েছে এমন নয়। BOZ-40 PARTIAL। signup-এর দুই প্রবেশপথ পরীক্ষা হয়েছে। বাহ্যিক লগইন ও মোবাইলের বাস্তব কীবোর্ড আলাদাভাবে যাচাই প্রয়োজন।

## ৪৬ • C06, BOZ-34 ও BOZ-35

Project Demo ও Main Project Upload-এ লিংক ভুল হলে সরাসরি বার্তা, কীবোর্ডে ডেমো, আয়োজকের native dialog, একই player ও মূল লিংক। [গাইড](../src/app/help/project-media/page.tsx) Master-এর Troubleshooting অংশ অনুসারে। প্লেয়ার URL নির্মাণের রেফারেন্স [Wistia](https://docs.wistia.com/docs/construct-a-wistia-embed-code), [YouTube](https://developers.google.com/youtube/player_parameters) ও [SoundCloud](https://developers.soundcloud.com/docs/api/html5-widget)। বাইরের সেবায় প্রকৃত playback পরীক্ষা হয়নি।

ব্যাচ ৪৬-এর সাহায্য পেজ [৩৬০](boz-evidence/media-guide-360.png) · [৭৬৮](boz-evidence/media-guide-768.png) · [১৪৪০](boz-evidence/media-guide-1440.png)। তিনটি মাপে horizontal overflow নেই।

## ব্যাচ ৪৯–৫০ • C15, মুদ্রা ও পাসওয়ার্ড

Standard, Pro ও Premium একই তুলনায়। মাসিক ও বার্ষিক বিলিং keyboard switch এবং দুই ভূমিকাতেই একই currency selector। পরীক্ষায় প্রারম্ভিক INR ও EUR, পরিবর্তনের পর INR, ১৬টি পছন্দ, অনুপস্থিত হারে USD। বার্ষিক অঙ্ক ও সাশ্রয় নির্ধারিত plan price থেকে হিসাব হয়েছে। ৩৬০-এ এখন দুইটির ড্রপডাউন দেখা যায়। organizer-এর Buy Credits বোতাম আলাদা সারিতে ও পুরো প্রস্থে আছে। প্রমাণে মোট ৪৫টি PNG।

| ভূমিকা | মোবাইল | ট্যাবলেট | ডেস্কটপ |
|---|---|---|---|
| Creator | [৩৬০](boz-evidence/plans-creator-360.png) | [৭৬৮](boz-evidence/plans-creator-768.png) | [১৪৪০](boz-evidence/plans-creator-1440.png) |
| Organizer | [৩৬০](boz-evidence/plans-organizer-360.png) | [৭৬৮](boz-evidence/plans-organizer-768.png) | [১৪৪০](boz-evidence/plans-organizer-1440.png) |

প্রজেক্টের পাসওয়ার্ড ফেরত না দেখিয়ে edit form-এ ফাঁকা রাখার অর্থ জানানো হয়েছে। ভুল হলে অনিচ্ছাকৃতভাবে সুরক্ষা উঠে যায় না। ব্রাউজারে পুরোনো খসড়া খোলার পর password key মুছে যাওয়াও পরীক্ষা করা হয়েছে। মূল লোগো ও signup layout অক্ষুণ্ণ।

## ব্যাচ ৫১–৫২

[টিকিট ইমেইল প্রিভিউ](boz-evidence/email-preview.png) সহ ৪৬টি ছবি। উৎসবের নাম ও বিষয় ঠিক আছে। নিচে চ্যাট উইজেটের কিছু অংশ দেখা যায়। একই নামের প্রাপক বদল, ব্যর্থ অনুরোধ ও পুনরায় লোড Chrome-এ পাস। কোনো মেইল পাঠানো হয়নি।

## BOZ-23 ও C09 • ব্যাচ ৫৬–৫৭

একই উৎসবের টিকিট বিক্রির সময় ও আর্কাইভের পর তালিকায় বোতাম বদল এবং আলাদা Submit। কার্টে কৃত্রিম উৎসব ও সাইটের স্থানীয় ছবি। তিন প্রস্থেই বোতামে ক্লিকের জায়গা ও ভেতরের প্রস্থ মাপা হয়েছে।

| অংশ | ৩৬০ | ৭৬৮ | ১৪৪০ |
|---|---|---|---|
| Buy Tickets | [দেখুন](boz-evidence/actions-buy-360.png) | [দেখুন](boz-evidence/actions-buy-768.png) | [দেখুন](boz-evidence/actions-buy-1440.png) |
| View Festival | [দেখুন](boz-evidence/actions-view-360.png) | [দেখুন](boz-evidence/actions-view-768.png) | [দেখুন](boz-evidence/actions-view-1440.png) |
| কার্ট | [দেখুন](boz-evidence/cart-card-360.png) | [দেখুন](boz-evidence/cart-card-768.png) | [দেখুন](boz-evidence/cart-card-1440.png) |

## ব্যাচ ১২৭ • Manage Profile ও তিনটি Email Setup Studio

`/organizer-dashboard`-এর `edit-profile` (`OrgEditProfilePanel.tsx`), `festival-email` (`OrgFestivalEmailPanel.tsx`), `ticket-setup` (`OrgTicketSetupPanel.tsx`) ও `judges-staff-email` (`OrgJudgesStaffEmailPanel.tsx`) এবং শেয়ার্ড `EmailPreviewParts.tsx` ও `shared/RichEmailEditor.tsx` নতুন গ্লাস স্টুডিও ডিজাইনে আপগ্রেড করা হয়েছে।

- `Manage Profile`: লাইভ ডিজিটাল অর্গানাইজার পাস প্রিভিউ, ক্লিকযোগ্য মিসিং ফিল্ড চিপস, অবতার `Remove` ও লাইভ বায়ো কাউন্টার।
- তিনটি ইমেইল সেটআপ: শেয়ার্ড গ্লাস রিচ এডিটর, `+ [Token]` চিপস, `Desktop`/`Mobile` ফোন ফ্রেম ও `Light`/`Dark` ইনবক্স প্রিভিউ টগল, সার্চেবল টপিক কার্ড ও `Quick-Start Template` কার্ড।
- `1440px` Dark/Light এবং `360px` Dark Chrome যাচাইয়ে সব প্যানেলে `overflow: -10`, `errors: []`। `1 Contacts` → `1 Contact` ও `360px`-এ `SUBMISSION TOPI...` ট্রাঙ্কেশন ফিক্স করা হয়েছে।

## ব্যাচ ১২৮ • Account Settings ও অফিসিয়াল ইমেইল সিস্টেম

- শেয়ার্ড `AccountSettingsPanel.tsx` (`Organizer` ও `Creator` দুই ড্যাশবোর্ডে): সিকিউরিটি হিরো হেডার (`X/3`), ৩-মেট্রিক পোস্টার স্ট্রিপ, পাসওয়ার্ড স্ট্রেংথ মিটার, `Copy All` ব্যাকআপ কোড বাটন ও ক্লাসিক `Delete Account` জোন। (`1440px` Dark/Light ও `360px` Dark যাচাইকৃত।)
- অফিসিয়াল ইমেইল (`email-templates.ts`, `email-footer.ts`, `certificate-issuance.ts`): অভিন্ন `600px` `#f3f4f8` ক্যানভাস ও রাউন্ডেড কার্ড, ৪px ব্র্যান্ড অ্যাকসেন্ট রিবন, `Georgia` শিরোনাম, মনস্পেস OTP ভল্ট বক্স, নতুন `certificateIssuedEmail(...)` এবং ব্রডকাস্ট প্যালিশ (`overflow: 0` সব ৬টি প্রিভিউতে)।
