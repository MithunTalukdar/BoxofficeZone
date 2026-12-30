import assert from "node:assert/strict";
import test from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { pendingPreviewChanges, upgradePreview } from "./preview-schema.mjs";

test("upgrade the untracked UI snapshot before serving tickets", async t => {
  const db = await PGlite.create();
  t.after(() => db.close());
  await db.exec(`
    CREATE TABLE "user" (id text PRIMARY KEY);
    CREATE TABLE festival (id text PRIMARY KEY);
    INSERT INTO festival VALUES ('legacy');
    CREATE TABLE festival_event_date (id text PRIMARY KEY);
    CREATE TABLE festival_venue (id text PRIMARY KEY);
    CREATE TABLE home_slot (id text PRIMARY KEY);
    CREATE TABLE category_landing_page (id text PRIMARY KEY);
    INSERT INTO category_landing_page VALUES ('existing');
    CREATE TABLE submission_payment_batch (id text PRIMARY KEY);
    INSERT INTO submission_payment_batch VALUES ('original');
    CREATE TABLE design_service_request (id text PRIMARY KEY);
    CREATE TABLE ticket_type (id text PRIMARY KEY);
    INSERT INTO ticket_type VALUES ('type');
    CREATE TABLE platform_setting (id text PRIMARY KEY);
    INSERT INTO platform_setting VALUES ('singleton');
  `);

  await t.test("preflight leaves a running server untouched", async () => {
    assert.equal((await pendingPreviewChanges(db)).length, 10);
    assert.equal((await pendingPreviewChanges(db)).length, 10);
  });

  await t.test("a late migration error rolls back earlier changes", async () => {
    await db.exec('CREATE INDEX "ticket_hold_buyerHash_expiresAt_idx" ON ticket_type(id)');
    await assert.rejects(upgradePreview(db), { code: "42P07" });
    assert.equal((await pendingPreviewChanges(db)).length, 10);
    await db.exec('DROP INDEX "ticket_hold_buyerHash_expiresAt_idx"');
  });

  await t.test("partial changes and tracked databases are left alone", async () => {
    await db.exec('ALTER TABLE submission_payment_batch ADD COLUMN "upgradeTier" text');
    await assert.rejects(upgradePreview(db), /Partially applied/);
    await db.exec('ALTER TABLE submission_payment_batch DROP COLUMN "upgradeTier"');
    await db.exec("CREATE TABLE _prisma_migrations (id text)");
    await assert.rejects(upgradePreview(db), /Prisma migration history/);
    await db.exec("DROP TABLE _prisma_migrations");
  });

  await t.test("old rows survive, queries work and restart preserves settings", async () => {
    assert.equal(await upgradePreview(db), 10);
    assert.deepEqual((await db.query('SELECT id, "shortDescription", "setupRevision" FROM festival')).rows,
      [{ id:"legacy",shortDescription:null,setupRevision:0 }]);
    assert.deepEqual((await db.query('SELECT id, "showInFooter" FROM category_landing_page')).rows,
      [{ id: "existing", showInFooter: true }]);
    assert.deepEqual((await db.query('SELECT id, "upgradeClaimed" FROM submission_payment_batch')).rows,
      [{ id: "original", upgradeClaimed: false }]);
    assert.deepEqual((await db.query('SELECT id, "ticketNonProtectedWindowHours", "ticketProtectedWindowDaysBeforeEvent", "ticketNonProtectedProcessingFeePct"::text AS fee, "accountDeletionGraceDays" FROM platform_setting')).rows,
      [{ id: "singleton", ticketNonProtectedWindowHours: 24, ticketProtectedWindowDaysBeforeEvent: 7, fee: "5.00", accountDeletionGraceDays: 7 }]);
    await db.exec(`
      INSERT INTO home_slot_capacity VALUES ('gallery', 9);
      UPDATE category_landing_page SET "showInFooter" = false;
      UPDATE platform_setting SET "accountDeletionGraceDays" = 30;
      SELECT "ticketTypeId", sum(quantity) FROM ticket_hold WHERE "expiresAt" > now() GROUP BY "ticketTypeId";
    `);
    assert.equal(await upgradePreview(db), 0);
    assert.equal((await db.query("SELECT capacity FROM home_slot_capacity")).rows[0].capacity, 9);
    assert.equal((await db.query('SELECT "showInFooter" FROM category_landing_page')).rows[0].showInFooter, false);
    assert.equal((await db.query('SELECT "accountDeletionGraceDays" FROM platform_setting')).rows[0].accountDeletionGraceDays, 30);
  });
});
