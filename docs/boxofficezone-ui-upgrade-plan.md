# BoxOfficeZone • ৯-ব্যাচ ফিউচারিস্টিক ও সিনেমাটিক UI/UX আপগ্রেড প্ল্যান

মালিকের `/goal` নির্দেশনা অনুযায়ী **শুধুমাত্র UI/UX, ভিজ্যুয়াল পলিশ, গ্লাস-ইফেক্ট, হোলোগ্রাফিক কার্ড, টায়ার ব্যাজ (`STANDARD` / `PRO` / `PREMIUM`) ও ৩৫ মিমি ডুয়াল-রিল সাইড-স্ক্রোলিং ফিল্মস্ট্রিপ মার্কি** আপগ্রেড করা হবে।

## অপরিবর্তনীয় সুরক্ষা নিয়ম (Strict Non-Regression)
- কোনো API রুট, DB স্কিমা, Auth, নিরাপত্তা হেডার, পেমেন্ট/FX লজিক, বা রাউটিং বদলানো হবে না।
- Batch 103–104 ল্যাঙ্গুয়েজ-ভিত্তিক কারেন্সি auto-sync (`USD` ডিফল্ট, Navbar-এ আলাদা `CurrencySwitcher` নেই) সম্পূর্ণ অপরিবর্তিত।
- Footer-এর সব লিংক (`Buy Projects`, `DCP`, `Help Center / FAQ`, `Contact`, `Cancel & Refund Policy` ইত্যাদি), Point 22 (`academyQualify`) এবং ১২টি ভাষার ডিকশনারির মূল লেখা অপরিবর্তিত।
- প্রতিটি অ্যানিমেশন `prefers-reduced-motion: reduce`-এ স্বয়ংক্রিয়ভাবে শান্ত/স্থির হবে।
- **Light Mode + Dark Mode** উভয়েই উচ্চ কনট্রাস্ট ও `360px / 768px / 1440px` ভিউপোর্টে `0px` হরাইজন্টাল ওভারফ্লো নিশ্চিত করতে হবে।

## ৯টি ব্যাচ (Batch U1–U9)

