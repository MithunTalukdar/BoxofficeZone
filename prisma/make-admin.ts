import "dotenv/config";
import { prisma } from "../src/lib/auth";

/**
 * Promotes an existing user to admin by email. Run with:
 *   npx tsx prisma/make-admin.ts someone@example.com
 */

async function main() {
  const email = process.argv[2];
  if (!email) {
    console.error("Usage: npx tsx prisma/make-admin.ts <email>");
    process.exit(1);
  }

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    console.error(`No user found with email "${email}".`);
    process.exit(1);
  }

  const updated = await prisma.user.update({
    where: { email },
    data: { isAdmin: true },
    select: { name: true, email: true, isAdmin: true },
  });

  console.log(`Promoted "${updated.name}" <${updated.email}> to admin.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
