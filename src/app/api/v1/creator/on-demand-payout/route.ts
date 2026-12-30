import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireCreatorAccess } from "@/lib/creator-auth";
import { requestCreatorPayout, CreatorPayoutError } from "@/lib/server/creator-payouts";

export async function GET() {
  const { creatorId, error } = await requireCreatorAccess("finance", "view");
  if (error) return error;

  const requests = await prisma.creatorPayoutRequest.findMany({
    where: { creatorId: creatorId! },
    orderBy: { requestedAt: "desc" },
  });
  return NextResponse.json({ data: requests });
}

const bodySchema = z.object({ amount: z.number().positive() });

export async function POST(request: Request) {
  const { creatorId, error } = await requireCreatorAccess("finance", "manage");
  if (error) return error;

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Enter a valid withdrawal amount.", details: parsed.error.issues } },
      { status: 400 },
    );
  }

  try {
    const payoutRequest = await requestCreatorPayout(creatorId!, parsed.data.amount);
    return NextResponse.json({ data: payoutRequest });
  } catch (err) {
    if (err instanceof CreatorPayoutError) {
      return NextResponse.json({ error: { code: err.code, message: err.message } }, { status: err.status });
    }
    throw err;
  }
}