| ব্যাচ | শিরোনাম | লক্ষ্য ও মূল ফাইল | অবস্থা |
| --- | --- | --- | --- |
| **U1** | টায়ার ব্যাজ সিস্টেম ও সিনেমাটিক CSS টোকেন | `MembershipBadge.tsx` (`STANDARD` / `PRO` / `PREMIUM` স্পষ্ট পার্থক্যসহ), `globals.css` (৩৫ মিমি ফিল্মস্ট্রিপ, হোলোগ্রাফিক কার্ড, টিকেট পার্ফোরেশন ও `prefers-reduced-motion` নিয়ম) | ✅ সম্পন্ন |
| **U2** | ডুয়াল-রিল ৩৫ মিমি ফিল্মস্ট্রিপ সাইড-স্ক্রোলিং মার্কি | নতুন `CinemaFilmstripMarquee.tsx` (বাম ভায়োলেট-সায়ান রিল + ডান গোল্ড-সিলভার রিল, স্প্রকেট-হোল ফিল্মস্ট্রিপ, লরেল ফ্রেম ও ফেস্টিভ্যাল স্টিল — সম্পূর্ণ লাইভ ডেটা দিয়ে) + `page.tsx` + `Marquee.tsx` | ✅ সম্পন্ন |
| **U3** | হোম Hero, সার্চ ফাইন্ডার ও Organizer ব্যানার পলিশ | `Hero.tsx`, `discovery.css` (সিনেমাটিক অরা, ফ্লোটিং ফিচার্ড কার্ড, গ্লাস সার্চ বার ও গ্লোয়িং স্ট্যাটস কার্ড) | ✅ সম্পন্ন |
| **U4** | হোম Festivals Showcase ক্যারোসেল ও ক্যাচি কার্ড | `FestivalsShowcase.tsx`, `showcase.css` (ইরিডেসেন্ট এজ গ্লো, `STANDARD`/`PRO`/`PREMIUM` টায়ার পিল, টিকেট পার্ফোরেশন সিম, সাইড-স্ক্রোল এজ ফেড) | ✅ সম্পন্ন |
| **U5** | হোম Spotlight, Projects, Features, Partners, Testimonials, Logos ও CTA | `FestivalSpotlight.tsx`, `Projects.tsx`, `Features.tsx`, `Partners.tsx`, `Testimonials.tsx`, `FestivalLogos.tsx`, `CTABanner.tsx` (`PASS 120` বোতাম অক্ষত) | ✅ সম্পন্ন |
| **U6** | `/tickets` মার্কেটপ্লেস ও কালেক্টিবল হোলোগ্রাফিক টিকেট কার্ড | `src/app/tickets/components/BuyandSellCard.tsx`, `PromoCard.tsx` (Batch 103–104 `useCurrency()` অক্ষত) | ✅ সম্পন্ন |
| **U7** | `/festivals` ডিরেক্টরি কার্ড, Sponsored Grid ও Checkout Pass Rows | `src/app/festivals/components/FestivalCard.tsx` (হোলোগ্রাফিক কার্ড + টিকেট পার্ফোরেশন + `STANDARD`/`PRO`/`PREMIUM` ব্যাজ; `StepTickets.tsx` আগে থেকেই ফ্রস্টেড-গ্লাস ও হোলো-রেলসহ সমৃদ্ধ) | ✅ সম্পন্ন |
| **U8** | `/workshops`, `/projects`, `/help`, `/dcp-required`, `/contact` পলিশ | `WorkshopsDirectoryClient.tsx`, `HelpCenterClient.tsx` (`glass` + `cinema-card-holo` + `cinema-pass-perf`) | ✅ সম্পন্ন |
| **U9** | ভিজ্যুয়াল স্ক্রিনশট রিভিউ + পূর্ণ পাইপলাইন + রিপোর্ট | Chrome-এ Light/Dark ও `360/768/1440` স্ক্রিনশট দেখে ৪টি ভিজ্যুয়াল ত্রুটি ও ২টি ইন্টিগ্রেশন বাগ সংশোধন; `61/61` unit, `tsc` `exit 0`, `368/368` build (`var/boz-build105f.log`), `120/120` IT (`var/boz-105f-it.log`), ESLint `0/193` (`var/boz-lint105f.log`), `LIVE_BATCH_104_OK` (`rates.detected=INR` সত্ত্বেও `USD` ডিফল্ট) | ✅ সম্পন্ন |
| **U10** | ফুটারের ঠিক উপরে ফুল-উইডথ সরু ৩৫ মিমি ফিল্মস্ট্রিপ (প্রতিটি পেজে) | `CinemaFilmstripMarquee.tsx` হোমপেজের মাঝখান থেকে সরিয়ে `Footer.tsx`-এর ঠিক উপরে `w-full` (`gapToFooter: 0`, `reelLeft: 0`, `122px` ডেস্কটপ / `100px` মোবাইল) ও module-cached `/api/v1/festivals` সহ যুক্ত (Home-এ SSR prop); `62/62` unit, `tsc` `exit 0`, `368/368` build (`var/boz-build106.log`), `120/120` IT (`var/boz-106-it.log`), ESLint `0/193` (`var/boz-lint106.log`), Dark/Light/`360px` ও `/tickets`/`/festivals`/`/contact` স্ক্রিনশট পাস | ✅ সম্পন্ন |
| **U11** | উভয় ফিল্মস্ট্রিপ একসাথে সক্রিয় (হোমে বড় + প্রতিটা পেজের ফুটারে সরু) | `CinemaFilmstripMarquee.tsx`-এ `variant="hero" | "footer"` ও ইউনিক SVG gradient ID (`boz-reel-grad-${variant}-*`); হোমপেজে `variant="hero"` (বড় সেন্টার্ড) ও সব পেজের `Footer.tsx`-এ `variant="footer"` (সরু `w-full`, `gapToFooter: 0`)। যাচাই: `62/62` unit, `tsc` `exit 0`, `368/368` build (`var/boz-build107.log`), `120/120` IT (`var/boz-107-it.log`), ESLint `0/193` (`var/boz-lint107.log`), `HOME_COUNTS {"heroReel":1,"footerReel":1,"dupIds":0}`, `TICKETS_COUNTS {"heroReel":0,"footerReel":1}` | ✅ সম্পন্ন |
