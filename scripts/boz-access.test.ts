import { canOpenOrganizerSection } from "../src/app/organizer-dashboard/components/navPermissionMap";
import { normalizePermissions as organizerPermissions } from "../src/lib/organizer-roles";
import { projectPasswordPatch } from "../src/lib/server/project-password";
import { verifyPassword } from "better-auth/crypto";
import { planTools, plans, roles, features } from "../src/lib/plan-access";
import { checkFestivalDateOrder, resultsPublishableFrom } from "../src/lib/festival-date-rules";
import { projectEligibilityError } from "../src/lib/server/submission-eligibility";
import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { submissionWindow } from "../src/lib/festival-badge";
import { canViewCreatorProfile, creatorProfileBodySchema } from "../src/lib/creator-profile-mapper";
import { canViewProjectListing, submissionMediaAccess } from "../src/lib/server/project-file-access";
import { ADMIN_CHANNEL_IDS } from "../src/app/admin/components/channels";
import { csvFormulaSafe, toCsv } from "../src/lib/csv";
import { isValidCronRequest } from "../src/lib/server/cron-auth";
import { projectBodySchema } from "../src/lib/project-mapper";

test("profile gates deny unknown visibility and unrelated organizers", () => {
  const guest = { isOwner: false, isOrganizer: false };
  assert.equal(canViewCreatorProfile("all", guest), true);
  for (const visibility of ["private", "festival", "unknown"]) {
    assert.equal(canViewCreatorProfile(visibility, guest), false);
    assert.equal(canViewCreatorProfile(visibility, { ...guest, isOwner: true }), true);
  }
  assert.equal(canViewCreatorProfile("festival", { ...guest, isOrganizer: true }), true);
  assert.equal(canViewCreatorProfile("private", { ...guest, isOrganizer: true }), false);
});

test("direct file-password and listing routes share the publication boundary", () => {
  const project = { creatorId: "a", visibility: "public", suspended: false, creator: { suspended: false, deletionScheduledAt: null } };
  assert.ok(canViewProjectListing(project));
  assert.ok(!canViewProjectListing(project, { id: "b", role: "creator" }));
  for (const visibility of ["private", "festival", "draft"]) {
    assert.ok(!canViewProjectListing({ ...project, visibility }));
    assert.ok(canViewProjectListing({ ...project, visibility }, { id: "a" }));
  }
  assert.ok(!canViewProjectListing({ ...project, suspended: true }));
  assert.ok(!canViewProjectListing({ ...project, creator: { ...project.creator, deletionScheduledAt: new Date() } }));
});

test("protected submissions require a valid password or current approval", () => {
  const file = { filePrivacy: "password", suspended: false };
  for (const status of ["Pending", "Revoked", "Denied"]) {
    assert.equal(submissionMediaAccess(file, "In Consideration", status), "password_required");
  }
  assert.equal(submissionMediaAccess(file, "In Consideration", "Approved"), "granted");
  assert.equal(submissionMediaAccess(file, "Withdrawn", "Approved"), "denied");
  assert.equal(submissionMediaAccess({ ...file, suspended: true }, "Selected", "Approved"), "denied");
  assert.equal(submissionMediaAccess({ ...file, filePrivacy: "private" }, "Selected"), "denied");
  assert.equal(submissionMediaAccess({ ...file, filePrivacy: "festival" }, "Selected"), "granted");
  assert.ok(!projectBodySchema.safeParse({ title: "Test", filePrivacy: "password", filePassword: "  " }).success);
});

test("admin handlers explicitly use the right permission level or require superadmin", () => {
  const root = "src/app/api/v1/admin";
  let checked = 0;
  for (const path of readdirSync(root, { recursive: true, encoding: "utf8" })) {
    if (!path.endsWith("route.ts") || path.replaceAll("\\", "/") === "me/permissions/route.ts") continue;
    const source = readFileSync(join(root, path), "utf8");
    const handlers = source.split("export async function ").slice(1);
    for (const handler of handlers) {
      const method = handler.split("(")[0];
      if (!["GET", "POST", "PUT", "PATCH", "DELETE"].includes(method)) continue;
      if (handler.includes("requireSuperAdmin()")) continue;
      const guard = handler.match(/requireChannelPermission\("([^"]+)", "(view|edit|delete)"\)/);
      assert.ok(guard, path + " " + method);
      assert.ok(ADMIN_CHANNEL_IDS.some((id) => id === guard[1]), path);
      assert.equal(guard[2], method === "GET" ? "view" : method === "DELETE" ? "delete" : "edit", path);
      checked++;
    }
  }
  assert.ok(checked >= 225);
});

test("manual closure and latest deadline control submission state independently", () => {
  const f = {
    acceptSubmissions: true, openDate: new Date("2030-02-01T00:00Z"),
    submissionCloseDate: new Date("2030-02-12T00:00Z"),
    deadlines: [{ date: new Date("2030-02-20T12:00Z") }, { date: new Date("2030-02-12T00:00Z") }],
  };
  assert.equal(submissionWindow(f, new Date("2030-01-31T23:59Z")).state, "soon");
  assert.equal(submissionWindow(f, f.openDate).state, "open");
  assert.equal(submissionWindow({ ...f, acceptSubmissions: false }, f.openDate).state, "closed");
  assert.equal(submissionWindow(f, new Date("2030-02-20T17:30:00+05:30")).state, "open");
  assert.equal(submissionWindow(f, new Date("2030-02-20T17:30:01+05:30")).state, "closed");
});

test("optional profile links allow ten web links and reject unsafe values", () => {
  const links = (url: string, n: number) => creatorProfileBodySchema.safeParse({
    socialLinks: Array.from({ length: n }, () => ({ platform: "web", url })),
  }).success;
  assert.ok(links("", 1));
  assert.ok(links("https://example.invalid", 10));
  assert.ok(!links("https://example.invalid", 11));
  assert.ok(!links("javascript:void(0)", 1));
  assert.ok(!links("malformed", 1));
});

test("ordered rounds, valid dates, same-day deadlines and voting instants", () => {
  const rounds = (...days: number[]) => days.map(day => ({ date: "2030-03-" + String(day).padStart(2, "0") }));
  assert.ok(checkFestivalDateOrder({ deadlines: rounds(4, 3, 5) }));
  assert.ok(checkFestivalDateOrder({ deadlines: rounds(1, 8), notificationDate: "2030-03-07" }));
  assert.equal(checkFestivalDateOrder({ deadlines: rounds(2, 2, 4), notificationDate: "2030-03-04" }), null);
  assert.ok(checkFestivalDateOrder({ openDate: "2029-02-29" }));
  assert.ok(checkFestivalDateOrder({ votingStart: "2030-03-01T22:00:00Z", votingEnd: "2030-03-01T23:00:00+05:30" }));
  assert.equal(resultsPublishableFrom({ eventEndDate: "2030-03-01", votingEndAt: new Date("2030-03-02T12:00:00+05:30") })?.toISOString(), "2030-03-02T06:30:00.000Z");
  assert.equal(resultsPublishableFrom({ eventEndDate: "2030-03-01" })?.toISOString(), "2030-03-02T00:00:00.000Z");
});

