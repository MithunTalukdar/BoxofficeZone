import { hasConfiguredDatabase } from "@/lib/db-configured";
import type { Metadata } from "next";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import { Ticket } from "lucide-react";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/auth";
import { mapFestival } from "@/lib/festival-mapper";
import { FESTIVAL_PUBLIC_INCLUDE, festivalDirectLinkOr } from "@/lib/server/public-festivals";
import CheckoutClient from "./components/CheckoutClient";

export const metadata: Metadata = {
  title: "Checkout — BoxOfficeZone",
  description: "Purchase your festival tickets securely.",
};

async function findFestival(slug?: string) {
  if (slug) {
    const bySlug = await prisma.festival.findFirst({
      where: { slug, OR: festivalDirectLinkOr() },
      include: FESTIVAL_PUBLIC_INCLUDE,
    });
    return bySlug;
  }
  return prisma.festival.findFirst({
    where: { visibility: "public", hasTickets: true, OR: festivalDirectLinkOr() },
    include: FESTIVAL_PUBLIC_INCLUDE,
  });
}

export default async function CheckoutPage({
  searchParams,
}: {
  searchParams: Promise<{ slug?: string }>;
}) {
  const { slug } = await searchParams;

  if (!hasConfiguredDatabase()) {
    return (
      <>
        <Navbar />
        <main className="account-page min-h-screen grid place-items-center px-6 py-24">
          <div className="max-w-md text-center">
            <Ticket size={40} className="mx-auto mb-4 text-accent" />
            <h1 className="text-3xl">Ticket sales are unavailable</h1>
            <p className="my-5 text-slate-600">We can’t check availability right now. Please try again later.</p>
            <Link className="btn-red inline-block px-5 py-3" href="/tickets">Browse tickets</Link>
          </div>
        </main>
      </>
    );
  }
  const festival = await findFestival(slug);
  if (!festival) redirect("/");

  const fest = mapFestival(festival);

  return <CheckoutClient fest={fest} />;
}
