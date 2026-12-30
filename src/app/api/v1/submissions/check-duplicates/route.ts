import { NextResponse } from "next/server";
import { requireCreatorAccess } from "@/lib/creator-auth";
import { z } from "zod";
import { prisma } from "@/lib/auth";

const bodySchema = z.object({
  items: z
    .array(z.object({ projectId: z.string(), festivalId: z.string(), categoryId: z.string() }))
    .min(1)
    .max(50),
});

// Lets the submission checkout page flag "already submitted" cart items
// before the buyer ever reaches the payment gateway, instead of only after
// paying (the actual create in /api/v1/submissions runs this exact
// projectId+festivalId+categoryId lookup, but only once the charge has
// already gone through).
export async function POST(request: Request) {
  const { creatorId, error } = await requireCreatorAccess("submissions", "manage");
  if (error) return error;

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: { code: "VALIDATION_ERROR", message: "Invalid request body." } }, { status: 400 });
  }

  const existing = await prisma.submission.findMany({
    where: { creatorId: creatorId!, OR: parsed.data.items.map((i) => ({ projectId: i.projectId, festivalId: i.festivalId, categoryId: i.categoryId })) },
    select: { projectId: true, festivalId: true, categoryId: true },
  });

  const duplicates = existing.map((s) => `${s.projectId}:${s.festivalId}:${s.categoryId}`);
  return NextResponse.json({ data: { duplicates } });
}