test("category origin and completion year eligibility", () => {
  const rule = { projectOriginCountry: "India", projectOriginCity: "New Delhi", completionDate: "2025-01-01", runtimeType: null, runtimeValue: null, runtimeMax: null };
  const project = { country: " india ", city: "NEW   DELHI", completionYear: "2025", runtime: null };
  assert.equal(projectEligibilityError(rule, project), null);
  assert.equal(projectEligibilityError(rule, { ...project, city: null })?.code, "ORIGIN_INELIGIBLE");
  assert.equal(projectEligibilityError(rule, { ...project, country: "Canada" })?.code, "ORIGIN_INELIGIBLE");
  assert.equal(projectEligibilityError(rule, { ...project, completionYear: "2024" })?.code, "COMPLETION_INELIGIBLE");
});

test("workspace rules only disable the selected role, plan and tool and preserve the Premium floor", () => {
  for (const role of roles) for (const plan of plans) for (const feature of features) {
    const granted = planTools(role, plan, [{ role, plan, feature, enabled: true }]);
    assert.equal(granted.includes(feature), plan === "premium" || feature === "design-services");
    const disabled = [{ role, plan, feature, enabled: false }];
    assert.deepEqual(planTools(role, plan, disabled), granted.filter(item => item !== feature));
    const other = role === "creator" ? "organizer" : "creator";
    assert.deepEqual(planTools(other, plan, disabled), granted);
    const adjacent = plan === "premium" ? "free" : "premium";
    assert.deepEqual(planTools(role, adjacent, disabled), planTools(role, adjacent, []));
  }
});

test("project password writes preserve blanks, clear disabled protection and never store the entered value", async () => {
  assert.deepEqual(await projectPasswordPatch("password", " "), {});
  assert.deepEqual(await projectPasswordPatch("private", "unused"), { filePassword: null });
  const fixture = "temporary local test input";
  const first = await projectPasswordPatch("password", fixture);
  const second = await projectPasswordPatch("password", fixture);
  assert.ok(first.filePassword && second.filePassword && first.filePassword !== second.filePassword);
  assert.ok(await verifyPassword({ hash: first.filePassword.slice("boz-file:v1:".length), password: fixture }));
});

test("organizer direct links use the sidebar policy including owner-only billing", () => {
  const viewer = organizerPermissions({ finance: "view", settings: "manage" });
  assert.equal(canOpenOrganizerSection("transactions", viewer), true);
  assert.equal(canOpenOrganizerSection("add-transaction", viewer), false);
  assert.equal(canOpenOrganizerSection("add-transaction", organizerPermissions({ finance: "manage" })), true);
  assert.equal(canOpenOrganizerSection("reviews", viewer), false);
  assert.equal(canOpenOrganizerSection("festival-history", viewer), false);
  assert.equal(canOpenOrganizerSection("festival-history", organizerPermissions({ festivals: "view" })), true);
  assert.equal(canOpenOrganizerSection("dashboard", viewer), true);
  for (const route of ["upgrade", "upgrade-checkout", "invite-credits-checkout", "wishlist", "edit-profile", "accounts-setup", "ticket-setup", "judges-staff-email"] as const) {
    assert.equal(canOpenOrganizerSection(route, viewer), false);
    assert.equal(canOpenOrganizerSection(route, null), true);
  }
});

test("destructive festival archive download, reset and save handlers remain owner-only", () => {
  for (const file of [
    "src/app/api/v1/organizer/festivals/archives/[id]/download/route.ts",
    "src/app/api/v1/organizer/festivals/archive-and-reset/route.ts",
  ]) {
    const source = readFileSync(file, "utf8");
    assert.ok(source.includes("requireOrganizer()"), file);
    assert.ok(!source.includes("requireOrganizerAccess("), file);
  }
  const mine = readFileSync("src/app/api/v1/organizer/festivals/mine/route.ts", "utf8");
  const putHandler = mine.split("export async function PUT")[1];
  assert.ok(putHandler && putHandler.includes("requireOrganizer()"));
  const archives = readFileSync("src/app/api/v1/organizer/festivals/archives/route.ts", "utf8");
  assert.ok(!archives.includes("backupFilename"));
});

test("delegated creative and voting routes check owner plan and role permissions", () => {
  for (const file of [
    "src/app/api/v1/organizer/laurels/route.ts",
    "src/app/api/v1/organizer/laurels/config/route.ts",
    "src/app/api/v1/organizer/ads/config/route.ts",
    "src/app/api/v1/organizer/certificates/config/route.ts",
    "src/app/api/v1/organizer/certificates/rules/route.ts",
    "src/app/api/v1/organizer/voting/route.ts",
  ]) {
    const source = readFileSync(file, "utf8");
    assert.ok(source.includes("requireOrganizerProAccess("), file);
    assert.ok(!source.includes("requireOrganizerProOrAbove("), file);
  }
  const laurels = readFileSync("src/app/api/v1/organizer/laurels/route.ts", "utf8");
  assert.ok(laurels.includes("isOwner ? { creatorEmail: s.creator.email }"));
});

test("prize awards stay owner-only and only subtract USD wallet credit for USD prizes", () => {
  for (const file of [
    "src/app/api/v1/organizer/submissions/[id]/award-prize/route.ts",
    "src/app/api/v1/organizer/submissions/[id]/award-prize/paypal/create-order/route.ts",
    "src/app/api/v1/organizer/submissions/[id]/award-prize/razorpay/create-order/route.ts",
  ]) {
    const source = readFileSync(file, "utf8");
    assert.ok(source.includes("requireOrganizer()"), file);
    assert.ok(!source.includes("requireOrganizerAccess("), file);
  }
  const earnings = readFileSync("src/lib/server/creator-earnings.ts", "utf8");
  const matches = earnings.match(/getWalletCredit\(organizerId, "organizer"\)/g) ?? [];
  assert.ok(matches.length >= 2);
  for (const line of earnings.split(/\r?\n/)) {
    if (line.includes('getWalletCredit(organizerId, "organizer")')) {
      assert.ok(line.includes('currency === "USD"'), line);
    }
  }
  assert.ok(!earnings.includes("?? 1"));
  const donations = readFileSync("src/lib/server/festival-donations.ts", "utf8");
  assert.ok(donations.includes("RATE_UNAVAILABLE"));
  assert.ok(!donations.includes("?? 1"));
  const donatePaypal = readFileSync("src/app/api/v1/festivals/donate/paypal/create-order/route.ts", "utf8");
  assert.ok(!donatePaypal.includes("?? 1"));
  const marketingCheckout = readFileSync("src/lib/server/marketing-checkout.ts", "utf8");
  assert.ok(marketingCheckout.includes("RATE_UNAVAILABLE") && !marketingCheckout.includes("?? 1"));
  const membershipActions = readFileSync("src/lib/server/membership-actions.ts", "utf8");
  assert.ok(membershipActions.includes("RATE_UNAVAILABLE") && !membershipActions.includes("?? 1"));
  const payouts = readFileSync("src/lib/server/payouts.ts", "utf8");
  assert.ok(payouts.includes("PayoutRateUnavailableError") && !payouts.includes("?? 1"));
  const adminRefund = readFileSync("src/app/api/v1/admin/refund-requests/[id]/route.ts", "utf8");
  assert.ok(adminRefund.includes("RATE_UNAVAILABLE") && !adminRefund.includes("?? 1"));
  const upgradeQuote = readFileSync("src/app/api/v1/marketing/upgrade-quote/route.ts", "utf8");
  assert.ok(upgradeQuote.includes('role === "organizer" && creatorId !== session!.user.id'));
  const submissionsCreate = readFileSync("src/app/api/v1/submissions/route.ts", "utf8");
  assert.ok(submissionsCreate.includes("RATE_UNAVAILABLE") && !submissionsCreate.includes("?? 1"));
});

