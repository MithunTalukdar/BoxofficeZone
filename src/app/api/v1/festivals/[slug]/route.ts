import { hasConfiguredDatabase } from "@/lib/db-configured";
import { applyTicketAvailability } from "@/lib/server/card-availability";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { mapFestival } from "@/lib/festival-mapper";
import { FESTIVAL_PUBLIC_INCLUDE, festivalDirectLinkOr } from "@/lib/server/public-festivals";
import { jsonMedia } from "@/lib/media-externalize";
import { festivalData } from "@/lib/data";

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  if (!hasConfiguredDatabase()) {
    const fest = festivalData.find((f) => f.slug === slug || String(f.id) === slug);
    if (!fest) {
      return jsonMedia({ error: { code: "NOT_FOUND", message: "Festival not found." } }, { status: 404 });
    }
    return jsonMedia({ data: fest });
  }

  const festival = await prisma.festival.findFirst({
    where: { slug, OR: festivalDirectLinkOr() },
    include: FESTIVAL_PUBLIC_INCLUDE,
  });

  if (!festival) {
    return jsonMedia({ error: { code: "NOT_FOUND", message: "Festival not found." } }, { status: 404 });
  }

  await applyTicketAvailability(prisma, [festival]);
  return jsonMedia({ data: mapFestival(festival) });
}
