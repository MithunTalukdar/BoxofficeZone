import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";

export async function GET(req: Request) {
  const { error } = await requireChannelPermission("wallet", "view");
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim() ?? "";
  const role = searchParams.get("role") === "organizer" ? "organizer" : "creator";
  // "outstanding" (default off) narrows the list to users who currently owe
  // something; otherwise every user's current balance is shown, including $0.
  const outstandingOnly = searchParams.get("outstandingOnly") === "1";
  const debtField = role === "creator" ? "creatorWalletDebt" : "organizerWalletDebt";

  const users = await prisma.user.findMany({
    where: {
      ...(role === "organizer" ? { hasOrganizerAccount: true } : {}),
      ...(q
        ? {
            OR: [
              { name: { contains: q, mode: "insensitive" } },
              { email: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
      ...(outstandingOnly ? { [debtField]: { not: 0 } } : {}),
    },
    select: { id: true, name: true, email: true, image: true, creatorWalletDebt: true, organizerWalletDebt: true },
    orderBy: [{ [debtField]: "desc" }, { name: "asc" }],
    take: 200,
  });

  const data = users.map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    image: u.image,
    walletDebt: Number(role === "creator" ? u.creatorWalletDebt : u.organizerWalletDebt),
  }));

  return NextResponse.json({ data: { users: data, role } });
}
