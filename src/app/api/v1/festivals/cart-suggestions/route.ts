import { hasConfiguredDatabase } from "@/lib/db-configured";
import { applyTicketAvailability } from "@/lib/server/card-availability";
import { submissionWindow } from "@/lib/festival-badge";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { FESTIVAL_PUBLIC_WHERE } from "@/lib/server/public-festivals";
import { jsonMedia } from "@/lib/media-externalize";
import { CART_SUGGESTIONS_DEFAULTS, getCartSuggestionsConfig } from "@/lib/server/cart-suggestions";

// Backs the cart's "Festivals you may like" strip. What it returns is managed
// from Admin → Cart Suggestions: off, the newest open festivals (auto), or the
// admin's own picks in their chosen order (manual). Only festivals currently
// accepting submissions are ever returned, since each card has a "Submit now".
export async function GET() {
  if (!hasConfiguredDatabase()) return NextResponse.json({ data: { festivals: [], limit: CART_SUGGESTIONS_DEFAULTS.limit } });
  const config = await getCartSuggestionsConfig(prisma);
  if (!config.enabled) return NextResponse.json({ data: { festivals: [], limit: config.limit } });

  const select = {
    id: true,
    name: true,
    slug: true,
    coverImage: true,
    logo: true,
    hasTickets: true,
    acceptSubmissions: true,
    eventStartDate: true,
    eventEndDate: true,
    openDate: true,
    submissionCloseDate: true,
    deadlines: { select: { date: true } },
    categories: { select: { id: true, name: true }, orderBy: { sortOrder: "asc" as const } },
  };
  const openWhere = { acceptSubmissions: true, visibility: "public" as const, ...FESTIVAL_PUBLIC_WHERE };

  const rows = await prisma.festival.findMany({
    where: { ...openWhere, ...(config.mode === "manual" ? { id: { in: config.festivalIds } } : {}) },
    select, orderBy: { createdAt: "desc" },
  });
  const now = new Date();
  const open = rows.filter(row => submissionWindow(row, now).state === "open");
  await applyTicketAvailability(prisma, open, now);
  const byId = new Map(open.map(row => [row.id, row]));
  const ordered = config.mode === "manual"
    ? config.festivalIds.map(id => byId.get(id)).filter((row): row is typeof open[number] => !!row)
    : open;
  const festivals = ordered.map(({ id, name, slug, coverImage, logo, eventStartDate, eventEndDate, hasTickets, categories }) =>
    ({ id, name, slug, coverImage, logo, eventStartDate, eventEndDate, hasTickets, categories }));
  return jsonMedia({ data: { festivals, limit: config.limit } });
}