test("bundled upgrade fees stay synchronized with PLAN_PRICING and getMembershipStatus aligns with User plan", async () => {
  const { PLAN_PRICING } = await import("../src/lib/membership");
  const { MEMBERSHIP_UPGRADE_PRICE } = await import("../src/lib/membership-pricing");
  assert.equal(MEMBERSHIP_UPGRADE_PRICE.Pro, PLAN_PRICING.pro.monthly);
  assert.equal(MEMBERSHIP_UPGRADE_PRICE.Premium, PLAN_PRICING.premium.monthly);
  const actions = readFileSync("src/lib/server/membership-actions.ts", "utf8");
  assert.ok(actions.includes("fallbackPlanId"));
});

test("screening-access checks Confirmed on reopen, claims atomically, and disables caching", () => {
  const screening = readFileSync("src/app/api/v1/festivals/[slug]/screening-access/route.ts", "utf8");
  assert.ok(screening.includes('screeningAccessToken: parsed.data.accessToken, status: "Confirmed"'));
  assert.ok(screening.includes("ticketOrder.updateMany("));
  assert.ok(screening.includes("private, no-store"));
  for (const file of [
    "src/app/api/v1/festivals/[slug]/watch-playlist/[playlistId]/route.ts",
    "src/app/api/v1/organizer/download-requests/route.ts",
    "src/app/api/v1/organizer/submissions/route.ts",
    "src/app/api/v1/judge/submissions/route.ts",
  ]) {
    assert.ok(readFileSync(file, "utf8").includes("private, no-store"), file);
  }
});

test("Super Admin commercial policies, dynamic refund math, and live upgrade pricing", async () => {
  const { computeTicketRefund, getCancellationEligibility } = await import("../src/lib/ticket-cancellation");
  assert.deepEqual(
    computeTicketRefund(100, { ticketProtection: false, refundRate: 0.5, processingFeeRate: 0.1 }),
    { refund: 40, cancellationFee: 50, processingFee: 10 },
  );
  assert.deepEqual(
    computeTicketRefund(100, { ticketProtection: true, refundRate: 1, processingFeeRate: 0.25 }),
    { refund: 100, cancellationFee: 0, processingFee: 0 },
  );
  const createdAt = new Date("2026-01-01T00:00:00Z");
  const eventStartDate = new Date("2026-02-01T00:00:00Z");
  assert.equal(
    getCancellationEligibility({
      ticketProtection: false,
      createdAt,
      eventStartDate,
      now: new Date("2026-01-05T00:00:00Z"),
      nonProtectedWindowHours: 168,
    }).eligible,
    true,
  );
  assert.equal(
    getCancellationEligibility({
      ticketProtection: false,
      createdAt,
      eventStartDate,
      now: new Date("2026-01-05T00:00:00Z"),
      nonProtectedWindowHours: 24,
    }).eligible,
    false,
  );
  assert.equal(
    getCancellationEligibility({
      ticketProtection: true,
      createdAt,
      eventStartDate,
      now: new Date("2026-01-20T00:00:00Z"),
      protectedWindowDaysBeforeEvent: 14,
    }).eligible,
    false,
  );
  const policyRoute = readFileSync("src/app/api/v1/admin/policies/route.ts", "utf8");
  assert.ok(policyRoute.includes("requireSuperAdmin()") && policyRoute.includes("private, no-store"));
  for (const file of [
    "src/app/api/v1/submissions/paypal/create-order/route.ts",
    "src/app/api/v1/submissions/razorpay/create-order/route.ts",
    "src/app/api/v1/submissions/route.ts",
  ]) {
    const src = readFileSync(file, "utf8");
    assert.ok(src.includes('getMembershipPricing("creator")') && !src.includes("MEMBERSHIP_UPGRADE_PRICE"), file);
  }
  for (const file of [
    "src/app/cart/CartClient.tsx",
    "src/app/festivals/submission-checkout/SubmissionCheckoutClient.tsx",
    "src/app/festivals/[slug]/components/SubmitToFestivalModal.tsx",
  ]) {
    const src = readFileSync(file, "utf8");
    assert.ok(src.includes("useCreatorUpgradePrices") && !src.includes("MEMBERSHIP_UPGRADE_PRICE"), file);
  }
});

test("storage quota, festival publish limit, streaming purchase, and account purge enforce locks and rechecks", () => {
  const creatorStorage = readFileSync("src/lib/server/creator-storage.ts", "utf8");
  assert.ok(creatorStorage.includes("project-pending") && creatorStorage.includes("pendingMB"));
  const videoAssets = readFileSync("src/lib/server/video-assets.ts", "utf8");
  assert.ok(videoAssets.includes("FOR UPDATE") && videoAssets.includes("StorageQuotaExceededError"));
  const videoCleanup = readFileSync("src/lib/server/video-cleanup.ts", "utf8");
  assert.ok(videoCleanup.includes("STALE_PENDING_RESERVATION_MS") && videoCleanup.includes("project-pending"));
  const mineRoute = readFileSync("src/app/api/v1/organizer/festivals/mine/route.ts", "utf8");
  assert.ok(mineRoute.includes("FestivalLimitError") && mineRoute.includes("FOR UPDATE"));
  const streamingPurchase = readFileSync("src/app/api/v1/organizer/streaming-plan/purchase/route.ts", "utf8");
  assert.ok(
    streamingPurchase.includes("confirmRazorpayCapture") &&
      streamingPurchase.includes("PAYMENT_ALREADY_USED") &&
      streamingPurchase.includes("FOR UPDATE") &&
      streamingPurchase.includes("increment:"),
  );
  const accountDeletion = readFileSync("src/lib/server/account-deletion.ts", "utf8");
  assert.ok(accountDeletion.includes("fresh.isAdmin") && accountDeletion.includes("liveFestivals > 0") && accountDeletion.includes("skipped"));
});

