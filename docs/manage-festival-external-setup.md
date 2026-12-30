# Manage Festivals — বাহ্যিক কনফিগারেশন গাইড (বাংলা)

এই নথিটি শুধুই **কোডের বাইরে** আপনার নিজেকে সেটআপ করতে হবে এমন সার্ভিসগুলোর তালিকা দেয়। **কোনো আসল সিক্রেট/পাসওয়ার্ড/API কী এখানে লেখা হয়নি।** সর্বশেষ `node scripts/boz-env-check.mjs` যাচাই অনুযায়ী `.env.development.local`-এ এখনো কেবল `Core (DATABASE_URL, BETTER_AUTH_SECRET, BETTER_AUTH_URL)` কনফিগার করা আছে।

---

## ১. Bunny Stream (Direct Video Upload & Hosted Online Screening)

- **কেন দরকার**: অর্গানাইজার সরাসরি প্ল্যাটফর্মে ফিল্ম/ভিডিও আপলোড (resumable TUS upload), অটো-ট্রান্সকোডিং এবং সাইনড প্লেব্যাক (`player.mediadelivery.net/embed`) চালু করতে।
- **আবশ্যক / ঐচ্ছিক**: ঐচ্ছিক (না থাকলেও YouTube, Vimeo, Zoom, Google Meet বা External HTTPS link দিয়ে Online Event চলবে; তবে বিল্ট-ইন ডাইরেক্ট আপলোড চালু করতে এটি বাধ্যতামূলক)।
- **বর্তমান অবস্থা**: **কনফিগার করা নেই** (`BUNNY_STREAM_*` অনুপস্থিত; Manage Festivals-এ স্পষ্ট `Setup keys missing` নোটিশ দেখায়)।
- **প্রয়োজনীয় Environment Variables**:
  - `BUNNY_STREAM_LIBRARY_ID`
  - `BUNNY_STREAM_API_KEY`
  - `BUNNY_STREAM_TOKEN_AUTH_KEY`
  - `BUNNY_STREAM_CDN_HOSTNAME`
- **অফিসিয়াল ডকুমেন্টেশন**: https://docs.bunny.net/docs/stream-overview
- **সেটআপ ধাপ**:
  1. Bunny.net অ্যাকাউন্ট খুলে **Stream → Add Video Library** তৈরি করুন।
  2. লাইব্রেরির **API** ট্যাব থেকে `Library ID`, `API Key`, `CDN Hostname` কপি করুন।
  3. **Security → Enable Embed View Token Authentication** চালু করে `Token Authentication Key` কপি করুন।
  4. **Allowed Domains / Referrers**-এ `localhost`, `boxofficezone.com` ও আপনার স্টেজিং ডোমেইন যোগ করুন।
- **Webhook/Callback**: প্রয়োজন নেই (স্ট্যাটাস চেক `/api/v1/public/video-status` দিয়ে হয়)।
- **পেমেন্ট/খরচ**: পেইড (ব্যবহার অনুযায়ী স্টোরেজ ও ব্যান্ডউইথ চার্জ; ফ্রি ট্রায়াল থাকলেও প্রোডাকশনে বিলিং কার্ড লাগে)।
- **যাচাই**: `.env.development.local`-এ মান বসিয়ে `node scripts/boz-env-check.mjs` চালান → **Batch 3 — Bunny Stream: ready `true`** দেখাবে এবং `Online Event → Bunny Stream` চালু হবে।

---

## ২. Bunny Storage (প্রাইভেট প্রজেক্ট ফাইল ও ভেরিফিকেশন ডকুমেন্ট স্টোরেজ)

- **কেন দরকার**: প্রোডাকশনে আপলোডকৃত প্রজেক্ট পোস্টার, ভেরিফিকেশন ডকুমেন্ট ও ব্যাকআপ নিরাপদ অবজেক্ট স্টোরেজে রাখতে (লোকালে `var/private-projects/` ও `/uploads` কাজ করে)।
- **আবশ্যক / ঐচ্ছিক**: লোকালে ঐচ্ছিক; প্রোডাকশনে অফ-ডিস্ক স্টোরেজের জন্য সুপারিশকৃত।
- **বর্তমান অবস্থা**: **কনফিগার করা নেই** (`BUNNY_STORAGE_*` অনুপস্থিত)।
- **প্রয়োজনীয় Environment Variables**:
  - `BUNNY_STORAGE_ZONE`
  - `BUNNY_STORAGE_HOST`
  - `BUNNY_STORAGE_ACCESS_KEY`
