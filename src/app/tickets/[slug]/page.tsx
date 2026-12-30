import { redirect, notFound } from "next/navigation";
import { headers } from "next/headers";
import { auth, prisma } from "@/lib/auth";
import { festivalDirectLinkOr } from "@/lib/server/public-festivals";

// A short, memorable ticket-sales link (boxofficezone.com/tickets/<slug>) —
// see the organizer's "Ticket URL" field in Manage Tickets → Publish. It's
// just a friendly alias: tickets are actually sold on the festival's own
// page, so this looks the festival up by its ticketUrlSlug and forwards
// there. Same visibility rules as the festival page itself (admins and the
// owning organizer can always preview; everyone else needs it to be a
// discoverable, approved, unsuspended festival).
export default async function TicketUrlRedirectPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const session = await auth.api.getSession({ headers: await headers() }).catch(() => null);
  const isAdmin = !!(session?.user as { isAdmin?: boolean } | undefined)?.isAdmin;
  const userId = session?.user?.id;

  const festival = await prisma.festival.findFirst({
    where: isAdmin
      ? { ticketUrlSlug: slug }
      : {
          ticketUrlSlug: slug,
          OR: [...festivalDirectLinkOr(), ...(userId ? [{ organizerId: userId }] : [])],
        },
    select: { slug: true },
  });

  if (!festival) notFound();
  redirect(`/festivals/${festival.slug}`);
}