test("invoice PDFs, transactions ledgers, and event-type caps enforce privacy headers and explicit errors", () => {
  for (const file of [
    "src/app/api/v1/organizer/membership/invoice/[id]/route.ts",
    "src/app/api/v1/creator/membership/invoice/[id]/route.ts",
    "src/app/api/v1/marketing/bookings/[id]/invoice/route.ts",
    "src/app/api/v1/submissions/[id]/invoice/route.ts",
    "src/app/api/v1/tickets/[id]/invoice/route.ts",
  ]) {
    const src = readFileSync(file, "utf8");
    assert.ok(src.includes("private, no-store") && src.includes("nosniff"), file);
  }
  const mktInvoice = readFileSync("src/app/api/v1/marketing/bookings/[id]/invoice/route.ts", "utf8");
  assert.ok(mktInvoice.includes("isTeamMember") && mktInvoice.includes('role: "creator"'));
  for (const file of [
    "src/app/api/v1/organizer/transactions/route.ts",
    "src/app/api/v1/creator/transactions/route.ts",
  ]) {
    assert.ok(readFileSync(file, "utf8").includes("private, no-store"), file);
  }
  const mineRoute = readFileSync("src/app/api/v1/organizer/festivals/mine/route.ts", "utf8");
  assert.ok(mineRoute.includes("EVENT_TYPE_LIMIT_REACHED") && !mineRoute.includes("eventSubTypes.slice("));
  const nextConfig = readFileSync("next.config.ts", "utf8");
  for (const prefix of [
    "/api/v1/admin/:path*",
    "/api/v1/organizer/:path*",
    "/api/v1/creator/:path*",
    "/api/v1/judge/:path*",
    "/api/v1/account/:path*",
    "/api/auth/:path*",
  ]) {
    assert.ok(nextConfig.includes(prefix), prefix);
  }
  assert.ok(nextConfig.includes("private, no-store") && nextConfig.includes("nosniff"));
});

test("high-traffic admin panels surface load, detail, and mutation failures with Retry", () => {
  for (const file of [
    "src/app/admin/components/AdminPayoutsPanel.tsx",
    "src/app/admin/components/AdminCreatorPayoutsPanel.tsx",
  ]) {
    const src = readFileSync(file, "utf8");
    assert.ok(
      src.includes("failed || !data") &&
        src.includes("failed || !rows") &&
        src.includes("failedItems[0]?.message") &&
        src.includes("actionError") &&
        src.includes("Retry"),
      file,
    );
  }
  for (const file of [
    "src/app/admin/components/AdminRefundsPanel.tsx",
    "src/app/admin/components/AdminSubmissionsPanel.tsx",
  ]) {
    const src = readFileSync(file, "utf8");
    assert.ok(src.includes("loadError") && src.includes("r.ok") && src.includes("Retry"), file);
  }
  for (const file of [
    "src/app/admin/components/AdminFestivalsPanel.tsx",
    "src/app/admin/components/AdminDonationsPanel.tsx",
  ]) {
    const src = readFileSync(file, "utf8");
    assert.ok(
      src.includes("loadError") &&
        src.includes("actionError") &&
        src.includes("Retry") &&
        !src.includes("window.alert"),
      file,
    );
  }
  const festivals = readFileSync("src/app/admin/components/AdminFestivalsPanel.tsx", "utf8");
  assert.ok(festivals.includes("detailError") && festivals.includes("Back to Festivals"));
});

test("all remaining 29 SkeletonList Admin panels expose loadError and Retry", () => {
  for (const name of [
    "AdminAccreditationTypesPanel.tsx",
    "AdminActivityLogsPanel.tsx",
    "AdminAdminLogsPanel.tsx",
    "AdminAutoMembershipPanel.tsx",
    "AdminBrandLogosPanel.tsx",
    "AdminCartSuggestionsPanel.tsx",
    "AdminCategoryPagesPanel.tsx",
    "AdminChatbotPanel.tsx",
    "AdminCreatorsPanel.tsx",
    "AdminDashboardBannersPanel.tsx",
    "AdminDashboardPanel.tsx",
    "AdminDeadlineWaiversPanel.tsx",
    "AdminDesignCatalogPanel.tsx",
    "AdminDesignServicesPanel.tsx",
    "AdminEventTaxonomyPanel.tsx",
    "AdminFeedbackPanel.tsx",
    "AdminInviteCreditPurchasesPanel.tsx",
    "AdminMarketingRequestsPanel.tsx",
    "AdminMembershipCouponsPanel.tsx",
    "AdminMembershipsPanel.tsx",
    "AdminNewsPanel.tsx",
    "AdminPartnersPanel.tsx",
    "AdminProjectTaxonomyPanel.tsx",
    "AdminRolesPanel.tsx",
    "AdminSocialMediaPanel.tsx",
    "AdminSponsorshipsPanel.tsx",
    "AdminTestimonialsPanel.tsx",
    "AdminUrlChangeRequestsPanel.tsx",
    "AdminVerificationsPanel.tsx",
  ]) {
    const src = readFileSync(`src/app/admin/components/${name}`, "utf8");
    assert.ok(src.includes("loadError") && src.includes("Retry"), name);
  }
});

test("remaining Admin, Organizer, and Creator panels expose explicit errors and Retry", () => {
  for (const file of [
    "src/app/admin/components/AdminAlertsPanel.tsx",
    "src/app/admin/components/AdminFeaturedContentPanel.tsx",
    "src/app/admin/components/AdminReviewCriteriaPanel.tsx",
    "src/app/admin/components/AdminSupportPanel.tsx",
    "src/app/admin/components/AdminWalletPanel.tsx",
    "src/app/organizer-dashboard/components/OrgReviewsPanel.tsx",
    "src/app/creator-dashboard/components/LaurelsPanel.tsx",
    "src/app/creator-dashboard/components/PayoutsPanel.tsx",
    "src/app/creator-dashboard/components/ResultsPanel.tsx",
    "src/app/creator-dashboard/components/TransactionsPanel.tsx",
    "src/app/creator-dashboard/components/WithdrawPanel.tsx",
  ]) {
    const src = readFileSync(file, "utf8");
    assert.ok((src.includes("loadError") || src.includes("historyError")) && src.includes("Retry"), file);
  }
  const checkout = readFileSync("src/app/organizer-dashboard/components/InviteCreditCheckoutPanel.tsx", "utf8");
  assert.ok(checkout.includes("plansError") && checkout.includes("Retry"));
});

