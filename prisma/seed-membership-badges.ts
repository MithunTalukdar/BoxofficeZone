import "dotenv/config";
import { prisma } from "../src/lib/auth";
import { MEMBERSHIP_BADGE_DEFAULTS } from "../src/lib/membership-badge-defaults";

/**
 * Seeds the Pro/Premium badge branding (MembershipTierBadge) with today's
 * exact existing visual defaults — same icon paths and colors
 * MembershipBadge.tsx has always hardcoded, just moved into the
 * admin-editable table. Safe to re-run on production at any time —
 * upserts by unique `tier`, never deletes, so it never wipes an admin's
 * later edits. Deliberately kept separate from the schema migration and
 * from prisma/seed.ts so it can be applied independently.
 */

async function main() {
  const entries = Object.entries(MEMBERSHIP_BADGE_DEFAULTS) as [keyof typeof MEMBERSHIP_BADGE_DEFAULTS, typeof MEMBERSHIP_BADGE_DEFAULTS[keyof typeof MEMBERSHIP_BADGE_DEFAULTS]][];
  for (const [tier, d] of entries) {
    const existing = await prisma.membershipTierBadge.findUnique({ where: { tier } });
    if (existing) {
      await prisma.membershipTierBadge.update({
        where: { tier },
        data: { label: d.label, iconKey: d.iconKey, accentColor: d.accentColor },
      });
    } else {
      await prisma.membershipTierBadge.create({ data: { tier, ...d } });
    }
  }

  console.log(`Seeded ${entries.length} membership tier badges (pro, premium).`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
