import { NextResponse } from "next/server";
import { prisma } from "@/lib/auth";
import { festivalDirectLinkOr } from "@/lib/server/public-festivals";

// Public, read-only — fetched by SubmitToFestivalModal once a creator opens
// it, so the "form" step knows whether this festival has any questions to
// ask before the item can be added to the cart.
export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  const festival = await prisma.festival.findFirst({
    where: { slug, OR: festivalDirectLinkOr() },
    select: { id: true },
  });
  if (!festival) {
    return NextResponse.json({ error: { code: "NOT_FOUND", message: "Festival not found." } }, { status: 404 });
  }

  const form = await prisma.submissionForm.findUnique({ where: { festivalId: festival.id } });
  return NextResponse.json({ data: { customQuestions: form?.customQuestions ?? [] } });
}
