// One-off seed for the 9 admin-editable category landing pages. Run with:
//   npx tsx scripts/seed-category-landing-pages.ts
// Safe to re-run — it upserts by slug and never touches any other table.
import "dotenv/config";
import { categoryDefaults as rows } from "../src/lib/server/category-defaults";
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

async function main() {
  for (const r of rows) {
    const { slug, ...data } = r;
    await prisma.categoryLandingPage.upsert({
      where: { slug },
      update: data,
      create: { slug, ...data },
    });
    console.log(`Seeded category landing page: ${slug}`);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
