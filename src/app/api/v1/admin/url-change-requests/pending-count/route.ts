import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";

export async function GET() {
  const { error } = await requireChannelPermission("url-requests", "view");
  if (error) return error;

  const [festivalSlug, creatorUsername, projectSlug, ticketUrl] = await Promise.all([
    prisma.festivalSlugChangeRequest.count({ where: { status: "pending" } }),
    prisma.creatorUsernameChangeRequest.count({ where: { status: "pending" } }),
    prisma.projectSlugChangeRequest.count({ where: { status: "pending" } }),
    prisma.festivalTicketUrlChangeRequest.count({ where: { status: "pending" } }),
  ]);

  return NextResponse.json({
    data: { festivalSlug, creatorUsername, projectSlug, ticketUrl, total: festivalSlug + creatorUsername + projectSlug + ticketUrl },
  });
}
