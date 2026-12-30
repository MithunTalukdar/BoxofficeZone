// One-off (2026-11-18): the festival catalog / attachments section is now
// called "Download Our Catalog". Festivals that saved the old default heading
// ("File & Attachments" / "Files & Attachments") get it cleared, so both the
// organizer dashboard and the public festival page fall back to the new
// default (translated on the public page). Headings organizers typed
// themselves are left alone.
// Safe to re-run (it only touches rows still holding an old default).
//   Dry run:  bun scripts/migrate-catalog-label.ts --dry-run
//   Apply:    bun scripts/migrate-catalog-label.ts
// (Locally: npx tsx scripts/migrate-catalog-label.ts [--dry-run])
import "dotenv/config";
import { prisma } from "../src/lib/auth";

const OLD_DEFAULTS = ["File & Attachments", "Files & Attachments", "Download Our Catalog"];

async function main() {
  const dryRun = process.argv.includes("--dry-run");
  const where = { attachmentsLabel: { in: OLD_DEFAULTS } };

  const count = await prisma.festival.count({ where });
  console.log(`Festivals with an old default catalog heading: ${count}`);
  if (dryRun) {
    console.log("Dry run — nothing changed.");
    return;
  }
  const r = await prisma.festival.updateMany({ where, data: { attachmentsLabel: null } });
  console.log(`Cleared ${r.count} festival heading(s) — they now show "Download Our Catalog".`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
