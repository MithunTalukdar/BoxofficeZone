# Manage Festivals · চূড়ান্ত প্রতিবেদন (ব্যাচ ১২৩)

**আগের সব শর্ত পূরণ হয়েছে কি? `NO`** (BOZ ট্র্যাকার: `VERIFIED 6`, `PARTIAL 33`, `BLOCKED 14`, `NOT STARTED 0`; রিলিজ **`BLOCKED`**)।

## মূল কারণ

- **সব ১০টি Event Type কাজ করে** (`disabled: 0`)।
- **`Online Event` নিষ্ক্রিয় দেখানোর প্রকৃত কারণ**: `BOZ Preview Showcase 2026` প্রকাশিত (`editionPublished: true`) থাকায় বুকিং, সাবমিশন ও ভেরিফিকেশন সুরক্ষায় ফরম্যাট পরিবর্তন ইচ্ছাকৃতভাবে লক করা আছে। আগে কার্ডের ভেতরে স্পষ্ট **`LOCKED`** ব্যাজ ছিল না এবং স্টেপ বদলালেই ভুয়া **`Unsaved changes`** দেখাত।

## সম্পন্ন উন্নয়ন

- [useFestivalDraft.ts](../src/app/organizer-dashboard/components/useFestivalDraft.ts): `fieldsSnapshot` থেকে `step` আলাদা করায় স্টেপ ঘোরালে আর ভুয়া dirty-state / অটোসেভ হয় না।
- [FestivalStreamFields.tsx](../src/app/organizer-dashboard/components/FestivalStreamFields.tsx): লাইভ URL যাচাই ও এম্বেড কম্প্যাটিবিলিটি পিল, উদাহরণ প্লেসহোল্ডার ও `/help/project-media` YouTube/Vimeo গাইড লিংক।
- [OrgManageFestivalsPanel.tsx](../src/app/organizer-dashboard/components/OrgManageFestivalsPanel.tsx) ও [festival-wizard.css](../src/app/organizer-dashboard/components/festival-wizard.css): Event Type কাউন্ট ব্যাজ (`1 selected`), `switchMode` Step 2-এ রাখা, প্রকাশিত ইভেন্টের কার্ডে **`LOCKED`** ব্যাজ, একীভূত ৬-অপশন **`mf-provider-grid`** (`Bunny Stream`, `YouTube`, `Vimeo`, `Zoom`, `Google Meet`, `External link`), Step 8 সত্যনিষ্ঠ চেকমার্ক (`isPublished && issues.length === 0`), অ্যাম্বার স্টেপ ব্যাজ (`3`, `4`, `7`), পরিচ্ছন্ন Step 3/4 সামারি, ও `.mf-step-text` / `.mf-step-opt` (`224px` কলাম, জিরো ক্লিপিং)।
- [.env.example](../.env.example): শুধু ফাঁকা প্লেসহোল্ডার (কোনো সিক্রেট নেই)।
- **ডাটাবেস পরিবর্তন**: নেই (বিদ্যমান স্কিমা পুনর্ব্যবহৃত)।

## পরীক্ষা ও স্ক্রিনশট প্রমাণ

- Scoped ESLint (`OrgManageFestivalsPanel.tsx`, `useFestivalDraft.ts`, `FestivalStreamFields.tsx`): **`0 errors`** (`15` পুরোনো warning)।
- `test-festival-setup.ts` (`FESTIVAL_SETUP_MATRIX_OK`) ও unit `boz-access` + `catalog-filters` **`42/42`** (ব্যাচ ১২৩ প্রাথমিক রান)।
- লাইভ Chrome (`verify-mf-after.cjs`, চূড়ান্ত `.mf-steps` CSS ফিক্সের পর): `1440` Dark (`Step 1/2/3/8`), `1440` Light, `1920`, `768`, `360` — সবকটিতে **`overflow: -10`, `errors: []`, ৮/৮ স্টেপার `btnOverflow: false, textOverflow: false`**।
- পূর্ণ `tsc`/build/IT সর্বশেষ **ব্যাচ ১১৮**-তে পাস (`63/63`, `368/368`, `120/120`, `0/192`); ব্যাচ ১২৩-এ পুনরায় চালানো হয়নি।

আরও দেখুন: [যাচাই নথি](manage-festival-audit.md) · [বাহ্যিক কনফিগারেশন গাইড](manage-festival-external-setup.md)।

