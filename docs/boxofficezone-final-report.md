# BoxOfficeZone • কাজের বর্তমান প্রতিবেদন

## ব্যাচ ১১৮ (ব্যাচ ১০৯–১১৮ পূর্ণ CI যাচাইসহ)

পরিবর্তিত ফাইল: `src/app/festivals/components/{FestivalCard,FestivalsPageClient,FilterBar,AdvancedFilterSidebar,PromoCard}.tsx`, `src/app/discovery.css`। (ব্যাচ ১০৯–১১৭-এর `PartnersMarquee`, `GlobalCinematicCaptions`, `Cormorant Garamond`/`Cinzel` টাইপোগ্রাফি, `Hero`, `FestivalSpotlight`, `CTABanner`, `FestivalLogos`, ও `Footer` সহ একত্রে পূর্ণ CI পাস।) যাচাই: scoped ESLint `0/0`, Chrome `firstRowHeights: [454, 454, 454]`, `badActions: 0`, `badActions360: 0`, `errors: []`; unit **`63/63`** (`2.83s`), `tsc` **`exit 0`** (`23s`), **`368/368`** build (`var/boz-build118.log`), **`120/120`** IT (`var/boz-118-it.log`), পূর্ণ ESLint **`0/192`** (`var/boz-lint118.log`); `dev:ui` সচল (PID `4416`/`23208`, `/` ও `/festivals` `200`)।

## ব্যাচ ১০৮

নতুন/পরিবর্তিত ফাইল: `src/lib/pdf-invoice-theme.ts`, `src/lib/xlsx-export.ts`, `src/lib/server/{submission,ticket,membership,marketing}-invoice-pdf.ts`, `src/lib/invoice-pdf.ts`, `src/app/api/v1/submissions/[id]/invoice/route.ts`, `src/app/festivals/checkout/components/StepReceipt.tsx`, `src/app/creator-dashboard/components/{transactionsShared,ReportsPanel}.tsx`, `src/app/organizer-dashboard/components/orgTransactionsShared.tsx`, `scripts/boz-access.test.ts`। যাচাই: `63/63` unit, `tsc` `exit 0`, `368/368` build (`var/boz-build108.log`), `120/120` IT (`var/boz-108-it.log`), ESLint `0/193` (`var/boz-lint108.log`), লাইভ `INV-R91P4QW0.pdf` `200` (`94636` bytes, `private, no-store`, `nosniff`)।

## ব্যাচ ১০৭

পরিবর্তিত ফাইল: `src/components/CinemaFilmstripMarquee.tsx`, `src/components/Footer.tsx`, `src/app/page.tsx`, `src/app/globals.css`, `scripts/boz-access.test.ts`, `docs/boxofficezone-ui-upgrade-plan.md`। যাচাই: `62/62` unit, `tsc` `exit 0`, `368/368` build (`var/boz-build107.log`), `120/120` IT (`var/boz-107-it.log`), ESLint `0/193` (`var/boz-lint107.log`)।

## ব্যাচ ১০৬

পরিবর্তিত ফাইল: `src/components/CinemaFilmstripMarquee.tsx`, `src/components/Footer.tsx`, `src/app/page.tsx`, `src/app/globals.css`, `scripts/boz-access.test.ts`, `docs/boxofficezone-ui-upgrade-plan.md`। যাচাই: `62/62` unit, `tsc` `exit 0`, `368/368` build (`var/boz-build106.log`), `120/120` IT (`var/boz-106-it.log`), ESLint `0/193` (`var/boz-lint106.log`)।

## ব্যাচ ১০৫

নতুন/পরিবর্তিত ফাইল: `docs/boxofficezone-ui-upgrade-plan.md`, `src/components/CinemaFilmstripMarquee.tsx`, `src/components/{MembershipBadge,Hero,FestivalsShowcase,FestivalSpotlight,Projects,Features,Testimonials,Partners,FestivalLogos,CTABanner}.tsx`, `src/app/{page.tsx,globals.css,discovery.css,showcase.css}`, `src/app/tickets/components/{BuyandSellCard,PromoCard,AdvancedFilterSidebar}.tsx`, `src/app/festivals/components/{FestivalCard,AdvancedFilterSidebar}.tsx`, `src/components/workshops/WorkshopsDirectoryClient.tsx`, `src/components/help/HelpCenterClient.tsx`। যাচাই: `61/61` unit, `tsc` `exit 0`, `368/368` build (`var/boz-build105f.log`), `120/120` IT (`var/boz-105f-it.log`), ESLint `0/193` (`var/boz-lint105f.log`), `LIVE_BATCH_104_OK`।

## ব্যাচ ১০৪

পরিবর্তিত ফাইল: `src/components/Navbar.tsx` (`CurrencySwitcher` ৩টি mount অপসারণ), `src/context/CurrencyContext.tsx` (ডিফল্ট `USD` ও `useMemo` warning পরিষ্কার), `src/app/layout.tsx`, `src/lib/server/geo-currency.ts`, `src/app/api/v1/currency/rates/route.ts`, `scripts/boz-plan.test.ts`, `scripts/boz-access.test.ts`। যাচাই: `61/61` unit (`3.71s`), `tsc` `exit 0`, `368/368` build (`var/boz-build104.log`), `120/120` IT (`var/boz-104-it.log`), ESLint `0/193` (`var/boz-lint104.log`), লাইভ API + Chrome (`LIVE_BATCH_104_OK`)।

## ব্যাচ ১০৩

নতুন/পরিবর্তিত ফাইল: `src/lib/display-currency.ts`, `src/context/{CurrencyContext,LanguageContext}.tsx`, `src/components/{CurrencySwitcher,Navbar,PlanDisplay,Pricing}.tsx`, `src/app/layout.tsx`, `src/lib/{server/geo-currency,useFeeConverter,useVisitorCurrency}.ts`, `src/app/api/v1/currency/{rates,context}/route.ts`, `src/app/tickets/components/BuyandSellCard.tsx`, `src/components/workshops/{WorkshopsDirectoryClient,WorkshopDetailClient}.tsx`, `src/app/festivals/{checkout/components/CheckoutClient,checkout/components/StepTickets,submission-checkout/SubmissionCheckoutClient,[slug]/components/DonationModal,[slug]/components/SubmitToFestivalModal}.tsx`, `src/app/cart/CartClient.tsx`, `scripts/boz-plan.test.ts`। যাচাই: `61/61` unit, `368/368` build (`var/boz-build103.log`), `120/120` IT (`var/boz-103-it.log`), ESLint `0/193` (`var/boz-lint103.log`), লাইভ Chrome switching পাস।

## ব্যাচ ১০২

নতুন/পরিবর্তিত ফাইল: `src/app/dcp-required/page.tsx`, `src/app/help/page.tsx`, `src/components/help/HelpCenterClient.tsx`, `src/app/creator-dashboard/components/ProjectRentSalePanel.tsx`, `src/app/admin/components/AdminMongoHealthCard.tsx`, `src/app/admin/components/AdminDashboardPanel.tsx`, `src/app/api/v1/workshops/[slug]/{transfer,cancel}/route.ts`, `src/components/{Footer.tsx,workshops/WorkshopProviderPanel.tsx}`, `src/app/{creator,organizer}-dashboard/**`, `next.config.ts`, `scripts/boz-access.test.ts`। যাচাই: `60/60` unit, `368/368` build (`var/boz-build102.log`), `120/120` IT (`var/boz-102-it.log`), ESLint `0/193` (`var/boz-lint102.log`)।

## ব্যাচ ৯৯–১০১ (`box_office.zip` ও `Workshop.docx` বাস্তবায়ন)

নতুন ও পরিবর্তিত প্রধান ফাইল: `prisma/migrations/20261227000100_workshops_module/migration.sql`, `prisma/schema.prisma`, `scripts/{preview-schema.mjs,boz-preview.test.mjs,boz-access.test.ts,boz-integration.mjs}`, `src/lib/workshops/{constants,validation,server}.ts`, `src/app/api/v1/{public/contact,workshops/**,admin/workshops}/route.ts`, `src/app/{contact,help/project-media,workshops,workshops/[slug],workshops/verify/[certNumber]}/page.tsx`, `src/components/{ContactFormClient,Footer}.tsx`, `src/components/workshops/*`, `src/app/admin/components/{AdminWorkshopsPanel,channels,navConfig,types}.tsx`, `src/app/{creator,organizer}-dashboard/**`, ১২টি `src/lib/i18n/dictionaries/*.ts`, `next.config.ts`। যাচাই: `8/8` preview/archive, `59/59` unit, `tsc` exit 0, `366/366` build (`var/boz-build101b.log`), `120/120` IT (`var/boz-101b-it.log`), ESLint `0/193` (`var/boz-lint101.log`)।