test("Batch 83 enforces FX fail-closed refunds, safe errors, and honest UI mutation feedback", () => {
  const refundsRoute = readFileSync("src/app/api/v1/organizer/refunds/route.ts", "utf8");
  assert.ok(
    refundsRoute.includes("RATE_UNAVAILABLE") &&
      refundsRoute.includes("private, no-store") &&
      !refundsRoute.includes("?? 1"),
  );
  const ticketsRoute = readFileSync("src/app/api/v1/organizer/tickets/route.ts", "utf8");
  assert.ok(ticketsRoute.includes('festival.currency === "USD" ? 1 : await getExchangeRate("USD", festival.currency)'));
  assert.ok(!ticketsRoute.includes("?? 1"));

  const setPw = readFileSync("src/app/api/v1/account/set-password/route.ts", "utf8");
  assert.ok(!setPw.includes("const message = err instanceof Error ? err.message"));
  const archiveReset = readFileSync("src/app/api/v1/organizer/festivals/archive-and-reset/route.ts", "utf8");
  assert.ok(!archiveReset.includes("err instanceof Error ? err.message"));

  const submissions = readFileSync("src/app/creator-dashboard/components/SubmissionsPanel.tsx", "utf8");
  assert.ok(
    submissions.includes("loadError") &&
      submissions.includes("reviewError") &&
      submissions.includes("actionError") &&
      !submissions.includes("has been submitted.") &&
      submissions.includes("Retry"),
  );
  for (const file of [
    "src/app/creator-dashboard/components/TicketsPanel.tsx",
    "src/app/creator-dashboard/components/ReviewsPanel.tsx",
    "src/app/organizer-dashboard/components/OrgDownloadApprovalsPanel.tsx",
    "src/app/organizer-dashboard/components/OrgOnlineScreeningPanel.tsx",
  ]) {
    const src = readFileSync(file, "utf8");
    assert.ok(src.includes("loadError") && src.includes("Retry"), file);
  }
  const results = readFileSync("src/app/creator-dashboard/components/ResultsPanel.tsx", "utf8");
  assert.ok(results.includes('src={downloadResult.certificateUrl} alt=""'));
});

test("Batch 84 finance, payout, payment-setup, marketing, and home-search panels guard errors and prevent blank-overwrite", () => {
  for (const file of [
    "src/app/organizer-dashboard/components/OrgRefundsPanel.tsx",
    "src/app/organizer-dashboard/components/OrgExpensesPanel.tsx",
    "src/app/organizer-dashboard/components/OrgFinanceOverviewPanel.tsx",
    "src/app/organizer-dashboard/components/OrgPayoutsPanel.tsx",
    "src/app/creator-dashboard/components/PaymentSetupPanel.tsx",
    "src/app/creator-dashboard/components/ReportsPanel.tsx",
    "src/components/dashboard/MarketingServicesPanel.tsx",
  ]) {
    const src = readFileSync(file, "utf8");
    assert.ok(src.includes("loadError") && src.includes("Retry"), file);
  }
  const paymentSetup = readFileSync("src/app/creator-dashboard/components/PaymentSetupPanel.tsx", "utf8");
  assert.ok(paymentSetup.includes("disabled={loading || saving || !!loadError}"));
  const marketing = readFileSync("src/components/dashboard/MarketingServicesPanel.tsx", "utf8");
  assert.ok(!marketing.includes("window.alert"));
  const home = readFileSync("src/app/admin/components/AdminHomeManagementPanel.tsx", "utf8");
  assert.ok(home.includes("searchError"));
});

test("Batch 85 wishlists, accounts setup, notifications, judging variants, and submissions export guard errors", () => {
  for (const file of [
    "src/app/creator-dashboard/components/WishlistPanel.tsx",
    "src/app/organizer-dashboard/components/OrgWishlistPanel.tsx",
  ]) {
    const src = readFileSync(file, "utf8");
    assert.ok(src.includes("loadError") && src.includes("actionError") && src.includes("Retry"), file);
  }
  const accounts = readFileSync("src/app/organizer-dashboard/components/OrgAccountsSetupPanel.tsx", "utf8");
  assert.ok(accounts.includes("settingsLoadError") && accounts.includes("disabled={saving || loadingSettings || !!settingsLoadError}") && accounts.includes("Retry"));
  for (const file of [
    "src/app/organizer-dashboard/components/OrgNotificationsPanel.tsx",
    "src/app/creator-dashboard/components/NotificationsPanel.tsx",
  ]) {
    const src = readFileSync(file, "utf8");
    assert.ok(src.includes("loadError") && src.includes("saveError") && src.includes("disabled={saving || loading || !!loadError}") && src.includes("Retry"), file);
  }
  const judges = readFileSync("src/app/organizer-dashboard/components/OrgManageJudgesPanel.tsx", "utf8");
  assert.ok(judges.includes("Could not load judging form variants."));
  const subs = readFileSync("src/app/creator-dashboard/components/SubmissionsPanel.tsx", "utf8");
  assert.ok(subs.includes("exportCsv(headers, rows") && subs.includes("exportError") && !subs.includes("alert(`Exported submissions list"));
});

test("Batch 86 core organizer ledgers fail closed on missing FX rates and support panels avoid alert()", () => {
  const expenses = readFileSync("src/lib/server/organizer-expenses.ts", "utf8");
  assert.ok(expenses.includes("OrganizerExpenseRateUnavailableError") && !expenses.includes("?? 1"));
  const txns = readFileSync("src/lib/server/organizer-transactions.ts", "utf8");
  assert.ok(txns.includes("OrganizerTransactionRateUnavailableError") && !txns.includes("?? 1"));
  for (const file of [
    "src/app/api/v1/organizer/expenses/route.ts",
    "src/app/api/v1/organizer/transactions/route.ts",
    "src/app/api/v1/organizer/on-demand-payout/route.ts",
    "src/app/api/v1/admin/refund-requests/route.ts",
  ]) {
    const src = readFileSync(file, "utf8");
    assert.ok(src.includes("RateUnavailableError") && src.includes("err.code") && src.includes("503") && src.includes("private, no-store"), file);
  }
  const payouts = readFileSync("src/lib/server/payouts.ts", "utf8");
  assert.ok(payouts.includes("OrganizerTransactionRateUnavailableError"));
  const shared = readFileSync("src/app/organizer-dashboard/components/orgTransactionsShared.tsx", "utf8");
  assert.ok(shared.includes("loadError") && shared.includes("reload"));
  for (const file of [
    "src/app/organizer-dashboard/components/OrgTransactionsPanel.tsx",
    "src/app/organizer-dashboard/components/OrgReportsPanel.tsx",
  ]) {
    const src = readFileSync(file, "utf8");
    assert.ok((src.includes("loadError") || src.includes("txnError")) && src.includes("Retry"), file);
  }
  for (const file of [
    "src/app/creator-dashboard/components/SupportPanel.tsx",
    "src/app/organizer-dashboard/components/OrgSupportPanel.tsx",
  ]) {
    const src = readFileSync(file, "utf8");
    assert.ok(src.includes("replyError") && !src.includes("alert("), file);
  }
});

test("Batch 87 judge dashboard, score form, account roles, and my projects guard errors and stale forms", () => {
  const judgeDash = readFileSync("src/app/judge-dashboard/JudgeDashboardClient.tsx", "utf8");
  assert.ok(judgeDash.includes("loadError") && judgeDash.includes("Retry"));
  const scoreForm = readFileSync("src/app/judge-dashboard/components/JudgeScoreFormPanel.tsx", "utf8");
  assert.ok(
    scoreForm.includes("formError") &&
      scoreForm.includes("}, [submission.id]);") &&
      scoreForm.includes("Retry") &&
      scoreForm.includes("Couldn't reach the server to save your score."),
  );
  const roles = readFileSync("src/app/account/AccountRolesClient.tsx", "utf8");
  assert.ok(roles.includes("loadError") && roles.includes("switchError") && roles.includes("Retry"));
  const myProjects = readFileSync("src/app/creator-dashboard/components/MyProjectsPanel.tsx", "utf8");
  assert.ok(myProjects.includes("loadError") && myProjects.includes("Retry"));
});

