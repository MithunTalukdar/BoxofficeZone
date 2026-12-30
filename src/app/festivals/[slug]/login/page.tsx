import { notFound } from "next/navigation";
import { prisma } from "@/lib/auth";
import FestivalLoginClient from "./FestivalLoginClient";

export default async function FestivalLoginPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  const festival = await prisma.festival.findUnique({
    where: { slug },
    select: { id: true, slug: true, name: true, coverImage: true, logo: true },
  });

  if (!festival) notFound();

  return <FestivalLoginClient festival={festival} />;
}