## ব্যাচ ৯৮

পরিবর্তিত ১৭টি ফাইল: `src/components/{Footer,Projects,creative/LogoButtonsGallery}.tsx`, `src/lib/i18n/pages/howItWorks/en.ts`, ১২টি `src/lib/i18n/dictionaries/*.ts`, `scripts/boz-access.test.ts`। যাচাই: `58/58` unit, scoped ESLint `0/0`, `tsc` `exit 0` (`1m50s`), `365/365` build (`var/boz-build98.log`), `120/120` IT (`var/boz-98-it.log`), পূর্ণ ESLint (`0 errors, 191 warnings`, `var/boz-lint98.log`)।

## ব্যাচ ৯৭

পরিবর্তিত/নতুন ৫টি ফাইল: `src/lib/mongodb/{catalog-repo,indexes,index}.ts`, `scripts/boz-mongodb-phase5.test.ts`, `docs/boxofficezone-mongodb-migration-plan.md`। যাচাই: `7/7` Phase 5 + `6/6` Phase 2 Replica Set, `57/57` unit, `tsc` `exit 0` (`1m51s`), `365/365` build (`var/boz-build97.log`), `120/120` IT (`var/boz-97-it.log`), পূর্ণ ESLint (`0 errors, 191 warnings`, `var/boz-lint97.log`)।

## ব্যাচ ৯৬

পরিবর্তিত/নতুন ৬টি ফাইল: `src/lib/mongodb/{checkout-repo,admin-analytics-repo,index}.ts`, `scripts/boz-mongo-runtime.mjs`, `scripts/boz-mongodb-phase34.test.ts`, `docs/boxofficezone-mongodb-migration-plan.md`। যাচাই: `7/7` Phase 3–4 + `8/8` Phase 1 Replica Set, `57/57` unit, `tsc` `exit 0` (`1m53s`), `365/365` build (`var/boz-build96.log`), `120/120` IT (`var/boz-96-it.log`), পূর্ণ ESLint (`0 errors, 191 warnings`, `var/boz-lint96.log`)।

## ব্যাচ ৯৫

পরিবর্তিত/নতুন ১১টি ফাইল: `package.json`, `package-lock.json` (`mongodb@6.22.0`), `src/lib/mongodb/{decimal,client,indexes,auth-repo,finance-repo,admin-analytics-repo,index}.ts`, `src/app/api/v1/admin/mongodb/health/route.ts`, `scripts/boz-mongodb-phase2.test.ts`। যাচাই: Replica Set `6/6` (`16.18s`), `57/57` unit, `tsc` `exit 0` (`22s`), `365/365` build (`var/boz-build95.log`), `120/120` IT (`var/boz-95-it.log`), পূর্ণ ESLint (`0 errors, 191 warnings`, `var/boz-lint95.log`)।

## ব্যাচ ৯৪

নতুন ৩টি ফাইল (`src/` ও `package.json` অপরিবর্তিত): `docs/boxofficezone-mongodb-migration-plan.md`, `scripts/boz-mongo-runtime.mjs`, `scripts/boz-mongo-runtime.test.mjs`। যাচাই: MongoDB `7.0.24` Replica-Set **`8/8` পাস** (`13.86s`), scoped ESLint `SCOPED_LINT_EXIT=0`।

## ব্যাচ ৯৩

পরিবর্তিত ১১টি ফাইল: `src/lib/admin-analytics/shared.ts`, `src/app/api/v1/{festival-images/[id]/[kind],admin/refund-requests/[id],organizer/wallet/debit,admin/wallet/adjust}/route.ts`, `src/lib/server/{organizer-wallet,refund-decisions,inviteCredits,creator-payouts,festival-donations}.ts`, `scripts/boz-access.test.ts`। যাচাই: `57/57` unit, scoped ESLint `0/1` (pre-existing), `tsc --noEmit` `exit 0` (`1m57s`), isolated webpack build `364/364` (`var/boz-build93.log`), `120/120` API/DB+Chrome (`var/boz-93-it.log`), পূর্ণ ESLint (`0 errors, 191 warnings`, `var/boz-lint93.log`)।

## ব্যাচ ৯২

পরিবর্তিত ৫টি ফাইল: `src/app/api/v1/marketing/bookings/route.ts`, `src/lib/server/creator-earnings.ts`, `src/app/api/v1/organizer/streaming-plan/purchase/route.ts`, `next.config.ts`, `scripts/boz-access.test.ts`। যাচাই: `56/56` unit, scoped ESLint `0/0`, `tsc --noEmit` `exit 0` (`1m49s`), isolated webpack build `364/364` (`var/boz-build92.log`), `120/120` API/DB+Chrome (`var/boz-92-it.log`), পূর্ণ ESLint (`0 errors, 191 warnings`, `var/boz-lint92.log`)।

## ব্যাচ ৯১

পরিবর্তিত ২২টি ফাইল: `src/lib/server/cron-auth.ts` (নতুন), `next.config.ts`, `src/app/api/v1/marketing/bookings/route.ts`, `src/lib/server/{creator-earnings,festival-donations,inviteCredits,membership-actions}.ts`, ১৪টি `src/app/api/cron/{account-purge,cart-reminders,creator-weekly-digest,featured-content-digests,festival-result-emails,festival-review-eligibility,festival-status-notices,membership-reminders,organizer-deadline-reminders,organizer-now-submitting,screening-link-emails,ticket-email-reminders,video-cleanup,wishlist-alerts}/route.ts`, `scripts/boz-access.test.ts`। যাচাই: `55/55` unit, scoped ESLint `0/0`, `tsc --noEmit` `exit 0` (`42s`), isolated webpack build `364/364` (`var/boz-build91.log`), `120/120` API/DB+Chrome (`var/boz-91-it.log`), পূর্ণ ESLint (`0 errors, 191 warnings`, `var/boz-lint91.log`)।

## ব্যাচ ৯০ (ব্যাচ ১ স্থানীয় যাচাই ও Sandbox Preflight)

পরিবর্তিত ২টি ফাইল: `scripts/boz-env-check.mjs` (নতুন), `docs/boxofficezone-inputs.md`। যাচাই: `8/8` archive/preview, ২টি MongoDB আর্কাইভ `inspect` পাস, ১৪/১৪ cron রুট `CRON_SECRET=True`, synthetic secret-leak টেস্ট পাস। Batch 2–6 কীগুলো এখনো `.env.development.local`-এ নেই।

## ব্যাচ ৮৯

পরিবর্তিত ১২টি ফাইল: `src/app/organizer-dashboard/components/attendees/invoice.ts`, `src/lib/csv.ts`, `src/app/creator-dashboard/components/{transactionsShared,GalleryMediaSection}.tsx`, `src/app/organizer-dashboard/components/{orgTransactionsShared,OrgDashboardPanel}.tsx`, `src/app/admin/components/{AdminInviteCreditPurchasesPanel,AdminPlanComparisonPanel}.tsx`, `src/app/creators/[username]/components/ProfilePageClient.tsx`, `src/app/festivals/[slug]/components/SubmitToFestivalModal.tsx`, `src/components/category-landing/CategoryLandingClient.tsx`, `scripts/boz-access.test.ts`। যাচাই: `54/54` unit, `tsc --noEmit` `exit 0`, isolated webpack build `364/364` (`var/boz-build89.log`), `120/120` API/DB+Chrome (`var/boz-89-it.log`), পূর্ণ ESLint (`0 errors, 191 warnings`, `var/boz-lint89.log`)।

## ব্যাচ ৮৮

পরিবর্তিত ৪টি ফাইল: `next.config.ts`, `src/app/uploads/[...path]/route.ts`, `scripts/boz-access.test.ts`, `scripts/boz-integration.mjs`। যাচাই: `53/53` unit, `tsc --noEmit` `exit 0`, isolated webpack build `364/364` (`var/boz-build88.log`), `120/120` API/DB+Chrome (`var/boz-88b-it.log`), পূর্ণ ESLint (`0 errors, 197 warnings`, `var/boz-lint88.log`)।

## ব্যাচ ৮৭

পরিবর্তিত ৫টি ফাইল: `src/app/judge-dashboard/{JudgeDashboardClient,components/JudgeScoreFormPanel}.tsx`, `src/app/account/AccountRolesClient.tsx`, `src/app/creator-dashboard/components/MyProjectsPanel.tsx`, `scripts/boz-access.test.ts`। যাচাই: `52/52` unit, `tsc --noEmit` `exit 0`, isolated webpack build `364/364` (`var/boz-build87.log`), `120/120` API/DB+Chrome (`var/boz-87-it.log`), পূর্ণ ESLint (`0 errors, 197 warnings`, `var/boz-lint87.log`)।

