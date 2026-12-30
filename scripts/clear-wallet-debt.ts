// One-off: clears an outstanding organizerWalletDebt for a specific account,
// recording a real WalletAdjustment audit row (adminId: "system") rather than
// silently zeroing the field, so the admin Wallet Management history stays
// accurate. Usage:
//   npx tsx scripts/clear-wallet-debt.ts <email>
import "dotenv/config";
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

async function main() {
  const email = process.argv[2];
  if (!email) throw new Error("Usage: npx tsx scripts/clear-wallet-debt.ts <email>");

  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, name: true, email: true, creatorWalletDebt: true, organizerWalletDebt: true },
  });
  if (!user) throw new Error(`No user found for ${email}`);

  console.log(`Found ${user.name} <${user.email}>`);
  console.log(`  creatorWalletDebt: ${user.creatorWalletDebt}`);
  console.log(`  organizerWalletDebt: ${user.organizerWalletDebt}`);

  const orgDebt = Number(user.organizerWalletDebt);
  if (orgDebt !== 0) {
    await prisma.$transaction([
      prisma.walletAdjustment.create({
        data: {
          userId: user.id,
          role: "organizer",
          delta: -orgDebt,
          reason: "Manual correction — cleared outstanding balance per user request (support session)",
          balanceAfter: 0,
          adminId: "system",
        },
      }),
      prisma.user.update({ where: { id: user.id }, data: { organizerWalletDebt: 0 } }),
    ]);
    console.log(`Cleared organizerWalletDebt (was ${orgDebt}) -> 0`);
  } else {
    console.log("organizerWalletDebt already 0 — nothing to clear.");
  }
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
