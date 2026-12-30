import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { requireCreatorAccess } from "@/lib/creator-auth";

export async function GET(request: Request) {
  const { creatorId, error } = await requireCreatorAccess("submissions", "view");
  if (error) return error;

  const { searchParams } = new URL(request.url);
  const festivalId = searchParams.get("festivalId");
  const projectId = searchParams.get("projectId");
  if (!festivalId || !projectId) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "festivalId and projectId are required." } },
      { status: 400 },
    );
  }

  const project = await prisma.project.findUnique({ where: { id: projectId }, select: { creatorId: true } });
  if (!project || project.creatorId !== creatorId!) {
    return NextResponse.json({ data: null });
  }

  const invite = await prisma.festivalInvite.findUnique({
    where: { festivalId_projectId: { festivalId, projectId } },
    select: { discountPercent: true, status: true },
  });

  // Single-use — once consumed, no discount is left to show for this project.
  const active = invite && invite.status === "active";
  return NextResponse.json({ data: active ? { discountPercent: Number(invite.discountPercent) } : null });
}