## ব্যাচ ৮৬

পরিবর্তিত ১৫টি ফাইল: `src/lib/server/{organizer-expenses,organizer-transactions,payouts}.ts`, `src/app/api/v1/{organizer/expenses/route.ts,organizer/transactions/route.ts,organizer/on-demand-payout/route.ts,admin/refund-requests/route.ts}`, `src/app/organizer-dashboard/components/{orgTransactionsShared,OrgTransactionsPanel,OrgReportsPanel,OrgFinanceOverviewPanel,OrgPayoutsPanel,OrgSupportPanel}.tsx`, `src/app/creator-dashboard/components/SupportPanel.tsx`, `scripts/boz-access.test.ts`। যাচাই: `51/51` unit, `tsc --noEmit` `exit 0`, isolated webpack build `364/364` (`var/boz-build86.log`), `120/120` API/DB+Chrome (`var/boz-86-it.log`), পূর্ণ ESLint (`0 errors, 199 warnings`, `var/boz-lint86.log`)।

## ব্যাচ ৮৫

পরিবর্তিত ৮টি ফাইল: `src/app/creator-dashboard/components/{WishlistPanel,NotificationsPanel,SubmissionsPanel}.tsx`, `src/app/organizer-dashboard/components/{OrgWishlistPanel,OrgAccountsSetupPanel,OrgNotificationsPanel,OrgManageJudgesPanel}.tsx`, `scripts/boz-access.test.ts`। যাচাই: `50/50` unit, `tsc --noEmit` `exit 0`, isolated webpack build `364/364` (`var/boz-build85.log`), `120/120` API/DB+Chrome (`var/boz-85-it.log`), পূর্ণ ESLint (`0 errors, 199 warnings`, `var/boz-lint85.log`)।

## ব্যাচ ৮৪

পরিবর্তিত ৯টি ফাইল: `src/app/organizer-dashboard/components/{OrgRefundsPanel,OrgExpensesPanel,OrgFinanceOverviewPanel,OrgPayoutsPanel}.tsx`, `src/app/creator-dashboard/components/{PaymentSetupPanel,ReportsPanel}.tsx`, `src/components/dashboard/MarketingServicesPanel.tsx`, `src/app/admin/components/AdminHomeManagementPanel.tsx`, `scripts/boz-access.test.ts`। যাচাই: `49/49` unit, `tsc --noEmit` `exit 0`, isolated webpack build `364/364` (`var/boz-build84.log`), `120/120` API/DB+Chrome (`var/boz-84-it.log`), পূর্ণ ESLint (`0 errors, 199 warnings`, `var/boz-lint84.log`)।

## ব্যাচ ৮৩

পরিবর্তিত ১২টি ফাইল: `src/app/api/v1/{organizer/refunds/route.ts,organizer/tickets/route.ts,account/set-password/route.ts,organizer/festivals/archive-and-reset/route.ts}`, `src/app/creator-dashboard/components/{SubmissionsPanel,TicketsPanel,ReviewsPanel,ResultsPanel}.tsx`, `src/app/organizer-dashboard/components/{OrgDownloadApprovalsPanel,OrgOnlineScreeningPanel,OrgMyTicketsPanel}.tsx`, `scripts/boz-access.test.ts`। যাচাই: `48/48` unit, `tsc --noEmit` `exit 0`, isolated webpack build `364/364` (`var/boz-build83.log`), `120/120` API/DB+Chrome (`var/boz-83-it.log`), পূর্ণ ESLint (`0 errors, 199 warnings`, `var/boz-lint83.log`)।

## ব্যাচ ৮২

পরিবর্তিত ১৩টি ফাইল: `src/app/admin/components/{AdminAlertsPanel,AdminFeaturedContentPanel,AdminReviewCriteriaPanel,AdminSupportPanel,AdminWalletPanel}.tsx`, `src/app/organizer-dashboard/components/{InviteCreditCheckoutPanel,OrgReviewsPanel}.tsx`, `src/app/creator-dashboard/components/{LaurelsPanel,PayoutsPanel,ResultsPanel,TransactionsPanel,WithdrawPanel}.tsx`, `scripts/boz-access.test.ts`। যাচাই: `47/47` unit, `tsc --noEmit` `exit 0`, isolated webpack build `364/364` (`var/boz-build82.log`), `120/120` API/DB+Chrome (`var/boz-82-it.log`), পূর্ণ ESLint (`0 errors, 200 warnings`, `var/boz-lint82.log`)।

## ব্যাচ ৮১

পরিবর্তিত ৩০টি ফাইল: `src/app/admin/components/{AdminAccreditationTypesPanel,AdminActivityLogsPanel,AdminAdminLogsPanel,AdminAutoMembershipPanel,AdminBrandLogosPanel,AdminCartSuggestionsPanel,AdminCategoryPagesPanel,AdminChatbotPanel,AdminCreatorsPanel,AdminDashboardBannersPanel,AdminDashboardPanel,AdminDeadlineWaiversPanel,AdminDesignCatalogPanel,AdminDesignServicesPanel,AdminEventTaxonomyPanel,AdminFeedbackPanel,AdminInviteCreditPurchasesPanel,AdminMarketingRequestsPanel,AdminMembershipCouponsPanel,AdminMembershipsPanel,AdminNewsPanel,AdminPartnersPanel,AdminProjectTaxonomyPanel,AdminRolesPanel,AdminSocialMediaPanel,AdminSponsorshipsPanel,AdminTestimonialsPanel,AdminUrlChangeRequestsPanel,AdminVerificationsPanel}.tsx`, `scripts/boz-access.test.ts`। যাচাই: `46/46` unit, `tsc --noEmit` `exit 0`, isolated webpack build `364/364` (`var/boz-build81.log`), `120/120` API/DB+Chrome (`var/boz-81b-it.log`), পূর্ণ ESLint (`0 errors, 200 warnings`, `var/boz-lint81.log`)।

## ব্যাচ ৮০

পরিবর্তিত ফাইল: `src/app/admin/components/{AdminPayoutsPanel,AdminCreatorPayoutsPanel,AdminRefundsPanel,AdminFestivalsPanel,AdminSubmissionsPanel,AdminDonationsPanel}.tsx`, `scripts/boz-access.test.ts`। যাচাই: `8/8` preview/archive, `45/45` unit, `tsc --noEmit` `exit 0`, isolated webpack build `364/364` (`var/boz-build80.log`), `120/120` API/DB+Chrome (`92`+`28`, `var/boz-80-it.log`), পূর্ণ ESLint (`0 errors, 200 warnings`, `var/boz-lint80.log`)।

## ব্যাচ ৭৯

পরিবর্তিত ফাইল: `next.config.ts`, `src/app/admin/components/{AdminWalletPanel,AdminUsersPanel,AdminTicketsPanel}.tsx`, `scripts/{boz-access.test.ts,boz-integration.mjs}`। যাচাই: `44/44` unit, `tsc --noEmit` `exit 0`, isolated webpack build `364/364` (`var/boz-build79.log`), `120/120` API/DB+Chrome (`92`+`28`, `var/boz-79-it.log`), পূর্ণ ESLint (`0 errors, 200 warnings`, `var/boz-lint79.log`)।

## ব্যাচ ৭৮

পরিবর্তিত ফাইল: `src/app/api/v1/{organizer/membership/invoice/[id]/route.ts,creator/membership/invoice/[id]/route.ts,marketing/bookings/[id]/invoice/route.ts,submissions/[id]/invoice/route.ts,tickets/[id]/invoice/route.ts,organizer/transactions/route.ts,creator/transactions/route.ts,organizer/festivals/mine/route.ts}`, `src/app/admin/components/{AdminVideoStoragePanel,AdminMarketingCatalogPanel}.tsx`, `scripts/{boz-access.test.ts,boz-integration.mjs}`। যাচাই: `44/44` unit, `tsc --noEmit` `exit 0`, isolated webpack build `364/364` (`var/boz-build78b.log`), `120/120` API/DB+Chrome (`var/boz-78b-it.log`), পূর্ণ ESLint (`0 errors, 200 warnings`, `var/boz-lint78b.log`)।

## ব্যাচ ৭৭

