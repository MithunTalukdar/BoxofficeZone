# BoxOfficeZone • সরবরাহ করা নোট ও পরীক্ষার সেটিং

## ২৫ ডিসেম্বর ২০২৬-এর ইনপুট

মাস্টারের সঙ্গে মিলিয়ে দেখা ফাইলগুলো `D:\box office\` ফোল্ডারে ছিল। এগুলোর ভেতরের প্রস্তাব, নমুনা ও চুক্তির ভাষাকে পণ্যের রেফারেন্স হিসেবে ধরা হয়েছে। কোনো প্রস্তাব থেকে মূল্য, চুক্তি, বাইরের অ্যাকাউন্ট বা প্রকাশের অনুমোদন ধরে নেওয়া হয়নি।

| ফাইল | ব্যবহারের ক্ষেত্র ও খোলা সিদ্ধান্ত |
|---|---|
| Creator & Festival Dashboard left Side Menus.docx | দুই ভূমিকায় নেভিগেশন ও দলীয় পারমিশন মিলিয়ে দেখতে হবে। মেনু লুকানোর পাশাপাশি API-তে একই শর্ত প্রযোজ্য। |
| Festival Subscription and super admin dashboard.docx | Creator Premium-এর মাসিক/বার্ষিক $5/$29 ও $8/$79 উভয় প্রস্তাব আছে। উৎসবের প্ল্যান, যোগ্যতার সীমা, কমিশন এবং কার্যকর হওয়ার তারিখ একবারে অনুমোদন প্রয়োজন। |
| Important For BoxOfficeZone.docx | সাইটের ছবি, প্রজেক্টের ফাইল ও ভিডিওর স্টোরেজ আলাদা রাখা। OTP, মালিকানা ও পুনরুদ্ধারের পরীক্ষার সঙ্গে মিলিয়ে দেখুন। |
| Project Submission Aggrement.docx | তারিখের স্থান খালি। রেন্টাল, বাণিজ্যিক ব্যবহার, ফেরত ও সুরক্ষার ভাষা চূড়ান্ত হওয়ার আগে প্রকাশ করা হয়নি। |
| Troubleshooting Vimeo and YouTube Embeds.docx | এমবেড অনুমতি, প্রাইভেসি ও ফাইল শেয়ারিং সহায়তা। সাপোর্ট ইমেইলের স্থানধারক প্রকাশ করা হয়নি। |

চারটি tldraw আইডি মাস্টারের সঙ্গে মেলে। শেষ লিংকে দুটি ঠিকানা জোড়া ছিল। `var/boz-boards`-এ ৬৭টি স্থানীয় JSON সারাংশ রয়েছে। ওয়েব রিডার দিয়ে লাইভ ক্যানভাস খোলা যায়নি। পরিবর্তিত অংশ থাকলে শুধু সেগুলোর পেজ আইডি ও আপডেটেড এক্সপোর্ট দিন।

- [Creator](https://www.tldraw.com/f/UO3kJkAXkS87GWUHRCH_c)
- [Organizer](https://www.tldraw.com/f/0xHRj_hunlxO0SEsDGs1_)
- [Admin](https://www.tldraw.com/f/utE3Mcc9m1tUl9Y6AS7Yu)
- [Frontend](https://www.tldraw.com/f/Q9wHWwRatb330kePrKkJA)

## পরীক্ষামূলক সংযোগ

লোকাল ডেভেলপমেন্টে বিদ্যমান `.env.development.local` ফাইলের অন্য সেটিং অপরিবর্তিত রাখুন। সেটিংয়ের মান শুধু নিজের কম্পিউটারে বসান। চ্যাট বা Git-এ Gmail পাসওয়ার্ড, অ্যাক্সেস কী, URI বা ফাইল দেবেন না। এই সেটিংগুলোর কোনোটিতে `NEXT_PUBLIC_` ব্যবহার করবেন না। পরিবর্তনের পরে ডেভ সার্ভার পুনরায় চালান।

| সেবা | কী প্রয়োজন |
|---|---|
| [Google via Better Auth](https://better-auth.com/docs/authentication/google) | Google Cloud-এ Web application OAuth client ও পরীক্ষামূলক ব্যবহারকারী। `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`। `BETTER_AUTH_URL` এবং browser origin এক রাখুন। লোকাল পরীক্ষায় `http://localhost:3000` এবং redirect URI `http://localhost:3000/api/auth/callback/google`। LAN-এর HTTP IP দিয়ে এই পরীক্ষা করবেন না। স্টেজিংয়ে নির্দিষ্ট HTTPS origin দিয়ে আলাদা callback নিবন্ধন করুন। |
| [PayPal Sandbox](https://developer.paypal.com/dashboard/) | **সতর্কতা**: `src/lib/paypal.ts`-এ `PAYPAL_ENV` না থাকলে ডিফল্ট `live` হয়ে যায় — তাই লোকাল পরীক্ষায় অবশ্যই `PAYPAL_ENV=sandbox` দিন। Sandbox app থেকে `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET`, `NEXT_PUBLIC_PAYPAL_CLIENT_ID`। Webhook URL: `/api/v1/webhooks/paypal` (event: `Payment capture refunded`) এবং `PAYPAL_WEBHOOK_ID`। |
| [Razorpay Test Mode](https://dashboard.razorpay.com/) | অবশ্যই Test Mode কী (`rzp_test_...`) ব্যবহার করুন। `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`। Webhook URL: `/api/v1/webhooks/razorpay` (events: `refund.processed`, `refund.failed`) এবং `RAZORPAY_WEBHOOK_SECRET`। |
| [Resend Email](https://resend.com/api-keys) | যাচাই করা sender domain/address। `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, এবং লিংকের জন্য `NEXT_PUBLIC_APP_URL` (`http://localhost:3000` লোকালি, HTTPS স্টেজিংয়ে)। |
| [Bunny Storage](https://bunny.net/docs/storage/http) | আলাদা ব্যক্তিগত test storage zone। `BUNNY_STORAGE_ZONE` নাম, `BUNNY_STORAGE_HOST` প্রাইমারি অঞ্চলের হোস্ট যেমন `sg.storage.bunnycdn.com`, `BUNNY_STORAGE_ACCESS_KEY` ওই জোনের read/write password। হোস্টে প্রোটোকল বা path দেবেন না। জোনটি কোনো public pull zone-এ যুক্ত করবেন না। |
| [Bunny Stream](https://bunny.net/docs/stream) | আলাদা টেস্ট লাইব্রেরি ও embed token authentication। `BUNNY_STREAM_LIBRARY_ID`, `BUNNY_STREAM_API_KEY`, `BUNNY_STREAM_TOKEN_AUTH_KEY`, `BUNNY_STREAM_CDN_HOSTNAME`। Storage ও Stream-এর চাবি আলাদা। |
| Staging Cron ও SMS | ১৪টি `/api/cron/*` রুট `CRON_SECRET` দিয়ে সুরক্ষিত। `NEXT_PUBLIC_GA_MEASUREMENT_ID` ঐচ্ছিক। SMS প্রোভাইডারের (Twilio / MSG91 / AWS SNS) জন্য এখনো কোনো env কী বা adapter কোডে যোগ করা হয়নি — প্রোভাইডার চূড়ান্ত হলে আলাদাভাবে যোগ হবে। |
| MongoDB | [ব্যাকআপ ও ঐচ্ছিক স্টেজিং আমদানির নির্দেশিকা](boxofficezone-recovery.md)। শুধু সংযোগ দিলেই কোনো ডেটা বাইরে যায় না। |

কীগুলো বসানোর পর **মান প্রিন্ট না করে** কেবল কোন ব্যাচ রেডি আছে তা দেখতে চালান: `node scripts/boz-env-check.mjs`।

নতুন প্রজেক্ট ছবির জন্য তিনটি Storage সেটিংই ফাঁকা থাকলে ব্যক্তিগত `var/private-projects` লাগে। সার্ভারে এটি স্থায়ী রাখতে হবে। কোনো একটি সেটিং অসম্পূর্ণ থাকলে লেখা বন্ধ থাকে। সংরক্ষিত `local-` ফাইল নিজে থেকে ক্লাউডে উঠবে না। `storage-` ফাইল পড়তে একই জোন লাগবে। ভিডিও আগের Stream পথে যায়। অডিও, স্ক্রিপ্ট ও অন্যান্য ফাইলের সরাসরি আপলোড এবং সুরক্ষিত CDN বাকি। পুরনো পাবলিক ছবি থাকলে আলাদা যাচাই ও স্থানান্তর প্রয়োজন। মূল লোগো ও signup লেআউট অপরিবর্তিত।
