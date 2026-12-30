import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { prisma } from "@/lib/auth";
import CreatorTeamLoginClient from "./CreatorTeamLoginClient";

export const metadata: Metadata = {
  title: "Team Sign In — BoxOfficeZone",
  robots: { index: false, follow: false },
};

export default async function CreatorTeamLoginPage({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;

  const profile = await prisma.creatorProfile.findUnique({
    where: { username },
    select: { username: true, profileVisibility: true, user: { select: { id: true, name: true, image: true } } },
  });

  if (!profile) notFound();

  // Same rule as the public profile: a creator who hasn't made their profile
  // public doesn't get their name/photo shown to anonymous visitors here
  // either — the page still works, just under neutral branding.
  const isPublic = profile.profileVisibility === "all";

  return (
    <CreatorTeamLoginClient
      creator={{
        id: profile.user.id,
        username: profile.username,
        name: isPublic ? profile.user.name : null,
        image: isPublic ? profile.user.image : null,
      }}
    />
  );
}