পরিবর্তিত ফাইল: `src/lib/server/{creator-storage.ts,video-assets.ts,video-cleanup.ts,account-deletion.ts}`, `src/app/api/v1/creator/video-upload/route.ts`, `src/app/api/v1/organizer/festivals/mine/route.ts`, `src/app/api/v1/organizer/streaming-plan/purchase/route.ts`, `src/app/admin/components/{AdminInviteCreditsPanel,AdminPlanComparisonPanel}.tsx`, `scripts/{boz-access.test.ts,boz-integration.mjs}`। যাচাই: `43/43` unit, `tsc --noEmit` `exit 0`, isolated webpack build `364/364` (`var/boz-build77.log`), `120/120` API/DB+Chrome (`92`+`28`, নতুন `PASS 25` ও `PASS 57`, `var/boz-77-it.log`), পূর্ণ ESLint (`0 errors, 200 warnings`, `var/boz-lint77.log`)।

## ব্যাচ ৭৬

নতুন/পরিবর্তিত ফাইল: `prisma/schema.prisma`, `prisma/migrations/20261226000100_commercial_policy_controls/migration.sql`, `scripts/preview-schema.mjs`, `scripts/boz-preview.test.mjs`, `src/lib/useCreatorUpgradePrices.ts`, `src/lib/{ticket-cancellation.ts,activity-log.ts}`, `src/lib/server/{pricing.ts,protection-fee.ts,account-deletion.ts}`, `src/app/api/v1/admin/policies/route.ts`, `src/app/api/v1/admin/pricing/{membership,streaming-plan}/route.ts`, `src/app/api/v1/admin/plan-limits/route.ts`, `src/app/api/v1/admin/finance/protection-fee/route.ts`, `src/app/api/v1/admin/invite-credits/{plans,limits}/route.ts`, `src/app/api/v1/admin/tickets/[id]/refund/route.ts`, `src/app/api/v1/account/route.ts`, `src/app/api/v1/festivals/[slug]/ticket/[id]/{route.ts,cancel/route.ts}`, `src/app/api/v1/organizer/tickets/attendees/[id]/route.ts`, `src/app/api/v1/submissions/{route.ts,paypal/create-order/route.ts,razorpay/create-order/route.ts}`, `src/app/cart/CartClient.tsx`, `src/app/festivals/submission-checkout/SubmissionCheckoutClient.tsx`, `src/app/festivals/[slug]/components/SubmitToFestivalModal.tsx`, `src/app/festivals/[slug]/ticket/[id]/TicketCancelClient.tsx`, `src/app/organizer-dashboard/components/attendees/RefundModal.tsx`, `src/app/admin/components/{AdminPricingPanel,AdminProtectionFeePanel,AdminFeeSettingsPanel,AdminPaymentProcessingPanel}.tsx`, `scripts/{boz-access.test.ts,boz-integration.mjs}` ও `docs/boz-evidence/admin-pricing-policies-1440.png`। যাচাই: `5/5` preview, `204` migration (`14` অমিল), `42/42` unit, `tsc --noEmit` `exit 0`, isolated webpack build `364/364` (`var/boz-build76.log`), `118/118` API/DB+Chrome (`var/boz-76-it.log`), পূর্ণ ESLint (`0 errors, 200 warnings`, `var/boz-lint76.log`)।

## ব্যাচ ৭৫

পরিবর্তিত ফাইল: `src/lib/membership-pricing.ts`, `src/lib/server/membership-actions.ts`, `scripts/boz-mongo.mjs`, `scripts/boz-access.test.ts`, `scripts/boz-integration.mjs` ও `docs/boxofficezone-recovery.md`। Pro/Premium bundled upgrade ফি `PLAN_PRICING` (`$14.99`/`$39.99`) থেকে আসে, `getMembershipStatus()` সক্রিয় সাবস্ক্রিপশন না থাকলে `User` প্ল্যানে fallback করে (Chrome-এ মক ছাড়াই যাচাইকৃত), এবং `var/ui-postgres`-এর তাজা এনক্রিপ্টেড `physical`/`preview`/`mongo` ব্যাকআপ ও MongoDB 7.0.24 readback সম্পন্ন (১৫৯ টেবিল/collection, ৯০৩ সারি/নথি, ২৯৮ index, ১৭৭ FK, ২ sequence)। যাচাই: ৮/৮ preview/archive, ৪১/৪১ unit, isolated webpack build ৩৬৩/৩৬৩ (`var/boz-build75.log`), ১১৬/১১৬ API/DB+Chrome (`var/boz-75-it.log`), পূর্ণ ESLint (০ error, ২০১ warning, `var/boz-lint75.log`)।

## ব্যাচ ৭৪

পরিবর্তিত ফাইল: `src/app/organizer-dashboard/components/{OrgRoleManagementPanel.tsx,OrgMyTicketsPanel.tsx}`, `src/app/organizer-dashboard/OrganizerDashboardClient.tsx`, `src/app/api/v1/submissions/route.ts`, `scripts/boz-access.test.ts` ও `scripts/boz-integration.mjs`। চূড়ান্ত যাচাই: ৮/৮ preview/archive, ৪০/৪০ unit, ২০৩ migration (১৪ নির্দিষ্ট legacy অমিল), `tsc --noEmit` exit 0, isolated webpack build ৩৬৩/৩৬৩ (`var/boz-build74.log`), ১১৬/১১৬ API/DB+Chrome (`var/boz-74-it.log`), পূর্ণ ESLint (০ error, ২০১ warning, `var/boz-lint74.log`)। সব স্থানীয়ভাবে সমাধানযোগ্য নিরাপত্তা/FX/অনুমতি/UI কাজ ব্যাচ ৬৯–৭৪-এ সম্পন্ন; অবশিষ্ট অংশ কেবল বাইরের credentials/sandbox, Hostinger staging ও বাণিজ্যিক নীতিগত সিদ্ধান্তের ওপর নির্ভরশীল (`BLOCKED`)।

## ব্যাচ ৭৩

পরিবর্তিত ফাইল: `src/app/organizer-dashboard/components/{navPermissionMap.ts,OrgEditProfilePanel.tsx,OrgDashboardPanel.tsx,OrgManageFestivalsPanel.tsx,OrgMyTicketsPanel.tsx}`, `src/app/organizer-dashboard/OrganizerDashboardClient.tsx`, `scripts/boz-access.test.ts` ও `scripts/boz-integration.mjs`। যাচাই: ৪০/৪০ unit, `tsc --noEmit` exit 0, isolated webpack build ৩৬৩/৩৬৩ (`var/boz-build73.log`), ১১৬/১১৬ API/DB+Chrome (`var/boz-73-it.log`), পূর্ণ ESLint (০ error, ২০১ warning, `var/boz-lint73.log`)।

## ব্যাচ ৭২

পরিবর্তিত ফাইল: `src/lib/server/payouts.ts`, `src/app/api/v1/admin/payouts/{[id]/route.ts,generate/route.ts}`, `src/app/api/v1/admin/refund-requests/[id]/route.ts`, `src/app/api/v1/marketing/upgrade-quote/route.ts`, `src/app/organizer-dashboard/components/{OrgLaurelCreatorPanel,OrgCertificateCreatorPanel,OrgAdCreatorPanel}.tsx`, `src/components/creative/PosterAdCreator.tsx`, `src/app/organizer-dashboard/OrganizerDashboardClient.tsx`, `scripts/boz-access.test.ts` ও `scripts/boz-integration.mjs`। যাচাই: ৪০/৪০ unit, `tsc --noEmit` exit 0, isolated webpack build ৩৬৩/৩৬৩ (`var/boz-build72.log`), ১১৬/১১৬ API/DB+Chrome (`var/boz-72-it.log`), পূর্ণ ESLint (০ error, ২০১ warning, `var/boz-lint72.log`)।

## ব্যাচ ৭১

পরিবর্তিত ফাইল: `src/app/api/v1/festivals/[slug]/{screening-access/route.ts,watch-playlist/[playlistId]/route.ts}`, `src/app/api/v1/organizer/{download-requests/route.ts,submissions/route.ts}`, `src/lib/server/{festival-donations.ts,creator-earnings.ts,marketing-checkout.ts,membership-actions.ts}`, `src/app/api/v1/festivals/donate/paypal/create-order/route.ts`, `src/app/creator-dashboard/components/DashboardPanel.tsx`, `scripts/boz-access.test.ts` ও `scripts/boz-integration.mjs` (`PASS 61`)। যাচাই: ৪০/৪০ unit, `tsc --noEmit` exit 0, isolated webpack build ৩৬৩/৩৬৩ (`var/boz-build71.log`), ১১৬/১১৬ API/DB+Chrome (`var/boz-71-it.log`), পূর্ণ ESLint (০ error, ২০১ warning, `var/boz-lint71.log`)।

## ব্যাচ ৭০

