// One-off seed for the 6 accreditation types that used to be hardcoded in
// OrgManageFestivalsPanel.tsx. Slugs match the old hardcoded preset ids
// exactly, so any festival that already selected one of these keeps
// resolving to a real catalog row after the switch to the DB-backed list.
//   npx tsx scripts/seed-accreditation-types.ts
// Safe to re-run — upserts by slug, only touches the accreditation_type table.
import "dotenv/config";
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

const rows = [
  { slug: "academy", name: "Academy Award", subtitle: "Qualifying Festival", accentColorFrom: "#f59e0b", accentColorTo: "#ca8a04", sortOrder: 0 },
  { slug: "bafta", name: "BAFTA", subtitle: "Qualifying Festival", accentColorFrom: "#7c3aed", accentColorTo: "#7e22ce", sortOrder: 1 },
  { slug: "canadian-screen", name: "Canadian Screen Award", subtitle: "Qualifying Festival", accentColorFrom: "#dc2626", accentColorTo: "#be123c", sortOrder: 2 },
  { slug: "fiapf", name: "FIAPF", subtitle: "Accredited Festival", accentColorFrom: "#0177cf", accentColorTo: "#014a80", sortOrder: 3 },
  { slug: "imdb", name: "IMDb", subtitle: "Award Qualifying", accentColorFrom: "#1cac78", accentColorTo: "#0f8a5f", sortOrder: 4 },
  { slug: "oscar-shortlist", name: "Oscar Shortlist", subtitle: "Eligible Festival", accentColorFrom: "#b45309", accentColorTo: "#c2410c", sortOrder: 5 },
];

async function main() {
  for (const r of rows) {
    const { slug, ...data } = r;
    await prisma.accreditationType.upsert({
      where: { slug },
      update: data,
      create: { slug, ...data },
    });
    console.log(`Seeded accreditation type: ${slug}`);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
