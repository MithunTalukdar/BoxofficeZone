import { schemaSQL } from "./boz-schema.mjs";
// Run after npm run build with node --import tsx scripts/boz-integration.mjs
// Only a fresh, process-local PGlite database is used. No project env files.
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { randomBytes, createHmac } from "node:crypto";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { once } from "node:events";
import { createServer } from "node:net";
import { setTimeout as delay } from "node:timers/promises";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";

const require = createRequire(import.meta.url);
const host = "127.0.0.1";
async function freePort() {
  const socket = createServer().listen(0, host);
  await once(socket, "listening");
  const port = socket.address().port;
  socket.close();
  await once(socket, "close");
  return port;
}

for (const key of Object.keys(process.env)) {
  if (!/^(systemroot|path|pathext|userprofile|windir|comspec|temp|tmp|localappdata|appdata|programfiles|homedrive|homepath|number_of_processors|os|processor_architecture)$/i.test(key)) delete process.env[key];
}
for (const file of [".env", ".env.local", ".env.production", ".env.production.local"]) {
  assert.ok(!existsSync(file), "Run in a test copy without production environment files");
}
const port = await freePort();
const dbPort = await freePort();
const origin = "http://" + host + ":" + port;
const secret = () => randomBytes(32).toString("hex");
Object.assign(process.env, {
  NEXT_TELEMETRY_DISABLED: "1", BOZ_LOCAL_PGLITE: "1", BOZ_FAST_PREVIEW: "1",
  BUNNY_STORAGE_ZONE: "boz-fixture", BUNNY_STORAGE_HOST: "sg.storage.bunnycdn.com", BUNNY_STORAGE_ACCESS_KEY: secret(),
  BUNNY_STREAM_LIBRARY_ID: "8451", BUNNY_STREAM_API_KEY: secret(), BUNNY_STREAM_TOKEN_AUTH_KEY: secret(),
  PAYPAL_ENV: "sandbox", PAYPAL_CLIENT_ID: secret(), PAYPAL_CLIENT_SECRET: secret(),
  RAZORPAY_KEY_ID: secret(), RAZORPAY_KEY_SECRET: secret(),
  GOOGLE_CLIENT_ID: "test.apps.googleusercontent.com", GOOGLE_CLIENT_SECRET: secret(),
  BETTER_AUTH_SECRET: secret(), BETTER_AUTH_URL: origin,
  DATABASE_URL: "postgresql://postgres@" + host + ":" + dbPort + "/postgres",
});
const sql = await schemaSQL();
const db = await PGlite.create();
const socket = new PGLiteSocketServer({ db, host, port: dbPort, maxConnections: 10 });
let app, prisma;
let failed = false;
let stage = "schema";
let checks = 0;
const pass = (name) => console.log("PASS", ++checks, name);
try {
  await db.exec('CREATE TABLE "category_landing_page" ("slug" text PRIMARY KEY); INSERT INTO "category_landing_page" VALUES (\'workshops\');');
  await db.exec(readFileSync("prisma/migrations/20261224000100_category_footer_visibility/migration.sql", "utf8"));
  const legacy = await db.query('SELECT * FROM "category_landing_page"');
  assert.deepEqual(legacy.rows, [{ slug: "workshops", showInFooter: true }]);
  await db.exec('DROP TABLE "category_landing_page"');
  pass("footer migration retains prior links by default");
  await db.exec('CREATE TABLE "submission_payment_batch" ("id" text); INSERT INTO "submission_payment_batch" VALUES (\'legacy\');');
  await db.exec(readFileSync("prisma/migrations/20261224000200_submission_payment_claims/migration.sql", "utf8"));
  const oldOrder = await db.query('SELECT * FROM "submission_payment_batch"');
  assert.deepEqual(oldOrder.rows, [{ id: "legacy", expectedTotal: null, upgradeTier: null, upgradeClaimed: false }]);
  await db.exec('DROP TABLE "submission_payment_batch"');
  pass("old orders survive claim migration without inferred payments");
  await db.exec('CREATE TABLE "design_service_request" ("id" text PRIMARY KEY); INSERT INTO "design_service_request" VALUES (\'legacy\');');
  await db.exec(readFileSync("prisma/migrations/20261224000300_design_references_and_delivery/migration.sql", "utf8"));
  assert.equal((await db.query('SELECT * FROM "design_service_request"')).rows.length, 1);
  await db.exec('DROP TABLE "design_status_email", "design_reference", "design_service_request"');
  pass("design migration preserves existing requests");
  await db.exec(readFileSync("prisma/migrations/20261224000400_plan_access_rules/migration.sql", "utf8"));
  assert.equal((await db.query('SELECT * FROM "plan_access_rule"')).rows.length, 0);
  await db.exec('DROP TABLE "plan_access_rule"');
  pass("plan access migration keeps defaults without seeded overrides");
  await db.exec(sql);
  await socket.start();
  const lib = require("../src/lib/auth.ts");
  prisma = lib.prisma;
  const { saveInvitation } = require("../src/lib/server/inviteCredits.ts");
  const { profileViewer } = require("../src/lib/server/profile-access.ts");
  const password = secret();
  const email = (id) => id + "@example.invalid";
  const users = {};
  stage = "synthetic accounts";
  for (const id of ["creator", "organizer", "other", "member", "admin", "judge"]) {
    const result = await lib.auth.api.signUpEmail({ body: { email: email(id), name: id, password } });
    users[id] = result.user.id;
  }
  const creatorId = users.creator, organizerId = users.organizer;
  await prisma.user.update({ where: { id: creatorId }, data: { phone: "+1 (202) 555-0173" } });
  await prisma.user.updateMany({ where: { id: { in: [organizerId, users.other] } }, data: { hasOrganizerAccount: true, role: "organizer" } });
  await prisma.creatorProfile.create({ data: { userId: creatorId, username: "sample", profileVisibility: "festival", companyRegistrationNumber: "TAX-CANARY", address: "STREET-CANARY" } });
  const festival = await prisma.festival.create({ data: { organizerId, name: "Autumn Festival", slug: "autumn", eventTypes: [] } });
  const project = await prisma.project.create({ data: {
    creatorId, slug: "river", title: "River of Light", visibility: "public", filePrivacy: "password", filePassword: secret(),
    mainProjectUrl: "https://example.invalid/screener-canary", categories: [], genres: [],
  } });
  const festivalId = festival.id, projectId = project.id;
  const category = await prisma.festivalCategory.create({ data: { festivalId, name: "Shorts" } });
  const submission = await prisma.submission.create({ data: { festivalId, projectId, creatorId, organizerId, categoryId: category.id } });
  const request = await prisma.downloadRequest.create({ data: { submissionId: submission.id, organizerId, creatorId } });
  const role = await prisma.adminRole.create({ data: { name: "Reader", permissions: { create: [{ channel: "users", canView: true, canEdit: false, canDelete: false }] } } });
  await prisma.user.update({ where: { id: users.admin }, data: { isAdmin: true, adminRoleId: role.id } });
  const teamRole = await prisma.organizerRole.create({ data: { organizerId, name: "Reviewer", permissions: { submissions: "view" } } });
  const team = await prisma.organizerTeamMember.create({ data: { organizerId, roleId: teamRole.id, name: "Reader", email: email("member"), userId: users.member, status: "active" } });
  const creatorRole = await prisma.creatorRole.create({ data: { creatorId, name: "Reviewer", permissions: { projects: "view" } } });
  const creatorTeam = await prisma.creatorTeamMember.create({ data: { creatorId, roleId: creatorRole.id, name: "Reader", email: email("member"), userId: users.member, status: "active" } });
  await prisma.user.update({ where: { id: users.judge }, data: { hasJudgeAccess: true } });
  const judge = await prisma.judge.create({ data: { festivalId, name: "Judge", email: email("judge"), userId: users.judge, isActive: true, canViewProject: true } });
  await prisma.submission.update({ where: { id: submission.id }, data: { judgeId: judge.id } });
  pass("empty schema and synthetic accounts, roles, festival and project");
  stage = "ticket availability";
  const { applyTicketAvailability } = require("../src/lib/server/card-availability.ts");
  const ticket = await prisma.ticketType.create({ data: {
    festivalId, name: "Matinee", type: "free", quantity: 1, date: "2032-02-01", time: "12:00",
    salesStart: new Date("2032-01-01T09:00Z"), salesEnd: new Date("2032-01-10T09:00Z"),
  } });
  async function available(time) {
    const rows = [{ id: festivalId, hasTickets: true }];
    await applyTicketAvailability(prisma, rows, new Date(time));
    return rows[0].hasTickets;
  }
  assert.ok(!await available("2032-01-01T08:59Z"));
  assert.ok(await available("2032-01-01T09:00Z"));
  assert.ok(!await available("2032-01-10T09:01Z"));
  const order = await prisma.ticketOrder.create({ data: {
    festivalId, ticketTypeId: ticket.id, buyerName: "Test", buyerEmail: email("buyer"), quantity: 1,
    unitPrice: 0, total: 0, bookingRef: "SYNTHETIC",
  } });
  assert.ok(!await available("2032-01-05T09:00Z"));
  await prisma.ticketOrder.update({ where: { id: order.id }, data: { status: "Refunded", refundedQuantity: 1 } });
  assert.ok(await available("2032-01-05T09:00Z"));
  await prisma.ticketType.update({ where: { id: ticket.id }, data: { archived: true } });
  assert.ok(!await available("2032-01-05T09:00Z"));
  pass("ticket window, last seat, refund and archive");
  stage = "credit accounting";
  const input = { festivalId, organizerId, creatorId, projectId, discountPercent: 10 };
  assert.equal(await saveInvitation(prisma, input), null);
  const pack = await prisma.inviteCreditPurchase.create({ data: {
    organizerId, credits: 1, billing: "monthly", amount: 0, paidVia: "plan", expiresAt: new Date(Date.now() + 60000),
  } });
  const results = await Promise.all([saveInvitation(prisma, input), saveInvitation(prisma, input)]);
  assert.equal(results.filter((r) => r.changed).length, 1);
  assert.equal((await prisma.inviteCreditPurchase.findUniqueOrThrow({ where: { id: pack.id } })).creditsUsed, 1);
  pass("one credit, two invitation attempts, one debit");
  const org = { id: organizerId, hasOrganizerAccount: true };
  assert.equal((await profileViewer(prisma, creatorId, org)).isOrganizer, false);
  await prisma.organizerProfile.create({ data: { userId: organizerId, isVerified: true } });
  assert.equal((await profileViewer(prisma, creatorId, org)).isOrganizer, true);
  pass("organizer verification plus matching invitation");
  stage = "phone and password reset";
  const phone = "+12025550173";
  const signedIn = await lib.auth.api.signInEmail({ body: { email: phone, password } });
  assert.ok(signedIn.user.id === creatorId);
  await prisma.user.update({ where: { id: users.other }, data: { phone } });
  await assert.rejects(lib.auth.api.signInEmail({ body: { email: phone, password } }));
  pass("phone alias, password and ambiguous phone rejection");
  const tokens = [secret(), secret()];
  for (const token of tokens) await prisma.verification.create({ data: { id: secret(), identifier: "reset-password:" + token, value: creatorId, expiresAt: new Date(Date.now() + 60000) } });
  const newPassword = secret();
  await lib.auth.api.resetPassword({ body: { token: tokens[1], newPassword } });
  await assert.rejects(lib.auth.api.resetPassword({ body: { token: tokens[0], newPassword: password } }));
  assert.equal(await prisma.session.count({ where: { userId: creatorId } }), 0);
  pass("reset invalidates old links and existing sessions");

  stage = "local HTTP server";
  app = spawn(process.execPath, ["--require", resolve("scripts/boz-provider-fixture.cjs"), "node_modules/next/dist/bin/next", "start", "--hostname", host, "--port", String(port)],
    { env: process.env, windowsHide: true, stdio: "ignore" });
  for (let i = 0; i < 100; i++) {
    if (await fetch(origin + "/api/auth/get-session").catch(() => null)) break;
    await delay(200);
  }
  const cookies = {};
  for (const id of Object.keys(users)) {
    stage = "sign in " + id;
    if (id === "member") await delay(11000);
    const response = await fetch(origin + "/api/auth/sign-in/email", {
      method: "POST", headers: { origin, "content-type": "application/json" },
      body: JSON.stringify({ email: email(id), password: id === "creator" ? newPassword : password }),
    });
    if (!response.ok) throw new Error("HTTP " + response.status + " expected 200");
    cookies[id] = response.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");
    assert.ok(cookies[id]);
  }
  pass("six HTTP sessions");
  async function check(id, path, status, method = "GET", body) {
    stage = id + " " + method + " " + path.replace(/[a-z0-9]{20,}/g, "[id]");
    const res = await fetch(origin + path, {
      method, headers: { cookie: cookies[id] ?? "", origin, "content-type": "application/json" },
      body: body && JSON.stringify(body),
    });
    if (res.status !== status) throw new Error("HTTP " + res.status + " expected " + status);
    const verification = res.headers.getSetCookie().find(c => c.startsWith("boz-checkout="));
    if (verification) {
      assert.match(verification, /HttpOnly/i);
      assert.ok(verification.includes("Path=/api/v1/tickets"));
      assert.equal(res.headers.get("cache-control"), "private, no-store");
      cookies[id] = verification.split(";")[0];
    }
    const projectCookie = res.headers.getSetCookie().find(c => c.startsWith("boz-project-verified="));
    if (projectCookie) {
      assert.match(projectCookie, /HttpOnly/i);
      assert.match(projectCookie, /Path=\/api\/v1\/public\/quick-project/i);
      cookies[id] = projectCookie.split(";")[0];
    }
    const context = res.headers.getSetCookie().find((c) => c.startsWith("boz-context="));
    if (context) cookies[id] = cookies[id].split("; ").filter((v) => !v.startsWith("boz-context=")).concat(context.split(";")[0]).join("; ");
    return res.text();
  }
  const api = "/api/v1/";
  const googleStart = JSON.parse(await check("guest", "/api/auth/sign-in/social", 200, "POST", {
    provider: "google", callbackURL: "/?completeSignIn=creator", disableRedirect: true,
  }));
  const googleUrl = new URL(googleStart.url);
  assert.equal(googleUrl.origin, "https://accounts.google.com");
  assert.equal(googleUrl.searchParams.get("redirect_uri"), origin + "/api/auth/callback/google");
  assert.ok(googleUrl.searchParams.get("state") && googleUrl.searchParams.get("code_challenge"));
  pass("Google sign-in starts with local callback, state and PKCE, without contacting Google");
  const quick = api + "public/quick-project";
  const verifyQuick = api + "public/project-otp/verify";
  const quickBody = {
    title: "Quick draft", projectType: "Film", mediaMethod: "url", mediaUrl: "https://example.invalid/demo",
    name: "Fixture", email: email("quick"), city: "Test City", country: "India", slug: "quick-fixture",
  };
  const projectOtp = { email: quickBody.email, otp: String(require("node:crypto").randomInt(100000, 1000000)) };
  const { emailOtpRecord } = require("../src/lib/server/email-otp.ts");
  const quickCode = emailOtpRecord("quick-project", (await lib.auth.$context).secret, projectOtp.email, projectOtp.otp);
  assert.ok(!quickCode.value.endsWith(":" + projectOtp.otp));
  await check("quick", quick, 403, "POST", quickBody);
  assert.equal(await prisma.user.count({ where: { email: quickBody.email } }), 0);
  await prisma.verification.create({ data: { ...quickCode, expiresAt: new Date(0) } });
  await check("quick", verifyQuick, 400, "POST", projectOtp);
  await prisma.verification.update({ where: { id: quickCode.id }, data: { expiresAt: new Date(Date.now() + 300_000) } });
  const sendQuick = api + "public/project-otp/send";
  await check("quick", sendQuick, 429, "POST", { email: projectOtp.email });
  for (const status of [400, 400, 400, 400, 429]) {
    await check("quick", verifyQuick, status, "POST", { ...projectOtp, otp: "000000" });
  }
  await check("quick", verifyQuick, 429, "POST", projectOtp);
  await prisma.verification.update({ where: { id: quickCode.id }, data: { expiresAt: new Date(0) } });
  await check("quick", sendQuick, 502, "POST", { email: projectOtp.email });
  assert.equal(await prisma.verification.count({ where: { id: quickCode.id } }), 0);
  await check("quick", sendQuick, 502, "POST", { email: projectOtp.email });
  await prisma.verification.create({ data: quickCode });
  pass("quick code attempt limit, resend throttle and failed delivery releases reservation");
  await check("quick", verifyQuick, 400, "POST", { ...projectOtp, otp: "000000" });
  await check("quick", verifyQuick, 200, "POST", projectOtp);
  await check("quick", verifyQuick, 400, "POST", projectOtp);
  await check("quick", quick, 403, "POST", { ...quickBody, email: email("not-verified") });
  await check("quick", quick, 409, "POST", { ...quickBody, slug: "river" });
  await prisma.verification.updateMany({ where: { identifier: { startsWith: "quick-project-proof:" } }, data: { expiresAt: new Date(0) } });
  await check("quick", quick, 403, "POST", quickBody);
  pass("quick project requires verified owner, rejects wrong email, expiry and duplicate code");
  await prisma.verification.create({ data: { ...quickCode, expiresAt: new Date(Date.now() + 300_000) } });
  await check("quick", verifyQuick, 200, "POST", projectOtp);
  cookies.quickReplay = cookies.quick;
  const quickVideo = JSON.parse(await check("guest", quick + "/video-upload", 201, "POST",
    { title: "local", sizeBytes: 2097152 })).data;
  const withVideo = { ...quickBody, mediaMethod: "file", mediaUrl: quickVideo.link };
  await check("quick", quick, 400, "POST", { ...withVideo, mediaClaimToken: secret() });
  const signupResult = JSON.parse(await check("quick", quick, 201, "POST", { ...withVideo, mediaClaimToken: quickVideo.claimToken })).data;
  await check("guest", quick + "/video-upload", 200, "DELETE", { link: quickVideo.link, claimToken: quickVideo.claimToken });
  assert.equal(signupResult.emailSent, false);
  assert.equal(signupResult.projectSlug, quickBody.slug);
  await check("quickReplay", quick, 403, "POST", quickBody);
  const quickUser = await prisma.user.findUniqueOrThrow({ where: { email: quickBody.email } });
  const quickDraft = await prisma.project.findUniqueOrThrow({ where: { slug: quickBody.slug } });
  assert.equal(quickDraft.creatorId, quickUser.id);
  assert.equal(quickDraft.mainFileSizeMB, 2);
  assert.equal(quickUser.creatorStorageUsedMB, 2);
  assert.equal((await prisma.videoAsset.findUniqueOrThrow({ where: { id: quickVideo.ticket.videoId } })).ownerUserId, quickUser.id);
  pass("anonymous upload transfers to verified creator, locks out the old receipt and charges actual size");
  assert.equal(quickDraft.visibility, "draft");
  assert.equal(quickUser.emailVerified, true);
  assert.equal(await prisma.verification.count({ where: { value: quickUser.id, identifier: { startsWith: "reset-password:" } } }), 1);
  pass("single-use quick signup proof, verified creator, private draft and recoverable email delivery failure");
  const duplicatesUrl = api + "submissions/check-duplicates";
  const duplicateRequest = { items: [{ projectId, festivalId, categoryId: category.id }] };
  await check("guest", duplicatesUrl, 401, "POST", duplicateRequest);
  const duplicateKeysFor = async id => JSON.parse(await check(id, duplicatesUrl, 200, "POST", duplicateRequest)).data.duplicates;
  assert.deepEqual(await duplicateKeysFor("creator"), [[projectId, festivalId, category.id].join(":")]);
  assert.deepEqual(await duplicateKeysFor("other"), []);
  pass("prior submissions are disclosed only within the submitting workspace");
  await check("guest", api + "admin/users", 401);
  await check("other", api + "admin/users", 403);
  await check("admin", api + "admin/users", 200);
  await check("admin", api + "admin/users", 403, "PATCH", { userId: creatorId, suspended: true });
  await check("admin", api + "admin/roles", 403);
  await check("admin", api + "admin/payouts", 403);
  pass("guest, unrelated account and view-only admin");
  const rolesUrl = api + "admin/roles";
  const adminsUrl = api + "admin/admins";
  const reader = { channel: "users", canView: true, canEdit: false, canDelete: false };
  await prisma.user.update({ where: { id: users.admin }, data: { isSuperAdmin: true } });
  await check("admin", rolesUrl, 400, "POST", { name: "Duplicate", permissions: [reader, reader] });
  const temporary = JSON.parse(await check("admin", rolesUrl, 200, "POST", { name: "Temporary", permissions: [reader] })).data;
  const assigned = rolesUrl + "/" + temporary.id;
  const holder = adminsUrl + "/" + users.other;
  await check("admin", adminsUrl, 200, "POST", { email: email("other"), roleId: temporary.id });
  await check("other", api + "admin/users", 200);
  await check("other", assigned, 403, "PATCH", { permissions: [] });
  await check("admin", assigned, 409, "DELETE");
  await check("admin", assigned, 400, "PATCH", { permissions: [reader, reader] });
  // Force a local audit insert to fail. The permissions must be rolled back too.
  await db.exec("ALTER TABLE activity_log ADD CONSTRAINT test_log_failure CHECK (action <> 'admin.role_update') NOT VALID");
  try {
    await check("admin", assigned, 500, "PATCH", { permissions: [] });
    await check("other", api + "admin/users", 200);
  } finally {
    await db.exec("ALTER TABLE activity_log DROP CONSTRAINT test_log_failure");
  }
  pass("active role deletion refused, duplicate channels blocked and audit failure rolls back changes");
  await check("admin", assigned, 200, "PATCH", { permissions: [] });
  await check("other", api + "admin/users", 403);
  const entries = await prisma.activityLog.findMany({ where: { actorId: users.admin, entityId: temporary.id, action: "admin.role_update" } });
  assert.equal(entries.length, 1);
  assert.equal(entries[0].metadata.before.permissions[0].channel, "users");
  assert.equal(entries[0].metadata.after.permissions.length, 0);
  await check("admin", holder, 200, "PATCH", { roleId: role.id });
  await check("other", api + "admin/users", 200);
  await check("admin", assigned, 200, "DELETE");
  await check("admin", holder, 200, "DELETE");
  await check("other", api + "admin/users", 403);
  const audit = (entityId) => prisma.activityLog.findMany({ where: { actorId: users.admin, entityId }, select: { action: true } }).then(rows => rows.map(r => r.action).sort());
  assert.deepEqual(await audit(temporary.id), ["admin.role_create", "admin.role_delete", "admin.role_update"]);
  assert.deepEqual(await audit(users.other), ["admin.access_granted", "admin.access_revoked", "admin.access_updated"]);
  await prisma.user.update({ where: { id: users.admin }, data: { isSuperAdmin: false } });
  pass("role grants, removal, reassignment and revocation apply to current sessions and have matching audit entries");
  await prisma.adminRolePermission.create({ data: { roleId: role.id, channel: "category-pages", canView: true, canEdit: true, canDelete: false } });
  const items = [{ title: "Enter", desc: "Choose a festival" }];
  const row = {
    slug: "film-festivals", heroLabel: "Film", heroTitleLine1: "Find", heroTitleLine2: "Festivals", heroSubtitle: "Explore",
    aboutHeading: "About", aboutBody: "Films", benefits: items, howItWorksHeading: "Overview", steps: items,
    ctaHeading: "Join", ctaSubtitle: "Today", ctaButtonText: "Explore", ctaButtonLink: "/festivals",
    ctaSecondaryText: "Browse", ctaSecondaryLink: "/festivals",
  };
  await prisma.categoryLandingPage.create({ data: row });
  async function footerVisibility(showInFooter) {
    await check("admin", api + "admin/category-pages/" + row.slug, 200, "PATCH", { ...row, showInFooter });
    const links = JSON.parse(await check("guest", api + "public/social-links", 200));
    assert.equal(links.hiddenCategories.includes(row.slug), !showInFooter);
    const saved = await prisma.categoryLandingPage.findUniqueOrThrow({ where: { slug: row.slug } });
    assert.equal(saved.aboutBody, row.aboutBody);
  }
  await check("other", api + "admin/category-pages/" + row.slug, 403, "PATCH", row);
  await footerVisibility(false);
  await footerVisibility(true);
  pass("category footer toggle, authorization and content retention");
  const premiumPaths = ["organizer/webhooks", "organizer/tracking-integrations"];
  for (const path of premiumPaths) await check("other", api + path, 403);
  await prisma.user.update({ where: { id: users.other }, data: { organizerMembership: "premium" } });
  for (const path of premiumPaths) await check("other", api + path, 200);
  pass("organizer integrations require premium");
  const planAccess = api + "admin/plan-access";
  const rule = { role: "organizer", plan: "premium", feature: "api-webhooks", enabled: false };
  await check("admin", planAccess, 403);
  await check("admin", planAccess, 403, "PUT", rule);
  await prisma.user.update({ where: { id: users.admin }, data: { isSuperAdmin: true } });
  await check("admin", planAccess, 400, "PUT", { ...rule, plan: "pro", enabled: true });
  await check("admin", planAccess, 200, "PUT", rule);
  const toolsFor = async (id, workspace) => JSON.parse(await check(id, api + "dashboard-access?role=" + workspace, 200)).data.allowed;
  assert.deepEqual(await toolsFor("other", "organizer"), ["design-services", "integration"]);
  await check("other", api + "organizer/webhooks", 403);
  await check("other", api + "organizer/webhooks", 403, "POST", {});
  await check("other", api + "organizer/webhooks/example", 403, "DELETE");
  await check("other", api + "organizer/tracking-integrations", 200);
  await check("admin", planAccess, 200, "PUT", { ...rule, enabled: true });
  await check("other", api + "organizer/webhooks", 200);
  await check("creator", api + "creator/webhooks", 403);
  await prisma.user.update({ where: { id: creatorId }, data: { creatorMembership: "premium" } });
  await check("creator", api + "creator/webhooks", 200);
  await check("admin", planAccess, 200, "PUT", { ...rule, role: "creator", feature: "integration" });
  await check("creator", api + "creator/tracking-integrations", 403, "PATCH", {});
  await check("other", api + "organizer/tracking-integrations", 200);
  await prisma.user.update({ where: { id: creatorId }, data: { creatorMembership: "free" } });
  await prisma.user.update({ where: { id: users.admin }, data: { isSuperAdmin: false } });
  assert.equal(await prisma.activityLog.count({ where: { action: "admin.plan_access_update" } }), 3);
  pass("superadmin plan edits, Premium floor, menu data and direct routes across roles");
  const policiesPath = api + "admin/policies";
  await check("guest", policiesPath, 401);
  await check("admin", policiesPath, 403);
  await check("admin", policiesPath, 403, "PUT", { accountDeletionGraceDays: 30 });
  await prisma.user.update({ where: { id: users.admin }, data: { isSuperAdmin: true } });
  const initialPolicy = JSON.parse(await check("admin", policiesPath, 200)).data;
  assert.equal(initialPolicy.accountDeletionGraceDays, 7);
  await check("admin", policiesPath, 200, "PUT", {
    accountDeletionGraceDays: 30,
    ticketNonProtectedWindowHours: 168,
    ticketProtectedWindowDaysBeforeEvent: 14,
    ticketNonProtectedProcessingFeePct: 10,
    ticketNonProtectedRefundPct: 50,
    submissionNonProtectedRefundPct: 25,
  });
  const liveProt = JSON.parse(await check("admin", api + "admin/finance/protection-fee", 200)).data;
  assert.equal(liveProt.ticketNonProtectedWindowHours, 168);
  assert.equal(liveProt.ticketProtectedWindowDaysBeforeEvent, 14);
  assert.equal(liveProt.ticketNonProtectedProcessingFeePct, 10);
  await check("admin", policiesPath, 200, "PUT", {
    accountDeletionGraceDays: 7,
    ticketNonProtectedWindowHours: 24,
    ticketProtectedWindowDaysBeforeEvent: 7,
    ticketNonProtectedProcessingFeePct: 5,
    ticketNonProtectedRefundPct: 30,
    submissionNonProtectedRefundPct: 0,
  });
  const membershipPricingPath = api + "admin/pricing/membership";
  const initialPrices = JSON.parse(await check("admin", membershipPricingPath, 200)).data;
  assert.equal(initialPrices.customized.creator.pro, false);
  await check("admin", membershipPricingPath, 200, "PUT", { role: "creator", planId: "pro", monthly: 19.99, annual: 15.99 });
  assert.equal(JSON.parse(await check("guest", api + "pricing/membership?role=creator", 200)).data.pro.monthly, 19.99);
  const afterReset = JSON.parse(await check("admin", membershipPricingPath, 200, "DELETE", { role: "creator", planId: "pro" }));
  assert.equal(afterReset.customized.pro, false);
  assert.equal(JSON.parse(await check("guest", api + "pricing/membership?role=creator", 200)).data.pro.monthly, 14.99);
  const streamPricingPath = api + "admin/pricing/streaming-plan";
  await check("admin", streamPricingPath, 200, "PUT", { planId: "basic", price: 12.5, storageGB: 25 });
  assert.equal(JSON.parse(await check("admin", streamPricingPath, 200)).data.basic.price, 12.5);
  await check("admin", streamPricingPath, 200, "DELETE", { planId: "basic" });
  await check("admin", api + "admin/plan-limits", 200, "PATCH", { festivalsPerYearStandard: 2 });
  await check("admin", api + "admin/plan-limits", 200, "PATCH", { festivalsPerYearStandard: 1 });
  assert.equal(await prisma.activityLog.count({ where: { action: "admin.commercial_policy_update" } }), 2);
  assert.equal(await prisma.activityLog.count({ where: { action: "admin.pricing_membership_update" } }), 1);
  assert.equal(await prisma.activityLog.count({ where: { action: "admin.pricing_membership_reset" } }), 1);
  assert.equal(await prisma.activityLog.count({ where: { action: "admin.pricing_streaming_update" } }), 1);
  assert.equal(await prisma.activityLog.count({ where: { action: "admin.pricing_streaming_reset" } }), 1);
  assert.equal(await prisma.activityLog.count({ where: { action: "admin.plan_limits_update" } }), 2);
  await prisma.user.update({ where: { id: users.admin }, data: { isSuperAdmin: false } });
  pass("superadmin commercial policies, live membership/streaming overrides, resets and audit logs");
  const prevOtherDebt = (await prisma.user.findUniqueOrThrow({ where: { id: users.other }, select: { organizerWalletDebt: true } })).organizerWalletDebt;
  const buyStream = async () => (await fetch(origin + api + "organizer/streaming-plan/purchase", {
    method: "POST", headers: { Cookie: cookies.other, "Content-Type": "application/json" },
    body: JSON.stringify({ planId: "basic", paidVia: "wallet" }),
  })).status;
  const streamBurst = (await Promise.all([buyStream(), buyStream()])).sort((a, b) => a - b);
  assert.deepEqual(streamBurst, [201, 409]);
  await prisma.organizerStreamingPlan.deleteMany({ where: { organizerId: users.other } });
  await prisma.user.update({ where: { id: users.other }, data: { organizerWalletDebt: prevOtherDebt } });
  pass("concurrent streaming-plan wallet purchases lock debt check atomically");
  const storyFixture = {
    name: "Alex Lane", role: "Festival Organizer", location: "London", image: "", quote: "Every entry reached our panel on time.",
    targetLabel: "Entries", targetValue: "64", category: "organizer", iconType: "trophy", rating: 4, featured: true, isOnHome: true,
  };
  await prisma.testimonial.createMany({ data: [storyFixture, { ...storyFixture, name: "Morgan Reed", featured: false, quote: "We shared our first short with a new audience.", role: "Creator", location: "Mumbai", rating: null }, { ...storyFixture, quote: "OFF-HOME-CANARY", isOnHome: false }] });
  const home = await check("guest", "/", 200);
  assert.ok(home.includes(storyFixture.quote) && !home.includes("OFF-HOME-CANARY"));
  pass("selected testimonials render on home");
  const spotlight = async () => JSON.parse(await check("guest", api + "home/projects", 200)).data;
  assert.equal((await spotlight()).length, 0);
  const slot = await prisma.homeSlot.create({ data: { slot: "projects", projectId, endAt: new Date(0) } });
  assert.equal((await spotlight()).length, 0);
  await prisma.homeSlot.update({ where: { id: slot.id }, data: { endAt: null } });
  const cards = await spotlight();
  assert.equal(cards[0].id, projectId);
  assert.ok(!JSON.stringify(cards).includes("screener-canary"));
  assert.ok(!("filePassword" in cards[0] || "creatorBio" in cards[0]));
  await prisma.project.update({ where: { id: projectId }, data: { suspended: true } });
  assert.equal((await spotlight()).length, 0);
  await prisma.project.update({ where: { id: projectId }, data: { suspended: false, visibility: "private" } });
  assert.equal((await spotlight()).length, 0);
  await prisma.project.update({ where: { id: projectId }, data: { visibility: "public" } });
  pass("spotlight expiry, public card, suspension and privacy");
  const homeList = api + "admin/home/projects";
  await prisma.adminRolePermission.create({ data: {
    roleId: role.id, channel: "home-management", canView: true, canEdit: false, canDelete: false,
  } });
  const readerSettings = JSON.parse(await check("admin", homeList, 200));
  assert.equal(readerSettings.canEdit, false);
  assert.equal(readerSettings.canConfigure, false);
  await check("admin", homeList, 403, "PUT", { capacity: 2 });
  await check("admin", homeList + "/" + slot.id, 403, "PATCH", { endAt: null });
  await check("admin", homeList + "/" + slot.id, 403, "DELETE");
  await prisma.user.update({ where: { id: users.admin }, data: { isSuperAdmin: true } });
  await check("admin", homeList, 400, "PUT", { capacity: 0 });
  await check("admin", homeList, 200, "PUT", { capacity: 1 });
  assert.equal(JSON.parse(await check("admin", homeList, 200)).max, 1);
  const secondProject = await prisma.project.create({ data: { creatorId, slug: "second-local", title: "Second", visibility: "public", categories: [], genres: [], profileRoles: [] } });
  await check("admin", homeList, 409, "POST", { projectId: secondProject.id });
  await check("admin", homeList, 200, "PUT", { capacity: 2 });
  const added = JSON.parse(await check("admin", homeList, 200, "POST", { projectId: secondProject.id })).data;
  await check("admin", homeList, 409, "PUT", { capacity: 1 });
  await check("admin", homeList + "/reorder", 409, "PATCH", { ids: [slot.id, slot.id] });
  await check("admin", homeList + "/reorder", 200, "PATCH", { ids: [added.id, slot.id] });
  assert.deepEqual((await spotlight()).map(c => c.id), [secondProject.id, projectId]);
  assert.equal(await prisma.activityLog.count({ where: { action: "admin.home_capacity", entityId: "projects" } }), 2);
  pass("homepage reader, capacity change, full list, protected reduction, audited edit and reorder");
  const schedule = homeList + "/" + added.id;
  const nextDay = new Date(Date.now() + 86400000).toISOString();
  await check("admin", schedule, 200, "PATCH", { startAt: nextDay });
  await check("admin", schedule, 400, "PATCH", { endAt: new Date(1).toISOString() });
  assert.equal((await spotlight()).length, 1);
  await check("admin", schedule, 200, "PATCH", { startAt: new Date(1).toISOString(), endAt: nextDay });
  assert.equal((await spotlight()).length, 2);
  await check("admin", schedule, 200, "PATCH", { endAt: new Date(2).toISOString() });
  assert.equal((await spotlight()).length, 1);
  await check("admin", schedule, 200, "DELETE");
  await prisma.user.update({ where: { id: users.admin }, data: { isSuperAdmin: false } });
  pass("homepage future, reversed partial update, active and expired windows");
  const code = await prisma.discountCode.create({ data: { festivalId, organizerId, code: "ENTRY20", value: 20, maxUses: 1 } });
  await prisma.discountCode.create({ data: { festivalId, organizerId, code: "NOTLISTED", value: 80 } });
  await prisma.festival.update({ where: { id: festivalId }, data: {
    visibility: "public", approvalStatus: "approved", creatorCouponCode: "entry20", creatorCouponDiscount: "60",
    buyerCouponCode: "ENTRY20", buyerCouponDiscount: "60",
  } });
  async function promotion() {
    const response = await check("guest", api + "festivals", 200);
    assert.ok(!response.includes("NOTLISTED"));
    return JSON.parse(response).data.find((item) => item.id === festivalId);
  }
  const open = await promotion();
  assert.equal(open.creatorCouponDiscount, 20);
  assert.equal(open.buyerCouponCode, undefined);
  await prisma.discountCode.update({ where: { id: code.id }, data: { currentUses: 1 } });
  assert.equal((await promotion()).creatorCouponCode, undefined);
  await prisma.discountCode.update({ where: { id: code.id }, data: { currentUses: 0, expiryDate: new Date(0) } });
  assert.equal((await promotion()).creatorCouponCode, undefined);
  await prisma.discountCode.update({ where: { id: code.id }, data: { expiryDate: null } });
  await prisma.festival.update({ where: { id: festivalId }, data: { acceptSubmissions: false } });
  assert.equal((await promotion()).creatorCouponCode, undefined);
  await prisma.festival.update({ where: { id: festivalId }, data: { acceptSubmissions: true } });
  pass("promotion amount, audience, private code, usage, expiry and manual close");
  stage = "result publication";
  await prisma.user.update({ where: { id: organizerId }, data: { organizerMembership: "pro" } });
  const resultRow = await prisma.festivalResult.create({ data: { festivalId, title: "Local result", edition: "1" } });
  const toggle = api + "organizer/results/" + resultRow.id;
  const tomorrow = new Date(Date.now() + 86400000);
  await prisma.festival.update({ where: { id: festivalId }, data: { eventEndDate: tomorrow } });
  await check("organizer", toggle, 400, "PATCH");
  await prisma.festival.update({ where: { id: festivalId }, data: { eventEndDate: new Date(0), votingEndAt: tomorrow } });
  await check("organizer", toggle, 400, "PATCH");
  await prisma.festival.update({ where: { id: festivalId }, data: { votingEndAt: new Date(0) } });
  await check("organizer", toggle, 200, "PATCH");
  await prisma.festival.update({ where: { id: festivalId }, data: { votingEndAt: tomorrow } });
  await check("organizer", toggle, 200, "PATCH");
  assert.equal((await prisma.festivalResult.findUniqueOrThrow({ where: { id: resultRow.id } })).publishedAt, null);
  await prisma.festival.update({ where: { id: festivalId }, data: { votingEndAt: null, eventEndDate: null } });
  pass("publication waits for event and vote, withdrawal still allowed");
  stage = "concurrent ticket checkout";
  const purchase = api + "tickets/purchase";
  const single = await prisma.ticketType.create({ data: {
    festivalId, name: "Last seat", type: "free", quantity: 1, date: "2032-02-01", time: "12:00",
  } });
  const freeCart = {
    festivalId, buyerName: "Test", buyerEmail: email("guest"), paidVia: "free", freeRequestId: globalThis.crypto.randomUUID(),
    tickets: [{ ticketTypeId: single.id, quantity: 1 }],
  };
  await check("guest", purchase, 400, "POST", { ...freeCart, tickets: [...freeCart.tickets, ...freeCart.tickets] });
  const carts = [freeCart, { ...freeCart, freeRequestId: globalThis.crypto.randomUUID(), buyerEmail: email("creator") }];
  const holdPath = api + "tickets/hold";
  await prisma.user.update({ where: { id: creatorId }, data: { emailVerified: true } });
  await check("guest", holdPath, 403, "POST", freeCart);
  await check("guest", purchase, 403, "POST", freeCart);
  await check("creator", holdPath, 403, "POST", freeCart);
  await check("organizer", holdPath, 403, "POST", { ...freeCart, buyerEmail: email("organizer") });
  const proof = { email: email("guest"), otp: String(require("node:crypto").randomInt(100000, 1000000)) };
  const checkoutSend = api + "tickets/checkout-otp/send";
  const checkoutVerify = api + "tickets/checkout-otp/verify";
  const otpKey = (await lib.auth.$context).secret;
  const checkoutCode = emailOtpRecord("checkout", otpKey, proof.email, proof.otp);
  const sameEmailOtherPurpose = emailOtpRecord("quick-project", otpKey, proof.email, "000001");
  await prisma.verification.create({ data: sameEmailOtherPurpose });
  await check("guest", checkoutVerify, 400, "POST", { ...proof, otp: "000001" });
  await check("guest", checkoutSend, 502, "POST", { email: proof.email });
  assert.equal(await prisma.verification.count({ where: { id: checkoutCode.id } }), 0);
  await prisma.verification.create({ data: checkoutCode });
  await check("guest", checkoutSend, 429, "POST", { email: proof.email.toUpperCase() });
  await check("guest", checkoutVerify, 400, "POST", { ...proof, otp: "abcdef" });
  for (const status of [400, 400, 400, 400, 429]) {
    await check("guest", checkoutVerify, status, "POST", { ...proof, otp: "000001" });
  }
  await check("guest", checkoutVerify, 429, "POST", proof);
  const preservedCode = await prisma.verification.findUniqueOrThrow({ where: { id: sameEmailOtherPurpose.id } });
  assert.ok(preservedCode.value === sameEmailOtherPurpose.value);
  await prisma.verification.delete({ where: { id: checkoutCode.id } });
  await prisma.verification.create({ data: emailOtpRecord("checkout", otpKey, proof.email, proof.otp) });
  pass("checkout and project verification isolate the same email, enforce attempt limits and release failed sends");
  await check("guest", api + "tickets/checkout-otp/verify", 200, "POST", proof);
  await check("guest", api + "tickets/checkout-otp/verify", 400, "POST", proof);
  await check("guest", holdPath, 403, "POST", carts[1]);
  pass("guest proof, one-use verification, wrong identity and organizer rejection");
  const reserve = async (who, body) => JSON.parse(await check(who, holdPath, 200, "POST", body)).data;
  const boxUrl = api + "organizer/tickets/attendees";
  const atDoor = { buyerName: "Door Guest", buyerEmail: email("walkin"), ticketTypeId: single.id, paymentMethod: "Free", quantity: 1 };
  const held = await reserve("guest", freeCart);
  await check("organizer", boxUrl, 409, "POST", atDoor);
  const boxTypes = JSON.parse(await check("organizer", api + "organizer/tickets", 200)).data.tickets;
  assert.equal(boxTypes.find(t => t.id === single.id).available, 0);
  pass("online hold also prevents door sale and reduces Box Office availability");
  const repeated = await reserve("guest", freeCart);
  assert.equal(held.holdId, repeated.holdId);
  assert.equal(held.expiresAt, repeated.expiresAt);
  assert.ok(Date.parse(held.expiresAt) - held.serverTime <= 600000);
  await check("creator", holdPath, 409, "POST", carts[1]);
  await check("creator", purchase, 409, "POST", carts[1]);
  await check("creator", purchase, 409, "POST", { ...carts[1], holdId: held.holdId });
  const listedSeat = async () => JSON.parse(await check("guest", api + "festivals/autumn/tickets", 200)).data.dateGroups
    .flatMap(group => group.options).find(option => option.id === single.id);
  assert.equal((await listedSeat()).remaining, 0);
  await prisma.ticketHold.updateMany({ where: { holdId: held.holdId }, data: { expiresAt: new Date(0) } });
  await check("guest", purchase, 409, "POST", { ...freeCart, holdId: held.holdId });
  assert.equal((await listedSeat()).remaining, 1);
  const release = await reserve("creator", carts[1]);
  await check("creator", holdPath, 204, "DELETE", { ...carts[1], holdId: release.holdId });
  assert.equal(await prisma.ticketHold.count(), 0);
  pass("hold stock, no timer extension, wrong cart, expired and released reservations");
  const contest = await Promise.all(carts.map(async (cart, index) => {
    const response = await fetch(origin + purchase, { method: "POST",
      headers: { origin, "content-type": "application/json", cookie: index ? cookies.creator : cookies.guest },
      body: JSON.stringify(cart) });
    return { status: response.status, data: (await response.json()).data, cart };
  }));
  assert.deepEqual(contest.map(x => x.status).sort(), [201, 409]);
  const winner = contest.find(x => x.status === 201);
  const ref = winner.data.bookingRef;
  assert.equal(JSON.parse(await check("guest", purchase, 200, "POST", winner.cart)).data.bookingRef, ref);
  assert.equal(await prisma.ticketOrder.count({ where: { ticketTypeId: single.id } }), 1);
  const freeOrder = await prisma.ticketOrder.findFirstOrThrow({ where: { bookingRef: ref } });
  assert.equal(Number(freeOrder.total), 0);
  assert.equal(freeOrder.paidVia, "free");
  pass("last free seat, concurrent guest and account, repeated types and replay");

  stage = "eligible ticket vote";
  const ballot = api + "festivals/autumn/vote/" + ref;
  const choice = { submissionId: submission.id };
  await prisma.festival.update({ where: { id: festivalId }, data: { votingStartAt: tomorrow } });
  await check("guest", ballot, 403, "POST", choice);
  await prisma.festival.update({ where: { id: festivalId }, data: { votingStartAt: new Date(0), votingEndAt: tomorrow } });
  const oldSubmission = await prisma.submission.findUniqueOrThrow({ where: { id: submission.id } });
  await prisma.submission.update({ where: { id: submission.id }, data: { submissionStatus: "Withdrawn" } });
  await check("guest", ballot, 404, "POST", choice);
  await prisma.submission.update({ where: { id: submission.id }, data: { submissionStatus: oldSubmission.submissionStatus } });
  await check("guest", ballot, 200, "POST", choice);
  assert.equal(JSON.parse(await check("guest", ballot, 200)).data.votedSubmissionId, submission.id);
  await check("guest", ballot, 409, "POST", choice);
  assert.equal(await prisma.vote.count({ where: { ticketOrderId: freeOrder.id } }), 1);
  await prisma.festival.update({ where: { id: festivalId }, data: { votingEndAt: new Date(1) } });
  await check("guest", ballot, 403, "POST", choice);
  await prisma.ticketOrder.update({ where: { id: freeOrder.id }, data: { refundedQuantity: 1 } });
  await check("guest", ballot, 403);
  await prisma.festival.update({ where: { id: festivalId }, data: { votingStartAt: null, votingEndAt: null } });
  pass("vote opening, withdrawal, resend, unique ballot, closing and refunded quantity");

  const feePath = api + "admin/finance/organizer-overrides";
  const submissionFeePath = api + "admin/finance/organizer-submission-overrides";
  const feeEdit = (path, pct, status = 200) => check("admin", path, status, "PUT", { userId: organizerId, pct });
  await feeEdit(feePath, 1.25, 403);
  await feeEdit(submissionFeePath, 2.5, 403);
  await prisma.user.update({ where: { id: users.admin }, data: { isSuperAdmin: true } });
  await prisma.festival.update({ where: { id: festivalId }, data: { membership: "pro" } });
  await feeEdit(feePath, 2.551, 400);
  await feeEdit(submissionFeePath, 101, 400);
  await feeEdit(feePath, 1.25);
  await feeEdit(submissionFeePath, 2.5);
  const rates = async () => {
    const saved = await prisma.user.findUniqueOrThrow({ where: { id: organizerId } });
    return [saved.organizerTicketFeePct, saved.organizerSubmissionFeePct].map(rate => rate === null ? null : Number(rate));
  };
  assert.deepEqual(await rates(), [1.25, 2.5]);
  await db.exec("ALTER TABLE activity_log ADD CONSTRAINT test_fee_log_failure CHECK (action <> 'admin.finance_organizer_fee_override') NOT VALID");
  try {
    await feeEdit(feePath, 8, 500);
    await feeEdit(submissionFeePath, 9, 500);
    assert.deepEqual(await rates(), [1.25, 2.5]);
  } finally {
    await db.exec("ALTER TABLE activity_log DROP CONSTRAINT test_fee_log_failure");
  }
  await prisma.user.update({ where: { id: users.admin }, data: { isSuperAdmin: false } });
  pass("separate test overrides, decimal validation and rollback of both on failed logging");
  const admission = await prisma.ticketType.create({ data: {
    festivalId, name: "Admission", price: 5, type: "paid", quantity: 4, date: "2032-03-01", time: "12:00",
  } });
  for (const gateway of ["paypal", "razorpay"]) {
    const who = gateway === "paypal" ? "guest" : "creator";
    const cart = { festivalId, buyerName: "Test", buyerEmail: email(who), checkoutCurrency: "USD",
      tickets: [{ ticketTypeId: admission.id, quantity: 1 }] };
    await check(who, purchase, 409, "POST", { ...cart, paidVia: "free", freeRequestId: globalThis.crypto.randomUUID() });
    const orderPath = api + "tickets/" + gateway + "/create-order";
    await check(who, orderPath, 400, "POST", cart);
    cart.holdId = (await reserve(who, cart)).holdId;
    const { orderId } = JSON.parse(await check(who, orderPath, 200, "POST", cart)).data;
    const proofFor = razorpayPaymentId => ({
      razorpayOrderId: orderId, razorpayPaymentId,
      razorpaySignature: createHmac("sha256", process.env.RAZORPAY_KEY_SECRET).update(orderId + "|" + razorpayPaymentId).digest("hex"),
    });
    const payload = { ...cart, paidVia: gateway, ...(gateway === "paypal" ? { paypalOrderId: orderId } : proofFor("pay-" + orderId)) };
    await check(who, purchase, 409, "POST", { ...payload, buyerEmail: email("different") });
    if (gateway === "razorpay") await check(who, purchase, 402, "POST", { ...payload, ...proofFor("bad-" + orderId) });
    const confirmation = JSON.parse(await check(who, purchase, 201, "POST", payload)).data;
    assert.equal(await prisma.ticketHold.count({ where: { holdId: cart.holdId } }), 0);
    const issued = await prisma.ticketCheckout.findUniqueOrThrow({ where: { bookingRef: confirmation.bookingRef } });
    assert.equal(confirmation.amount, Number(issued.amount));
    assert.equal(confirmation.currency, issued.currency);
    assert.equal(confirmation.exchangeRate, issued.exchangeRate);
    assert.deepEqual(JSON.parse(await check(who, purchase, 200, "POST", payload)).data, confirmation);
    assert.equal(JSON.parse(await check(who, purchase, 200, "POST", payload)).data.bookingRef, confirmation.bookingRef);
    assert.equal(await prisma.ticketOrder.count({ where: { bookingRef: confirmation.bookingRef } }), 1);
    pass(gateway + " local ticket capture, buyer binding, price and replay");
  }
  const validateDiscount = api + "tickets/validate-coupon";
  const promo = await prisma.discountCode.create({ data: {
    festivalId, organizerId, code: "LOCALFIXED", type: "fixed", appliesTo: "tickets", value: 1.35, expiryDate: tomorrow, maxUses: 1,
  } });
  const couponBody = { festivalId, code: "localfixed" };
  const discounted = { festivalId, discountCode: couponBody.code, tickets: [{ ticketTypeId: admission.id, quantity: 1 }] };
  const { computeTicketGrandTotal } = require("../src/lib/server/ticket-pricing.ts");
  const applied = JSON.parse(await check("guest", validateDiscount, 200, "POST", couponBody)).data;
  assert.equal(applied.value, 1.35);
  assert.equal((await computeTicketGrandTotal(prisma, discounted)).discount, 1.35);
  await check("guest", validateDiscount, 404, "POST", { festivalId, code: "ENTRY20" });
  for (const data of [{ currentUses: 1 }, { currentUses: 0, expiryDate: new Date(0) }, { expiryDate: tomorrow, status: "paused" }]) {
    await prisma.discountCode.update({ where: { id: promo.id }, data });
    await check("guest", validateDiscount, 404, "POST", couponBody);
    await assert.rejects(computeTicketGrandTotal(prisma, discounted), err => err.code === "INVALID_CODE");
  }
  pass("ticket coupon fixed amount, audience, exhaustion, expiry and pause");
  const creatorTicket = await prisma.ticketOrder.findFirstOrThrow({ where: { ticketTypeId: admission.id, buyerEmail: email("creator") } });
  assert.equal(Number(creatorTicket.platformFeePct), 1.25);
  await check("organizer", boxUrl + "/" + creatorTicket.id, 409, "PATCH", { action: "edit", amount: 1 });
  await check("organizer", boxUrl + "/" + creatorTicket.id, 409, "DELETE");
  const counterType = await prisma.ticketType.create({ data: {
    festivalId, name: "Counter show", type: "paid", price: 5, quantity: 4, date: "2032-05-20", time: "10:00",
  } });
  const manualIds = [];
  for (const paymentMethod of ["Cash", "Online", "Free"]) {
    const entry = { ...atDoor, ticketTypeId: counterType.id, paymentMethod, amount: 5, buyerName: paymentMethod + " Attendee" };
    const added = JSON.parse(await check("organizer", boxUrl, 201, "POST", entry)).data;
    const stored = await prisma.ticketOrder.findUniqueOrThrow({ where: { id: added.id } });
    assert.equal(stored.source, "manual");
    assert.equal(stored.paymentMethod, paymentMethod);
    assert.equal(stored.currency, "USD");
    assert.equal(Number(stored.platformFeeAmount), 0);
    assert.equal(Number(stored.total), paymentMethod === "Free" ? 0 : 5);
    manualIds.push(added.id);
  }
  const firstDoor = boxUrl + "/" + manualIds[0];
  await check("organizer", firstDoor, 409, "PATCH", { action: "edit", quantity: 3 });
  await check("organizer", firstDoor, 200, "PATCH", { action: "edit", quantity: 2 });
  await check("organizer", boxUrl, 409, "POST", { ...atDoor, ticketTypeId: counterType.id });
  assert.equal(Number((await prisma.ticketOrder.findUniqueOrThrow({ where: { id: manualIds[0] } })).total), 10);
  pass("cash, online and complimentary counter sales, edit capacity and preserved checkout history");
  const { claimUnclaimedRevenue, linkClaimToPayout, releaseClaim } = require("../src/lib/server/payouts.ts");
  const payoutScope = { type: "festival_end", organizerId, festivalId };
  const eligibleTickets = await prisma.ticketOrder.findMany({ where: { ticketTypeId: admission.id } });
  assert.equal(eligibleTickets.length, 2);
  const eligible = eligibleTickets.map(entry => entry.id).sort();
  const claim = await claimUnclaimedRevenue(payoutScope);
  assert.deepEqual([...claim.ticketOrderIds].sort(), eligible);
  const expectedNet = eligibleTickets.reduce((sum, entry) => sum + Number(entry.organizerNet), 0);
  assert.equal(claim.claimedAmount, Math.round(expectedNet * 100) / 100);
  for (const scope of [
    { type: "on_demand", organizerId, targetAmount: claim.claimedAmount + 1 },
    { type: "monthly", organizerId, periodLabel: new Date().toISOString().slice(0, 7) },
  ]) {
    const result = await claimUnclaimedRevenue(scope);
    assert.deepEqual([...result.ticketOrderIds].sort(), eligible);
  }
  const ledger = async suffix => JSON.parse(await check("organizer", api + "organizer/transactions" + suffix, 200)).data;
  const live = await ledger("");
  const whole = await ledger("?history=full");
  for (const id of manualIds) {
    const key = "TKT-" + id.slice(-8).toUpperCase();
    assert.ok(!live.some(item => item.id === key));
    assert.ok(whole.some(item => item.id === key));
  }
  const pending = await prisma.payout.create({ data: {
    organizerId, type: "festival_end", periodLabel: "Synthetic", grossAmount: claim.claimedAmount, netAmount: claim.claimedAmount,
  } });
  await assert.rejects(linkClaimToPayout(pending.id, { ...claim, ticketOrderIds: [...eligible, manualIds[1]] }), /Ticket claim changed/);
  assert.equal(await prisma.ticketOrder.count({ where: { payoutId: pending.id } }), 0);
  await linkClaimToPayout(pending.id, claim);
  await assert.rejects(linkClaimToPayout(pending.id, claim), /Ticket claim changed/);
  assert.equal(await claimUnclaimedRevenue(payoutScope), null);
  assert.equal(await prisma.ticketOrder.count({ where: { payoutId: pending.id } }), 2);
  await releaseClaim(pending.id);
  assert.deepEqual((await claimUnclaimedRevenue(payoutScope)).ticketOrderIds.sort(), eligible);
  pass("only paid checkout in three payout scopes, manual history, atomic links, duplicate and release");
  const membershipReceipt = await prisma.membershipSubscription.create({ data: {
    userId: creatorId, role: "creator", planId: "pro", billing: "monthly", paidVia: "wallet",
    amount: 1, expiresAt: new Date(1), status: "expired", purchasedAt: new Date(0),
  } });
  const sampleService = await prisma.marketingService.create({ data: {
    category: "test", title: "Test announcement", tagline: "Sample", description: "Synthetic", units: ["day"], images: [], highlights: [],
  } });
  const marketingReceipt = await prisma.marketingBooking.create({ data: {
    serviceId: sampleService.id, userId: creatorId, role: "creator", projectId, tierKey: "pro", tierLabel: "Pro", unit: "day",
    startDate: new Date(0), endDate: new Date(86400000), price: 1, walletAmount: 1,
  } });
  const history = api + "creator/transactions";
  const own = JSON.parse(await check("creator", history, 200)).data;
  const unrelated = JSON.parse(await check("other", history, 200)).data;
  for (const url of [api + "tickets/" + creatorTicket.id + "/invoice", api + "submissions/" + submission.id + "/invoice",
    api + "creator/membership/invoice/" + membershipReceipt.id, api + "marketing/bookings/" + marketingReceipt.id + "/invoice"]) {
    assert.ok(own.some(item => item.downloadUrl === url));
    assert.ok(!unrelated.some(item => item.downloadUrl === url));
    await check("guest", url, 401);
    await check("other", url, 404);
    stage = "download transaction PDF";
    const pdf = await fetch(origin + url, { headers: { cookie: cookies.creator } });
    assert.equal(pdf.status, 200);
    assert.equal(pdf.headers.get("content-type"), "application/pdf");
    assert.match(pdf.headers.get("content-disposition"), /^attachment/);
    assert.equal(pdf.headers.get("cache-control"), "private, no-store");
    assert.equal(pdf.headers.get("x-content-type-options"), "nosniff");
    const bytes = Buffer.from(await pdf.arrayBuffer());
    assert.equal(bytes.subarray(0, 5).toString(), "%PDF-");
    assert.ok(bytes.length > 1000);
  }
  const txnResp = await fetch(origin + history, { headers: { cookie: cookies.creator } });
  assert.equal(txnResp.headers.get("cache-control"), "private, no-store");
  const orgTxnResp = await fetch(origin + api + "organizer/transactions", { headers: { cookie: cookies.organizer } });
  assert.equal(orgTxnResp.headers.get("cache-control"), "private, no-store");
  assert.equal(orgTxnResp.headers.get("x-content-type-options"), "nosniff");
  const adminUsersHdr = await fetch(origin + api + "admin/users", { headers: { cookie: cookies.admin } });
  assert.equal(adminUsersHdr.headers.get("cache-control"), "private, no-store");
  assert.equal(adminUsersHdr.headers.get("x-content-type-options"), "nosniff");
  const projectsMeHdr = await fetch(origin + api + "projects/me", { headers: { cookie: cookies.creator } });
  assert.equal(projectsMeHdr.headers.get("cache-control"), "private, no-store");
  assert.equal(projectsMeHdr.headers.get("x-content-type-options"), "nosniff");
  pass("creator transaction PDFs for ticket, submission, membership and marketing, guest and other workspace");
  await prisma.ticketType.updateMany({ where: { id: { in: [admission.id, single.id] } }, data: { archived: true } });
  stage = "submission preflight";
  const protectedCategory = await prisma.festivalCategory.create({ data: { festivalId, name: "Student test", password, studentOnly: true } });
  const line = { projectId, festivalId, categoryId: protectedCategory.id };
  const pp = api + "submissions/paypal/", rz = api + "submissions/razorpay/";
  for (const endpoint of [pp, rz]) {
    await check("creator", endpoint + "create-order", 403, "POST", { items: [line] });
    await check("creator", endpoint + "create-order", 400, "POST", { items: [{ ...line, categoryPassword: password, asStudent: true }] });
    await check("creator", endpoint + "create-order", 403, "POST", { items: [{ ...line, tier: "Premium" }] });
  }
  await check("creator", api + "submissions", 403, "POST", line);
  await prisma.festivalCategory.update({ where: { id: line.categoryId }, data: { password: null, studentOnly: false, projectOriginCountry: "Japan" } });
  for (const endpoint of [pp, rz]) await check("creator", endpoint + "create-order", 400, "POST", { items: [line] });
  await check("creator", api + "submissions", 400, "POST", line);
  await prisma.festivalCategory.update({ where: { id: line.categoryId }, data: { projectOriginCountry: null } });
  await check("creator", api + "submissions", 402, "POST", { ...line, membershipUpgrade: { tier: "Pro", paidVia: "paypal" } });
  await check("creator", pp + "capture", 402, "POST", { orderId: "unknown" });
  pass("both order routes and submission enforce category, student ID, origin and paid upgrade");
  const round = await prisma.festivalDeadline.create({ data: { festivalId, title: "Regular Deadline", date: new Date(Date.now() - 3600000) } });
  await prisma.festivalCategory.update({ where: { id: line.categoryId }, data: { deadlineIds: [round.id] } });
  const waiver = await prisma.discountCode.create({ data: { festivalId, organizerId, code: "ROUND", value: 0, isDeadlineWaiver: true, maxUses: 1, status: "pending_admin" } });
  const adminDecision = api + "admin/discount-codes/deadline-waivers/" + waiver.id;
  const requestLine = { ...line, deadlineId: round.id, discountCode: waiver.code };
  await check("creator", api + "submissions", 400, "POST", requestLine);
  await check("admin", adminDecision, 403, "PATCH", { decision: "approve", extendDays: 1 });
  await prisma.user.update({ where: { id: users.admin }, data: { isSuperAdmin: true } });
  await check("admin", adminDecision, 200, "PATCH", { decision: "approve", extendDays: 1 });
  await check("admin", adminDecision, 409, "PATCH", { decision: "reject" });
  await prisma.user.update({ where: { id: users.admin }, data: { isSuperAdmin: false } });
  await check("creator", api + "submissions", 201, "POST", requestLine);
  const afterWaiver = await prisma.discountCode.findUniqueOrThrow({ where: { id: waiver.id } });
  assert.equal(afterWaiver.currentUses, 1);
  pass("pending waiver, superadmin approval, duplicate decision and free submission");
  assert.equal((await promotion()).creatorCouponCode, undefined);
  await prisma.festivalDeadline.create({ data: { festivalId, title: "Final Deadline", date: tomorrow, sortOrder: 1 } });
  assert.equal((await promotion()).creatorCouponCode, "ENTRY20");
  pass("closed festival hides offers, later round reopens them");
  stage = "simulated submission checkout";
  for (const gateway of ["paypal", "razorpay"]) {
    const paid = await prisma.festivalCategory.create({ data: { festivalId, name: "Local " + gateway, standardFee: "5" } });
    const item = { projectId, festivalId, categoryId: paid.id };
    const prefix = api + "submissions/" + gateway + "/";
    const order = JSON.parse(await check("creator", prefix + "create-order", 200, "POST", { items: [item] })).data;
    const { orderId } = order;
    const batch = await prisma.submissionPaymentBatch.findUniqueOrThrow({ where: { orderId } });
    assert.equal(Number(batch.expectedTotal), 5);
    let proof;
    if (gateway === "paypal") {
      await check("member", pp + "capture", 402, "POST", { orderId });
      await prisma.submissionPaymentBatch.update({ where: { orderId }, data: { expectedTotal: 8 } });
      await check("creator", pp + "capture", 402, "POST", { orderId });
      await prisma.submissionPaymentBatch.update({ where: { orderId }, data: { expectedTotal: 5 } });
      const capture = JSON.parse(await check("creator", pp + "capture", 200, "POST", { orderId })).data;
      proof = { paypalOrderId: orderId, paypalCaptureId: capture.captureId };
    } else {
      function payment(razorpayPaymentId) {
        const razorpaySignature = createHmac("sha256", process.env.RAZORPAY_KEY_SECRET).update(orderId + "|" + razorpayPaymentId).digest("hex");
        return { razorpayOrderId: orderId, razorpayPaymentId, razorpaySignature };
      }
      await check("creator", rz + "verify", 402, "POST", payment("bad-" + orderId));
      proof = payment("pay-" + orderId);
      await check("creator", rz + "verify", 200, "POST", proof);
    }
    await check("creator", api + "submissions", 402, "POST", { ...item, ...proof, membershipUpgrade: { tier: "Pro", paidVia: gateway } });
    await prisma.festivalCategory.update({ where: { id: paid.id }, data: { standardFee: "6" } });
    await check("creator", api + "submissions", 402, "POST", { ...item, ...proof });
    await prisma.festivalCategory.update({ where: { id: paid.id }, data: { standardFee: "5" } });
    await check("creator", api + "submissions", 201, "POST", { ...item, ...proof });
    await check("creator", api + "submissions", 409, "POST", { ...item, ...proof });
    assert.equal(await prisma.submissionPaymentBatchItem.count({ where: { batchId: batch.id, claimed: true } }), 1);
    const storedSubmission = await prisma.submission.findFirstOrThrow({ where: { festivalId, projectId, categoryId: paid.id } });
    assert.equal(Number(storedSubmission.platformFeePct), 2.5);
    pass(gateway + " local provider, mismatches, single claim and replay rejection");
  }

  await prisma.user.update({ where: { id: users.admin }, data: { isSuperAdmin: true } });
  await feeEdit(feePath, 3);
  assert.deepEqual(await rates(), [3, 2.5]);
  await feeEdit(submissionFeePath, null);
  assert.deepEqual(await rates(), [3, null]);
  await feeEdit(feePath, null);
  assert.deepEqual(await rates(), [null, null]);
  const paidRows = await prisma.submission.findMany({ where: { festivalId, totalPaid: { gt: 0 } } });
  assert.equal(paidRows.length, 2);
  assert.ok(paidRows.every(row => Number(row.platformFeePct) === 2.5));
  const preserved = await prisma.ticketOrder.findUniqueOrThrow({ where: { id: creatorTicket.id } });
  assert.equal(Number(preserved.platformFeePct), 1.25);
  const changes = await prisma.activityLog.findMany({ where: { action: "admin.finance_organizer_fee_override", entityId: organizerId } });
  assert.equal(changes.length, 5);
  assert.equal(changes.filter(row => row.metadata.fee === "submission").length, 2);
  await prisma.user.update({ where: { id: users.admin }, data: { isSuperAdmin: false } });
  pass("ticket and submission fee snapshots survive independent changes and clearing");
  await check("creator", api + "account/recovery-email", 400, "POST", { password: newPassword, recoveryEmail: email("creator") });
  await check("creator", api + "account/recovery-email", 400, "POST", { password, recoveryEmail: email("backup") });
  await check("creator", api + "account/recovery-email", 200, "POST", { password: newPassword, recoveryEmail: email("backup") });
  pass("recovery email rejects same address and old password, accepts reauthentication");
  const profile = api + "creators/sample";
  await check("guest", profile, 404);
  await check("other", profile, 404);
  const publicView = await check("organizer", profile, 200);
  assert.ok(!/CANARY|example.invalid/.test(publicView));
  assert.ok((await check("creator", profile, 200)).includes("TAX-CANARY"));
  assert.ok(!(await check("organizer", "/creators/sample", 200)).includes("TAX-CANARY"));
  await prisma.festivalInvite.updateMany({ data: { status: "revoked" } });
  await check("organizer", profile, 404);
  pass("profile API, server-rendered privacy and revoked invitation");
  stage = "protected project creation and password rotation";
  const draftPassword = secret();
  const draftData = { title: "Private preview fixture", visibility: "draft", filePrivacy: "password",
    mainProjectUrl: "https://example.invalid/private-preview-fixture" };
  const draftUrl = api + "projects";
  await check("creator", draftUrl, 400, "POST", draftData);
  await check("creator", draftUrl, 403, "POST", { ...draftData, filePassword: draftPassword });
  await prisma.user.update({ where: { id: creatorId }, data: { creatorMembership: "pro" } });
  const created = JSON.parse(await check("creator", draftUrl, 201, "POST", { ...draftData, filePassword: draftPassword })).data;
  assert.equal(Object.hasOwn(created, "filePassword"), false);
  const draft = () => prisma.project.findUniqueOrThrow({ where: { id: created.id } });
  const draftEntry = await draft();
  assert.ok(draftEntry.filePassword && draftEntry.filePassword !== draftPassword);
  const editUrl = draftUrl + "/" + created.id;
  const edited = JSON.parse(await check("creator", editUrl, 200, "PUT", { ...draftData, filePassword: "" })).data;
  assert.equal(Object.hasOwn(edited, "filePassword"), false);
  assert.ok((await draft()).filePassword === draftEntry.filePassword);
  const mine = await check("creator", draftUrl + "/me", 200);
  assert.ok(!mine.includes(draftPassword) && !mine.includes(draftEntry.filePassword) && !mine.includes(project.filePassword));
  const replacementPassword = secret();
  await check("creator", editUrl, 200, "PUT", { ...draftData, filePassword: replacementPassword });
  const replacement = await draft();
  assert.ok(replacement.filePassword && replacement.filePassword !== draftEntry.filePassword && replacement.filePassword !== replacementPassword);
  const ownerUnlock = draftUrl + "/" + created.slug + "/file-password";
  await check("creator", ownerUnlock, 403, "POST", { password: draftPassword });
  await check("creator", ownerUnlock, 200, "POST", { password: replacementPassword });
  await check("guest", ownerUnlock, 404, "POST", { password: replacementPassword });
  pass("project create, plan gate, blank edit, write-only secret, rotation and draft privacy");
  stage = "admin protected project updates";
  const adminEditUrl = api + "admin/projects/" + created.id;
  const adminEdit = { ...draftData, title: "Edited draft", mainProjectUrl: "", filePassword: "" };
  await check("admin", adminEditUrl, 403, "PUT", adminEdit);
  await prisma.user.update({ where: { id: users.admin }, data: { isSuperAdmin: true } });
  const foreignVideo = quickVideo.link;
  const storagePath = api + "creator/video-upload";
  const foreignData = { ...draftData, trailerUrl: foreignVideo, filePassword: draftPassword };
  await check("creator", draftUrl, 400, "POST", foreignData);
  await check("creator", editUrl, 400, "PUT", foreignData);
  await check("admin", adminEditUrl, 400, "PUT", { ...adminEdit, trailerUrl: foreignVideo });
  await check("creator", storagePath + "?link=" + encodeURIComponent(foreignVideo), 404);
  await check("creator", storagePath, 200, "DELETE", { link: foreignVideo });
  assert.ok(await prisma.videoAsset.findUnique({ where: { id: quickVideo.ticket.videoId } }));
  const screeningId = globalThis.crypto.randomUUID();
  await prisma.videoAsset.create({ data: { id: screeningId, purpose: "screening", ownerUserId: creatorId } });
  const screeningLink = "https://player.mediadelivery.net/embed/8451/" + screeningId;
  await check("creator", editUrl, 400, "PUT", { ...draftData, mainProjectUrl: screeningLink });
  await check("creator", storagePath + "?link=" + encodeURIComponent(screeningLink), 404);
  assert.equal((await draft()).mainProjectUrl, draftData.mainProjectUrl);
  pass("creator and admin reject foreign project uploads and screening files");
  const adminResult = await check("admin", adminEditUrl, 200, "PUT", adminEdit);
  assert.ok(!adminResult.includes(replacement.filePassword) && !adminResult.includes(draftData.mainProjectUrl));
  assert.ok((await draft()).filePassword === replacement.filePassword);
  assert.equal((await draft()).mainProjectUrl, draftData.mainProjectUrl);
  await check("admin", adminEditUrl, 400, "PUT", { ...adminEdit, filePrivacy: "public" });
  await prisma.user.update({ where: { id: users.admin }, data: { isSuperAdmin: false } });
  await check("creator", editUrl, 200, "PUT", { ...draftData, filePrivacy: "private" });
  assert.ok((await draft()).filePassword === null);
  await check("creator", editUrl, 400, "PUT", draftData);
  await prisma.user.update({ where: { id: creatorId }, data: { creatorMembership: "free" } });
  const storageUsed = async () => (await prisma.user.findUniqueOrThrow({ where: { id: creatorId } })).creatorStorageUsedMB;
  const priorStorage = await storageUsed();
  const issueVideo = async title => JSON.parse(await check("creator", storagePath, 201, "POST", { title, sizeBytes: 1048576 })).data;
  await check("creator", storagePath, 502, "POST", { title: "reject", sizeBytes: 1048576 });
  assert.equal(await storageUsed(), priorStorage);
  for (const state of ["empty", "failed"]) {
    const issued = await issueVideo(state);
    assert.equal(await storageUsed(), priorStorage + 1);
    const drop = () => check("creator", storagePath, 200, "DELETE", { link: issued.link });
    await Promise.all([drop(), drop()]);
    await drop();
    assert.equal(await storageUsed(), priorStorage);
    assert.equal(await prisma.videoAsset.count({ where: { id: issued.ticket.videoId } }), 0);
  }
  const offlineVideo = await issueVideo("offline");
  await check("creator", storagePath, 200, "DELETE", { link: offlineVideo.link });
  assert.ok(await prisma.videoAsset.findUnique({ where: { id: offlineVideo.ticket.videoId } }));
  assert.equal(await storageUsed(), priorStorage + 1);
  pass("upload ticket failure, failed or empty refunds once and provider outage retains record");
  const savedVideo = await issueVideo("saved");
  const attach = { ...draftData, filePrivacy: "private", mainProjectUrl: savedVideo.link + "?temporary=1", mainFileSizeMB: 0 };
  await check("creator", editUrl, 200, "PUT", attach);
  assert.equal((await draft()).mainProjectUrl, savedVideo.link);
  assert.equal((await draft()).mainFileSizeMB, 1);
  await check("creator", storagePath, 200, "DELETE", { link: savedVideo.link });
  await check("creator", storagePath + "?link=" + encodeURIComponent(savedVideo.link), 200);
  await prisma.project.delete({ where: { id: created.id } });
  await check("creator", storagePath, 200, "DELETE", { link: savedVideo.link });
  assert.equal(await prisma.videoAsset.count({ where: { id: savedVideo.ticket.videoId } }), 0);
  assert.equal(await storageUsed(), priorStorage + 2);
  pass("server file size, saved video retained and completed upload remains charged");
  const prevStorageSetting = await prisma.platformSetting.findUnique({ where: { id: "singleton" }, select: { creatorStorageFreeGB: true } });
  const prevUsedMB = await storageUsed();
  await prisma.platformSetting.upsert({ where: { id: "singleton" }, create: { id: "singleton", creatorStorageFreeGB: 1 }, update: { creatorStorageFreeGB: 1 } });
  const burstBytes = 700 * 1024 * 1024;
  const burstStatus = async (label) => (await fetch(origin + storagePath, {
    method: "POST", headers: { Cookie: cookies.creator, "Content-Type": "application/json" },
    body: JSON.stringify({ title: label, sizeBytes: burstBytes }),
  })).status;
  const burst = (await Promise.all([burstStatus("burst-a"), burstStatus("burst-b")])).sort((a, b) => a - b);
  assert.deepEqual(burst, [201, 409]);
  const burstAssets = await prisma.videoAsset.findMany({ where: { ownerUserId: creatorId, sizeMB: { gte: 699 } }, select: { id: true } });
  assert.equal(burstAssets.length, 1);
  await prisma.videoAsset.deleteMany({ where: { id: { in: burstAssets.map(a => a.id) } } });
  await prisma.user.update({ where: { id: creatorId }, data: { creatorStorageUsedMB: prevUsedMB } });
  await prisma.platformSetting.update({ where: { id: "singleton" }, data: { creatorStorageFreeGB: prevStorageSetting?.creatorStorageFreeGB ?? 5 } });
  pass("concurrent creator video uploads reserve storage atomically and reject overflow");
  pass("admin edit keeps hidden screener, refuses implicit publication and clears password on privacy change");
  stage = "legacy project password";
  const file = api + "projects/river/file-password";
  await check("guest", file, 403, "POST", { password: "wrong" });
  assert.ok((await check("organizer", file, 200, "POST", { password: project.filePassword })).includes("screener-canary"));
  const protectedRow = await prisma.project.findUniqueOrThrow({ where: { id: projectId } });
  assert.ok(protectedRow.filePassword && protectedRow.filePassword !== project.filePassword);
  for (const path of ["submissions/" + submission.id, "download-requests/" + request.id]) {
    const view = api + "organizer/" + path + "/screener";
    await check("other", view, 404, "POST", { password: project.filePassword });
    await check("organizer", view, 403, "POST", { password: "incorrect" });
    assert.ok((await check("organizer", view, 200, "POST", { password: project.filePassword })).includes("screener-canary"));
  }
  pass("legacy project rehash, protected submission and download preview permissions");
  await prisma.project.update({ where: { id: projectId }, data: { visibility: "private" } });
  await check("organizer", file, 404, "POST", { password: project.filePassword });
  await prisma.project.update({ where: { id: projectId }, data: { visibility: "public" } });
  assert.ok(!(await check("guest", "/projects/river", 200)).includes("screener-canary"));
  pass("protected project and private direct API");
  const ctx = api + "account/context";
  const acting = { type: "organizer-team", teamMemberId: team.id };
  await check("other", ctx, 404, "POST", acting);
  await check("member", ctx, 200, "POST", acting);
  await check("member", api + "organizer/submissions", 200);
  const routeForTeam = path => api + "organizer/" + path;
  const memberRead = (path, status) => check("member", routeForTeam(path), status);
  const teamForm = { customQuestions: [{ id: "demo", type: "text", label: "Fixture", options: [], required: false }] };
  const txnFixture = { date: "2026-01-02", type: "Design Services", project: "Team fixture", amount: 3, status: "Received" };
  const teamFinance = ["transactions", "expenses", "payouts", "refunds"];
  const teamTickets = ["tickets/types", "tickets/new-orders-count", "tickets/pending-cancellations-count", "discount-codes"];
  const teamSubmissions = ["reviews", "submission-form", "submissions/new-count", "download-requests", "download-requests/new-count"];
  const changeTeam = permissions => prisma.organizerRole.update({ where: { id: teamRole.id }, data: { permissions } });
  assert.equal(JSON.parse(await memberRead("festival-identity", 200)).data.slug, festival.slug);
  for (const path of teamSubmissions) await memberRead(path, 200);
  for (const path of [...teamTickets, ...teamFinance]) await memberRead(path, 403);
  await check("member", routeForTeam("submission-form"), 403, "PUT", teamForm);
  await check("member", routeForTeam("reviews/missing"), 403, "DELETE");
  await check("member", routeForTeam("download-requests/mark-seen"), 403, "POST");
  await check("member", routeForTeam("submissions/" + submission.id + "/download-request"), 403, "POST");
  await changeTeam({ ticketing: "view", finance: "view" });
  for (const path of teamSubmissions) await memberRead(path, 403);
  for (const path of [...teamTickets, ...teamFinance]) await memberRead(path, 200);
  await check("member", routeForTeam("transactions/manual"), 403, "POST", txnFixture);
  await check("member", routeForTeam("tickets/types"), 403, "PUT", {});
  await check("member", routeForTeam("discount-codes"), 403, "POST", {});
  await changeTeam({ submissions: "manage", ticketing: "manage", finance: "manage" });
  await check("member", routeForTeam("tickets/types"), 400, "PUT", { tickets: "bad" });
  await check("member", routeForTeam("submission-form"), 200, "PUT", teamForm);
  assert.deepEqual(JSON.parse(await check("organizer", routeForTeam("submission-form"), 200)).data, teamForm);
  await check("member", routeForTeam("transactions/manual"), 200, "POST", txnFixture);
  const testTxn = await prisma.organizerTransaction.findFirstOrThrow({ where: { project: txnFixture.project } });
  assert.equal(testTxn.organizerId, organizerId);
  await prisma.organizerTransaction.delete({ where: { id: testTxn.id } });
  await changeTeam({ submissions: "view" });
  pass("team permissions reload for submissions, finance and tickets and writes use selected owner");

  const settingsPath = routeForTeam("festivals/settings");
  const flagSnapshot = JSON.parse(await check("organizer", settingsPath, 200)).data;
  await check("member", settingsPath, 403);
  await changeTeam({ screening: "view" });
  const visibleFlags = JSON.parse(await check("member", settingsPath, 200));
  assert.deepEqual(Object.keys(visibleFlags.data), ["requireScreenerLink"]);
  assert.deepEqual(visibleFlags.editable, []);
  await check("member", settingsPath, 403, "PATCH", { requireScreenerLink: !flagSnapshot.requireScreenerLink });
  await changeTeam({ screening: "manage" });
  await check("member", settingsPath, 403, "PATCH", {
    requireScreenerLink: !flagSnapshot.requireScreenerLink, publicResults: !flagSnapshot.publicResults,
  });
  assert.deepEqual(JSON.parse(await check("organizer", settingsPath, 200)).data, flagSnapshot);
  await check("member", settingsPath, 200, "PATCH", { requireScreenerLink: !flagSnapshot.requireScreenerLink });
  await changeTeam({ results: "view" });
  const resultFlags = JSON.parse(await check("member", settingsPath, 200));
  assert.deepEqual(Object.keys(resultFlags.data).sort(), ["autoConfirm", "publicResults"]);
  assert.deepEqual(resultFlags.editable, []);
  await check("member", settingsPath, 403, "PATCH", { autoConfirm: !flagSnapshot.autoConfirm });
  await check("member", routeForTeam("results"), 200);
  await check("member", toggle, 403, "PATCH");
  await check("member", routeForTeam("results"), 403, "POST", {});
  await changeTeam({ results: "manage" });
  await check("member", settingsPath, 200, "PATCH", { publicResults: !flagSnapshot.publicResults });
  await check("organizer", settingsPath, 200, "PATCH", flagSnapshot);
  await prisma.festival.update({ where: { id: festivalId }, data: { votingEndAt: tomorrow } });
  await check("member", toggle, 400, "PATCH");
  await prisma.festival.update({ where: { id: festivalId }, data: { votingEndAt: null } });
  assert.equal(JSON.parse(await check("member", toggle, 200, "PATCH")).data.status, "Published");
  assert.equal(JSON.parse(await check("member", toggle, 200, "PATCH")).data.status, "Draft");
  await prisma.user.update({ where: { id: organizerId }, data: { organizerMembership: "free" } });
  await check("member", routeForTeam("results"), 403);
  await check("member", toggle, 403, "PATCH");
  await prisma.user.update({ where: { id: organizerId }, data: { organizerMembership: "pro" } });
  await changeTeam({ submissions: "view" });
  pass("mixed settings update rejected atomically, role-specific flags, publication window and owner plan");
  const screening = routeForTeam("online-screening");
  const lists = screening + "/playlists";
  const screenPlan = routeForTeam("streaming-plan");
  await check("member", screening, 403);
  await check("member", screenPlan, 403);
  const planFixture = await prisma.organizerStreamingPlan.create({ data: {
    organizerId, planId: "custom", storageGB: 1, price: 0, paidVia: "admin_grant",
  } });
  const screenDate = await prisma.festivalEventDate.create({ data: { festivalId, date: new Date("2031-01-01") } });
  const screenPayload = { title: "Private screening", eventDateIds: [screenDate.id] };
  try {
    await prisma.festival.update({ where: { id: festivalId }, data: { eventMode: "online" } });
    await changeTeam({ screening: "view" });
    assert.deepEqual(JSON.parse(await check("member", screenPlan, 200)).data, { planId: "custom", storageGB: 1 });
    assert.equal(JSON.parse(await check("member", screening, 200)).data.canManage, false);
    await check("member", lists, 403, "POST", screenPayload);
    await changeTeam({ screening: "manage" });
    await check("member", lists, 404, "POST", { ...screenPayload, eventDateIds: ["missing"] });
    const list = JSON.parse(await check("member", lists, 201, "POST", screenPayload)).data;
    const itemUrl = lists + "/" + list.id;
    const uploadsUrl = itemUrl + "/videos";
    const clip = { title: "empty", sizeBytes: 1024 * 1024 };
    await check("other", itemUrl, 404, "DELETE");
    await check("member", itemUrl, 200, "PATCH", { title: "Changed title" });
    const first = JSON.parse(await check("member", uploadsUrl, 201, "POST", clip)).data.item;
    const second = JSON.parse(await check("member", uploadsUrl, 201, "POST", { ...clip, title: "failed" })).data.item;
    const quotaUsed = async () => (await prisma.festival.findUniqueOrThrow({ where: { id: festivalId } })).screeningStorageUsedMB;
    assert.equal(await quotaUsed(), 2);
    await check("member", uploadsUrl, 409, "POST", { ...clip, sizeBytes: 1024 ** 3 });
    await check("member", uploadsUrl, 400, "PATCH", { itemIds: [first.id, first.id] });
    await check("member", uploadsUrl, 200, "PATCH", { itemIds: [second.id, first.id] });
    await changeTeam({ screening: "view" });
    await check("member", uploadsUrl, 403, "POST", clip);
    await check("member", uploadsUrl + "?itemId=" + first.id, 403, "DELETE");
    await check("member", itemUrl, 403, "DELETE");
    await changeTeam({ screening: "manage" });
    await prisma.videoAsset.update({ where: { id: first.bunnyVideoId }, data: { ownerUserId: users.other } });
    await check("member", uploadsUrl + "?itemId=" + first.id, 409, "DELETE");
    assert.equal(await quotaUsed(), 2);
    await prisma.videoAsset.update({ where: { id: first.bunnyVideoId }, data: { ownerUserId: organizerId } });
    await check("member", uploadsUrl + "?itemId=" + first.id, 200, "DELETE");
    await check("member", uploadsUrl + "?itemId=" + first.id, 404, "DELETE");
    assert.equal(await quotaUsed(), 1);
    await check("member", itemUrl, 200, "DELETE");
    assert.equal(await quotaUsed(), 0);
  } finally {
    await prisma.organizerStreamingPlan.delete({ where: { id: planFixture.id } });
    await prisma.festivalEventDate.delete({ where: { id: screenDate.id } });
    await prisma.festival.update({ where: { id: festivalId }, data: { eventMode: festival.eventMode } });
    await changeTeam({ submissions: "view" });
  }
  pass("screening view and manage, owner-only plan details, playlist scope, reordering and failed upload credit");
  stage = "screening-access atomic claim, refund revoke and no-store headers";
  const screenTicket = await prisma.ticketOrder.create({
    data: {
      festivalId, ticketTypeId: ticket.id, buyerName: "Screen Test", buyerEmail: email("creator"),
      quantity: 1, unitPrice: 0, total: 0, bookingRef: "SCRNTEST1", status: "Confirmed",
    },
  });
  try {
    const accessUrl = origin + api + "festivals/" + festival.slug + "/screening-access";
    const postAccess = (body) => fetch(accessUrl, {
      method: "POST", headers: { origin, "content-type": "application/json" }, body: JSON.stringify(body),
    });
    const [r1, r2] = await Promise.all([
      postAccess({ bookingRef: "SCRNTEST1" }),
      postAccess({ bookingRef: "SCRNTEST1" }),
    ]);
    assert.deepEqual([r1.status, r2.status].sort((a, b) => a - b), [201, 409]);
    const winnerRes = r1.status === 201 ? r1 : r2;
    assert.equal(winnerRes.headers.get("cache-control"), "private, no-store");
    const accessToken = (await winnerRes.json()).data.accessToken;
    const reopenOk = await postAccess({ accessToken });
    assert.equal(reopenOk.status, 200);
    assert.equal(reopenOk.headers.get("cache-control"), "private, no-store");
    await prisma.ticketOrder.update({ where: { id: screenTicket.id }, data: { status: "Refunded" } });
    assert.equal((await postAccess({ accessToken })).status, 401);
    for (const p of ["organizer/download-requests", "organizer/submissions"]) {
      const res = await fetch(origin + api + p, { headers: { cookie: cookies.organizer } });
      assert.equal(res.status, 200, p);
      assert.equal(res.headers.get("cache-control"), "private, no-store", p);
    }
  } finally {
    await prisma.activityLog.deleteMany({ where: { entityId: screenTicket.id } });
    await prisma.ticketOrder.delete({ where: { id: screenTicket.id } });
  }
  pass("screening-access claims atomically, revokes refunded tokens and sets no-store headers");
  const teamDirect = routeForTeam("submissions/" + submission.id + "/download");
  await check("member", teamDirect, 403);
  await changeTeam({ submissions: "manage" });
  await check("member", teamDirect, 403);
  await prisma.project.update({ where: { id: projectId }, data: { downloadPermission: "allow", filePrivacy: "festival" } });
  try {
    assert.equal(JSON.parse(await check("member", teamDirect, 200)).data.url, project.mainProjectUrl);
    await check("other", teamDirect, 404);
    await prisma.project.update({ where: { id: projectId }, data: { mainProjectUrl: screeningLink } });
    await check("member", teamDirect, 404);
  } finally {
    await prisma.project.update({ where: { id: projectId }, data: {
      downloadPermission: project.downloadPermission, filePrivacy: project.filePrivacy, mainProjectUrl: project.mainProjectUrl,
    } });
    await changeTeam({ submissions: "view" });
  }
  pass("team downloads require manage, correct creator asset, permitted privacy and the submitted festival");
  const previousOtherCookies = cookies.other;
  const dual = await prisma.organizerTeamMember.create({ data: {
    organizerId, roleId: teamRole.id, name: "Other owner", email: email("other"), userId: users.other, status: "active",
  } });
  try {
    await check("other", ctx, 200, "POST", { ...acting, teamMemberId: dual.id });
    assert.equal(JSON.parse(await check("other", routeForTeam("festival-identity"), 200)).data.slug, festival.slug);
    const teamPlan = JSON.parse(await check("other", routeForTeam("membership"), 200)).data;
    assert.ok(Object.keys(teamPlan).every(k => ["planId", "membership"].includes(k)) && teamPlan.planId);
    await check("other", routeForTeam("membership/cancel"), 403, "POST", {});
    await check("other", routeForTeam("transactions"), 403);
    await prisma.organizerTeamMember.update({ where: { id: dual.id }, data: { status: "suspended" } });
    await check("other", routeForTeam("festival-identity"), 403);
    await check("other", routeForTeam("membership"), 403);
    await check("other", ctx, 403);
  } finally {
    cookies.other = previousOtherCookies;
    await prisma.organizerTeamMember.delete({ where: { id: dual.id } });
  }
  await check("other", routeForTeam("membership"), 200);
  pass("an organizer on another team cannot fall back to personal billing or data after revocation");

  stage = "festival history and overview permissions";
  const { saveBackupZip, deleteBackupZip, generateBackupFilename } = require("../src/lib/server/festival-backup-storage.ts");
  const zipFilename = generateBackupFilename(festivalId);
  const zipBytes = Buffer.from("PK\x03\x04boz-fixture-zip");
  const { sizeBytes: zipSize } = await saveBackupZip(zipFilename, zipBytes);
  const archiveRow = await prisma.festivalArchive.create({
    data: {
      festivalId,
      organizerId,
      name: "Autumn Fixture",
      slug: festival.slug,
      editionLabel: "Autumn Fixture 2025",
      totalSubmissions: 12,
      totalSelected: 4,
      totalSubmissionRevenue: 240,
      totalTicketOrders: 7,
      totalTicketsSold: 15,
      totalTicketRevenue: 300,
      totalDonationCount: 2,
      totalDonationAmount: 50,
      totalJudges: 3,
      currency: "USD",
      backupFilename: zipFilename,
      backupSizeBytes: zipSize,
      publishedAt: new Date("2025-05-01T00:00:00Z"),
      festivalStartedAt: new Date("2025-06-01T00:00:00Z"),
      festivalEndedAt: new Date("2025-06-05T00:00:00Z"),
    },
  });
  const secretCat = await prisma.festivalCategory.create({
    data: { festivalId, name: "Secret Fixture Category", password: "cat-secret-canary" },
  });
  const archivesPath = routeForTeam("festivals/archives");
  const archiveDownloadPath = archivesPath + "/" + archiveRow.id + "/download";
  const overviewPath = routeForTeam("festivals/overview");
  const minePath = routeForTeam("festivals/mine");
  try {
    await check("guest", archivesPath, 401);
    await check("guest", archiveDownloadPath, 401);
    await check("guest", overviewPath, 401);
    await check("guest", minePath, 401);

    await changeTeam({ submissions: "view" });
    await check("member", archivesPath, 403);
    await check("member", archiveDownloadPath, 403);
    await check("member", minePath, 403);
    const subOnlyOverview = JSON.parse(await check("member", overviewPath, 200)).data;
    assert.equal(subOnlyOverview.financials, null);
    assert.equal(subOnlyOverview.lifetime, null);
    assert.equal(subOnlyOverview.ticketSnapshot, null);
    assert.deepEqual(subOnlyOverview.recentTransactions, []);
    assert.deepEqual(subOnlyOverview.judgeList, []);
    assert.equal(subOnlyOverview.overviewStats.quickStats.revenue, null);
    assert.equal(subOnlyOverview.insights.avgSubmissionFee, null);
    for (const s of subOnlyOverview.recentSubmissions) assert.equal(s.fee, null);

    await changeTeam({ festivals: "view" });
    const festArchivesRaw = await check("member", archivesPath, 200);
    assert.ok(!festArchivesRaw.includes(zipFilename) && !festArchivesRaw.includes("backupSizeBytes") && !festArchivesRaw.includes("totalTicketRevenue"));
    const festArchives = JSON.parse(festArchivesRaw);
    assert.equal(festArchives.access.canViewFestivals, true);
    assert.equal(festArchives.access.canViewFinance, false);
    assert.equal(festArchives.access.canDownload, false);
    assert.equal(festArchives.data[0].totalSubmissions, 12);
    assert.equal(festArchives.data[0].canDownload, false);
    assert.equal("backupFilename" in festArchives.data[0], false);
    assert.equal("backupSizeBytes" in festArchives.data[0], false);
    assert.equal("organizerId" in festArchives.data[0], false);
    assert.equal("festivalId" in festArchives.data[0], false);
    assert.equal("totalSubmissionRevenue" in festArchives.data[0], false);
    assert.equal("totalTicketRevenue" in festArchives.data[0], false);
    assert.equal("totalDonationAmount" in festArchives.data[0], false);

    const festOverview = JSON.parse(await check("member", overviewPath, 200)).data;
    assert.equal(festOverview.financials, null);
    assert.deepEqual(festOverview.recentTransactions, []);
    assert.deepEqual(festOverview.recentSubmissions, []);
    assert.deepEqual(festOverview.geography.submissions, []);
    assert.deepEqual(festOverview.judgeList, []);
    assert.equal(festOverview.overviewStats.quickStats.revenue, null);
    assert.equal(festOverview.insights.avgSubmissionFee, null);
    assert.equal(festOverview.ticketSnapshot.revenue, null);
    assert.equal(festOverview.lifetime.totalSubmissions >= 12, true);
    assert.equal(festOverview.lifetime.totalTicketRevenue, null);
    assert.equal(festOverview.lifetime.seasons[0].grossRevenue, null);
    for (const row of festOverview.ticketTypeBreakdown) assert.equal(row.revenue, null);

    const festMineRaw = await check("member", minePath, 200);
    assert.ok(!festMineRaw.includes("cat-secret-canary"));
    const festMine = JSON.parse(festMineRaw);
    assert.equal(festMine.access.canManage, false);
    assert.equal(festMine.access.isOwner, false);
    assert.equal(festMine.data.venueVerification, null);
    assert.equal(festMine.data.accreditationVerification, null);
    assert.deepEqual(festMine.data.externalStreamLinks, []);
    const redactedCat = festMine.data.categories.find(c => c.id === secretCat.id);
    assert.ok(redactedCat && redactedCat.hasPassword === true && !("password" in redactedCat));

    await changeTeam({ ticketing: "view" });
    const ticketMine = JSON.parse(await check("member", minePath, 200));
    assert.equal(ticketMine.access.minimal, true);
    assert.ok(Array.isArray(ticketMine.data.eventDates) && Array.isArray(ticketMine.data.venues));
    assert.equal("categories" in ticketMine.data, false);
    assert.equal("email" in ticketMine.data, false);
    assert.equal("companyRegistrationNumber" in ticketMine.data, false);

    await changeTeam({ finance: "view" });
    const finArchivesRaw = await check("member", archivesPath, 200);
    assert.ok(!finArchivesRaw.includes(zipFilename) && !finArchivesRaw.includes("backupSizeBytes") && !finArchivesRaw.includes("totalSubmissions"));
    const finArchives = JSON.parse(finArchivesRaw);
    assert.equal(finArchives.access.canViewFestivals, false);
    assert.equal(finArchives.access.canViewFinance, true);
    assert.equal(finArchives.access.canDownload, false);
    assert.equal(Number(finArchives.data[0].totalTicketRevenue), 300);
    assert.equal("totalSubmissions" in finArchives.data[0], false);
    assert.equal("totalJudges" in finArchives.data[0], false);

    const finOverview = JSON.parse(await check("member", overviewPath, 200)).data;
    assert.ok(finOverview.financials !== null);
    assert.equal(finOverview.lifetime.totalTicketRevenue >= 300, true);
    assert.deepEqual(finOverview.recentSubmissions, []);
    assert.deepEqual(finOverview.geography.submissions, []);
    assert.deepEqual(finOverview.judgeList, []);
    assert.deepEqual(finOverview.activityFeed, []);

    const finMine = JSON.parse(await check("member", minePath, 200));
    assert.equal(finMine.access.minimal, true);
    assert.equal("eventDates" in finMine.data, false);
    assert.equal("venues" in finMine.data, false);
    assert.equal("categories" in finMine.data, false);

    await changeTeam({ festivals: "manage", finance: "manage" });
    const mgrArchives = JSON.parse(await check("member", archivesPath, 200));
    assert.equal(mgrArchives.access.canDownload, false);
    assert.equal("backupSizeBytes" in mgrArchives.data[0], false);
    await check("member", archiveDownloadPath, 403);
    await check("member", minePath, 403, "PUT", { name: "Blocked team edit" });

    // Dual-account owner switched into another organizer's team cannot download ZIP.
    const zipDual = await prisma.organizerTeamMember.create({ data: {
      organizerId, roleId: teamRole.id, name: "Zip dual", email: email("other"), userId: users.other, status: "active",
    } });
    try {
      await check("other", ctx, 200, "POST", { ...acting, teamMemberId: zipDual.id });
      await check("other", archiveDownloadPath, 403);
      await check("other", minePath, 403, "PUT", { name: "Blocked dual edit" });
    } finally {
      cookies.other = previousOtherCookies;
      await prisma.organizerTeamMember.delete({ where: { id: zipDual.id } });
    }

    // Revoked member loses access immediately on all four endpoints.
    await prisma.organizerTeamMember.update({ where: { id: team.id }, data: { status: "suspended" } });
    await check("member", archivesPath, 403);
    await check("member", archiveDownloadPath, 403);
    await check("member", overviewPath, 403);
    await check("member", minePath, 403);
    await prisma.organizerTeamMember.update({ where: { id: team.id }, data: { status: "active" } });

    // Unrelated organizer cannot download another festival's backup.
    await check("other", archiveDownloadPath, 404);

    // Owner receives minimized archive metadata (no backupFilename), backupSizeBytes, and ZIP stream.
    const ownerArchivesRaw = await check("organizer", archivesPath, 200);
    assert.ok(!ownerArchivesRaw.includes(zipFilename));
    const ownerArchives = JSON.parse(ownerArchivesRaw);
    assert.equal(ownerArchives.access.canDownload, true);
    assert.equal(ownerArchives.data[0].backupSizeBytes, zipSize);
    assert.equal(ownerArchives.data[0].canDownload, true);
    assert.equal("backupFilename" in ownerArchives.data[0], false);

    const zipRes = await fetch(origin + archiveDownloadPath, { headers: { cookie: cookies.organizer } });
    assert.equal(zipRes.status, 200);
    assert.equal(zipRes.headers.get("content-type"), "application/zip");
    assert.equal(zipRes.headers.get("cache-control"), "private, no-store");
    assert.equal(zipRes.headers.get("x-content-type-options"), "nosniff");
    assert.deepEqual(Buffer.from(await zipRes.arrayBuffer()), zipBytes);

    const ownerOverview = JSON.parse(await check("organizer", overviewPath, 200)).data;
    assert.ok(ownerOverview.financials !== null && ownerOverview.lifetime.seasons[0].grossRevenue === 590);
    const ownerMine = JSON.parse(await check("organizer", minePath, 200));
    assert.equal(ownerMine.access.isOwner, true);
    assert.equal(ownerMine.data.categories.find(c => c.id === secretCat.id)?.password, "cat-secret-canary");
  } finally {
    await changeTeam({ submissions: "view" });
    await prisma.festivalCategory.delete({ where: { id: secretCat.id } });
    await prisma.festivalArchive.delete({ where: { id: archiveRow.id } });
    await deleteBackupZip(zipFilename);
  }
  pass("festival archives, overview, mine minimization, finance gating, owner-only ZIPs and revocation");

  stage = "creative tools and voting team permissions";
  const prevSubSelection = await prisma.submission.findUniqueOrThrow({ where: { id: submission.id }, select: { selectionStatus: true } });
  const prevVotingState = await prisma.festival.findUniqueOrThrow({ where: { id: festivalId }, select: { showVoting: true } });
  await prisma.submission.update({ where: { id: submission.id }, data: { selectionStatus: "Finalist" } });
  const creativeGets = ["laurels", "laurels/config", "ads/config", "certificates/config", "certificates/rules"];
  try {
    for (const p of [...creativeGets, "voting"]) await check("guest", routeForTeam(p), 401);
    await changeTeam({ submissions: "view" });
    for (const p of [...creativeGets, "voting"]) await check("member", routeForTeam(p), 403);

    await changeTeam({ creative: "view" });
    for (const p of creativeGets) await check("member", routeForTeam(p), 200);
    const memberLaurels = JSON.parse(await check("member", routeForTeam("laurels"), 200)).data;
    assert.ok(memberLaurels.length > 0 && memberLaurels.every(item => !("creatorEmail" in item)));
    const ownerLaurels = JSON.parse(await check("organizer", routeForTeam("laurels"), 200)).data;
    assert.ok(ownerLaurels.some(item => item.creatorEmail === email("creator")));
    await check("member", routeForTeam("laurels"), 403, "POST", {});
    await check("member", routeForTeam("laurels/config"), 403, "PUT", {});
    await check("member", routeForTeam("ads/config"), 403, "PUT", {});
    await check("member", routeForTeam("certificates/config"), 403, "PUT", {});
    await check("member", routeForTeam("certificates/rules"), 403, "PUT", { rules: [] });
    await check("member", routeForTeam("voting"), 403);

    await changeTeam({ creative: "manage", judges: "view" });
    await check("member", routeForTeam("laurels"), 400, "POST", {});
    await check("member", routeForTeam("laurels/config"), 400, "PUT", {});
    await check("member", routeForTeam("ads/config"), 400, "PUT", {});
    await check("member", routeForTeam("certificates/config"), 400, "PUT", {});
    await check("member", routeForTeam("certificates/rules"), 200, "PUT", { rules: [] });
    assert.equal(JSON.parse(await check("member", routeForTeam("voting"), 200)).data.canManage, false);
    await check("member", routeForTeam("voting"), 403, "PATCH", { showVoting: true });

    await changeTeam({ creative: "manage", judges: "manage" });
    assert.equal(JSON.parse(await check("member", routeForTeam("voting"), 200)).data.canManage, true);
    await check("member", routeForTeam("voting"), 200, "PATCH", { showVoting: false });

    await prisma.user.update({ where: { id: organizerId }, data: { organizerMembership: "free" } });
    for (const p of [...creativeGets, "voting"]) await check("member", routeForTeam(p), 403);
    await check("member", routeForTeam("voting"), 403, "PATCH", { showVoting: false });
    await prisma.user.update({ where: { id: organizerId }, data: { organizerMembership: "pro" } });

    // Owner-only role creation/editing, payouts, prize awards, personal wishlist and sticky note remain blocked for team members.
    await changeTeam({ submissions: "manage" });
    await check("member", routeForTeam(`submissions/${submission.id}/award-prize`), 403, "POST", { amount: 10, selectionStatus: "Winner", paidVia: "wallet" });
    await check("member", routeForTeam("wishlist"), 403);
    await check("member", routeForTeam("sticky-note"), 403);
    await check("member", routeForTeam("roles"), 403, "POST", { name: "Blocked", permissions: {} });
    await check("member", routeForTeam("payout-settings"), 403);
    await check("member", routeForTeam("invites"), 403);
    await check("member", routeForTeam("verification"), 403);
  } finally {
    await prisma.user.update({ where: { id: organizerId }, data: { organizerMembership: "pro" } });
    await prisma.submission.update({ where: { id: submission.id }, data: prevSubSelection });
    await prisma.festival.update({ where: { id: festivalId }, data: prevVotingState });
    await changeTeam({ submissions: "view" });
  }
  pass("creative tools and voting honor owner plan, role levels and mask creator emails from non-owners");
  stage = "organizer mail access";
  const festivalsMail = api + "organizer/festival-email-templates";
  const mailTemplate = { category: "selection", status: "Finalist", subject: "Fixture [Filmmaker Name]", bodyHtml: "<p>[Project Title]</p>", autoSend: false };
  await check("guest", festivalsMail, 401);
  await check("creator", festivalsMail, 403);
  await check("member", festivalsMail, 403);
  const previewBrand = api + "organizer/email-branding";
  await check("member", previewBrand, 403);
  assert.equal(JSON.parse(await check("other", previewBrand, 200)).data.name, null);
  await prisma.organizerRole.update({ where: { id: teamRole.id }, data: { permissions: { results: "view" } } });
  assert.equal(JSON.parse(await check("member", previewBrand, 200)).data.name, festival.name);
  assert.equal(JSON.parse(await check("member", festivalsMail, 200)).data.canManage, false);
  await check("member", festivalsMail, 403, "PATCH", mailTemplate);
  await check("member", festivalsMail + "/send", 403, "POST", mailTemplate);
  await check("member", festivalsMail + "/notify-mode", 403, "PATCH", { resultNotifyMode: "immediately" });
  await prisma.organizerRole.update({ where: { id: teamRole.id }, data: { permissions: { results: "manage" } } });
  await check("member", festivalsMail, 400, "PATCH", { ...mailTemplate, subject: "First\nSecond" });
  await check("member", festivalsMail, 200, "PATCH", mailTemplate);
  assert.ok((await check("organizer", festivalsMail, 200)).includes(mailTemplate.subject));
  assert.ok(!(await check("other", festivalsMail, 200)).includes(mailTemplate.subject));
  for (const route of ["ticket-emails/recipients", "team-emails/recipients", "ticket-email-templates"]) {
    await check("member", api + "organizer/" + route, 403);
    await check("organizer", api + "organizer/" + route, 200);
  }
  pass("festival email view and manage, isolated templates and owner-only contacts");

  stage = "festival mail opt out";
  const pref = { userId: creatorId, audience: "creator" };
  const originalPref = await prisma.notificationPreference.findUnique({ where: { userId_audience: pref } });
  const disabled = { disabledCategories: ["judging_status"] };
  await prisma.notificationPreference.upsert({ where: { userId_audience: pref }, create: { ...pref, ...disabled }, update: disabled });
  const previousSubmission = await prisma.submission.findUniqueOrThrow({ where: { id: submission.id },
    select: { selectionStatus: true, submissionStatus: true, selectionEmailSentForStatus: true } });
  const candidate = { selectionStatus: "Finalist", submissionStatus: "In Consideration", selectionEmailSentForStatus: null };
  await prisma.submission.update({ where: { id: submission.id }, data: candidate });
  const separateFestival = await prisma.festival.create({ data: { organizerId, name: "Other edition", slug: "other-edition", eventTypes: [] } });
  const separateCategory = await prisma.festivalCategory.create({ data: { festivalId: separateFestival.id, name: "Another edition" } });
  const separateSubmission = await prisma.submission.create({ data: { ...candidate, creatorId, projectId, organizerId,
    festivalId: separateFestival.id, categoryId: separateCategory.id } });
  const delivery = JSON.parse(await check("member", festivalsMail + "/send", 200, "POST", mailTemplate)).data;
  assert.deepEqual(delivery, { sent: 0, failed: 0, skipped: 1, total: 1 });
  assert.equal((await prisma.submission.findUniqueOrThrow({ where: { id: separateSubmission.id } })).selectionEmailSentForStatus, null);
  assert.equal((await prisma.submission.findUniqueOrThrow({ where: { id: submission.id } })).selectionEmailSentForStatus, "Finalist");
  await prisma.submission.update({ where: { id: submission.id }, data: { submissionStatus: "Withdrawn" } });
  await check("member", festivalsMail + "/send", 400, "POST", mailTemplate);
  await prisma.submission.update({ where: { id: submission.id }, data: previousSubmission });
  if (originalPref) await prisma.notificationPreference.update({ where: { userId_audience: pref }, data: { disabledCategories: originalPref.disabledCategories } });
  else await prisma.notificationPreference.delete({ where: { userId_audience: pref } });
  await prisma.submission.delete({ where: { id: separateSubmission.id } });
  await prisma.festivalCategory.delete({ where: { id: separateCategory.id } });
  await prisma.festival.delete({ where: { id: separateFestival.id } });
  pass("festival email skips opt-outs and excludes other editions and withdrawn submissions");
  stage = "organizer role checks";
  await check("member", boxUrl, 403);
  await prisma.organizerRole.update({ where: { id: teamRole.id }, data: { permissions: { submissions: "view", attendees: "view" } } });
  assert.equal(JSON.parse(await check("member", boxUrl, 200)).data.canManage, false);
  await check("member", firstDoor, 403, "PATCH", { action: "archive" });
  await check("member", firstDoor, 403, "DELETE");
  await check("member", boxUrl, 403, "POST", atDoor);
  await prisma.organizerRole.update({ where: { id: teamRole.id }, data: { permissions: { submissions: "view", attendees: "manage" } } });
  await check("member", firstDoor, 200, "PATCH", { action: "archive" });
  await check("member", firstDoor, 200, "PATCH", { action: "restore" });
  pass("attendee view and manage are scoped to the active organizer team");
  const priorPlan = await prisma.user.findUniqueOrThrow({ where: { id: organizerId }, select: { organizerMembership: true } });
  await prisma.user.update({ where: { id: organizerId }, data: { organizerMembership: "premium" } });
  await check("member", api + "organizer/webhooks", 403);
  await prisma.organizerRole.update({ where: { id: teamRole.id }, data: { permissions: { submissions: "view", integrations: "view" } } });
  await check("member", api + "organizer/webhooks", 200);
  await check("member", api + "organizer/webhooks", 403, "POST", {});
  await check("member", api + "organizer/tracking-integrations", 403, "PATCH", {});
  await prisma.user.update({ where: { id: organizerId }, data: { organizerMembership: "free" } });
  await check("member", api + "organizer/webhooks", 403);
  await prisma.user.update({ where: { id: organizerId }, data: priorPlan });
  pass("team access combines owner plan, channel permissions and downgrade");
  await prisma.organizerRole.update({ where: { id: teamRole.id }, data: { permissions: { team: "manage", submissions: "view" } } });
  const more = await prisma.organizerRole.create({ data: { organizerId, name: "Finance", permissions: { finance: "manage" } } });
  await check("member", api + "organizer/team-members", 403, "POST", { name: "New", email: email("new"), roleId: more.id });
  await check("member", api + "organizer/team-members/" + team.id, 403, "PATCH", { roleId: more.id });
  await check("organizer", api + "organizer/team-members/" + team.id, 409, "PATCH", { email: email("changed") });
  await prisma.organizerTeamMember.update({ where: { id: team.id }, data: { status: "suspended" } });
  await check("member", festivalsMail, 403);
  await check("member", previewBrand, 403);
  await check("organizer", api + "organizer/team-emails/send", 404, "POST", {
    groupType: "role", roleId: teamRole.id, recipientMode: "single", recipientId: team.id,
    subject: "Synthetic", bodyHtml: "<p>Disabled recipient</p>",
  });
  pass("revoked email access and suspended single recipient blocked");
  await check("member", api + "organizer/submissions", 403);
  await check("member", boxUrl, 403);
  await check("member", ctx, 200, "POST", { type: "creator-team", teamMemberId: creatorTeam.id });
  const creatorPlan = JSON.parse(await check("member", api + "creator/membership", 200)).data;
  assert.ok(Object.keys(creatorPlan).every(k => ["planId", "membership"].includes(k)) && creatorPlan.planId);
  await check("member", api + "creator/membership/available-coupon", 403);
  await check("member", api + "projects/me", 200);
  await check("member", api + "projects/" + projectId, 403, "PUT", {});
  await prisma.creatorTeamMember.delete({ where: { id: creatorTeam.id } });
  await check("member", api + "projects/me", 403);
  await check("member", api + "creator/membership/available-coupon", 403);
  pass("wrong tenant, active and revoked memberships for both dashboards");
  const downloads = api + "organizer/download-requests/" + request.id + "/download";
  await check("other", downloads, 404);
  await check("organizer", downloads, 403);
  const review = (status) => check("creator", api + "download-requests/" + request.id, 200, "PATCH", { status });
  await review("Approved");
  await check("organizer", downloads, 200);
  await review("Revoked");
  await check("organizer", downloads, 403);
  pass("pending, approved and revoked download on the same URL");
  assert.ok(!(await check("judge", api + "judge/submissions", 200)).includes("screener-canary"));
  await prisma.judge.update({ where: { id: judge.id }, data: { isActive: false } });
  await check("judge", api + "judge/submissions", 403);
  pass("judge file privacy and revoked access");
  stage = "dual role inbox";
  const { createNotification } = require("../src/lib/notifications.ts");
  const features = await prisma.platformSetting.upsert({ where: { id: "singleton" }, create: { id: "singleton" }, update: {} });
  const dualRole = users.other;
  try {
    await prisma.platformSetting.update({ where: { id: "singleton" }, data: {
      systemNotificationsForCreators: true, systemNotificationsForOrganizers: false,
      festivalNotificationsForCreators: false, festivalNotificationsForOrganizers: true,
    } });
    const seed = { userId: dualRole, source: "System", title: "Local system", body: "Inbox fixture" };
    assert.ok(await createNotification(prisma, { ...seed, audience: "creator" }));
    assert.equal(await createNotification(prisma, { ...seed, audience: "organizer" }), null);
    assert.ok(await createNotification(prisma, { ...seed, audience: "organizer", source: "Festival" }));
    assert.equal(await createNotification(prisma, { ...seed, audience: "creator", source: "Festival" }), null);
  } finally {
    await prisma.platformSetting.update({ where: { id: "singleton" }, data: {
      systemNotificationsForCreators: features.systemNotificationsForCreators,
      systemNotificationsForOrganizers: features.systemNotificationsForOrganizers,
      festivalNotificationsForCreators: features.festivalNotificationsForCreators,
      festivalNotificationsForOrganizers: features.festivalNotificationsForOrganizers,
    } });
  }
  pass("dual-role recipients respect the target audience preference");
  const inboxPath = (audience) => api + "notifications?audience=" + audience;
  const sources = ["Festival", "Platform Admin", "Super Admin", "System"];
  const inboxFixtures = [];
  for (const audience of ["creator", "organizer"]) {
    for (const source of sources) {
      const entry = await createNotification(prisma, {
        userId: dualRole, audience, source, title: "Synthetic " + audience + " " + source, body: "Inbox test",
      });
      assert.ok(entry);
      inboxFixtures.push(entry);
    }
  }
  const alertsFor = async (audience) => JSON.parse(await check("other", inboxPath(audience), 200)).data.filter((a) => a.title.startsWith("Synthetic "));
  const creatorMessages = await alertsFor("creator");
  const organizerMessages = await alertsFor("organizer");
  assert.equal(creatorMessages.length, 4);
  assert.equal(organizerMessages.length, 4);
  assert.ok(creatorMessages.every(a => a.title.startsWith("Synthetic creator ")));
  assert.ok(organizerMessages.every(a => a.title.startsWith("Synthetic organizer ")));
  const changeOne = api + "notifications/" + inboxFixtures[0].id;
  await check("guest", inboxPath("creator"), 401);
  await check("member", changeOne, 404, "DELETE");
  await check("other", inboxPath("creator"), 200, "PATCH", { markAllRead: true });
  assert.ok((await alertsFor("organizer")).every((a) => !a.read));
  assert.ok((await alertsFor("creator")).every((a) => a.read));
  await check("other", changeOne, 200, "PATCH", { read: false });
  assert.equal((await alertsFor("creator")).filter((a) => !a.read).length, 1);
  await check("other", changeOne, 200, "DELETE");
  assert.equal((await alertsFor("creator")).length, 3);
  pass("four inbox sources, read all scoped by role, change one, dismiss and owner checks");
  await prisma.notification.create({ data: { userId: creatorId, source: "Festival", audience: "creator",
    title: "Screening update", body: "Your festival screening is scheduled for Friday. You can review the programme in your dashboard." } });

  stage = "design assets";
  const imageBytes = await require("sharp")({ create: { width: 16, height: 16, channels: 3, background: "#6445d5" } }).png().toBuffer();
  const preview = "data:image/png;base64," + imageBytes.toString("base64");
  const creatorUpload = api + "creator/video-upload";
  const guestUpload = quick + "/video-upload";
  const photoBody = { title: "Test image", videoData: preview };
  await check("guest", guestUpload, 400, "POST", { ...photoBody, videoData: "data:image/png;base64,YWJj" });
  const creatorPhoto = JSON.parse(await check("creator", creatorUpload, 201, "POST", photoBody)).data;
  const guestPhoto = JSON.parse(await check("guest", guestUpload, 201, "POST", photoBody)).data;
  const photoExists = async photo => {
    assert.match(photo.link, /^\/api\/v1\/project-images\/storage-[a-f0-9-]{36}\.webp$/);
    const id = photo.link.split("/").pop().split(".")[0];
    return !!await prisma.videoAsset.findUnique({ where: { id } });
  };
  const imageResponse = await fetch(origin + creatorPhoto.link, { headers: { cookie: cookies.creator } });
  assert.equal(imageResponse.status, 200);
  assert.equal(imageResponse.headers.get("cache-control"), "private, no-store");
  assert.equal(imageResponse.headers.get("content-type"), "image/webp");
  assert.equal((await require("sharp")(Buffer.from(await imageResponse.arrayBuffer())).metadata()).format, "webp");
  await check("guest", creatorPhoto.link, 404);
  await check("other", creatorPhoto.link, 404);
  await check("creator", guestPhoto.link, 404);
  await prisma.project.update({ where: { id: projectId }, data: { mainProjectUrl: creatorPhoto.link } });
  try {
    await check("creator", creatorUpload, 200, "DELETE", creatorPhoto);
    assert.ok(await photoExists(creatorPhoto));
    const signed = JSON.parse(await check("organizer", file, 200, "POST", { password: project.filePassword })).data.mainProjectUrl;
    assert.ok(signed.startsWith(creatorPhoto.link + "?until="));
    await review("Approved");
    const photoDownload = JSON.parse(await check("organizer", downloads, 200)).data;
    assert.equal(photoDownload.quality, "WebP");
    assert.equal((await fetch(origin + photoDownload.url)).status, 200);
    await review("Revoked");
    await check("organizer", downloads, 403);
    pass("private WebP download granted on approval and new downloads denied upon revocation");
    assert.equal((await fetch(origin + signed)).status, 200);
    assert.equal((await fetch(origin + signed.replace(/until=\d+/, "until=1"))).status, 404);
    await prisma.project.update({ where: { id: projectId }, data: { mainProjectUrl: guestPhoto.link } });
    const unowned = JSON.parse(await check("organizer", file, 200, "POST", { password: project.filePassword }));
    assert.equal(unowned.data.mainProjectUrl, "");
  } finally {
    await prisma.project.update({ where: { id: projectId }, data: { mainProjectUrl: project.mainProjectUrl } });
  }
  pass("private Storage WebP, workspace, attachment protection, signed read and tampering");
  assert.ok(guestPhoto.claimToken && !creatorPhoto.claimToken);
  await check("guest", guestUpload, 200, "DELETE", { link: creatorPhoto.link, claimToken: guestPhoto.claimToken });
  await check("guest", guestUpload, 200, "DELETE", { link: guestPhoto.link });
  await check("guest", guestUpload, 200, "DELETE", { link: guestPhoto.link, claimToken: secret() });
  await check("creator", creatorUpload, 200, "DELETE", guestPhoto);
  assert.ok(await photoExists(guestPhoto) && await photoExists(creatorPhoto));
  await check("guest", guestUpload, 200, "DELETE", guestPhoto);
  await check("creator", creatorUpload, 200, "DELETE", creatorPhoto);
  assert.ok(!await photoExists(guestPhoto) && !await photoExists(creatorPhoto));
  pass("image decoding, creator workspace and separate anonymous cleanup receipt");
  const proofImage = { email: email("quick-image"), otp: String(require("node:crypto").randomInt(100000, 1000000)) };
  const imageCode = emailOtpRecord("quick-project", (await lib.auth.$context).secret, proofImage.email, proofImage.otp);
  await prisma.verification.create({ data: imageCode });
  await check("imageGuest", verifyQuick, 200, "POST", proofImage);
  const uploaded = JSON.parse(await check("guest", guestUpload, 201, "POST", photoBody)).data;
  const imageDraft = { ...quickBody, slug: "image-only", email: proofImage.email, mediaMethod: "file", mediaUrl: uploaded.link };
  await check("imageGuest", quick, 400, "POST", { ...imageDraft, mediaClaimToken: secret() });
  await check("imageGuest", quick, 201, "POST", { ...imageDraft, mediaClaimToken: uploaded.claimToken });
  const claimedProject = await prisma.project.findUniqueOrThrow({ where: { slug: imageDraft.slug } });
  const idForImage = uploaded.link.split("/").pop().split(".")[0];
  await check("guest", guestUpload, 200, "DELETE", uploaded);
  const claimedAsset = await prisma.videoAsset.findUniqueOrThrow({ where: { id: idForImage } });
  assert.equal(claimedAsset.ownerUserId, claimedProject.creatorId);
  assert.equal(claimedAsset.purpose, "project-image");
  assert.equal(claimedAsset.claimTokenHash, null);
  assert.ok(claimedAsset.sizeMB > 0 && claimedProject.mainFileSizeMB === claimedAsset.sizeMB);
  pass("anonymous Storage upload requires a valid claim and an old receipt cannot delete the attached draft");
  const { writeProjectImage, removeProjectImage, readProjectImage } = require("../src/lib/server/project-storage.ts");
  const { runVideoCleanupSweep } = require("../src/lib/server/video-cleanup.ts");
  const storageKeys = ["BUNNY_STORAGE_HOST", "BUNNY_STORAGE_ZONE", "BUNNY_STORAGE_ACCESS_KEY", "BUNNY_STREAM_API_KEY"];
  const beforeSweep = storageKeys.map(key => process.env[key]);
  let staleId;
  try {
    for (const key of storageKeys) delete process.env[key];
    staleId = await writeProjectImage(imageBytes);
    await prisma.videoAsset.create({ data: { id: staleId, purpose: "quick-image", createdAt: new Date(0) } });
    const sweep = await runVideoCleanupSweep();
    assert.equal(sweep.removed, 1);
    assert.equal(await prisma.videoAsset.findUnique({ where: { id: staleId } }), null);
    await assert.rejects(readProjectImage(staleId));
    assert.equal((await runVideoCleanupSweep()).removed, 0);
    assert.ok(await photoExists(uploaded));
  } finally {
    if (staleId) await removeProjectImage(staleId);
    storageKeys.forEach((key, i) => { process.env[key] = beforeSweep[i]; });
  }
  pass("abandoned private image cleanup runs once without Stream and preserves claimed images");
  const large = "data:image/png;base64," + Buffer.alloc(1024 * 1024 + 1).toString("base64");
  const designPath = api + "design-services/request";
  const brief = { serviceId: "custom", serviceTitle: "Poster", description: "A festival poster", requesterRole: "creator" };
  const designRule = { role: "creator", plan: "free", feature: "design-services", enabled: false };
  await prisma.user.update({ where: { id: users.admin }, data: { isSuperAdmin: true } });
  await check("admin", planAccess, 200, "PUT", designRule);
  assert.deepEqual(await toolsFor("creator", "creator"), []);
  await check("creator", designPath, 403, "POST", brief);
  await check("admin", planAccess, 200, "PUT", { ...designRule, enabled: true });
  await prisma.user.update({ where: { id: users.admin }, data: { isSuperAdmin: false } });
  assert.deepEqual(await toolsFor("creator", "creator"), ["design-services"]);
  pass("design submissions follow Standard plan toggle");
  await check("guest", designPath, 401, "POST", brief);
  await check("creator", designPath, 403, "POST", { ...brief, requesterRole: "organizer" });
  await check("creator", designPath, 400, "POST", { ...brief, referenceImages: Array(6).fill(preview) });
  await check("creator", designPath, 400, "POST", { ...brief, referenceImages: [large] });
  await check("creator", designPath, 400, "POST", { ...brief, referenceImages: ["data:image/png;base64,YWJj"] });
  await check("creator", designPath, 400, "POST", { ...brief, referenceImages: [preview.replace("image/png", "image/jpeg")] });
  await check("organizer", designPath, 201, "POST", { ...brief, requesterRole: "organizer", referenceImage: preview });
  const createdBrief = JSON.parse(await check("creator", designPath, 201, "POST", { ...brief, referenceImages: Array(5).fill(preview) })).data;
  const references = await prisma.designReference.findMany({ where: { requestId: createdBrief.id }, orderBy: { position: "asc" } });
  assert.equal(references.length, 5);
  assert.ok(imageBytes.equals(references[4].content));
  const designAdmin = api + "admin/design-services";
  const picturePath = designAdmin + "/references/" + references[0].id;
  await check("admin", picturePath, 403);
  await prisma.adminRolePermission.create({ data: { roleId: role.id, channel: "design-services", canView: true, canEdit: true } });
  await check("creator", picturePath, 403);
  const picture = await fetch(origin + picturePath, { headers: { cookie: cookies.admin } });
  assert.equal(picture.status, 200);
  assert.ok(imageBytes.equals(new Uint8Array(await picture.arrayBuffer())));
  assert.ok(picture.headers.get("cache-control").includes("no-store"));
  const asset = { filename: "test.png", sizeBytes: 1, url: preview };
  const booking = { serviceId: "fixture", role: "creator", tierKey: "local", unit: "day", date: "2032-03-03", projectId };
  await check("creator", api + "marketing/bookings", 400, "POST", { ...booking, assets: Array(4).fill(asset) });
  await check("creator", api + "marketing/bookings", 400, "POST", { ...booking, assets: [{ ...asset, url: large }] });
  pass("design references, legacy payload, ownership and marketing upload limits");
  const updateBrief = { requestId: createdBrief.id, status: "In Progress" };
  for (let i = 0; i < 2; i++) await check("admin", designAdmin, 200, "PATCH", updateBrief);
  assert.equal(await prisma.notification.count({ where: { userId: creatorId, title: "Design request update" } }), 1);
  assert.equal(await prisma.designStatusEmail.count({ where: { requestId: createdBrief.id } }), 1);
  const { deliverDesignUpdates } = require("../src/lib/server/design-status-email.ts");
  const deliveries = [];
  const testTime = new Date(Date.now() + 1000);
  const mockMail = async (message) => {
    deliveries.push(message.idempotencyKey);
    if (deliveries.length === 1) throw new Error("Simulated failure");
  };
  assert.equal(await deliverDesignUpdates(mockMail, testTime), 0);
  assert.equal(await deliverDesignUpdates(mockMail, testTime), 0);
  assert.equal(await deliverDesignUpdates(mockMail, new Date(testTime.getTime() + 301000)), 1);
  assert.equal(await deliverDesignUpdates(mockMail, new Date(testTime.getTime() + 901000)), 0);
  assert.equal(deliveries.length, 2);
  assert.ok(deliveries[0] && deliveries[0] === deliveries[1]);
  pass("duplicate status, one alert and retry with the same simulated delivery key");

  stage = "team invitation provisioning";
  for (const kind of ["creator", "organizer"]) {
    const roleId = kind === "creator" ? creatorRole.id : teamRole.id;
    const table = kind === "creator" ? prisma.creatorTeamMember : prisma.organizerTeamMember;
    const newEmail = email("new-" + kind);
    const endpoint = api + kind + "/team-members";
    const created = JSON.parse(await check(kind, endpoint, 201, "POST", {
      name: "New Member", email: newEmail, roleId,
    })).data;
    const linked = await table.findUniqueOrThrow({ where: { id: created.id } });
    assert.equal(linked.status, "active");
    assert.ok(linked.userId);
    const setup = await prisma.verification.findFirstOrThrow({
      where: { value: linked.userId, identifier: { startsWith: "reset-password:" } },
    });
    const initial = secret();
    await lib.auth.api.resetPassword({ body: { token: setup.identifier.slice("reset-password:".length), newPassword: initial } });
    const result = await lib.auth.api.signInEmail({ body: { email: newEmail, password: initial } });
    assert.ok(result.user.id === linked.userId);
    pass(kind + " team invite, password setup and sign-in without delivery");
  }

  stage = "festival card availability";
  const beforeCards = await prisma.user.findUniqueOrThrow({ where: { id: creatorId }, select: { creatorMembership: true } });
  await prisma.user.update({ where: { id: creatorId }, data: { creatorMembership: "free" } });
  await check("creator", api + "creator/recommendations", 403);
  await prisma.user.update({ where: { id: creatorId }, data: { creatorMembership: "pro" } });
  const cardsFestival = await prisma.festival.create({ data: {
    organizerId, name: "Cards Festival", slug: "cards-test", eventTypes: ["Film Festival"],
    coverImage: "/stage.webp", logo: "/stage.webp", eventStartDate: new Date("2032-02-01T00:00:00Z"), eventEndDate: new Date("2032-02-03T00:00:00Z"),
    visibility: "public", approvalStatus: "approved", membership: "pro", hasTickets: true, acceptSubmissions: true,
  } });
  const cardEntry = { festivalId: cardsFestival.id };
  await prisma.featuredFestival.create({ data: cardEntry });
  await prisma.sponsorshipSlot.create({ data: { ...cardEntry, entityType: "festival", slot: "grid" } });
  await prisma.homeSlot.create({ data: { ...cardEntry, slot: "gallery" } });
  const cardsTicket = await prisma.ticketType.create({ data: {
    ...cardEntry, name: "Entry", type: "free", quantity: 1, date: "2032-02-01", time: "12:00", salesEnd: new Date(0),
  } });
  const verifyCard = async (expected) => {
    for (const [actor, endpoint] of [["guest", "featured/festivals"], ["guest", "sponsorship-slots?entityType=festival&slot=grid"], ["creator", "creator/recommendations"], ["guest", "festivals"]]) {
      const items = JSON.parse(await check(actor, api + endpoint, 200)).data;
      const card = items.find(item => item.slug === "cards-test");
      assert.equal(card?.hasTickets, expected);
    }
  };
  await verifyCard(false);
  await prisma.ticketType.update({ where: { id: cardsTicket.id }, data: { salesEnd: null } });
  await verifyCard(true);
  await check("guest", api + "wishlist", 401);
  const wishlist = JSON.parse(await check("creator", api + "wishlist", 200)).data;
  assert.ok(wishlist.recommendations.some(row => row.slug === "cards-test" && row.hasTickets));
  pass("signed-in wishlist resolves ticket availability and guest access remains restricted");
  await prisma.festival.update({ where: { id: cardsFestival.id }, data: { suspended: true } });
  await verifyCard(undefined);
  const favoritesPath = api + "wishlist/favorites";
  const listsPath = api + "wishlist/lists";
  const savedList = JSON.parse(await check("creator", listsPath, 201, "POST", { name: "Visible" })).data;
  const savePaths = [favoritesPath, listsPath + "/" + savedList.id + "/festivals"];
  const saveCard = async status => {
    for (const path of savePaths) await check("creator", path, status, "POST", { festivalId: cardsFestival.id });
  };
  const checkSaved = async visible => {
    const saved = JSON.parse(await check("creator", api + "wishlist", 200)).data;
    const lists = JSON.parse(await check("creator", listsPath, 200)).data;
    for (const entries of [saved.favorites, lists.find(l => l.id === savedList.id).festivals])
      assert.equal(entries.some(f => f.slug === "cards-test"), visible);
    assert.ok(!saved.recommendations.some(f => f.slug === "cards-test"));
  };
  await saveCard(404);
  await checkSaved(false);
  await prisma.festival.update({ where: { id: cardsFestival.id }, data: { suspended: false } });
  await saveCard(201);
  await checkSaved(true);
  for (const data of [{ visibility: "unlisted" }, { visibility: "public", suspended: true }]) {
    await prisma.festival.update({ where: { id: cardsFestival.id }, data });
    await checkSaved(false);
    await saveCard(404);
  }
  await prisma.festival.update({ where: { id: cardsFestival.id }, data: { suspended: false } });
  await checkSaved(true);
  pass("creator favorites and lists hide unavailable festivals, refuse writes and retain restored entries");
  pass("plan gate, recommendations, featured, sponsor and catalog cards reflect sale window and festival suspension");
  const adminSuggestions = api + "admin/cart-suggestions";
  const suggestionsPath = api + "festivals/cart-suggestions";
  const suggestions = async () => JSON.parse(await check("guest", suggestionsPath, 200)).data.festivals;
  const curated = { enabled: true, mode: "manual", limit: 1, festivalIds: [cardsFestival.id, cardsFestival.id, "missing"] };
  await check("creator", adminSuggestions, 403, "PUT", curated);
  await prisma.user.update({ where: { id: users.admin }, data: { isSuperAdmin: true } });
  const previousSuggestions = JSON.parse(await check("admin", adminSuggestions, 200)).data.config;
  const curatedResult = JSON.parse(await check("admin", adminSuggestions, 200, "PUT", curated)).data;
  assert.deepEqual(curatedResult.festivalIds, [cardsFestival.id]);
  stage = "cart-suggestions add check";
  await db.exec("ALTER TABLE activity_log ADD CONSTRAINT test_suggestions_log CHECK (action <> 'admin.cart_suggestions_update') NOT VALID");
  try {
    stage = "cart-suggestions expect 500";
    await check("admin", adminSuggestions, 500, "PUT", { ...curated, enabled: false });
  } finally {
    stage = "cart-suggestions drop check";
    await db.exec("ALTER TABLE activity_log DROP CONSTRAINT test_suggestions_log");
  }
  const [suggestedCard] = await suggestions();
  assert.equal(suggestedCard.hasTickets, true);
  assert.equal(suggestedCard.logo, "/stage.webp");
  assert.equal(suggestedCard.coverImage, "/stage.webp");
  assert.ok(suggestedCard.eventEndDate.startsWith("2032-02-03"));
  assert.ok(!Object.hasOwn(suggestedCard, "deadlines"));
  await prisma.festival.update({ where: { id: cardsFestival.id }, data: { submissionCloseDate: new Date(0) } });
  assert.equal((await suggestions()).length, 0);
  await prisma.festival.update({ where: { id: cardsFestival.id }, data: { submissionCloseDate: null } });
  await check("admin", adminSuggestions, 200, "PUT", { ...curated, enabled: false });
  assert.equal((await suggestions()).length, 0);
  await check("admin", adminSuggestions, 200, "PUT", { ...curated, mode: "auto" });
  assert.ok((await suggestions()).some(f => f.id === cardsFestival.id));
  await check("admin", adminSuggestions, 200, "PUT", curated);
  await prisma.user.update({ where: { id: users.admin }, data: { isSuperAdmin: false } });
  pass("cart curation, deduplication, audit rollback, dates, deadline, automatic mode and off");

  if (process.argv.includes("--screens")) {
    stage = "browser";
    const { chromium } = require("../var/hub-review/node_modules/playwright-core");
    const browser = await chromium.launch({ channel: "chrome", headless: true });
    try {
      const page = await browser.newPage({ reducedMotion: "reduce" });
      await page.route("**/*", (route) => route.request().url().startsWith(origin) ? route.continue() : route.abort());
      const closeFeedback = page.getByRole("button", { name: "Close feedback", exact: true });
      await page.addLocatorHandler(closeFeedback, () => closeFeedback.click());
      const promo = page.locator('[role="dialog"]').filter({ has: page.getByAltText("Festival Deals Crowd Banner") });
      await page.addLocatorHandler(promo, () => promo.getByRole("button", { name: "Close", exact: true }).click());
      stage = "browser cards on home";
      const buyCard = 'a[href="/festivals/checkout?slug=cards-test"]';
      const viewCard = 'a[href="/festivals/cards-test"]';
      await page.goto(origin, { waitUntil: "domcontentloaded" });
      await page.locator(buyCard).first().waitFor({ timeout: 16000 });
      assert.ok(/buy ticket/i.test(await page.locator(buyCard).first().innerText()));
      assert.equal(await page.locator(viewCard).count(), 0);
      stage = "browser tickets page action";
      await page.goto(origin + "/tickets", { waitUntil: "domcontentloaded" });
      await page.locator(buyCard).first().waitFor({ timeout: 16000 });
      assert.equal(await page.locator(viewCard).filter({ hasText: /view festival/i }).count(), 0);
      stage = "browser festival page action";
      await page.goto(origin + "/festivals", { waitUntil: "domcontentloaded" });
      await page.locator(buyCard).first().waitFor({ timeout: 16000 });
      assert.equal(await page.locator(viewCard).filter({ hasText: /view festival/i }).count(), 0);
      const submitCard = 'a[href="/festivals/cards-test?submit=1"]';
      await page.locator(submitCard).first().waitFor({ timeout: 7000 });
      const checkActions = async (mode, expected, excluded) => {
        const action = page.locator(submitCard).first().locator("xpath=../..");
        await action.locator(expected).waitFor({ timeout: 10000 });
        assert.equal(await action.locator(excluded).count(), 0);
        const tile = page.locator("main.catalog section").locator(expected).first();
        await tile.waitFor({ timeout: 10000 });
        await tile.focus();
        for (const width of [360, 768, 1440]) {
          await page.setViewportSize({ width, height: 960 });
          await delay(400);
          await action.evaluate(el => el.scrollIntoView({ block: "center", behavior: "instant" }));
          stage = "festival card " + mode + " at " + width;

          await action.locator(expected).click({ trial: true, timeout: 7000 });
          await action.locator(submitCard).click({ trial: true, timeout: 7000 });
          await page.mouse.move(1, 1);
          await delay(450);
          assert.ok(await action.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
          await action.screenshot({ path: "var/boz-actions-" + mode + "-" + width + ".png", animations: "disabled" });
        }
      };
      await checkActions("buy", buyCard, viewCard);
      const cartCard = async (selling) => {
        stage = "browser cart " + (selling ? "buy" : "view");
        await page.goto(origin + "/cart", { waitUntil: "domcontentloaded" });
        const suggestion = page.locator("article").filter({ hasText: "Cards Festival" });
        await suggestion.locator(submitCard).waitFor({ timeout: 12000 });
        const action = suggestion.getByRole("link", { name: selling ? "Buy Tickets" : "View Festival", exact: true });
        await action.waitFor({ timeout: 8000 });
        assert.equal(await action.getAttribute("href"), selling ? "/festivals/checkout?slug=cards-test" : "/festivals/cards-test");
        assert.equal(await suggestion.locator(buyCard).count(), selling ? 1 : 0);
        assert.ok((await suggestion.innerText()).includes("2032"));
        assert.equal(await suggestion.locator("img").count(), 2);
        if (selling) for (const width of [360, 768, 1440]) {
          await page.setViewportSize({ width, height: 960 });
          await suggestion.evaluate(el => el.scrollIntoView({ block: "center", behavior: "instant" }));
          await action.click({ trial: true, timeout: 8000 });
          await page.mouse.move(1, 1);
          await delay(500);
          assert.ok(await suggestion.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
          await suggestion.screenshot({ path: "var/boz-cart-card-" + width + ".png", animations: "disabled" });
        }
      };
      await cartCard(true);
      await prisma.ticketType.update({ where: { id: cardsTicket.id }, data: { archived: true } });
      await cartCard(false);
      pass("curated cart card with event dates, artwork, submission and stock-dependent actions at three widths");
      stage = "browser closed festival action";
      await page.goto(origin + "/festivals", { waitUntil: "domcontentloaded" });
      await page.locator(viewCard).filter({ hasText: /view festival/i }).first().waitFor({ timeout: 15000 });
      assert.equal(await page.locator(buyCard).count(), 0);
      await page.locator(submitCard).first().waitFor({ timeout: 7000 });
      await checkActions("view", viewCard, buyCard);
      await page.goto(origin, { waitUntil: "domcontentloaded" });
      await page.locator(viewCard).first().waitFor({ timeout: 15000 });
      assert.equal(await page.locator(buyCard).count(), 0);
      await prisma.user.update({ where: { id: creatorId }, data: beforeCards });
      const { setCartSuggestionsConfig } = require("../src/lib/server/cart-suggestions.ts");
      await setCartSuggestionsConfig(prisma, previousSuggestions);
      await prisma.festival.delete({ where: { id: cardsFestival.id } });
      pass("gallery, ticket listing and festival cards swap ticket and view actions while preserving submit");
      stage = "browser public project demo";
      await prisma.project.update({ where: { id: projectId }, data: { trailerUrl: "https://studio.wistia.com/medias/bozdemo123" } });
      await page.goto(origin + "/projects/river", { waitUntil: "domcontentloaded" });
      const demo = page.getByRole("button", { name: "Preview project demo" });
      await demo.waitFor({ timeout: 18000 });
      assert.equal(await page.locator('iframe[src*="wistia"]').count(), 0);
      await demo.press("Enter");
      const player = page.locator('iframe[src*="fast.wistia.net"]');
      await player.waitFor({ state: "attached", timeout: 10000 });
      assert.equal(await player.getAttribute("src"), "https://fast.wistia.net/embed/iframe/bozdemo123");
      assert.equal(await page.locator('[href*="screener-canary"],[src*="screener-canary"]').count(), 0);
      assert.equal(await page.getByRole("link", { name: "Open original link" }).getAttribute("href"), "https://studio.wistia.com/medias/bozdemo123");
      await prisma.project.update({ where: { id: projectId }, data: { trailerUrl: null } });
      pass("public demo uses an inline player only after keyboard activation and hides the protected screener");
      stage = "browser ballot";
      await prisma.festival.update({ where: { id: festivalId }, data: { votingStartAt: new Date(0), votingEndAt: tomorrow } });
      await prisma.ticketOrder.update({ where: { id: freeOrder.id }, data: { refundedQuantity: 0 } });
      await page.goto(origin + "/festivals/autumn/vote/" + ref, { waitUntil: "domcontentloaded" });
      await page.getByText("River of Light", { exact: true }).first().waitFor({ timeout: 18000 });
      assert.ok(await page.locator("button:disabled").count());
      const capture = async name => {
        for (const width of [360, 768, 1440]) {
          await page.setViewportSize({ width, height: 960 });
          await delay(450);
          assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
          await page.screenshot({ path: "var/boz-" + name + "-" + width + ".png", animations: "disabled" });
        }
      };
      await capture("vote");
      pass("already voted ballot at three viewport widths");
      await prisma.festival.update({ where: { id: festivalId }, data: { votingStartAt: null, votingEndAt: null, hasTickets: true } });
      await prisma.ticketType.update({ where: { id: single.id }, data: { quantity: 2, archived: false } });
      await prisma.ticketType.update({ where: { id: admission.id }, data: { archived: true } });
      await page.context().addCookies(cookies.creator.split("; ").map(c => ({
        url: origin, name: c.split("=")[0], value: c.slice(c.indexOf("=") + 1),
      })));
      stage = "browser project media guide";
      await page.goto(origin + "/help/project-media", { waitUntil: "domcontentloaded" });
      await page.getByRole("heading", { name: "Troubleshooting Video, Audio & File Embeds" }).waitFor({ timeout: 12000 });
      assert.equal(await page.locator('main article section[id] a[target="_blank"]').count(), 9);
      await capture("media-guide");
      pass("nine provider help links and three responsive guide sizes");
      const checkPlans = async (role, initial) => {
        stage = "browser " + role + " plan currency";
        const quotes = Object.fromEntries("USD EUR GBP JPY CAD AUD AED KRW INR SGD ZAR BRL CNY CHF HKD MYR".split(" ").map(c => [c, 2]));
        Object.assign(quotes, { USD: 1, INR: 80, EUR: 0.9 });
        const ratesUrl = "**/api/v1/currency/rates";
        const fixtureRates = route => route.fulfill({ json: { data: { visitorCurrency: initial, rates: quotes } } });
        const priceUrl = "**/api/v1/pricing/membership?role=" + role;
        const fixturePrices = route => route.fulfill({ json: { data: {
          free: { monthly: 0, annual: 0 }, pro: { monthly: 20, annual: 17 }, premium: { monthly: 40, annual: 32 },
        } } });
        await page.route(ratesUrl, fixtureRates);
        await page.route(priceUrl, fixturePrices);
        const url = origin + "/" + role + "-dashboard?section=upgrade";
        await page.goto(url, { waitUntil: "domcontentloaded" });
        const selector = page.getByRole("combobox", { name: "Show prices in" });
        await selector.locator("option").nth(15).waitFor({ state: "attached", timeout: 16000 });
        assert.equal(await selector.inputValue(), initial);
        assert.equal(await selector.locator("option").count(), 16);
        await page.getByText("Save 15%", { exact: true }).first().waitFor({ timeout: 8000 });
        for (const code of Object.keys(quotes)) {
          await selector.selectOption(code);
          assert.equal(await selector.inputValue(), code);
        }
        await selector.selectOption("INR");
        const yearly = page.getByText("₹16320.00 total / year", { exact: false }).first();
        await yearly.waitFor({ timeout: 6000 });
        await selector.scrollIntoViewIfNeeded();
        await capture("plans-" + role);
        const billingSwitch = page.getByRole("switch", { name: "Annual billing" });
        await billingSwitch.click();
        assert.equal(await billingSwitch.getAttribute("aria-checked"), "false");
        assert.equal(await yearly.count(), 0);
        await page.getByText("₹1600.00 / month", { exact: false }).first().waitFor({ timeout: 5000 });
        await page.unroute(ratesUrl, fixtureRates);
        await page.route(ratesUrl, route => route.fulfill({ status: 503, body: "{}" }), { times: 1 });
        await page.reload({ waitUntil: "domcontentloaded" });
        await page.getByText("Exchange rates unavailable. Showing USD.").waitFor({ timeout: 12000 });
        assert.equal(await selector.inputValue(), "USD");
        assert.equal(await selector.isDisabled(), true);
        await page.unroute(priceUrl, fixturePrices);
        pass(role + " plans, 16 choices, billing, totals, failed rates and three viewport widths");
      };
      await checkPlans("creator", "INR");
      stage = "browser creator demo";
      await page.evaluate(() => localStorage.setItem("boz-create-project-draft-v1", JSON.stringify({ step: 5, createFilePassword: "discard-test-value" })));
      await page.goto(origin + "/creator-dashboard?section=create-project", { waitUntil: "domcontentloaded" });
      const input = page.getByLabel("Project Demo link", { exact: true });
      await input.fill("javascript:void(0)", { timeout: 18000 });
      await input.blur();
      assert.ok(await page.evaluate(() => !localStorage.getItem("boz-create-project-draft-v1")?.includes("createFilePassword")));
      await page.getByText("Enter a full HTTP or HTTPS link", { exact: false }).waitFor({ timeout: 5000 });
      assert.equal(await input.getAttribute("aria-invalid"), "true");
      await input.fill("https://vimeo.com/123/fixture");
      await input.blur();
      await page.getByRole("button", { name: "Click to preview" }).click({ timeout: 6000 });
      const embed = page.locator('iframe[src*="player.vimeo.com"]');
      await embed.waitFor({ state: "attached", timeout: 6000 });
      assert.equal(new URL(await embed.getAttribute("src")).searchParams.get("h"), "fixture");
      await page.getByRole("button", { name: "Close preview" }).click();
      assert.equal(await embed.count(), 0);
      await page.locator("summary").filter({ hasText: "Embedding and access guide" }).first().click();
      assert.equal(await page.getByRole("link", { name: /Read the embedding guidelines/ }).first().getAttribute("href"), "/help/project-media");
      pass("creator rejects malformed demo, preserves Vimeo privacy and opens the help guide");
      stage = "browser checkout selection";
      await page.setViewportSize({ width: 360, height: 960 });
      await page.goto(origin + "/festivals/checkout?slug=autumn", { waitUntil: "domcontentloaded" });
      await page.getByRole("button", { name: "Increase Last seat quantity" }).click({ timeout: 15000 });
      await page.locator("#btn-ticket-continue").click({ timeout: 6000 });
      stage = "browser checkout details";
      await page.locator("#input-fullname").fill("Test Creator", { timeout: 6000 });
      await page.locator("#btn-details-continue").click({ timeout: 8000 });
      stage = "browser checkout reservation";
      const book = page.getByRole("button", { name: "Book free tickets" });
      await book.waitFor({ timeout: 10000 });
      assert.equal(await page.getByRole("button", { name: "Add Protection" }).count(), 0);
      await capture("checkout");
      await page.setViewportSize({ width: 360, height: 960 });
      await book.click({ timeout: 6000 });
      stage = "browser checkout receipt";
      await page.locator('main[data-step="receipt"]').waitFor({ timeout: 10000 });
      assert.equal(await prisma.ticketHold.count(), 0);
      assert.equal(await prisma.ticketOrder.count({ where: { ticketTypeId: single.id } }), 2);
      await page.context().clearCookies();
      pass("mobile creator checkout to receipt, hold consumed, three viewport widths");
      stage = "browser direct team URLs";
      const browserMembership = await prisma.organizerTeamMember.create({ data: {
        organizerId, roleId: teamRole.id, name: "Dual account", email: email("other"), userId: users.other, status: "active",
      } });
      try {
        await check("other", ctx, 200, "POST", { ...acting, teamMemberId: browserMembership.id });
        await page.context().addCookies(cookies.other.split("; ").map(c => ({
          url: origin, name: c.split("=")[0], value: c.slice(c.indexOf("=") + 1),
        })));
        const restricted = page.getByText("You don't have access to this page in this workspace.", { exact: true });
        for (const section of ["upgrade-checkout", "transactions"]) {
          await page.goto(origin + "/organizer-dashboard?section=" + section, { waitUntil: "domcontentloaded" });
          await restricted.waitFor({ timeout: 12000 });
        }
        await prisma.organizerTeamMember.update({ where: { id: browserMembership.id }, data: { status: "suspended" } });
        await page.evaluate(() => window.dispatchEvent(new Event("focus")));
        await page.getByText("Workspace unavailable. Refresh or select an active workspace.", { exact: true }).waitFor({ timeout: 12000 });
      } finally {
        await page.goto("about:blank");
        await page.context().clearCookies();
        cookies.other = previousOtherCookies;
        await prisma.organizerTeamMember.delete({ where: { id: browserMembership.id } });
      }
      pass("direct organizer billing and finance panels denied and revoked membership closes workspace on focus");
      stage = "browser festival history permissions";
      const browserArchive = await prisma.festivalArchive.create({
        data: {
          festivalId,
          organizerId,
          name: "Browser Archive Fixture",
          slug: festival.slug,
          editionLabel: "Fixture Edition 2025",
          totalSubmissions: 9,
          totalSelected: 3,
          totalSubmissionRevenue: 180,
          totalTicketOrders: 4,
          totalTicketsSold: 8,
          totalTicketRevenue: 160,
          totalDonationCount: 1,
          totalDonationAmount: 25,
          totalJudges: 2,
          currency: "USD",
          backupFilename: "unused-browser-fixture.zip",
          backupSizeBytes: 2048,
          archivedAt: new Date("2025-07-01T00:00:00Z"),
        },
      });
      const historyMember = await prisma.organizerTeamMember.create({ data: {
        organizerId, roleId: teamRole.id, name: "History viewer", email: email("other"), userId: users.other, status: "active",
      } });
      try {
        await changeTeam({ festivals: "view" });
        await check("other", ctx, 200, "POST", { ...acting, teamMemberId: historyMember.id });
        await page.context().addCookies(cookies.other.split("; ").map(c => ({
          url: origin, name: c.split("=")[0], value: c.slice(c.indexOf("=") + 1),
        })));
        await page.setViewportSize({ width: 1440, height: 960 });
        await page.goto(origin + "/organizer-dashboard?section=my-festivals&tab=history", { waitUntil: "domcontentloaded" });
        await page.getByText("Fixture Edition 2025", { exact: true }).waitFor({ timeout: 15000 });
        await page.getByText("Backup download: owner only", { exact: true }).waitFor({ timeout: 6000 });
        assert.equal(await page.getByRole("link", { name: "Download Backup" }).count(), 0);
        assert.equal(await page.getByText("Ticket Revenue", { exact: true }).count(), 0);
        assert.equal(await page.getByText("Submission Revenue", { exact: true }).count(), 0);
        assert.equal(await page.getByText("Donations", { exact: true }).count(), 0);
        assert.equal(await page.getByRole("button", { name: "Reports", exact: true }).count(), 0);
        assert.equal(await page.getByRole("button", { name: "Tickets & Finance", exact: true }).count(), 0);
        await page.getByRole("button", { name: "Tickets", exact: true }).waitFor({ timeout: 6000 });
        assert.equal(await page.getByRole("button", { name: "View Plans", exact: true }).count(), 0);
        assert.equal(await page.getByRole("button", { name: "Edit Festival", exact: true }).count(), 0);
        await page.getByRole("button", { name: "Festival Settings", exact: true }).waitFor({ timeout: 6000 });
        for (const label of ["Publish", "Add Category", "Add Venue", "Submissions", "Sell Tickets", "Discount", "Add Judge", "Marketing", "Design", "Email"]) {
          assert.equal(await page.getByRole("button", { name: label, exact: true }).count(), 0);
        }
        assert.equal(await page.getByRole("button", { name: "My Wishlist", exact: true }).count(), 0);
        await page.getByText("Full backup downloads are available to the workspace owner only.", { exact: false }).waitFor({ timeout: 6000 });
        await page.screenshot({ path: "var/boz-history-viewer-1440.png", animations: "disabled" });

        // Owner-only dashboard tools (Sticky Note) and unpermitted quick actions stay hidden for team viewers.
        await page.goto(origin + "/organizer-dashboard?section=dashboard", { waitUntil: "domcontentloaded" });
        await page.getByRole("button", { name: "Manage Festival", exact: true }).waitFor({ timeout: 12000 });
        assert.equal(await page.getByText("Sticky Note", { exact: true }).count(), 0);
        for (const label of ["Create Ticket", "Invite Judge", "View Reports"]) {
          assert.equal(await page.getByRole("button", { name: label, exact: true }).count(), 0);
        }
        // Direct navigation to owner-only personal/mail sections is blocked in team context even with broad role grants.
        await changeTeam({ settings: "manage", finance: "manage", ticketing: "manage", team: "manage" });
        for (const ownerSec of ["wishlist", "edit-profile", "accounts-setup", "ticket-setup", "judges-staff-email"]) {
          stage = "browser owner-only " + ownerSec;
          await page.goto(origin + "/organizer-dashboard?section=" + ownerSec, { waitUntil: "domcontentloaded" });
          await page.getByText("You don't have access to this page in this workspace.", { exact: true }).waitFor({ timeout: 10000 });
        }
        // Role Management stays readable for team members while owner-only role editing stays disabled.
        stage = "browser role-management read-only";
        await page.goto(origin + "/organizer-dashboard?section=role-management", { waitUntil: "domcontentloaded" });
        await page.getByRole("button", { name: "Roles & Permissions", exact: true }).click({ timeout: 10000 });
        await page.getByText("Role editing: owner only", { exact: true }).waitFor({ timeout: 10000 });
        assert.equal(await page.getByRole("button", { name: "+ Create Role", exact: true }).count(), 0);

        // Manage Voting honors judges:view read-only state on owner's real Pro plan (no membership mock).
        const prevOrgPlan = (await prisma.user.findUnique({ where: { id: organizerId }, select: { organizerMembership: true } }))?.organizerMembership ?? "free";
        await prisma.user.update({ where: { id: organizerId }, data: { organizerMembership: "pro" } });
        try {
          stage = "browser voting read-only";
          await changeTeam({ judges: "view", creative: "view" });
          await page.goto(origin + "/organizer-dashboard?section=manage-voting", { waitUntil: "domcontentloaded" });
          await page.getByText("Read-only access", { exact: false }).waitFor({ timeout: 12000 });
          assert.equal(await page.getByRole("button", { name: "Save Voting Window", exact: true }).isDisabled(), true);
          for (const sec of ["laurel-creator", "certificate-creator", "ad-creator"]) {
            stage = "browser " + sec + " read-only";
            await page.goto(origin + "/organizer-dashboard?section=" + sec, { waitUntil: "domcontentloaded" });
            await page.getByText("Read-only access", { exact: false }).waitFor({ timeout: 12000 });
            assert.equal(await page.getByRole("button", { name: "Save Template", exact: true }).isDisabled(), true);
          }
        } finally {
          await prisma.user.update({ where: { id: organizerId }, data: { organizerMembership: prevOrgPlan } });
        }

        await page.goto("about:blank");
        await page.context().clearCookies();
        await page.context().addCookies(cookies.organizer.split("; ").map(c => ({
          url: origin, name: c.split("=")[0], value: c.slice(c.indexOf("=") + 1),
        })));
        await page.goto(origin + "/organizer-dashboard?section=my-festivals&tab=history", { waitUntil: "domcontentloaded" });
        await page.getByText("Fixture Edition 2025", { exact: true }).waitFor({ timeout: 15000 });
        await page.getByRole("link", { name: "Download Backup" }).first().waitFor({ timeout: 6000 });
        await page.getByText("Ticket Revenue", { exact: true }).waitFor({ timeout: 6000 });
        await page.getByText("Submission Revenue", { exact: true }).waitFor({ timeout: 6000 });
        await page.getByRole("button", { name: "Tickets & Finance", exact: true }).waitFor({ timeout: 6000 });
        await page.getByRole("button", { name: "Edit Festival", exact: true }).waitFor({ timeout: 6000 });
        await page.screenshot({ path: "var/boz-history-owner-1440.png", animations: "disabled" });
      } finally {
        await page.goto("about:blank");
        await page.context().clearCookies();
        cookies.other = previousOtherCookies;
        await changeTeam({ submissions: "view" });
        await prisma.organizerTeamMember.delete({ where: { id: historyMember.id } });
        await prisma.festivalArchive.delete({ where: { id: browserArchive.id } });
      }
      pass("festival history hides revenue and backup downloads from non-finance team viewers while owner keeps both");
      stage = "browser counter";
      await page.context().addCookies(cookies.organizer.split("; ").map(c => ({
        url: origin, name: c.split("=")[0], value: c.slice(c.indexOf("=") + 1),
      })));
      await checkPlans("organizer", "EUR");
      stage = "browser results publication";
      await page.route("**/api/v1/organizer/membership", route =>
        route.fulfill({ json: { data: { membership: "Pro", planId: "pro" } } }));
      await page.route("**/api/v1/organizer/results", route => route.fulfill({ status: 503, body: "{}" }), { times: 1 });
      await page.goto(origin + "/organizer-dashboard?section=publish-results", { waitUntil: "domcontentloaded" });
      await page.getByRole("button", { name: "Try again", exact: true }).first().click({ timeout: 15000 });
      const publishAction = page.getByRole("button", { name: "Publish", exact: true }).first();
      await publishAction.waitFor({ timeout: 10000 });
      await prisma.festival.update({ where: { id: festivalId }, data: { votingEndAt: tomorrow } });
      await publishAction.click();
      await page.getByText("Publish after the event and voting have both ended.", { exact: true }).waitFor({ timeout: 9000 });
      assert.equal(await page.getByRole("button", { name: "Unpublish", exact: true }).count(), 0);
      await prisma.festival.update({ where: { id: festivalId }, data: { votingEndAt: null } });
      await publishAction.click();
      await page.getByRole("button", { name: "Unpublish", exact: true }).first().click({ timeout: 10000 });
      await publishAction.waitFor({ timeout: 9000 });
      assert.equal((await prisma.festivalResult.findUniqueOrThrow({ where: { id: resultRow.id } })).publishedAt, null);
      await page.unroute("**/api/v1/organizer/membership");
      pass("result history retry, premature publication stays Draft, successful publish and withdrawal confirmed");
      stage = "browser festival email save";
      await page.setViewportSize({ width: 1440, height: 960 });
      await page.goto(origin + "/organizer-dashboard?section=festival-email", { waitUntil: "domcontentloaded" });
      const subjectField = page.getByPlaceholder("Email subject line…").first();
      await subjectField.fill("Local test of template save", { timeout: 18000 });
      const mailPreview = page.getByRole("region", { name: "Email preview" });
      await mailPreview.getByText(festival.name, { exact: true }).first().waitFor({ timeout: 7000 });
      assert.ok(!(await mailPreview.innerText()).includes("Festival Name · 2025"));
      await mailPreview.getByText("Local test of template save").waitFor();
      const saveTemplateButton = page.getByRole("button", { name: "Save", exact: true }).first();
      await page.route("**/api/v1/organizer/festival-email-templates", route => route.fulfill({ status: 503, body: "{}" }), { times: 1 });
      await saveTemplateButton.click({ timeout: 6000 });
      await page.getByText("Could not save changes. Please try again.").waitFor({ timeout: 6000 });
      await saveTemplateButton.click();
      await page.getByRole("button", { name: /Saved/ }).first().waitFor({ timeout: 6000 });
      const savedTemplate = await prisma.festivalEmailTemplate.findFirstOrThrow({ where: { organizerId, category: "selection", status: "Selected" } });
      assert.equal(savedTemplate.subject, "Local test of template save");
      pass("festival template failed save is visible, retry persists to the correct owner without delivery");
      stage = "browser ticket and team preview";
      await page.goto(origin + "/organizer-dashboard?section=ticket-setup", { waitUntil: "domcontentloaded" });
      await mailPreview.getByText(festival.name, { exact: true }).first().waitFor({ timeout: 18000 });
      await mailPreview.getByText(/purchased a ticket/).first().waitFor({ timeout: 5000 });
      if (process.argv.includes("--screens")) await mailPreview.screenshot({ path: "var/boz-email-preview.png", animations: "disabled" });
      const recipientsRoute = "**/api/v1/organizer/team-emails/recipients";
      await page.route(recipientsRoute, route => route.fulfill({ status: 503, body: "{}" }), { times: 1 });
      await page.goto(origin + "/organizer-dashboard?section=judges-staff-email", { waitUntil: "domcontentloaded" });
      const retryContacts = page.getByRole("alert").filter({ hasText: "Unable to load recipients" });
      await retryContacts.waitFor({ timeout: 15000 });
      const recipientsFixture = route => route.fulfill({ json: { data: {
        festivalName: festival.name, projects: [], roleGroups: [], judges: ["first", "second"].map(id => ({
          id, name: "Same name", role: id + " reviewer", email: email(id), assignedProjects: [], status: "active",
        })),
      } } });
      await page.route(recipientsRoute, recipientsFixture);
      await retryContacts.getByText("Try again").click();
      await page.getByRole("button", { name: "All Jury & Judges" }).first().click({ timeout: 12000 });
      await page.getByRole("button", { name: /second@example.invalid/ }).click({ timeout: 5000 });
      await page.getByLabel("Email subject", { exact: true }).first().fill("[Recipient Name] · [Role] · [Festival Name]");
      await mailPreview.getByText("Same name · second reviewer · " + festival.name, { exact: true }).waitFor({ timeout: 8000 });
      await page.unroute(recipientsRoute, recipientsFixture);
      pass("ticket preview uses owner branding, recipient retry and duplicate names keep selected identity");
      stage = "browser counter";
      await page.goto(origin + "/organizer-dashboard?section=box-office", { waitUntil: "domcontentloaded" });
      const searchBox = page.getByRole("searchbox", { name: "Search entries" });
      await searchBox.waitFor({ timeout: 18000 });
      const box = page.locator("table").filter({ hasText: "Counter show" });
      await box.getByText("Cash Attendee").waitFor({ timeout: 12000 });
      assert.equal(await page.getByLabel("Order status").inputValue(), "Confirmed");
      await searchBox.fill("Online Attendee");
      assert.equal(await box.locator("tbody tr").count(), 1);
      const [download] = await Promise.all([
        page.waitForEvent("download", { timeout: 6000 }),
        page.getByRole("button", { name: "Download report" }).click(),
      ]);
      const report = require("node:fs").readFileSync(await download.path(), "utf8");
      assert.ok(report.includes("Counter show") && report.includes("Online") && !report.includes("Cash Attendee") && !report.includes("@"));
      await box.getByRole("button", { name: "Archive", exact: true }).click();
      await page.getByText("No entries match these filters.").waitFor({ timeout: 6000 });
      await page.getByLabel("Archived only").check();
      await box.getByRole("button", { name: "Restore" }).click();
      await page.getByText("No entries match these filters.").waitFor({ timeout: 6000 });
      await page.getByLabel("Archived only").uncheck();
      await searchBox.fill("");
      await capture("counter");
      await page.context().clearCookies();
      pass("counter search, filtered report, archive and restore at three widths");
      stage = "plan editor";
      await prisma.user.update({ where: { id: users.admin }, data: { isSuperAdmin: true } });
      await page.context().addCookies(cookies.admin.split("; ").map((c) => ({
        url: origin, name: c.split("=")[0], value: c.slice(c.indexOf("=") + 1),
      })));
      stage = "browser fee overrides";
      for (const [section, pct] of [["ticket-fees", 1.5], ["submission-fees", 2.5]]) {
        await page.goto(origin + "/admin?section=" + section, { waitUntil: "domcontentloaded" });
        const lookup = page.getByPlaceholder(/Search an organizer by name or email/);
        await lookup.fill(email("organizer"), { timeout: 16000 });
        const entry = page.getByText(email("organizer"), { exact: true }).first().locator("../..");
        await entry.getByRole("spinbutton").fill(String(pct), { timeout: 8500 });
        await entry.getByRole("button", { name: "Save", exact: true }).click({ timeout: 6000 });
        await entry.getByText("Effective: " + pct + "%", { exact: true }).waitFor({ timeout: 10000 });
        for (const width of [360, 768, 1440]) {
          await page.setViewportSize({ width, height: 960 });
          await delay(450);
          assert.equal(await entry.getByRole("spinbutton").inputValue(), String(pct));
          assert.ok(await entry.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
          await entry.screenshot({ path: "var/boz-" + section + "-" + width + ".png", animations: "disabled" });
        }
      }
      assert.deepEqual(await rates(), [1.5, 2.5]);
      assert.equal(Number((await prisma.ticketOrder.findUniqueOrThrow({ where: { id: creatorTicket.id } })).platformFeePct), 1.25);
      await feeEdit(feePath, null);
      await feeEdit(submissionFeePath, null);
      pass("both superadmin fee editors, effective display and unchanged historical ticket");
      stage = "browser capacity editor";
      await page.goto(origin + "/admin?section=home-management", { waitUntil: "domcontentloaded" });
      const capacity = page.getByRole("spinbutton", { name: "Maximum selected entries" });
      await capacity.waitFor({ timeout: 18000 });
      await capacity.fill("10");
      await page.getByRole("button", { name: "Save capacity" }).click({ timeout: 6000 });
      await page.getByText("Capacity updated.").waitFor({ timeout: 6000 });
      assert.equal(JSON.parse(await check("admin", api + "admin/home/hero", 200)).max, 10);
      await capture("capacity");
      pass("superadmin saves homepage capacity at three viewport widths");
      stage = "superadmin pricing and policies";
      await page.goto(origin + "/admin?section=pricing", { waitUntil: "domcontentloaded" });
      await page.getByRole("heading", { name: "Super Admin Commercial & Retention Policies" }).waitFor({ timeout: 18000 });
      await page.getByLabel("Account Deletion Grace (days)").waitFor({ timeout: 10000 }).catch(() => page.getByText("Account Deletion Grace (days)").waitFor({ timeout: 10000 }));
      for (const width of [360, 768, 1440]) {
        await page.setViewportSize({ width, height: 960 });
        await delay(420);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        assert.ok(overflow <= 1, "pricing overflow " + width + ": " + overflow);
      }
      await page.screenshot({ path: "var/boz-admin-policies-1440.png", animations: "disabled" });
      const ticketMeta = JSON.parse(await check("guest", api + "festivals/" + (await prisma.festival.findUniqueOrThrow({ where: { id: creatorTicket.festivalId }, select: { slug: true } })).slug + "/ticket/" + creatorTicket.id, 200)).data;
      assert.deepEqual(ticketMeta.policy, { nonProtectedWindowHours: 24, protectedWindowDaysBeforeEvent: 7, nonProtectedProcessingFeePct: 5 });
      pass("superadmin pricing & policies panel renders at three widths and ticket API exposes live policy");
      stage = "plan editor";
      await page.goto(origin + "/admin?section=plan-comparison", { waitUntil: "domcontentloaded" });
      const controls = page.getByRole("region", { name: "Plan access" });
      await controls.getByRole("checkbox", { name: "Webhooks" }).waitFor({ timeout: 18000 });
      await page.getByRole("button", { name: "Creator", exact: true }).click({ timeout: 7000 });
      const standard = controls.getByRole("group", { name: "Standard" }).getByRole("checkbox");
      await standard.waitFor({ timeout: 8000 });
      for (const width of [360, 768, 1440]) {
        await page.setViewportSize({ width, height: 960 });
        await delay(420);
        assert.ok(await controls.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
        await controls.screenshot({ path: "var/boz-plans-" + width + ".png", animations: "disabled" });
      }
      assert.ok(await standard.isChecked());
      await standard.click({ timeout: 6000 });
      await controls.getByText("Design requests disabled.").waitFor({ timeout: 6000 });
      assert.equal(await standard.isChecked(), false);
      assert.equal((await toolsFor("creator", "creator")).includes("design-services"), false);
      await check("creator", designPath, 403, "POST", brief);
      await page.context().clearCookies();
      await page.context().addCookies(cookies.creator.split("; ").map((c) => ({
        url: origin, name: c.split("=")[0], value: c.slice(c.indexOf("=") + 1),
      })));
      await page.goto(origin + "/creator-dashboard?section=design-services", { waitUntil: "domcontentloaded" });
      await page.getByText("This tool is disabled on your plan.").waitFor({ timeout: 15000 });
      assert.equal(await page.getByRole("button", { name: /Request a Custom Brief/ }).count(), 0);
      await check("admin", planAccess, 200, "PUT", { ...designRule, enabled: true });
      await prisma.user.update({ where: { id: users.admin }, data: { isSuperAdmin: false } });
      pass("admin checkbox, disabled design dashboard and direct POST at three viewport widths");
      stage = "browser requests";
      await page.goto(origin + "/creator-dashboard?section=download-requests", { waitUntil: "domcontentloaded" });
      await page.getByText("River of Light", { exact: true }).first().waitFor({ timeout: 25000 });
      for (const width of [360, 768, 1440]) {
        await page.setViewportSize({ width, height: 960 });
        await delay(800);
        await page.screenshot({ path: "var/boz-requests-" + width + ".png", animations: "disabled" });
        const overflow = await page.evaluate(() => Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth));
        console.log("SCREEN", width, "overflow", overflow);
        assert.equal(overflow, 0);
        const box = await page.getByRole("button", { name: "Approve Access" }).boundingBox();
        assert.ok(box && box.x >= 0 && box.x + box.width <= width);
      }
      await page.getByRole("button", { name: "Filter requests by status" }).click();
      await page.keyboard.press("Escape");
      assert.equal(await page.getByRole("button", { name: "Filter requests by status" }).getAttribute("aria-expanded"), "false");
      pass("three widths, keyboard and reduced motion");
      await page.getByRole("button", { name: "Approve Access" }).click();
      await page.getByRole("button", { name: "Revoke Access" }).waitFor({ timeout: 10000 });
      await check("organizer", downloads, 200);
      await page.getByRole("button", { name: "Revoke Access" }).click();
      await page.getByRole("button", { name: "Approve Access" }).waitFor({ timeout: 10000 });
      await check("organizer", downloads, 403);
      pass("browser approval and revocation reflected in API");
      stage = "creator offers";
      const showOffers = async (trigger) => {
        await trigger.click({ timeout: 8000 });
        const deals = page.getByRole("dialog", { name: "Offers", exact: true });
        await deals.getByText("ENTRY20", { exact: true }).waitFor({ timeout: 8000 });
        await page.keyboard.press("Escape");
        await deals.waitFor({ state: "hidden", timeout: 5000 });
      };
      await showOffers(page.getByRole("button", { name: /^Offers/i }).filter({ visible: true }).first());
      pass("creator dashboard offers modal and keyboard close");
      // Render the preserved pre-change panel in the same dashboard shell when available.
      const original = "var/boz-original/src/app/creator-dashboard/components/DownloadRequestsPanel.tsx.orig";
      if (existsSync(original)) {
        const source = readFileSync(original, "utf8").replace("export default function DownloadRequestsPanel", "function DownloadRequestsPanel");
        const component = require("esbuild").buildSync({
          stdin: { contents: source + '\nimport {createRoot} from "react-dom/client";createRoot(document.querySelector("#boz-before")).render(<DownloadRequestsPanel />);', loader: "tsx", resolveDir: resolve("src/app/creator-dashboard/components") },
          write: false, bundle: true, platform: "browser", jsx: "automatic", minify: true, define: { "process.env.NODE_ENV": '"production"' },
        });
        await page.evaluate(() => {
          const old = document.querySelector(".download-requests").closest(".glass").parentElement;
          old.style.display = "none";
          const mount = document.createElement("div");
          mount.id = "boz-before";
          old.after(mount);
        });
        await page.addScriptTag({ content: component.outputFiles[0].text });
        await page.locator("#boz-before").getByText("River of Light", { exact: true }).first().waitFor({ timeout: 15000 });
        for (const width of [360, 768, 1440]) {
          await page.setViewportSize({ width, height: 960 });
          await delay(500);
          await page.screenshot({ path: "var/boz-before-" + width + ".png", animations: "disabled" });
        }
        pass("original request panel comparison in current dashboard");
      }
      stage = "creator inbox";
      await page.goto(origin + "/creator-dashboard?section=alerts", { waitUntil: "domcontentloaded" });
      const inboxItem = page.locator("p").filter({ hasText: /^Screening update$/ }).first();
      await inboxItem.waitFor({ timeout: 15000 });
      for (const width of [360, 768, 1440]) {
        await page.setViewportSize({ width, height: 960 });
        await delay(500);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
        await page.screenshot({ path: "var/boz-inbox-" + width + ".png", animations: "disabled" });
      }
      const entry = inboxItem.locator("xpath=ancestor::div[.//button[normalize-space()='Dismiss']][1]");
      await entry.evaluate(el => el.scrollIntoView({ block: "center", behavior: "instant" }));
      await page.route("**/api/v1/notifications/*", (route) => route.fulfill({ status: 503, body: "{}" }), { times: 1 });
      stage = "creator inbox failed write";
      await entry.getByRole("button", { name: "Mark as read", exact: true }).click({ timeout: 12000 });
      await page.getByText("The inbox change was not saved.", { exact: false }).waitFor({ timeout: 5000 });
      stage = "creator inbox retry";
      await entry.getByRole("button", { name: "Mark as read", exact: true }).click({ timeout: 10000 });
      await entry.getByRole("button", { name: "Mark as unread", exact: true }).waitFor({ timeout: 5000 });
      pass("inbox responsive layout, failed write and retry");
      stage = "custom design request modal";
      await page.goto(origin + "/creator-dashboard?section=design-services", { waitUntil: "domcontentloaded" });
      await page.getByRole("button", { name: /Request a Custom Brief/ }).click({ timeout: 15000 });
      const dialog = page.getByRole("dialog", { name: "Design details" });
      const upload = dialog.locator('input[type="file"]');
      const localFiles = Array.from({ length: 5 }, (_, index) => ({ name: index + ".png", mimeType: "image/png", buffer: imageBytes }));
      await upload.setInputFiles([...localFiles, localFiles[0]]);
      await dialog.getByRole("alert").waitFor({ timeout: 3000 });
      await upload.setInputFiles(localFiles);
      assert.ok(await upload.isDisabled());
      await dialog.getByRole("button", { name: "Remove image 3" }).click();
      await dialog.getByRole("textbox", { name: "Design details" }).fill("Create a poster for the autumn programme.");
      for (const width of [360, 768, 1440]) {
        await page.setViewportSize({ width, height: 960 });
        await delay(350);
        assert.ok(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
        await page.screenshot({ path: "var/boz-design-" + width + ".png", animations: "disabled" });
      }
      await dialog.getByRole("button", { name: "Submit Request" }).click();
      await dialog.getByText("Request Sent!", { exact: true }).waitFor({ timeout: 8000 });
      await page.keyboard.press("Escape");
      await dialog.waitFor({ state: "hidden", timeout: 3000 });
      pass("design modal, validation, removal, upload and confirmation at three widths");
      stage = "home and footer";
      await page.context().clearCookies();
      await footerVisibility(false);
      await page.goto(origin, { waitUntil: "domcontentloaded" });
      const categoryLink = page.locator('footer a[href="/film-festivals"]');
      await page.locator('footer a[href="/workshops"]').waitFor({ timeout: 15000 });
      await categoryLink.waitFor({ state: "hidden", timeout: 7000 });
      const reviews = page.locator("#testimonials");
      assert.equal(await reviews.locator("figure").count(), 2);
      for (const width of [360, 768, 1440]) {
        await page.setViewportSize({ width, height: 960 });
        await reviews.scrollIntoViewIfNeeded();
        await delay(300);
        assert.ok(await reviews.evaluate((el) => el.scrollWidth <= el.clientWidth));
        await reviews.screenshot({ path: "var/boz-stories-" + width + ".png", animations: "disabled" });
      }
      await footerVisibility(true);
      await page.reload({ waitUntil: "domcontentloaded" });
      await categoryLink.waitFor({ timeout: 15000 });
      pass("footer visibility and reviews at three viewport widths");
      stage = "cookie settings";
      const preferences = page.locator("footer button").filter({ hasText: /cookie/i });
      const analytics = page.locator('[role=dialog] input[type="checkbox"]').last();
      await preferences.click({ timeout: 6000 });
      assert.ok(await analytics.isChecked());
      await analytics.press("Space");
      await page.keyboard.press("Escape");
      await preferences.click();
      assert.ok(await analytics.isChecked());
      await analytics.press("Space");
      await page.getByRole("button", { name: "Save Preferences" }).click();
      await analytics.waitFor({ state: "hidden", timeout: 5000 });
      await page.reload({ waitUntil: "domcontentloaded" });
      await categoryLink.waitFor();
      await preferences.click();
      assert.equal(await analytics.isChecked(), false);
      await page.keyboard.press("Escape");
      pass("cookie draft reset and saved opt-out on reload");
      stage = "guest offers and signup";
      await showOffers(page.locator("footer button").filter({ hasText: /^Offers$/i }));
      for (const name of ["Join as a Creator / Submitter", "Join as a Festival Organizer"]) {
        await page.getByRole("button", { name, exact: true }).last().click({ timeout: 8000 });
        await page.locator('[role=dialog] input[type=email]').first().waitFor({ timeout: 8000 });
        assert.equal(await page.locator("#auth-password").inputValue(), "");
        await page.locator("#auth-password").fill("example-only");
        await page.keyboard.press("Escape");
        await page.locator("#auth-password").waitFor({ state: "detached", timeout: 5000 });
        await page.getByRole("button", { name, exact: true }).last().click({ timeout: 8000 });
        assert.equal(await page.locator("#auth-password").inputValue(), "");
        await page.reload({ waitUntil: "domcontentloaded" });
        await categoryLink.waitFor({ timeout: 12000 });
      }
      pass("guest offers and both signup entry points");
    } finally {
      await browser.close();
    }
  }
} catch (error) {
  // Never emit request bodies, session material, or SDK error dumps.
  console.error("FAIL", stage, error.name, error.message?.match(/^HTTP \d+ expected \d+/)?.[0] ?? "", error.code ?? "", error.status ?? "", error.stack?.split("\n").find((line) => line.includes("boz-integration.mjs:"))?.trim());
  process.exitCode = 1;
  failed = true;
} finally {
  if (app && app.exitCode === null) {
    app.kill();
    await Promise.race([once(app, "exit"), delay(2000)]);
  }
  await prisma?.$disconnect();
  await socket.stop().catch(() => {});
  await db.close().catch(() => {});
}
process.exit(failed ? 1 : 0);
