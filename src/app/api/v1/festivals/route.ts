import { hasConfiguredDatabase } from "@/lib/db-configured";
import { isDiscountCodeUsable } from "@/lib/discount-code";
import { applyTicketAvailability } from "@/lib/server/card-availability";
import { FESTIVAL_PUBLIC_INCLUDE, FESTIVAL_PUBLIC_WHERE } from "@/lib/server/public-festivals";
import { prisma } from "@/lib/auth";
import { mapFestival } from "@/lib/festival-mapper";
import { jsonMedia } from "@/lib/media-externalize";
import { festivalData } from "@/lib/data";

export async function GET() {
  if (!hasConfiguredDatabase()) {
    return jsonMedia({ data: festivalData });
  }
  const festivals = await prisma.festival.findMany({
    where: { visibility: "public", ...FESTIVAL_PUBLIC_WHERE },
    include: FESTIVAL_PUBLIC_INCLUDE,
    orderBy: { createdAt: "desc" },
  });

  // Only codes explicitly promoted on a public festival may be listed.
  // Check those codes against the same limits and amounts as checkout.
  const promotions = festivals.flatMap((festival) =>
    [festival.creatorCouponCode, festival.buyerCouponCode].flatMap((code) =>
      code?.trim() ? [{ festivalId: festival.id, code: code.trim().toUpperCase() }] : []));
  const [codes] = await Promise.all([
    promotions.length ? prisma.discountCode.findMany({
      where: { OR: promotions },
      select: { festivalId: true, code: true, value: true, type: true, status: true,
        expiryDate: true, maxUses: true, currentUses: true, appliesTo: true },
    }) : [],
    applyTicketAvailability(prisma, festivals),
  ]);
  const byCode = new Map(codes.map((code) => [code.festivalId + "/" + code.code, code]));
  const data = festivals.map((festival) => {
    const card = mapFestival(festival);
    function deal(name: string | null, context: "submissions" | "tickets") {
      const row = name && byCode.get(festival.id + "/" + name.trim().toUpperCase());
      return row && row.type === "percentage" && Number(row.value) > 0 && Number(row.value) <= 100
        && isDiscountCodeUsable(row, context) ? row : undefined;
    }
    const submit = card.submissionState === "open" ? deal(festival.creatorCouponCode, "submissions") : undefined;
    const buy = card.hasTickets ? deal(festival.buyerCouponCode, "tickets") : undefined;
    return {
      ...card,
      creatorCouponCode: submit?.code, creatorCouponDiscount: submit && Number(submit.value),
      buyerCouponCode: buy?.code, buyerCouponDiscount: buy && Number(buy.value),
    };
  });
  return jsonMedia({ data });
}