- **অফিসিয়াল ডকুমেন্টেশন**: https://docs.bunny.net/docs/storage-overview
- **সেটআপ ধাপ**: Bunny.net → **Storage → Add Storage Zone** তৈরি করে FTP & API Access থেকে Password (`ACCESS_KEY`), Zone Name ও Regional Endpoint Host সংগ্রহ করুন।
- **পেমেন্ট/খরচ**: পেইড (স্টোরেজ/ট্র্যাফিক অনুযায়ী)।

---

## ৩. YouTube (External Embed Preview)

- **কেন দরকার**: Public বা Unlisted YouTube ভিডিও এম্বেড প্রিভিউ ও অনলাইন স্ক্রিনিং লিংক হিসেবে।
- **আবশ্যক / ঐচ্ছিক**: ঐচ্ছিক — **কোনো API কী বা সার্ভার সেটআপ লাগে না**।
- **বর্তমান অবস্থা**: **সক্রিয়** (`youtube-nocookie.com/embed/...` প্রিভিউ ও URL যাচাই কোডে তৈরি)।
- **ম্যানুয়াল করণীয় (প্রতিটি ভিডিওর জন্য)**: YouTube Studio-তে ভিডিওটি **Public** বা **Unlisted** রাখুন এবং **Allow embedding** চালু রাখুন। Private ভিডিও iframe-এ চলবে না। গাইড: `/help/project-media`।
- **পেমেন্ট/খরচ**: ফ্রি।

---

## ৪. Vimeo (Private Hash Embed Preview)

- **কেন দরকার**: পাসওয়ার্ড/হ্যাশ সুরক্ষিত Vimeo স্ক্রিনার ও প্রিভিউ লিংক চালানোর জন্য।
- **আবশ্যক / ঐচ্ছিক**: ঐচ্ছিক — **কোনো API কী লাগে না**।
- **বর্তমান অবস্থা**: **সক্রিয়** (`player.vimeo.com/video/...` প্রিভিউ ও `?h=` প্রাইভেসি হ্যাশ সংরক্ষণ চালু)।
- **ম্যানুয়াল করণীয়**: Vimeo-তে শেয়ারিং লিংকের সম্পূর্ণ URL (প্রাইভেসি হ্যাশসহ) দিন এবং **Embed Privacy → Specific Domains**-এ `localhost` ও `boxofficezone.com` যোগ করুন। পাসওয়ার্ড আলাদা নিরাপদ মাধ্যমে শেয়ার করুন। গাইড: `/help/project-media`।
- **পেমেন্ট/খরচ**: ডোমেইন-লেভেল এম্বেড প্রাইভেসির জন্য Vimeo-র পেইড প্ল্যান লাগতে পারে।

---

## ৫. Zoom ও Google Meet (Live External Session Links)

- **কেন দরকার**: লাইভ Q&A, ওয়ার্কশপ বা প্যানেল আলোচনার সেশন লিংক যুক্ত করতে।
- **আবশ্যক / ঐচ্ছিক**: ঐচ্ছিক — **কোনো API কী লাগে না**।
- **বর্তমান অবস্থা**: **সক্রিয়** (নিরাপদ HTTPS URL যাচাই ও `Open link to test` বাটন চালু)।
- **গুরুত্বপূর্ণ সীমাবদ্ধতা**: Zoom ও Google Meet সাধারণ ব্রাউজার iframe embedding সমর্থন করে না; তাই কনফার্মড দর্শকদের নিরাপদ বাহ্যিক মিটিং লিংক পাঠানো হয়।
- **ম্যানুয়াল করণীয়**: Waiting room / passcode সুরক্ষা আপনার Zoom/Meet সেটিংসে চালু করুন এবং পাবলিক বর্ণনা বা viewer instructions-এ কোনো পাসওয়ার্ড/সিক্রেট লিখবেন না।
- **পেমেন্ট/খরচ**: ফ্রি প্ল্যানে সময়সীমা থাকে; বড়/দীর্ঘ লাইভ সেশনের জন্য Zoom/Google Workspace পেইড প্ল্যান প্রয়োজন।