BOZ-47 এখনও PARTIAL। পরিবর্তিত ফাইল: `src/app/api/v1/organizer/submissions/[id]/award-prize/route.ts` (owner-only), `src/lib/server/creator-earnings.ts` (PayPal USD guard), `src/app/api/v1/judge/submissions/route.ts` (`private, no-store`), `src/app/organizer-dashboard/components/{navPermissionMap.ts,OrgWishlistPanel.tsx,OrgFestivalHistoryPanel.tsx,OrgManageVotingPanel.tsx,OrgDashboardPanel.tsx}`, `src/app/organizer-dashboard/components/myFestival/FestivalHeader.tsx`, `src/app/organizer-dashboard/OrganizerDashboardClient.tsx`, `src/app/creator-dashboard/components/DashboardPanel.tsx`, `src/app/creator-dashboard/CreatorDashboardClient.tsx`, `scripts/boz-access.test.ts` ও `scripts/boz-integration.mjs`। রুট অডিট: `organizer` ১১৯ ফাইলে ৭০ owner/mail (`requireOrganizer` ৫৯ + `requireOrganizerMailOwner` ১১) ও ৯৫ delegated (`requireOrganizerAccess` ৮০ + `requireOrganizerProAccess` ১২ + `requireResultsAccess` ৩)। যাচাই: ৩৯/৩৯ unit, `tsc --noEmit` exit 0, isolated webpack build ৩৬৩/৩৬৩ (`var/boz-build70.log`), ১১৫/১১৫ API/DB+Chrome (`var/boz-70-it.log`), পূর্ণ ESLint (০ error, ২০২ warning, `var/boz-lint70.log`)। রিফ্রেশড প্রমাণ ছবি: `docs/boz-evidence/history-{viewer,owner}-1440.png` (মোট ৫৭টি PNG)।

## ব্যাচ ৬৯

BOZ-47 এখনও PARTIAL। `src/lib/organizer-auth.ts`-এ `requireOrganizerProAccess` যুক্ত করে `requireResultsAccess` ও ৬টি organizer রুট (`laurels/route.ts`, `laurels/config/route.ts`, `ads/config/route.ts`, `certificates/config/route.ts`, `certificates/rules/route.ts`, `voting/route.ts`) মাইগ্রেট করা হয়েছে (`requireOrganizerProOrAbove()` আর কোথাও ব্যবহৃত নয়; `laurels` GET non-owner-দের জন্য `creatorEmail` বাদ দেয়)। UI পলিশ: `OrganizerDashboardClient.tsx`, `OrgMyFestivalsPanel.tsx`, `myFestival/FestivalHeader.tsx`, `OrgLaurelCreatorPanel.tsx`। Next.js 16 route-export সংশোধন: নতুন `src/lib/server/refund-entity.ts` ও `src/lib/server/online-festival.ts`, আপডেটকৃত `src/app/api/v1/admin/{refund-requests/route.ts,announcements/route.ts}`, `src/lib/admin-analytics/refunds.ts`, এবং `src/app/api/v1/organizer/online-screening/{route.ts,playlists/route.ts,playlists/[id]/route.ts,playlists/[id]/videos/route.ts}`। টেস্ট আপডেট: `scripts/boz-access.test.ts` ও `scripts/boz-integration.mjs` (`PASS 64`, `PASS 98`)। বর্তমান অডিট: `organizer` ১১৯ ফাইলে ৬৯ owner/mail ও ৯৬ delegated কল; `creator` ৩৪ ফাইলে ৩৫ delegated ও ১১ owner; `admin` ১৮৩ ফাইলে ২৬৭ `requireChannelPermission`, ১১ `requireSuperAdmin` ও ১ `requireAdmin`। যাচাই: ৩৮/৩৮ unit, isolated webpack build ৩৬৩/৩৬৩ (`var/boz-build69.log`), ১১৫/১১৫ API/DB+Chrome (`var/boz-69-it.log`), পূর্ণ ESLint (০ error, ২০২ warning, `var/boz-lint69.log`)। রিফ্রেশড প্রমাণ ছবি: `docs/boz-evidence/history-{viewer,owner}-1440.png` (মোট ৫৭টি PNG)।

## ব্যাচ ৬৮

BOZ-47 এখনও PARTIAL। পরিবর্তিত ১৫টি ফাইল: `src/lib/organizer-auth.ts`, `src/app/api/v1/organizer/festivals/{archives/route.ts,archives/[id]/download/route.ts,overview/route.ts,mine/route.ts}`, `src/app/organizer-dashboard/components/{OrgFestivalHistoryPanel,OrgReportsPanel,OrgMyFestivalsPanel,OrgDashboardPanel,OrgManageFestivalsPanel}.tsx`, `src/app/organizer-dashboard/components/myFestival/{OverviewStats,TicketSnapshot,InsightsPanel}.tsx`, `scripts/boz-access.test.ts` ও `scripts/boz-integration.mjs`। `festivals/archives`, `overview` ও `mine` GET রুটে `requireOrganizerAccess` + `isOwner` দিয়ে ক্ষেত্রভিত্তিক তথ্য কমানো হয়েছে; `backupFilename` কোথাও ফেরত যায় না, `backupSizeBytes`/ZIP ডাউনলোড/`PUT /mine`/`archive-and-reset` owner-only। ১১৯টি organizer route ফাইলের মধ্যে ৬৯টি owner/mail ও ৫২টি delegated কল; admin-এ legacy no-role নীতি (`!user.adminRoleId`) অপরিবর্তিত। ৮৭ API/DB + ২৭ Chrome = ১১৪/১১৪, ৩৭ unit, ৮ preview/archive, ২০৩ migration (১৪ অমিল), TypeScript exit 0, ৩৬৩ পেজের Turbopack build এবং পূর্ণ ESLint (০ error, ২০২ warning) পাস। নতুন প্রমাণ ছবি: `docs/boz-evidence/history-{viewer,owner}-1440.png` (মোট ৫৭টি PNG)।

## ব্যাচ ৬৭

৮৬টি API/ডেটাবেস ও ২৬টি Chrome ধাপ মিলিয়ে ১১২/১১২ পাস। প্রকাশের সময়সীমা, একাধিক সেটিংয়ের অধিকার, প্ল্যান, সার্ভারের প্রত্যাখ্যানের পরে Draft অবস্থা, লোড ব্যর্থ হলে পুনরায় চেষ্টা ও প্রত্যাহার দেখা হয়েছে। Chrome-এ পরীক্ষামূলক Pro প্ল্যান দেখানো হয়েছিল। API পরীক্ষায় আলাদা করে workspace owner-এর প্ল্যান ও downgrade যাচাই হয়েছে। পূর্ণ ESLint-এ ১,৪৩৭টি ফাইল, ত্রুটি ০, সতর্কতা ২০২। TypeScript, ৩৬ unit ও ৩৬৩ পেজের বিল্ড পাস।

ব্যাচ ৩১–৬৭-এর সূচিতে ২৮৮টি পৃথক ফাইলের অস্তিত্ব যাচাই করা হয়েছে। Git-এ প্রাথমিক commit না থাকায় সূচিটি স্থানীয় সময় ও পুরোনো কপির ভিত্তিতে তৈরি। [পরবর্তী কাজ](../HANDOFF.md) ও [মালিকের সিদ্ধান্ত](boxofficezone-pending-decisions.md)।

## ব্যাচ ৬৬

৮৫ API ও ডেটাবেস পরীক্ষা, ২৫ Chrome, ৩৬ unit, TypeScript ও ৩৬৩ পেজের বিল্ড পাস। সংশ্লিষ্ট ১৫টি ফাইলের lint-এ ০ ত্রুটি ও সতর্কতা। স্ক্রিনিংয়ের ভূমিকা, প্লেলিস্টে অনন্য ক্রম, স্টোরেজ কোটা এবং অনুমোদিত ব্যক্তিগত WebP ডাউনলোড স্থানীয় fixture-এ যাচাই হয়েছে।

## ব্যাচ ৬৫

BOZ-47 আংশিক। ২২টি Organizer রুটে ২৭টি পদ্ধতি, দুই ড্যাশবোর্ডের অধিকার, টিম নির্বাচন ও বিলিং পরীক্ষা। ৩৬ unit, ৮২ API ও ডেটাবেস ধাপ, ২৫ Chrome ধাপ, TypeScript, ৩৬৩ পেজের বিল্ড এবং lint পাস। সূচির ২৭১টি ফাইল স্থানীয় সময় ও পরিবর্তনের আগের কপির ভিত্তিতে গণনা। আগের Git commit নেই।

## ব্যাচ ৬০–৬৪