test("Batch 88 protects all non-prefixed private API namespaces with private no-store and sandboxes uploads", () => {
  const nextConfig = readFileSync("next.config.ts", "utf8");
  for (const src of [
    "/api/v1/projects/me",
    "/api/v1/submissions/:path*",
    "/api/v1/tickets/:path*",
    "/api/v1/wishlist/:path*",
    "/api/v1/notifications/:path*",
    "/api/v1/notification-preferences/:path*",
    "/api/v1/reviews/me",
    "/api/v1/support/:path*",
    "/api/v1/download-requests/:path*",
    "/api/v1/dashboard-access/:path*",
    "/api/v1/project-images/:path*",
    "/api/v1/marketing/bookings/:path*",
    "/api/v1/webhooks/:path*",
    "/api/v1/festivals/:slug/ticket/:path*",
    "/api/v1/festivals/donate/:path*",
    "/api/v1/public/check-email",
    "/api/v1/public/quick-project/:path*",
  ]) {
    assert.ok(nextConfig.includes(`"${src}"`), src);
  }
  const uploads = readFileSync("src/app/uploads/[...path]/route.ts", "utf8");
  assert.ok(
    uploads.includes('"X-Content-Type-Options": "nosniff"') &&
      uploads.includes("Content-Security-Policy") &&
      uploads.includes("sandbox"),
  );
});

test("Batch 89 neutralizes CSV formula injection, escapes invoice HTML, and drops GalleryMediaSection innerHTML", () => {
  assert.equal(csvFormulaSafe("-$12.50"), "-$12.50");
  assert.equal(csvFormulaSafe("-25.00"), "-25.00");
  assert.equal(csvFormulaSafe("+100"), "+100");
  assert.equal(csvFormulaSafe("=CMD|' /C calc'!A0"), "'=CMD|' /C calc'!A0");
  assert.equal(csvFormulaSafe("+cmd|' /C calc'!A0"), "'+cmd|' /C calc'!A0");
  assert.equal(csvFormulaSafe("-1+cmd|' /C calc'!A0"), "'-1+cmd|' /C calc'!A0");
  assert.equal(csvFormulaSafe("@SUM(1+1)"), "'@SUM(1+1)");
  assert.equal(csvFormulaSafe("\t=1"), "'\t=1");
  const csv = toCsv([{ label: "=1+1", amt: "-$5.00" }], [
    { header: "Label", value: (r) => r.label },
    { header: "Amount", value: (r) => r.amt },
  ]);
  assert.equal(csv, 'Label,Amount\n"\'=1+1","-$5.00"');

  const invoice = readFileSync("src/app/organizer-dashboard/components/attendees/invoice.ts", "utf8");
  assert.ok(invoice.includes("function escapeHtml(") && invoice.includes("safeName") && !invoice.includes("<td>${buyerName}</td>"));
  const gallery = readFileSync("src/app/creator-dashboard/components/GalleryMediaSection.tsx", "utf8");
  assert.ok(!gallery.includes("dangerouslySetInnerHTML"));
  for (const file of [
    "src/app/creator-dashboard/components/transactionsShared.tsx",
    "src/app/organizer-dashboard/components/orgTransactionsShared.tsx",
  ]) {
    const src = readFileSync(file, "utf8");
    assert.ok(src.includes("csvFormulaSafe"), file);
  }
});

