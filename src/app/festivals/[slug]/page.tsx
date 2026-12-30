import { hasConfiguredDatabase } from "@/lib/db-configured";
import { applyTicketAvailability } from "@/lib/server/card-availability";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { auth, prisma } from "@/lib/auth";
import { mapFestival } from "@/lib/festival-mapper";
import { getAccreditationTypes } from "@/lib/accreditation-types-server";
import { FESTIVAL_PUBLIC_INCLUDE, festivalDirectLinkOr } from "@/lib/server/public-festivals";
import FestivalPageClient from "./components/FestivalPageClient";
import TrackingScripts from "@/components/TrackingScripts";
import { festivalData } from "@/lib/data";

async function getFestival(slug: string) {
  if (!hasConfiguredDatabase()) {
    const fest = festivalData.find((f) => f.slug === slug || String(f.id) === slug);
    if (!fest) return null;
    return {
      ...fest,
      tracking: {
        ga4MeasurementId: null,
        metaPixelId: null,
        googleAdsId: null,
        customTrackingScript: null,
      },
    };
  }
  // Admins need to preview a festival regardless of its visibility/approval
  // state to review it (e.g. from the admin Festivals panel's "View" link),
  // and an organizer should always be able to preview their own festival —
  // everyone else only sees festivals that are both discoverable
  // (public/unlisted) and actually approved.
  const session = await auth.api.getSession({ headers: await headers() }).catch(() => null);
  const isAdmin = !!(session?.user as { isAdmin?: boolean } | undefined)?.isAdmin;
  const userId = session?.user?.id;

  const festival = await prisma.festival.findFirst({
    where: isAdmin
      ? { slug }
      : {
          slug,
          OR: [...festivalDirectLinkOr(), ...(userId ? [{ organizerId: userId }] : [])],
        },
    include: FESTIVAL_PUBLIC_INCLUDE,
  });
  if (!festival) return null;
  // Only the detail page renders the accreditation badges, so the catalog
  // lookup (preset name/logo/colors) is resolved here rather than in every
  // mapFestival caller.
  await applyTicketAvailability(prisma, [festival]);
  const accreditationCatalog = festival.isAccredited && festival.accreditations.length
    ? await getAccreditationTypes()
    : [];
  return {
    ...mapFestival(festival, { accreditationCatalog, viewer: { signedIn: !!userId } }),
    tracking: {
      ga4MeasurementId: festival.ga4MeasurementId,
      metaPixelId: festival.metaPixelId,
      googleAdsId: festival.googleAdsId,
      customTrackingScript: festival.customTrackingScript,
    },
  };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const fest = await getFestival(slug);
  if (!fest) return {};
  return {
    title: `${fest.name} — BoxOfficeZone`,
    description:
      fest.description ??
      `Explore ${fest.name} — submit your work, buy tickets, and discover everything about this event.`,
    openGraph: {
      title: fest.name,
      description: fest.description ?? "",
      images: [{ url: fest.image }],
    },
  };
}

export default async function FestivalDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const fest = await getFestival(slug);
  if (!fest) notFound();
  const { tracking, ...festival } = fest;
  return (
    <>
      <TrackingScripts {...tracking} />
      <FestivalPageClient fest={festival} />
    </>
  );
}
