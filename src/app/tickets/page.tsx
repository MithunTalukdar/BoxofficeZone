import { hasConfiguredDatabase } from "@/lib/db-configured";
import { prisma } from "@/lib/auth";
import { FESTIVAL_PUBLIC_WHERE } from "@/lib/server/public-festivals";
import type { Metadata } from "next";
import FestivalsPageClient from "./components/BuyandSellPageClient";

export const metadata: Metadata = {
  title: "Buy & Sell Tickets | BoxOfficeZone",
  description:
    "Browse available festival tickets, compare sellers, and list your own tickets in a buyer-friendly marketplace.",
};

export default async function TicketsPage() {
  // Catalog base prices only. Checkout determines availability and final fees.
  const rows = hasConfiguredDatabase() ? await prisma.ticketType.groupBy({
    by: ["festivalId"],
    where: {
      archived: false,
      festival: { ...FESTIVAL_PUBLIC_WHERE, visibility: "public", hasTickets: true },
    },
    _min: { price: true },
  }) : [];
  const prices: Record<string, number> = {};
  for (const row of rows) {
    if (row._min.price != null) prices[row.festivalId] = Number(row._min.price);
  }
  return <FestivalsPageClient prices={prices} />;
}