---

## ৬. Resend Email (স্ক্রিনিং লিংক, ইনভাইট, ও ভেরিফিকেশন নোটিফিকেশন)

- **কেন দরকার**: স্ক্রিনিং অ্যাক্সেস ইমেইল, টিকিট কনফার্মেশন, জাজ/টিম ইনভাইট ও পাসওয়ার্ড রিসেট পাঠানোর জন্য।
- **আবশ্যক / ঐচ্ছিক**: প্রোডাকশনে **বাধ্যতামূলক** (লোকালে ঐচ্ছিক)।
- **বর্তমান অবস্থা**: **কনফিগার করা নেই** (`RESEND_API_KEY`, `RESEND_FROM_EMAIL` অনুপস্থিত)।
- **প্রয়োজনীয় Environment Variables**:
  - `RESEND_API_KEY`
  - `RESEND_FROM_EMAIL` (যেমন `no-reply@boxofficezone.com`)
  - `NEXT_PUBLIC_APP_URL`
- **অফিসিয়াল ডকুমেন্টেশন**: https://resend.com/docs
- **সেটআপ ধাপ**: ডোমেইন DNS (SPF/DKIM) যাচাই করুন → API Key তৈরি করুন → `.env.development.local` / প্রোডাকশন env-এ বসান।
- **পেমেন্ট/খরচ**: ফ্রি টিয়ারে সীমিত মাসিক ইমেইল; বেশি ভলিউমের জন্য পেইড প্ল্যান।

---

## ৭. PayPal Sandbox / Razorpay Test / Google OAuth / Cron (Streaming Plan ও Ticket/Auth প্রবাহ)

- **বর্তমান অবস্থা**: সবকটি **কনফিগার করা নেই** (`boz-env-check.mjs`)।
- **PayPal** (ঐচ্ছিক, অনলাইন পেমেন্টের জন্য): `PAYPAL_ENV=sandbox` (**জরুরি** — এটি ছাড়া ডিফল্টে live মোডে যায়!), `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET`, `NEXT_PUBLIC_PAYPAL_CLIENT_ID`, `PAYPAL_WEBHOOK_ID`।
- **Razorpay**: `RAZORPAY_KEY_ID` (`rzp_test_...`), `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`।
- **Google OAuth**: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` (Authorized redirect URI: `<APP_URL>/api/auth/callback/google`)।
- **Cron & Analytics**: `CRON_SECRET` (লম্বা র‍্যান্ডম স্ট্রিং), `NEXT_PUBLIC_GA_MEASUREMENT_ID`।

---

## ৮. আমি (কোডে) কী শেষ করেছি বনাম আপনাকে ম্যানুয়ালি যা করতে হবে

| কাজ | কে করবে | অবস্থা |
| --- | --- | --- |
| ৮-ধাপ Manage Festivals উইজার্ড, Physical/Online লক ব্যাখ্যা, `useFestivalDraft` dirty-state ফিক্স, unified স্ট্রিমিং মেথড পিকার, YouTube/Vimeo এম্বেড গাইড লিংক, লাইভ URL যাচাই ও Review সামারি ফিক্স | এজেন্ট (কোড) | **সম্পন্ন** |
| Bunny Stream/Storage API কী, Resend ডোমেইন DNS, PayPal/Razorpay স্যান্ডবক্স কী, Google OAuth URI, `CRON_SECRET` সেট করা | মালিক (ম্যানুয়াল) | **বাকি** |
| YouTube/Vimeo/Zoom/Meet-এর প্রতিটি ভিডিও/মিটিংয়ের প্রাইভেসি/ডোমেইন সেটিংস | অর্গানাইজার (ম্যানুয়াল) | প্রতিটি ইভেন্ট অনুযায়ী |
| প্রোডাকশন MongoDB Atlas পাসওয়ার্ড rotate ও অফ-ডিভাইস পোর্টেবল ব্যাকআপ | মালিক (ম্যানুয়াল) | **বাকি** |

> `.env.development.local` আপডেটের পর `node scripts/boz-env-check.mjs` চালিয়ে নিশ্চিত করুন (এই স্ক্রিপ্ট কোনো সিক্রেট মান প্রিন্ট করে না)।