[ব্যক্তিগত ছবি ও সেটিং](boxofficezone-inputs.md), [ব্যাকআপ ও MongoDB](boxofficezone-recovery.md), Google সাইন-ইন এবং উইশলিস্টের অনুমতি পরীক্ষা করা হয়েছে। ৭৮ API/DB, ২৪ Chrome, ৩৫ unit, ৮ preview ও archive, ৩৬৩ পেজের বিল্ড পাস। ৫৩টির মধ্যে ৬ যাচাই হয়েছে, ২৩ আংশিক, ২৪ অবরুদ্ধ।

**প্রকাশের অবস্থা BLOCKED।** শাখা `work/boz-master`। স্থানীয় repository-তে আগের commit history নেই। আগের অসম্পূর্ণ কাজ রাখা হয়েছে। কোনো commit, push, বাস্তব payment, মেইল, deployment, production data পরিবর্তন বা স্থায়ী ডেটাবেস স্থানান্তর হয়নি। অস্থায়ী স্থানীয় MongoDB-তে ৯টি টেবিলের মহড়া হয়েছে।

## ব্যাচ ৫৯ • স্থানীয় UI ডেটাবেস

ডেভেলপমেন্টের ক্যাটালগ পুনরুদ্ধার হয়েছে। স্থানীয় preview পরীক্ষা ৫/৫, বিচ্ছিন্ন API/DB ৭৫/৭৫ ও LAN Chrome-এ তিন প্রস্থ পাস। সংশ্লিষ্ট ফাইল README.md, scripts/local-next.mjs, scripts/preview-schema.mjs, scripts/boz-preview.test.mjs ও scripts/boz-integration.mjs।

## ব্যাচ ৫৮-এর পরীক্ষিত অবস্থা

TypeScript ও বিল্ড পাস (৩৬৩/৩৬৩)। ESLint-এ ১,৪২৪ ফাইলে ০ ত্রুটি ও ২০২ সতর্কতা। ৩৩ ইউনিট, ৭৪ API/DB ও ২৪ Chrome ধাপ পাস। ২০৩ migration-এ পরিচিত ১৪টি পার্থক্য। ৫৫টি [দৃশ্যমান প্রমাণ](boxofficezone-ui-audit.md)। BOZ-23 নতুন করে স্থানীয় VERIFIED। C09 কার্টের রেফারেন্স পৃথকভাবে যাচাই করা হয়েছে।

পরবর্তী যাচাইয়ের মধ্যে রয়েছে সব টিম অনুমতি প্রত্যাহার, Creator-এর ব্যক্তিগত মিডিয়া, দ্রুত জমার সেটআপ ইমেইল ও আয়োজকের মেইল ডেলিভারি। স্থানীয় ফাইলের লিংক প্রকাশ্য। পরীক্ষায় ব্যবহৃত provider প্রতিক্রিয়া কৃত্রিম। কোনো পেমেন্ট বা বাহ্যিক মেইল পাঠানো হয়নি।

## মূল ৫৩টির অবস্থা

- **BLOCKED** (24)  01, 02, 05, 09, 11, 13, 14, 16, 19, 22, 25, 26, 27, 29, 32, 33, 37, 39, 44, 48, 50, 51, 52, 53
- **VERIFIED** (6)  03, 07, 18, 23, 30, 43
- **PARTIAL** (23)  04, 06, 08, 10, 12, 15, 17, 20, 21, 24, 28, 31, 34, 35, 36, 38, 40, 41, 42, 45, 46, 47, 49
- **NOT STARTED** (0)

