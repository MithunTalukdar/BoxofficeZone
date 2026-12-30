import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/auth";
import { requireChannelPermission } from "@/lib/admin-auth";
import { getAllReviewCriteria, slugifyKey } from "@/lib/server/review-criteria";

export async function GET() {
  const { error } = await requireChannelPermission("review-criteria", "view");
  if (error) return error;

  const criteria = await getAllReviewCriteria();
  return NextResponse.json({ data: criteria });
}

const createSchema = z.object({
  label: z.string().trim().min(1).max(60),
});

export async function POST(request: Request) {
  const { error } = await requireChannelPermission("review-criteria", "edit");
  if (error) return error;

  const parsed = createSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "VALIDATION_ERROR", message: "Invalid request body.", details: parsed.error.issues } },
      { status: 400 },
    );
  }

  const baseKey = slugifyKey(parsed.data.label);
  let key = baseKey;
  let suffix = 1;
  while (await prisma.reviewCriterion.findUnique({ where: { key } })) {
    suffix += 1;
    key = `${baseKey}-${suffix}`;
  }

  const maxSort = await prisma.reviewCriterion.aggregate({ _max: { sortOrder: true } });
  const criterion = await prisma.reviewCriterion.create({
    data: {
      key,
      label: parsed.data.label,
      sortOrder: (maxSort._max.sortOrder ?? -1) + 1,
      active: true,
    },
  });

  return NextResponse.json({ data: criterion }, { status: 201 });
}
