// One-off (2026-11-25): when the super admin removed or renamed an event type, festivals that had already
// picked it kept the old name and the organizer saw it as a ticked "(no longer offered)" chip. Removing an
// event type now removes it from festivals too; this clears the ones left over from before.
// It drops, from every festival, the event types that are not in the admin's current list. A festival whose
// types were ALL removed ends up with none, and its organizer picks again in Manage Festival.
// Safe to re-run (it only touches festivals still holding a type that is not offered).
//   Dry run:  bun scripts/migrate-prune-retired-event-types.ts --dry-run
//   Apply:    bun scripts/migrate-prune-retired-event-types.ts
// (Locally: npx tsx scripts/migrate-prune-retired-event-types.ts [--dry-run])
import "dotenv/config";
import { prisma } from "../src/lib/auth";

async function main() {
  const dryRun = process.argv.includes("--dry-run");
  const offered = new Set((await prisma.eventType.findMany({ select: { name: true } })).map((t) => t.name));
  if (offered.size === 0) {
    console.log("The admin has no event types configured — nothing to compare against, so nothing is changed.");
    return;
  }

  const festivals = await prisma.festival.findMany({ select: { id: true, name: true, eventTypes: true } });
  const stale = festivals.filter((f) => f.eventTypes.some((t) => !offered.has(t)));
  const emptied = stale.filter((f) => f.eventTypes.every((t) => !offered.has(t)));
  console.log(`Festivals holding a removed event type: ${stale.length} (of ${festivals.length}); ${emptied.length} would be left with no event type.`);
  for (const f of stale) {
    console.log(`  - ${f.name}: remove [${f.eventTypes.filter((t) => !offered.has(t)).join(", ")}]`);
  }
  if (dryRun) {
    console.log("Dry run — nothing changed.");
    return;
  }
  for (const f of stale) {
    await prisma.festival.update({ where: { id: f.id }, data: { eventTypes: f.eventTypes.filter((t) => offered.has(t)) } });
  }
  console.log(`Updated ${stale.length} festival(s).`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