test("Batch 91 enforces constant-time cron auth, private cron headers, and Razorpay capture confirmation across all 5 remaining purchase paths", () => {
  const makeReq = (auth?: string) =>
    new Request("http://localhost:3000/api/cron/video-cleanup", {
      method: "POST",
      headers: auth ? { authorization: auth } : undefined,
    });
  assert.equal(isValidCronRequest(makeReq("Bearer test-secret"), ""), false);
  assert.equal(isValidCronRequest(makeReq("Bearer test-secret"), undefined), false);
  assert.equal(isValidCronRequest(makeReq(), "test-secret"), false);
  assert.equal(isValidCronRequest(makeReq("Basic test-secret"), "test-secret"), false);
  assert.equal(isValidCronRequest(makeReq("Bearer wrong-secret"), "test-secret"), false);
  assert.equal(isValidCronRequest(makeReq("Bearer test-secret-extra"), "test-secret"), false);
  assert.equal(isValidCronRequest(makeReq("Bearer test-secret"), "test-secret"), true);

  const nextConfig = readFileSync("next.config.ts", "utf8");
  assert.ok(nextConfig.includes('"/api/cron/:path*"'));

  const cronDirs = readdirSync("src/app/api/cron", { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
  assert.ok(cronDirs.length >= 15);
  for (const dir of cronDirs) {
    const src = readFileSync(join("src/app/api/cron", dir, "route.ts"), "utf8");
    assert.ok(src.includes("isValidCronRequest(request)"), `${dir}/route.ts missing isValidCronRequest`);
    assert.ok(!src.includes("!== `Bearer"), `${dir}/route.ts still uses string comparison`);
    assert.ok(!src.includes("=== `Bearer"), `${dir}/route.ts still uses string comparison`);
  }

  for (const file of [
    "src/app/api/v1/marketing/bookings/route.ts",
    "src/lib/server/creator-earnings.ts",
    "src/lib/server/festival-donations.ts",
    "src/lib/server/inviteCredits.ts",
    "src/lib/server/membership-actions.ts",
  ]) {
    const src = readFileSync(file, "utf8");
    assert.ok(src.includes("confirmRazorpayCapture("), `${file} missing confirmRazorpayCapture`);
  }
});

test("Batch 92 locks wallet rows, blocks payment replay without auto-refund, atomically claims prize awards, and adds nosniff to cron/auth", () => {
  const bookings = readFileSync("src/app/api/v1/marketing/bookings/route.ts", "utf8");
  assert.ok(bookings.includes('SELECT id FROM "user" WHERE id = ${userId} FOR UPDATE'));
  assert.ok(bookings.includes("paymentAlreadyUsed: true"));
  const replayIdx = bookings.indexOf("if (result.paymentAlreadyUsed)");
  const refundIdx = bookings.indexOf("issueGatewayRefund({");
  assert.ok(replayIdx > 0 && refundIdx > replayIdx, "replay check must return before auto-refund");

  const earnings = readFileSync("src/lib/server/creator-earnings.ts", "utf8");
  assert.ok(earnings.includes('SELECT id FROM "user" WHERE id = ${organizerId} FOR UPDATE'));
  assert.ok(earnings.includes('throw new PrizeAwardError(409, "PAYMENT_ALREADY_USED"'));
  assert.ok(earnings.includes("tx.submission.updateMany({") && earnings.includes("prizeCreditedAt: null"));

  const streaming = readFileSync("src/app/api/v1/organizer/streaming-plan/purchase/route.ts", "utf8");
  assert.ok(streaming.includes("paypalCaptureId ? [{ paypalCaptureId }] : []"));

  const nextConfig = readFileSync("next.config.ts", "utf8");
  assert.ok(nextConfig.includes('source: "/api/cron/:path*", headers: nosniff'));
  assert.ok(nextConfig.includes('source: "/api/auth/:path*", headers: nosniff'));
});

test("Batch 93 fixes analytics $2 parameter, protocol-relative redirect, and enforces atomic FOR UPDATE wallet mutations", () => {
  const analytics = readFileSync("src/lib/admin-analytics/shared.ts", "utf8");
  assert.ok(analytics.includes('< $2') && !analytics.includes('< $3'));

  const img = readFileSync("src/app/api/v1/festival-images/[id]/[kind]/route.ts", "utf8");
  assert.ok(img.includes('value.startsWith("/") && !value.startsWith("//")'));

  const refundRoute = readFileSync("src/app/api/v1/admin/refund-requests/[id]/route.ts", "utf8");
  assert.ok(refundRoute.includes("userIdsToLock") && refundRoute.includes("FOR UPDATE"));
  assert.ok(!refundRoute.includes("Number(buyer.creatorWalletDebt) - amount"));
  assert.ok(!refundRoute.includes("Number(organizer.organizerWalletDebt) + organizerNetClawback"));
  assert.ok(!refundRoute.includes("Number(creator.creatorWalletDebt) - amount"));

  const orgDebit = readFileSync("src/app/api/v1/organizer/wallet/debit/route.ts", "utf8");
  assert.ok(orgDebit.includes("FOR UPDATE") && orgDebit.includes("increment: delta"));
  const adminAdjust = readFileSync("src/app/api/v1/admin/wallet/adjust/route.ts", "utf8");
  assert.ok(adminAdjust.includes("FOR UPDATE") && adminAdjust.includes("increment: roundedDelta"));
  const orgWallet = readFileSync("src/lib/server/organizer-wallet.ts", "utf8");
  assert.ok(orgWallet.includes("FOR UPDATE") && orgWallet.includes("decrement: settled"));
  const refundDecisions = readFileSync("src/lib/server/refund-decisions.ts", "utf8");
  assert.ok(refundDecisions.includes("FOR UPDATE") && refundDecisions.includes("decrement: Math.round(amount * 100) / 100"));
  const inviteCredits = readFileSync("src/lib/server/inviteCredits.ts", "utf8");
  assert.ok(inviteCredits.includes("FOR UPDATE") && inviteCredits.includes("increment: Math.round(amount * 100) / 100"));
  const creatorPayouts = readFileSync("src/lib/server/creator-payouts.ts", "utf8");
  assert.ok(
    creatorPayouts.includes("tx.creatorPayoutRequest.updateMany({") &&
      creatorPayouts.includes('status: "Processing"') &&
      creatorPayouts.includes("status: request.status"),
  );
  const donations = readFileSync("src/lib/server/festival-donations.ts", "utf8");
  assert.ok(donations.includes('SELECT id FROM "user" WHERE id = ${input.session!.id} FOR UPDATE'));
});

test("Batch 98 restores Buy Projects in Footer after Design, keeps Home Buy Projects / Spotlight CTA visible, and updates terminology", () => {
  const footer = readFileSync("src/components/Footer.tsx", "utf8");
  const designIdx = footer.indexOf('href="/creative-services"');
  const buyIdx = footer.indexOf('href="/projects"', designIdx);
  assert.ok(designIdx > 0 && buyIdx > designIdx && footer.includes('t("footer.buyProjects")'));

  const dicts = readdirSync("src/lib/i18n/dictionaries").filter((f) => f.endsWith(".ts"));
  assert.equal(dicts.length, 12);
  for (const file of dicts) {
    const src = readFileSync(join("src/lib/i18n/dictionaries", file), "utf8");
    assert.ok(src.includes("buyProjects:"), `${file} missing footer.buyProjects`);
    assert.ok(src.includes("helpFaq:") && src.includes("contact:") && src.includes("cancelRefundShort:"), `${file} missing Batch 99 footer keys`);
  }

  const projects = readFileSync("src/components/Projects.tsx", "utf8");
  assert.ok(projects.includes('"/api/v1/featured/projects"'));
  assert.ok(projects.includes('href="/projects"'));
  assert.ok(!projects.includes("homeProjects.length === 0"));

  const logoGallery = readFileSync("src/components/creative/LogoButtonsGallery.tsx", "utf8");
  assert.ok(!logoGallery.includes("linking filmmakers"));
  const howItWorks = readFileSync("src/lib/i18n/pages/howItWorks/en.ts", "utf8");
  assert.ok(!howItWorks.includes("A filmmaker decides"));
});

test("Batches 99–101 deliver full embed guide, contact form, dashboard footer, and Workshop.docx taxonomy/fees/RBAC", async () => {
  const footer = readFileSync("src/components/Footer.tsx", "utf8");
  assert.ok(footer.includes('variant = "public"') && footer.includes('href="/contact"') && footer.includes("footer.helpFaq"));
  const enDict = readFileSync("src/lib/i18n/dictionaries/en.ts", "utf8");
  assert.ok(enDict.includes('refundPolicy: "Cancel & Refund Policy"') && enDict.includes('news: "Articles"'));

  const contactApi = readFileSync("src/app/api/v1/public/contact/route.ts", "utf8");
  for (const role of ["Creator", "Festival", "Attendees", "Participants", "Buyer", "Others"]) {
    assert.ok(contactApi.includes(`"${role}"`), role);
  }
  const embedGuide = readFileSync("src/app/help/project-media/page.tsx", "utf8");
  for (const host of ["Vimeo", "YouTube", "Wistia", "SoundCloud", "Audiomack", "Bandcamp", "Google Drive", "Dropbox", "OneDrive", "FOUNTAIN", "MP3"]) {
    assert.ok(embedGuide.includes(host), host);
  }

  const creatorDash = readFileSync("src/app/creator-dashboard/CreatorDashboardClient.tsx", "utf8");
  const orgDash = readFileSync("src/app/organizer-dashboard/OrganizerDashboardClient.tsx", "utf8");
  assert.ok(creatorDash.includes('<Footer variant="dashboard" />') && orgDash.includes('<Footer variant="dashboard" />'));

  const ws = await import("../src/lib/workshops/constants");
  assert.equal(ws.WORKSHOP_STATUSES.length, 15);
  assert.equal(ws.WORKSHOP_CATEGORIES.length, 26);
  assert.equal(ws.WORKSHOP_FORMATS.length, 25);
  assert.equal(ws.WORKSHOP_SKILL_LEVELS.length, 6);
  assert.equal(ws.WORKSHOP_MODES.length, 4);
  assert.equal(ws.WORKSHOP_ADDITIONAL_QUESTIONS.length, 7);
  assert.equal(ws.WORKSHOP_CERTIFICATE_TYPES.length, 3);
  assert.equal(ws.WORKSHOP_CERTIFICATE_RULES.length, 7);

  assert.equal(ws.canTransitionWorkshopStatus("draft", "submitted_for_review", "provider"), true);
  assert.equal(ws.canTransitionWorkshopStatus("draft", "settled", "provider"), false);
  assert.equal(ws.canTransitionWorkshopStatus("submitted_for_review", "approved", "admin"), true);

  const freeFees = ws.calculateWorkshopFees({ subtotal: 0 });
  assert.equal(freeFees.platformCommission, 0);
  assert.equal(freeFees.processingFee, 0);
  const paidFees = ws.calculateWorkshopFees({ subtotal: 100 });
  assert.equal(paidFees.platformCommission, 15);
  assert.equal(paidFees.processingFee, 3.3);
  assert.equal(paidFees.netProviderAmount, 81.7);

  const bookRoute = readFileSync("src/app/api/v1/workshops/[slug]/book/route.ts", "utf8");
  assert.ok(bookRoute.includes("FOR UPDATE") && bookRoute.includes("DUPLICATE_BOOKING"));
  const adminWs = readFileSync("src/app/api/v1/admin/workshops/route.ts", "utf8");
  assert.ok(adminWs.includes('requireChannelPermission("workshops"'));
  const channels = readFileSync("src/app/admin/components/channels.ts", "utf8");
  assert.ok(channels.includes('id: "workshops"'));
  const nextConfig = readFileSync("next.config.ts", "utf8");
  assert.ok(nextConfig.includes('"/api/v1/public/contact"') && nextConfig.includes('"/api/v1/workshops/:slug/book"'));
});

test("Batch 102 delivers DCP guide, live-DB Help Center / FAQ, Rent/Sale prerequisite panel, Mongo Health card, and Workshop transfer/cancel APIs", () => {
  const dcp = readFileSync("src/app/dcp-required/page.tsx", "utf8");
  for (const term of ["SMPTE ST 429", "JPEG 2000", "2048×1080", "KDM", "48 kHz / 24-bit"]) {
    assert.ok(dcp.includes(term), term);
  }
  const help = readFileSync("src/components/help/HelpCenterClient.tsx", "utf8");
  assert.ok(help.includes('"/api/v1/public/chatbot"') && help.includes("loadError") && help.includes("Retry"));
  assert.ok(readFileSync("src/app/help/page.tsx", "utf8").includes("<HelpCenterClient"));

  const footer = readFileSync("src/components/Footer.tsx", "utf8");
  assert.ok(footer.includes('href="/dcp-required"') && footer.includes('href="/help"'));

  const rentSale = readFileSync("src/app/creator-dashboard/components/ProjectRentSalePanel.tsx", "utf8");
  assert.ok(rentSale.includes('"/api/v1/projects/me"') && rentSale.includes("Bilateral Sale / Rent Escrow Agreement Pending Approval") && rentSale.includes("Retry"));

  const mongoCard = readFileSync("src/app/admin/components/AdminMongoHealthCard.tsx", "utf8");
  assert.ok(mongoCard.includes('"/api/v1/admin/mongodb/health"') && mongoCard.includes("activeDriver"));
  assert.ok(readFileSync("src/app/admin/components/AdminDashboardPanel.tsx", "utf8").includes("<AdminMongoHealthCard"));

  const transfer = readFileSync("src/app/api/v1/workshops/[slug]/transfer/route.ts", "utf8");
  assert.ok(transfer.includes("TRANSFER_NOT_ALLOWED") && transfer.includes("allowTransfer"));
  const cancel = readFileSync("src/app/api/v1/workshops/[slug]/cancel/route.ts", "utf8");
  assert.ok(cancel.includes("refund_requested") && cancel.includes("updateMany"));
  const nextConfig = readFileSync("next.config.ts", "utf8");
  assert.ok(nextConfig.includes('"/api/v1/workshops/:slug/transfer"') && nextConfig.includes('"/api/v1/workshops/:slug/cancel"'));

  const navbar = readFileSync("src/components/Navbar.tsx", "utf8");
  assert.ok(!navbar.includes("CurrencySwitcher"));
});

test("Batch 107 keeps hero 35mm filmstrip on Home only and slim edge-to-edge filmstrip inside Footer across every page", () => {
  const footer = readFileSync("src/components/Footer.tsx", "utf8");
  const home = readFileSync("src/app/page.tsx", "utf8");
  const reel = readFileSync("src/components/CinemaFilmstripMarquee.tsx", "utf8");
  assert.ok(footer.includes('<CinemaFilmstripMarquee variant="footer"'), "Footer should mount slim footer filmstrip");
  assert.ok(home.includes('<CinemaFilmstripMarquee variant="hero"'), "Home should restore the larger hero filmstrip");
  assert.ok(home.includes("initialReelFestivals={reelFestivals}"), "Home should pass SSR festivals to Footer");
  assert.ok(reel.includes("w-full") && reel.includes("/api/v1/festivals"), "Filmstrip must stretch full-width and load live festivals across all pages");
  assert.ok(reel.includes("boz-reel-grad-${variant}-"), "Hero and footer SVG gradient IDs must be unique");
});

test("Batch 108 upgrades all invoice PDFs, report PDFs, and dashboard Excel exports to executive themed layouts and multi-sheet .xlsx", () => {
  const theme = readFileSync("src/lib/pdf-invoice-theme.ts", "utf8");
  assert.ok(theme.includes("renderExecutiveInvoicePdf") && theme.includes("renderExecutiveReportPdf"));
  assert.ok(theme.includes("pdfSafeSymbol") && theme.includes("didParseCell"));

  for (const file of [
    "src/lib/server/submission-invoice-pdf.ts",
    "src/lib/server/ticket-invoice-pdf.ts",
    "src/lib/server/membership-invoice-pdf.ts",
    "src/lib/server/marketing-invoice-pdf.ts",
    "src/lib/invoice-pdf.ts",
    "src/app/festivals/checkout/components/StepReceipt.tsx",
  ]) {
    const src = readFileSync(file, "utf8");
    assert.ok(src.includes("renderExecutiveInvoicePdf"), `${file} missing renderExecutiveInvoicePdf`);
  }

  const xlsx = readFileSync("src/lib/xlsx-export.ts", "utf8");
  assert.ok(xlsx.includes("exportTabularXlsx") && xlsx.includes("csvFormulaSafe"));
  assert.ok(xlsx.includes('"!autofilter"') && xlsx.includes('"!cols"') && xlsx.includes("summaryTotalRows"));

  for (const file of [
    "src/app/creator-dashboard/components/transactionsShared.tsx",
    "src/app/organizer-dashboard/components/orgTransactionsShared.tsx",
  ]) {
    const src = readFileSync(file, "utf8");
    assert.ok(src.includes("exportTabularXlsx") && src.includes("renderExecutiveReportPdf"), `${file} not upgraded`);
    assert.ok(src.includes('".xlsx"') && !src.includes('".xls"') && !src.includes("application/vnd.ms-excel"), `${file} still references .xls`);
    assert.ok(src.includes("csvFormulaSafe"), `${file} lost csvFormulaSafe`);
  }
  const reports = readFileSync("src/app/creator-dashboard/components/ReportsPanel.tsx", "utf8");
  assert.ok(reports.includes('ext = format === "xlsx" ? "xlsx" : format') && !reports.includes('"xls"'));
});
