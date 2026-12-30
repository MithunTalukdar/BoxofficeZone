import "dotenv/config";
import { prisma } from "../src/lib/auth";

/**
 * Promotes an existing user to superadmin (implies isAdmin) by email. Run with:
 *   npx tsx prisma/make-superadmin.ts someone@example.com
 */

async function main() {
  const email = process.argv[2];
  if (!email) {
    console.error("Usage: npx tsx prisma/make-superadmin.ts <email>");
    process.exit(1);
  }

  const user = await prisma.user.findFirst({ where: { email: { equals: email, mode: "insensitive" } } });
  if (!user) {
    console.error(`No user found with email "${email}".`);
    process.exit(1);
  }

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: { isAdmin: true, isSuperAdmin: true, adminRoleId: null },
    select: { name: true, email: true, isAdmin: true, isSuperAdmin: true },
  });

  console.log(`Promoted "${updated.name}" <${updated.email}> to superadmin.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
