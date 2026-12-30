import { readFile } from "node:fs/promises";

// The original UI snapshot was created from a Prisma schema without migration
// history. Only replay these additive changes, never the full migration chain.
// Each entry names all objects that must be absent before its SQL can run.
const additions = [
  ["20261224000100_category_footer_visibility", ["category_landing_page.showInFooter"]],
  ["20261224000200_submission_payment_claims", [
    "submission_payment_batch.expectedTotal", "submission_payment_batch.upgradeTier",
    "submission_payment_batch.upgradeClaimed",
  ]],
  ["20261224000300_design_references_and_delivery", ["design_reference", "design_status_email"]],
  ["20261224000400_plan_access_rules", ["plan_access_rule"]],
  ["20261224000600_ticket_checkout", ["ticket_checkout"]],
  ["20261224000700_ticket_hold", ["ticket_hold"]],
  ["20261225000100_home_slot_capacity", ["home_slot_capacity"]],
  ["20261226000100_commercial_policy_controls", [
    "platform_setting.ticketNonProtectedWindowHours",
    "platform_setting.ticketProtectedWindowDaysBeforeEvent",
    "platform_setting.ticketNonProtectedProcessingFeePct",
    "platform_setting.accountDeletionGraceDays",
  ]],
  ["20261227000100_workshops_module", [
    "workshop_provider",
    "workshop",
    "workshop_session",
    "workshop_ticket_type",
    "workshop_discount_code",
    "workshop_booking",
    "workshop_attendee",
    "workshop_waitlist",
    "workshop_certificate",
    "workshop_review",
  ]],
  ["20261229000100_festival_setup", [
    "festival_setup_draft", "festival.setupRevision", "festival.shortDescription", "festival.promoVideo",
    "festival_event_date.endDate", "festival_venue.city", "festival_venue.region",
    "festival_venue.country", "festival_venue.postalCode", "festival_venue.capacity",
  ]],
];

export async function pendingPreviewChanges(client) {
  const { rows } = await client.query(`
    SELECT table_name, column_name FROM information_schema.columns
    WHERE table_schema = 'public'
  `);
  const objects = new Set(rows.flatMap(row => [row.table_name, row.table_name + "." + row.column_name]));
  for (const required of ["home_slot", "category_landing_page", "submission_payment_batch", "design_service_request", "ticket_type", "platform_setting"]) {
    if (!objects.has(required)) throw new Error("Incomplete BoxOfficeZone preview database. Missing " + required);
  }
  const pending = [];
  for (const [name, keys] of additions) {
    const present = keys.filter(key => objects.has(key)).length;
    if (present === keys.length) continue;
    if (present) throw new Error("Partially applied preview migration. Check " + name);
    pending.push(name);
  }
  if (pending.length && objects.has("_prisma_migrations")) {
    throw new Error("This database has Prisma migration history. Review its migration status before starting the preview.");
  }
  return pending;
}

// Only called on the embedded PGlite instance opened by this process, before
// the socket starts accepting requests. Never migrate an existing listener.
export async function upgradePreview(db) {
  return db.transaction(async tx => {
    const pending = await pendingPreviewChanges(tx);
    for (const name of pending) {
      const file = new URL("../prisma/migrations/" + name + "/migration.sql", import.meta.url);
      await tx.exec(await readFile(file, "utf8"));
    }
    return pending.length;
  });
}
