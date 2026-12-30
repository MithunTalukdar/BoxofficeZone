import type { PrismaClient } from "@/generated/prisma/client";

// A phone number is only an alias. The ordinary password and 2FA checks still run.
export async function phoneLoginEmail(db: PrismaClient, input: string) {
  const cleaned = input.trim();
  if (!/^\+?[\d ().-]+$/.test(cleaned)) return null;
  const digits = cleaned.replace(/\D/g, "");
  if (!/^\d{7,15}$/.test(digits)) return null;
  const rows = await db.$queryRaw<{ email: string }[]>`
    SELECT email FROM "user"
    WHERE regexp_replace(phone, '[^0-9]', '', 'g') = ${digits}
    LIMIT 2
  `;
  return rows.length === 1 ? rows[0].email : null;
}
