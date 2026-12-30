// One-off (2026-11-12) submission-status cleanup, matching the rules:
//   new submission              → In Consideration / Under Review
//   creator withdrew (refunded) → Withdrawn        / Undecided
//   organizer refunded/removed  → Disqualified     / Undecided
//
//  1. Organizer-initiated refunds that were approved before the rule existed
//     are still "Withdrawn" — move them to "Disqualified".
//  2. Every approved-refund (Withdrawn / refunded Disqualified) entry gets
//     selection status "Undecided".
//  3. The "Winner" selection status was retired — it meant the same as
//     "Award/Prize Winner" (its slot is now the neutral "Undecided"). Rows
//     still marked "Winner" move to "Award/Prize Winner" so they keep counting
//     as award wins (profile awards, earnings, laurels, results).
//
// Order matters: 1 → 2 → 3, so a withdrawn/refunded "Winner" ends as
// Undecided rather than being promoted to an award it no longer holds.
// Safe to re-run (each step only touches rows not yet migrated).
//   Dry run:  bun scripts/migrate-winner-to-award-winner.ts --dry-run
//   Apply:    bun scripts/migrate-winner-to-award-winner.ts
// (Locally: npx tsx scripts/migrate-winner-to-award-winner.ts [--dry-run])
import "dotenv/config";
import { prisma } from "../src/lib/auth";

async function main() {
  const dryRun = process.argv.includes("--dry-run");

  // Submissions whose refund the ORGANIZER requested and admin completed.
  const organizerRefunds = await prisma.refundRequest.findMany({
    where: { entityType: "Submission", requestedByRole: "organizer", status: "refunded" },
    select: { entityId: true },
  });
  const organizerRefundedIds = [...new Set(organizerRefunds.map((r) => r.entityId))];
  const step1Where = { id: { in: organizerRefundedIds }, submissionStatus: "Withdrawn" };

  const refundedAny = await prisma.refundRequest.findMany({
    where: { entityType: "Submission", status: "refunded" },
    select: { entityId: true },
  });
  const refundedIds = [...new Set(refundedAny.map((r) => r.entityId))];
  const step2Where = {
    selectionStatus: { not: "Undecided" },
    OR: [
      { submissionStatus: "Withdrawn" },
      { submissionStatus: "Disqualified", id: { in: refundedIds } },
    ],
  };
  const step3Where = { selectionStatus: "Winner" };

  const c1 = await prisma.submission.count({ where: step1Where });
  // Step 2's count after step 1 is the same set (step 1 only changes Withdrawn → Disqualified, both covered).
  const c2 = await prisma.submission.count({ where: step2Where });
  const c3 = await prisma.submission.count({ where: { ...step3Where, NOT: step2Where } });
  console.log(`1. Organizer-refunded "Withdrawn" → "Disqualified": ${c1} submission(s)`);
  console.log(`2. Withdrawn / refunded-Disqualified → selection "Undecided": ${c2} submission(s)`);
  console.log(`3. "Winner" → "Award/Prize Winner": ${c3} submission(s)`);
  if (dryRun) {
    console.log("Dry run — nothing changed.");
    return;
  }
  const r1 = await prisma.submission.updateMany({ where: step1Where, data: { submissionStatus: "Disqualified" } });
  const r2 = await prisma.submission.updateMany({ where: step2Where, data: { selectionStatus: "Undecided" } });
  const r3 = await prisma.submission.updateMany({ where: step3Where, data: { selectionStatus: "Award/Prize Winner" } });
  console.log(`Updated: ${r1.count} → Disqualified, ${r2.count} → Undecided, ${r3.count} → Award/Prize Winner.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