[প্রতিটি দাবির আগের ও বর্তমান অবস্থা](boxofficezone-remaining-requirements.md)। ব্যাচ ৩০-এর ১৭টি আংশিক ও ৩৩টি খোলা দাবি একই টেবিলে চিহ্নিত। [৬৭টি পৃষ্ঠার প্রমাণ ও ৫৪৮টি সংযোজনী](boxofficezone-status.md#নকশা-ও-কার্যকারিতা) আলাদা। নির্দিষ্ট পরীক্ষা পাস করা এবং সম্পূর্ণ দাবির গ্রহণযোগ্যতা পৃথকভাবে গণনা করা হয়েছে।

## পর্যায় ও পরবর্তী কাজ

| পর্যায় | প্রমাণ ও অগ্রগতি | পরের পদক্ষেপ |
|---|---|---|
| ০১ • অডিট | VERIFIED স্থানীয় নথি, শাখা, schema, route, পূর্বের রিপোর্ট ও gap matrix | পুরোনো Git history ও staging parity পাওয়া গেলে মেলানো |
| ০২ • স্থিতিশীলতা | ১৯৯ থেকে ২০৩ migration, [ডেটাবেসের প্রমাণ](boxofficezone-database-migration-report.md)। ১২৬ lint ত্রুটির কারণ সংশোধন | স্বাধীন PostgreSQL connection, পূর্ণ MongoDB adapter ও restore rehearsal |
| ০৩ • পরিচয় ও অধিকার | PARTIAL। ফোন, password reset, account session ও দল প্রত্যাহারের regression। অতিথির OTP একবার ব্যবহার, দ্রুত জমা ও টিকিটের জন্য আলাদা ইমেইল কোড এবং প্রজেক্টের পাসওয়ার্ড যাচাই | Google/SMS sandbox, প্রতিটি resource-এ revoke, expired token ও mail test |
| ০৪ • Creator | PARTIAL। panel request, draft, প্রকল্প, পূর্বের submission যাচাই, ডাউনলোড, ইনবক্স, ডিজাইন, কার্টে আলাদা Submit ও টিকিট, মিডিয়া গাইড, আপলোডের মালিকানা, ১৬ মুদ্রায় প্ল্যান ও বুকিং | লেনদেনের পূর্ণাঙ্গ UI, অন্য মুদ্রা, ব্যক্তিগত মিডিয়া ও সব প্যানেলের browser regression |
| ০৫ • Organizer | PARTIAL। তালিকা, wishlist, judge file, voting window, ফল প্রকাশ, মেইলে প্রাপক, প্রিভিউ ও অধিকার | নির্ধারিত সময়, retry ও award delivery থেকে Creator পর্যন্ত সম্পূর্ণ পরীক্ষা |
| ০৬ • Admin | PARTIAL। কমিশন, কার্ট নির্বাচন ও audit rollback, পাঁচটি home list-এর capacity, activity log, সময় ও permission | বাকি placement, সব চ্যানেলের UI, রিপোর্ট ও legacy admin নীতি |
| ০৭ • টিকিট | PARTIAL। যাচাই, স্টক, কাউন্টার, প্রতিবেদন, সময়সীমা, পুনরায় অনুরোধ ও একই বুকিংয়ের ভোট | পৃথক DB connection, resend, guest cancellation ও eligibility boundary |
| ০৮ • হিসাব | PARTIAL। কৃত্রিম provider, order binding, capture verification, coupon, রসিদ, payout-এর উৎস ও চার ধরনের creator PDF | provider sandbox, capture-এর পরে write failure, refund, পৃথক currency ledger ও payout মিল |
| ০৯ • UI | PARTIAL। [প্রমাণ ও সীমা](boxofficezone-ui-audit.md) | সব theme, contrast, keyboard, দীর্ঘ অনুবাদ ও responsive table |
| ১০ • পরীক্ষা | [স্থানীয় ফল](boxofficezone-testing-report.md) এবং [ত্রুটি](boxofficezone-bug-report.md) | [মালিকের সিদ্ধান্ত](boxofficezone-pending-decisions.md), [Hostinger প্রস্তুতি](boxofficezone-deployment-readiness.md) |

## ব্যাচ ৩১ থেকে পরিবর্তিত বা নতুন ফাইল

ব্যাচ ৩০-এর lint report-এর সময় ও স্থানীয় সম্পাদনার আগের কপির সঙ্গে তুলনা। generated client, runtime ও প্রমাণের PNG আলাদা। আগের ৩১৮ ফাইলের সঙ্গে একই ফাইল থাকতে পারে। seed ও maintenance script-এর টাইপ পরিবর্তন করা হয়েছে, এগুলো চালানো হয়নি।

- `HANDOFF.md`
- `README.md`
- `bun.lock`
- `docs/boxofficezone-bug-report.md`
- `docs/boxofficezone-database-migration-report.md`
- `docs/boxofficezone-deployment-readiness.md`
- `docs/boxofficezone-final-report.md`
- `docs/boxofficezone-inputs.md`
- `docs/boxofficezone-pending-decisions.md`
- `docs/boxofficezone-recovery.md`
- `docs/boxofficezone-remaining-requirements.md`
- `docs/boxofficezone-status.md`
- `docs/boxofficezone-testing-report.md`
- `docs/boxofficezone-ui-audit.md`
- `package-lock.json`
- `package.json`
- `pnpm-lock.yaml`
- `prisma/migrations/20261224000500_restore_schema_objects/migration.sql`
- `prisma/migrations/20261224000600_ticket_checkout/migration.sql`
- `prisma/migrations/20261224000700_ticket_hold/migration.sql`
- `prisma/migrations/20261225000100_home_slot_capacity/migration.sql`
- `prisma/schema.prisma`
- `prisma/seed-chatbot.ts`
- `prisma/seed-project-taxonomy.ts`
- `prisma/seed.ts`
- `scripts/boz-access.test.ts`
- `scripts/boz-archive.mjs`
- `scripts/boz-archive.test.mjs`
- `scripts/boz-backup.mjs`
- `scripts/boz-email.test.ts`
- `scripts/boz-integration.mjs`
- `scripts/boz-media.test.ts`
- `scripts/boz-migrations.mjs`
- `scripts/boz-mongo-rehearsal.mjs`
- `scripts/boz-mongo.mjs`
- `scripts/boz-plan.test.ts`
- `scripts/boz-preview.test.mjs`
- `scripts/boz-provider-fixture.cjs`
- `scripts/boz-retained-schema.json`
- `scripts/boz-schema.mjs`
- `scripts/boz-storage.test.ts`
- `scripts/boz-ticket.test.ts`
- `scripts/clear-wallet-debt.ts`
- `scripts/local-next.mjs`
- `scripts/preview-schema.mjs`
- `scripts/seed-accreditation-types.ts`
- `scripts/seed-blog.ts`
- `scripts/seed-busan-tickets.ts`
- `scripts/seed-category-landing-pages.ts`
- `scripts/seed-chatbot.ts`
- `scripts/seed-home-content.ts`
- `scripts/seed-project-taxonomy.ts`
- `src/app/admin/AdminDashboardClient.tsx`
- `src/app/admin/components/AdminAccreditationTypesPanel.tsx`
- `src/app/admin/components/AdminAdminLogsPanel.tsx`
- `src/app/admin/components/AdminAlertsPanel.tsx`
- `src/app/admin/components/AdminBrandLogosPanel.tsx`
- `src/app/admin/components/AdminCategoryPagesPanel.tsx`
- `src/app/admin/components/AdminChatbotPanel.tsx`
- `src/app/admin/components/AdminCreatorDetail.tsx`
- `src/app/admin/components/AdminCreatorPayoutsPanel.tsx`
- `src/app/admin/components/AdminDeadlineWaiversPanel.tsx`
- `src/app/admin/components/AdminDirectAlertPanel.tsx`
- `src/app/admin/components/AdminEventTaxonomyPanel.tsx`
- `src/app/admin/components/AdminFeedbackPanel.tsx`
- `src/app/admin/components/AdminHomeManagementPanel.tsx`
- `src/app/admin/components/AdminMembershipBadgesPanel.tsx`
- `src/app/admin/components/AdminNewsPanel.tsx`
- `src/app/admin/components/AdminPartnersPanel.tsx`
- `src/app/admin/components/AdminPayoutsPanel.tsx`
- `src/app/admin/components/AdminProjectTaxonomyPanel.tsx`
- `src/app/admin/components/AdminTestimonialsPanel.tsx`
- `src/app/admin/components/AdminTransactionsPanel.tsx`
- `src/app/admin/components/AdminUsersPanel.tsx`
- `src/app/admin/components/analytics/RefundsApprovalsTab.tsx`
- `src/app/admin/components/analytics/RevenueExpensesTab.tsx`
- `src/app/admin/components/analytics/SubmissionsTicketsTab.tsx`
- `src/app/admin/components/analytics/TopPerformersTab.tsx`
- `src/app/api/v1/account/roles/route.ts`
- `src/app/api/v1/admin/cart-suggestions/route.ts`
- `src/app/api/v1/admin/finance/organizer-overrides/route.ts`
- `src/app/api/v1/admin/finance/organizer-submission-overrides/route.ts`
- `src/app/api/v1/admin/home/[slot]/[id]/route.ts`
- `src/app/api/v1/admin/home/[slot]/reorder/route.ts`
- `src/app/api/v1/admin/home/[slot]/route.ts`
- `src/app/api/v1/admin/projects/[id]/route.ts`
- `src/app/api/v1/admin/video-storage/projects/[id]/route.ts`
- `src/app/api/v1/creator/membership/route.ts`
- `src/app/api/v1/creator/recommendations/route.ts`
- `src/app/api/v1/creator/video-upload/route.ts`
- `src/app/api/v1/currency/rates/route.ts`
- `src/app/api/v1/featured/festivals/route.ts`
- `src/app/api/v1/festivals/[slug]/tickets/route.ts`
- `src/app/api/v1/festivals/[slug]/vote/[ticketId]/route.ts`
- `src/app/api/v1/festivals/cart-suggestions/route.ts`
- `src/app/api/v1/home/[slot]/route.ts`
- `src/app/api/v1/organizer/discount-codes/[id]/route.ts`
- `src/app/api/v1/organizer/discount-codes/route.ts`
- `src/app/api/v1/organizer/download-requests/[id]/download/route.ts`
- `src/app/api/v1/organizer/download-requests/[id]/route.ts`
- `src/app/api/v1/organizer/download-requests/[id]/screener/route.ts`
- `src/app/api/v1/organizer/download-requests/mark-seen/route.ts`
- `src/app/api/v1/organizer/download-requests/new-count/route.ts`
- `src/app/api/v1/organizer/download-requests/route.ts`
- `src/app/api/v1/organizer/email-branding/route.ts`
- `src/app/api/v1/organizer/expenses/route.ts`
- `src/app/api/v1/organizer/festival-email-templates/notify-mode/route.ts`
- `src/app/api/v1/organizer/festival-email-templates/route.ts`
- `src/app/api/v1/organizer/festival-email-templates/send/route.ts`
- `src/app/api/v1/organizer/festival-identity/route.ts`
- `src/app/api/v1/organizer/festivals/mine/route.ts`
- `src/app/api/v1/organizer/festivals/settings/route.ts`
- `src/app/api/v1/organizer/membership/route.ts`
- `src/app/api/v1/organizer/online-screening/playlists/[id]/route.ts`
- `src/app/api/v1/organizer/online-screening/playlists/[id]/videos/route.ts`
- `src/app/api/v1/organizer/online-screening/playlists/route.ts`
- `src/app/api/v1/organizer/online-screening/route.ts`
- `src/app/api/v1/organizer/payouts/route.ts`
- `src/app/api/v1/organizer/refunds/route.ts`
- `src/app/api/v1/organizer/results/[id]/route.ts`
- `src/app/api/v1/organizer/results/route.ts`
- `src/app/api/v1/organizer/reviews/[id]/route.ts`
- `src/app/api/v1/organizer/reviews/route.ts`
- `src/app/api/v1/organizer/streaming-plan/route.ts`
- `src/app/api/v1/organizer/submission-form/route.ts`
- `src/app/api/v1/organizer/submissions/[id]/download-request/route.ts`
- `src/app/api/v1/organizer/submissions/[id]/download/route.ts`
- `src/app/api/v1/organizer/submissions/[id]/screener/route.ts`
- `src/app/api/v1/organizer/submissions/new-count/route.ts`
- `src/app/api/v1/organizer/team-emails/log/route.ts`
- `src/app/api/v1/organizer/team-emails/recipients/route.ts`
- `src/app/api/v1/organizer/team-emails/send/route.ts`
- `src/app/api/v1/organizer/ticket-email-settings/route.ts`
- `src/app/api/v1/organizer/ticket-email-templates/route.ts`
- `src/app/api/v1/organizer/ticket-email-templates/send/route.ts`
- `src/app/api/v1/organizer/ticket-emails/log/route.ts`
- `src/app/api/v1/organizer/ticket-emails/recipients/route.ts`
- `src/app/api/v1/organizer/ticket-emails/send/route.ts`
- `src/app/api/v1/organizer/tickets/attendees/[id]/route.ts`
- `src/app/api/v1/organizer/tickets/attendees/[id]/ticket/route.ts`
- `src/app/api/v1/organizer/tickets/attendees/route.ts`
- `src/app/api/v1/organizer/tickets/new-orders-count/route.ts`
- `src/app/api/v1/organizer/tickets/pending-cancellations-count/route.ts`
- `src/app/api/v1/organizer/tickets/route.ts`
- `src/app/api/v1/organizer/tickets/types/route.ts`
- `src/app/api/v1/organizer/transactions/manual/route.ts`
- `src/app/api/v1/organizer/transactions/route.ts`
- `src/app/api/v1/organizer/wishlist/lists/route.ts`
- `src/app/api/v1/organizer/wishlist/route.ts`
- `src/app/api/v1/project-images/[file]/route.ts`
- `src/app/api/v1/projects/[id]/file-password/route.ts`
- `src/app/api/v1/projects/[id]/route.ts`
- `src/app/api/v1/projects/route.ts`
- `src/app/api/v1/public/project-otp/send/route.ts`
- `src/app/api/v1/public/project-otp/verify/route.ts`
- `src/app/api/v1/public/quick-project/route.ts`
- `src/app/api/v1/public/quick-project/video-upload/route.ts`
- `src/app/api/v1/submissions/check-duplicates/route.ts`
- `src/app/api/v1/tickets/checkout-otp/send/route.ts`
- `src/app/api/v1/tickets/checkout-otp/verify/route.ts`
- `src/app/api/v1/tickets/hold/route.ts`
- `src/app/api/v1/tickets/paypal/create-order/route.ts`
- `src/app/api/v1/tickets/purchase/route.ts`
- `src/app/api/v1/tickets/razorpay/create-order/route.ts`
- `src/app/api/v1/wishlist/favorites/route.ts`
- `src/app/api/v1/wishlist/lists/[id]/festivals/route.ts`
- `src/app/api/v1/wishlist/lists/route.ts`
- `src/app/api/v1/wishlist/route.ts`
- `src/app/cart/CartClient.tsx`
- `src/app/creator-dashboard/CreatorDashboardClient.tsx`
- `src/app/creator-dashboard/components/CreateProjectPanel.tsx`
- `src/app/creator-dashboard/components/CreatorRoleManagementPanel.tsx`
- `src/app/creator-dashboard/components/DashboardPanel.tsx`
- `src/app/creator-dashboard/components/EditProfilePanel.tsx`
- `src/app/creator-dashboard/components/MyProjectsPanel.tsx`
- `src/app/creator-dashboard/components/SubmitToFestivalPanel.tsx`
- `src/app/creator-dashboard/components/UpgradePanel.tsx`
- `src/app/creator-dashboard/components/VideoUploadField.tsx`
- `src/app/creators/[username]/components/ProfileAttachments.tsx`
- `src/app/creators/[username]/components/ProfilePageClient.tsx`
- `src/app/festivals/[slug]/components/FestivalHero.tsx`
- `src/app/festivals/[slug]/components/FestivalPageClient.tsx`
- `src/app/festivals/[slug]/components/SubmitToFestivalModal.tsx`
- `src/app/festivals/[slug]/vote/[ticketId]/VoteClient.tsx`
- `src/app/festivals/[slug]/vote/[ticketId]/page.tsx`
- `src/app/festivals/checkout/components/CheckoutClient.tsx`
- `src/app/festivals/checkout/components/StepDetails.tsx`
- `src/app/festivals/checkout/components/StepPayment.tsx`
- `src/app/festivals/checkout/components/StepReceipt.tsx`
- `src/app/festivals/checkout/components/StepTickets.tsx`
- `src/app/festivals/checkout/page.tsx`
- `src/app/festivals/components/FestivalsPageClient.tsx`
- `src/app/festivals/components/SponsoredGrid.tsx`
- `src/app/festivals/submission-checkout/SubmissionCheckoutClient.tsx`
- `src/app/help/project-media/page.tsx`
- `src/app/organizer-dashboard/OrganizerDashboardClient.tsx`
- `src/app/organizer-dashboard/components/EmailPreviewParts.tsx`
- `src/app/organizer-dashboard/components/FestivalFlagToggle.tsx`
- `src/app/organizer-dashboard/components/OrgBoxOfficePanel.tsx`
- `src/app/organizer-dashboard/components/OrgCreateTicketPanel.tsx`
- `src/app/organizer-dashboard/components/OrgDiscountWaiverPanel.tsx`
- `src/app/organizer-dashboard/components/OrgFestivalEmailPanel.tsx`
- `src/app/organizer-dashboard/components/OrgJudgesStaffEmailPanel.tsx`
- `src/app/organizer-dashboard/components/OrgLaurelCreatorPanel.tsx`
- `src/app/organizer-dashboard/components/OrgManageFestivalsPanel.tsx`
- `src/app/organizer-dashboard/components/OrgManageJudgesPanel.tsx`
- `src/app/organizer-dashboard/components/OrgMyTicketsPanel.tsx`
- `src/app/organizer-dashboard/components/OrgOnlineScreeningPanel.tsx`
- `src/app/organizer-dashboard/components/OrgPublishResultsPanel.tsx`
- `src/app/organizer-dashboard/components/OrgRoleManagementPanel.tsx`
- `src/app/organizer-dashboard/components/OrgTicketSetupPanel.tsx`
- `src/app/organizer-dashboard/components/OrgUpgradePanel.tsx`
- `src/app/organizer-dashboard/components/VideoEmbedModal.tsx`
- `src/app/organizer-dashboard/components/attendees/AttendeeDetailPage.tsx`
- `src/app/organizer-dashboard/components/attendees/RowMenu.tsx`
- `src/app/organizer-dashboard/components/navPermissionMap.ts`
- `src/app/projects/[slug]/components/ProjectPageClient.tsx`
- `src/app/projects/[slug]/page.tsx`
- `src/app/projects/components/InviteToSubmitModal.tsx`
- `src/app/projects/components/UploadProjectClient.tsx`
- `src/app/testimonials/TestimonialsPageClient.tsx`
- `src/app/tickets/components/BuyandSellCard.tsx`
- `src/app/tickets/components/DealsPopup.tsx`
- `src/components/AuthModal.tsx`
- `src/components/FestivalLogos.tsx`
- `src/components/FestivalSpotlight.tsx`
- `src/components/PlanDisplay.tsx`
- `src/components/ProjectMediaPreview.tsx`
- `src/components/TermsClient.tsx`
- `src/components/webhooks/WebhooksPanel.tsx`
- `src/context/CartContext.tsx`
- `src/context/CookieConsentContext.tsx`
- `src/hooks/usePanelRequest.ts`
- `src/hooks/useVideoReadiness.ts`
- `src/lib/activity-log.ts`
- `src/lib/auth.ts`
- `src/lib/creator-auth.ts`
- `src/lib/email-preview.ts`
- `src/lib/email-templates.ts`
- `src/lib/email-variables.ts`
- `src/lib/i18n/pages/projectDetail/ar.ts`
- `src/lib/i18n/pages/projectDetail/de.ts`
- `src/lib/i18n/pages/projectDetail/en.ts`
- `src/lib/i18n/pages/projectDetail/es.ts`
- `src/lib/i18n/pages/projectDetail/fr.ts`
- `src/lib/i18n/pages/projectDetail/ja.ts`
- `src/lib/i18n/pages/projectDetail/ko.ts`
- `src/lib/i18n/pages/projectDetail/ms.ts`
- `src/lib/i18n/pages/projectDetail/pt-BR.ts`
- `src/lib/i18n/pages/projectDetail/ru.ts`
- `src/lib/i18n/pages/projectDetail/tr.ts`
- `src/lib/i18n/pages/projectDetail/zh.ts`
- `src/lib/local-media.ts`
- `src/lib/organizer-auth.ts`
- `src/lib/plan-display.ts`
- `src/lib/project-mapper.ts`
- `src/lib/project-media-link.ts`
- `src/lib/server/booking-confirmation.ts`
- `src/lib/server/broadcast-email.ts`
- `src/lib/server/card-availability.ts`
- `src/lib/server/cart-reminders.ts`
- `src/lib/server/creator-storage.ts`
- `src/lib/server/email-otp.ts`
- `src/lib/server/festival-status-emails.ts`
- `src/lib/server/geo-currency.ts`
- `src/lib/server/home-capacity.ts`
- `src/lib/server/home-festivals.ts`
- `src/lib/server/image-grant.ts`
- `src/lib/server/payouts.ts`
- `src/lib/server/project-download.ts`
- `src/lib/server/project-image.ts`
- `src/lib/server/project-media.ts`
- `src/lib/server/project-otp.ts`
- `src/lib/server/project-password.ts`
- `src/lib/server/project-storage.ts`
- `src/lib/server/public-festivals.ts`
- `src/lib/server/refund-confirmation.ts`
- `src/lib/server/screening-upload.ts`
- `src/lib/server/team-broadcast-emails.ts`
- `src/lib/server/ticket-checkout.ts`
- `src/lib/server/ticket-pricing.ts`
- `src/lib/server/video-assets.ts`
- `src/lib/server/video-cleanup.ts`
- `src/lib/ticket-email-defaults.ts`
- `src/lib/ticket-summary.ts`
- `src/lib/useCreatorPermissions.ts`
- `src/lib/useOrganizerPermissions.ts`
- `src/lib/useWorkspaceContext.ts`
